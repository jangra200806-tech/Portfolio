#!/usr/bin/env node
'use strict';

/**
 * Phase 2 read-only profile link audit.
 *
 * What it does:
 *   - Sends plain public GET requests to the 11 tracked profile URLs.
 *   - Records HTTP status, official-domain text occurrences and any <a> anchors
 *     to https://naina-jangra.vercel.app/ found in the public HTML.
 *   - Writes evidence JSON under review/offpage/evidence/.
 *
 * What it deliberately does NOT do:
 *   - No login, cookies, CAPTCHA bypass, private APIs, profile edits,
 *     submissions, posting, publishing, or account creation.
 *   - A blocked/challenged response is recorded as unverified, not as "no link".
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'evidence', 'phase2-profile-audit.json');
const OFFICIAL = 'https://naina-jangra.vercel.app/';

const PROFILES = [
  { platform: 'GitHub', url: 'https://github.com/jangra200806-tech', role: 'profile' },
  { platform: 'LinkedIn', url: 'https://www.linkedin.com/in/nainajangra/', role: 'profile' },
  { platform: 'Instagram', url: 'https://www.instagram.com/nainajangra/', role: 'profile' },
  { platform: 'Blogger', url: 'https://nainajangra.blogspot.com/', role: 'blog/profile' },
  { platform: 'DEV Community', url: 'https://dev.to/nainajangra2008', role: 'profile' },
  { platform: 'Medium', url: 'https://medium.com/@jangra200806/about', role: 'profile/about' },
  { platform: 'Behance', url: 'https://www.behance.net/nainajangra', role: 'profile' },
  { platform: 'Hashnode', url: 'https://hashnode.com/@NainaJangra', role: 'profile' },
  { platform: 'Quora', url: 'https://www.quora.com/profile/Naina-2130', role: 'profile' },
  { platform: 'Reddit', url: 'https://www.reddit.com/user/nainajangra2008/', role: 'profile' },
  { platform: 'Pinterest', url: 'https://in.pinterest.com/nainajangra2008/', role: 'profile' }
];

const stripTags = s => (s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function extractAnchors(html) {
  const anchors = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '';
    const hrefMatch = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (!hrefMatch) continue;
    const href = hrefMatch[1];
    if (!/naina-jangra\.vercel\.app/i.test(href)) continue;
    const rel = (attrs.match(/\brel\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    const target = (attrs.match(/\btarget\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    anchors.push({ href, rel, target, text: stripTags(m[2]).slice(0, 140) });
  }
  return anchors;
}

async function fetchPublic(url) {
  const started = new Date().toISOString();
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(25000),
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'accept': 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8'
      }
    });
    const text = await res.text();
    return { ok: true, status: res.status, finalUrl: res.url, contentType: res.headers.get('content-type') || '', bytes: Buffer.byteLength(text), text, started };
  } catch (err) {
    return { ok: false, status: null, error: String(err && err.message || err), started };
  }
}

async function main() {
  const checkedAt = new Date().toISOString();
  const results = [];
  for (const p of PROFILES) {
    const r = await fetchPublic(p.url);
    const officialOccurrences = r.ok ? (r.text.match(/naina-jangra\.vercel\.app/gi) || []).length : null;
    const officialHrefs = r.ok ? extractAnchors(r.text) : [];
    const title = r.ok ? stripTags((r.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').slice(0, 180) : '';
    const http200 = Boolean(r.ok && r.status === 200);
    results.push({
      platform: p.platform,
      role: p.role,
      url: p.url,
      httpStatus: r.status,
      accessOk: http200,
      error: r.ok ? null : r.error,
      finalUrl: r.ok ? r.finalUrl : null,
      title,
      officialDomainOccurrencesInPublicHtml: http200 ? officialOccurrences : null,
      officialDomainAnchorCount: http200 ? officialHrefs.length : null,
      officialDomainAnchors: http200 ? officialHrefs : [],
      limitation: !http200
        ? 'Non-200/blocked/challenged response; absence cannot be inferred. Manual verification required.'
        : (officialHrefs.length
          ? 'Anchor observed in raw public HTML; rel recorded where present.'
          : (officialOccurrences > 0
            ? 'Official-domain text observed in public HTML but no anchor found in this response; manual/rendered verification needed.'
            : 'No official-domain anchor observed in returned HTML; check manually because platform JS/login may hide profile fields.'))
    });
  }

  const githubApi = await fetchPublic('https://api.github.com/users/jangra200806-tech');
  let githubMeta = null;
  if (githubApi.ok && githubApi.status === 200) {
    try {
      const j = JSON.parse(githubApi.text);
      githubMeta = { login: j.login, name: j.name, blog: j.blog, bio: j.bio, html_url: j.html_url };
    } catch {}
  }

  const devApi = await fetchPublic('https://dev.to/api/users/by_username?url=nainajangra2008');
  let devMeta = null;
  if (devApi.ok && devApi.status === 200) {
    try {
      const j = JSON.parse(devApi.text);
      devMeta = {
        username: j.username,
        name: j.name,
        website_url: j.website_url,
        summaryMentionsOfficialDomain: /naina-jangra\.vercel\.app/i.test(j.summary || ''),
        profile_url: j.profile_url
      };
    } catch {}
  }

  const report = {
    auditDate: new Date().toISOString().slice(0, 10),
    checkedAt,
    officialWebsite: OFFICIAL,
    mode: 'Read-only public HTTP checks only. No login, CAPTCHA bypass, edits, submissions or publication.',
    summary: {
      profilesChecked: results.length,
      publicHtmlReturned: results.filter(x => x.accessOk && x.httpStatus === 200).length,
      blockedOrFailed: results.filter(x => !x.accessOk || x.httpStatus !== 200).length,
      confirmedAnchorProfilesFromObservedHtml: results.filter(x => (x.officialDomainAnchorCount || 0) > 0).map(x => x.platform),
      note: 'Profiles whose HTML was blocked/challenged are unverified, not link-free. Cross-reference 09_BACKLINK_PLACEMENT_AUDIT.md for Medium evidence obtained via public text/HTML fetch.'
    },
    profiles: results,
    apiChecks: { github: githubMeta, devCommunity: devMeta }
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n', 'utf8');

  console.log(`Saved: ${OUT}`);
  for (const x of results) {
    console.log(`${x.platform}: HTTP ${x.httpStatus ?? 'ERR'} | occurrences=${x.officialDomainOccurrencesInPublicHtml ?? 'n/a'} | anchors=${x.officialDomainAnchorCount ?? 'n/a'}`);
  }
  if (githubMeta) console.log('GitHub API:', JSON.stringify(githubMeta));
  if (devMeta) console.log('DEV API:', JSON.stringify(devMeta));
}

main().catch(err => { console.error(err.stack || err); process.exit(1); });
