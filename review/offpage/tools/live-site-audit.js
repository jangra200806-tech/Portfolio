#!/usr/bin/env node
'use strict';

/**
 * Read-only live SEO audit for the official portfolio.
 * - Fetches public pages only (no admin, no API mutations)
 * - Checks sitemap, robots, metadata, canonical URLs, structured data and internal links
 * - Writes a JSON evidence file; does not modify the website or any external account
 *
 * Usage: node review/offpage/tools/live-site-audit.js
 */

const fs = require('node:fs');
const path = require('node:path');

const BASE = (process.env.SITE_BASE || 'https://naina-jangra.vercel.app').replace(/\/+$/, '');
const OUT = process.env.AUDIT_OUT || path.join(__dirname, '..', 'evidence', 'live-site-audit.json');
const UA = 'NainaOffpageAudit/1.0 (+https://naina-jangra.vercel.app/)';
const STATIC_PATHS = ['/', '/about', '/services', '/skills', '/journey', '/projects', '/blog', '/contact', '/privacy'];

async function get(url, { method = 'GET', timeout = 20000 } = {}) {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method,
      redirect: 'follow',
      signal: AbortSignal.timeout(timeout),
      headers: { 'user-agent': UA },
    });
    let body = '';
    if (method !== 'HEAD') body = await res.text();
    else {
      // Consume nothing; HEAD responses have no useful body.
      res.body?.cancel?.().catch(() => {});
    }
    return { ok: res.ok, status: res.status, finalUrl: res.url, headers: res.headers, body, ms: Date.now() - started };
  } catch (err) {
    return { ok: false, status: 0, finalUrl: url, headers: new Headers(), body: '', ms: Date.now() - started, error: err.message };
  }
}

async function mapLimit(items, limit, worker) {
  const out = new Array(items.length);
  let next = 0;
  async function runner() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runner));
  return out;
}

function decode(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function attr(tag, name) {
  const m = new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : '';
}

function metaMap(html) {
  const map = {};
  for (const m of String(html).matchAll(/<meta\b[^>]*>/gi)) {
    const key = (attr(m[0], 'name') || attr(m[0], 'property') || attr(m[0], 'http-equiv')).toLowerCase();
    if (!key) continue;
    const val = attr(m[0], 'content');
    if (!(key in map)) map[key] = val;
    else if (Array.isArray(map[key])) map[key].push(val);
    else map[key] = [map[key], val];
  }
  return map;
}

function parsePage(html) {
  const meta = metaMap(html);
  const title = decode((/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '').trim();
  let canonical = '';
  for (const m of String(html).matchAll(/<link\b[^>]*>/gi)) {
    if (/\brel\s*=\s*["']canonical["']/i.test(m[0])) { canonical = attr(m[0], 'href'); break; }
  }
  const h1Count = (String(html).match(/<h1\b/gi) || []).length;
  const jsonLd = [];
  for (const m of String(html).matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const nodes = Array.isArray(parsed) ? parsed : [parsed];
      const types = [];
      for (const n of nodes) {
        if (n && Array.isArray(n['@graph'])) {
          for (const g of n['@graph']) if (g && g['@type']) types.push(Array.isArray(g['@type']) ? g['@type'].join(',') : g['@type']);
        } else if (n && n['@type']) types.push(Array.isArray(n['@type']) ? n['@type'].join(',') : n['@type']);
      }
      jsonLd.push({ valid: true, types });
    } catch (err) {
      jsonLd.push({ valid: false, error: err.message });
    }
  }
  return { title, description: String(meta.description || ''), robots: String(meta.robots || ''), canonical, ogUrl: String(meta['og:url'] || ''), ogTitle: String(meta['og:title'] || ''), ogDescription: String(meta['og:description'] || ''), h1Count, jsonLd };
}

function linksFrom(html) {
  const links = new Set();
  const refs = new Set();
  for (const m of String(html).matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi)) links.add(decode(m[1]).trim());
  for (const m of String(html).matchAll(/<(?:img|script|link)\b[^>]*\b(?:src|href)\s*=\s*["']([^"']+)["'][^>]*>/gi)) refs.add(decode(m[1]).trim());
  return { links: [...links], refs: [...refs] };
}

function isSameSite(url) {
  try {
    const u = new URL(url, BASE + '/');
    return u.origin === new URL(BASE).origin;
  } catch { return false; }
}

function normalizeUrl(url, from) {
  try {
    const u = new URL(url, from);
    u.hash = '';
    return u.href;
  } catch { return null; }
}

function isIgnoredRef(raw) {
  return !raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:') || raw.startsWith('data:');
}

function isAsset(pathname) {
  return /\.(?:css|js|mjs|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|xml|txt|json|pdf|webmanifest)$/i.test(pathname);
}

function sectionBetween(text, startRe, endRe) {
  const start = startRe.test(text) ? text.search(startRe) : -1;
  return start;
}

async function main() {
  const startedAt = new Date().toISOString();
  const staticUrls = STATIC_PATHS.map(p => BASE + p);
  const sitemapRes = await get(BASE + '/sitemap.xml');
  const sitemapUrls = [...String(sitemapRes.body).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(m => m[1].trim());
  const robotsRes = await get(BASE + '/robots.txt');
  const llmsRes = await get(BASE + '/llms.txt');

  const pageUrls = [...new Set([...staticUrls, ...sitemapUrls])];
  const fetched = await mapLimit(pageUrls, 5, async url => {
    const res = await get(url);
    const parsed = res.body ? parsePage(res.body) : null;
    if (parsed) {
      const expected = new URL(url).pathname === '/' ? BASE + '/' : url;
      parsed.selfCanonical = parsed.canonical === expected;
      parsed.selfCanonicalExpected = expected;
    }
    return { url, status: res.status, finalUrl: res.finalUrl, ms: res.ms, error: res.error || null, meta: parsed, html: res.body };
  });

  const allLinks = new Map();
  const allRefs = new Map();
  for (const page of fetched) {
    if (!page.html) continue;
    const parsed = linksFrom(page.html);
    for (const raw of parsed.links) {
      if (isIgnoredRef(raw)) continue;
      const abs = normalizeUrl(raw, page.url);
      if (!abs) continue;
      if (!allLinks.has(abs)) allLinks.set(abs, new Set());
      allLinks.get(abs).add(page.url);
    }
    for (const raw of parsed.refs) {
      if (isIgnoredRef(raw)) continue;
      const abs = normalizeUrl(raw, page.url);
      if (!abs) continue;
      if (!isSameSite(abs)) continue;
      if (!allRefs.has(abs)) allRefs.set(abs, new Set());
      allRefs.get(abs).add(page.url);
    }
  }

  const internalUrls = [...new Set([...allLinks.keys(), ...allRefs.keys()])].filter(u => isSameSite(u));
  const internalResults = await mapLimit(internalUrls, 6, async url => {
    const u = new URL(url);
    const asset = isAsset(u.pathname);
    let res = await get(url, { method: asset ? 'HEAD' : 'GET', timeout: 15000 });
    if (asset && (res.status === 405 || res.status === 501 || res.status === 0)) res = await get(url, { method: 'GET', timeout: 15000 });
    return { url, status: res.status, ms: res.ms, error: res.error || null, asset, isLinkedFrom: [...(allLinks.get(url) || [])] };
  });
  const brokenInternal = internalResults.filter(r => r.status >= 400 || r.status === 0);

  const externalLinks = [...allLinks.keys()].filter(u => !isSameSite(u));
  const extraUrls = [BASE + '/privacy-policy', BASE + '/this-page-should-return-404', BASE + '/api/auto-post'];
  const extraResponses = await Promise.all(extraUrls.map(url => get(url)));
  const extraChecks = extraResponses.map((res, i) => ({
    url: extraUrls[i], status: res.status, contentType: res.headers.get('content-type') || '', finalUrl: res.finalUrl,
  }));

  const robotsText = String(robotsRes.body || '');
  const robotsChecks = {
    status: robotsRes.status,
    sitemapDeclared: /Sitemap:\s*https:\/\/naina-jangra\.vercel\.app\/sitemap\.xml/i.test(robotsText),
    disallowsAdmin: /Disallow:\s*\/admin\b/i.test(robotsText),
    disallowsApi: /Disallow:\s*\/api\//i.test(robotsText),
    aiAgents: ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'ClaudeBot', 'Applebot'].filter(a => new RegExp('User-agent:\\s*' + a + '\\b', 'i').test(robotsText)),
  };
  const sitemapChecks = {
    status: sitemapRes.status,
    urlCount: sitemapUrls.length,
    allSitemapUrlsOk: fetched.filter(p => sitemapUrls.includes(p.url)).every(p => p.status === 200),
    containsPrivacyPolicy: sitemapUrls.some(u => /\/privacy-policy\/?$/.test(u)),
    containsOldPreviewHost: /naina-portfolio-blush|vercel\.app\/_|localhost/i.test(sitemapUrls.join('\n')),
  };
  const llmsChecks = {
    status: llmsRes.status,
    hasOfficialUrl: /https:\/\/naina-jangra\.vercel\.app\//.test(String(llmsRes.body || '')),
    hasPrivacyLink: /privacy/i.test(String(llmsRes.body || '')),
    hasVerifiedProfiles: ['github.com/jangra200806-tech', 'linkedin.com/in/nainajangra', 'instagram.com/nainajangra', 'nainajangra.blogspot.com'].filter(p => String(llmsRes.body || '').includes(p)),
  };

  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  check('Sitemap returns 200', sitemapRes.status === 200, `status ${sitemapRes.status}`);
  check('Robots returns 200', robotsRes.status === 200, `status ${robotsRes.status}`);
  check('llms.txt returns 200', llmsRes.status === 200, `status ${llmsRes.status}`);
  check('All sitemap URLs return 200', sitemapChecks.allSitemapUrlsOk);
  check('Sitemap uses production domain only', !sitemapChecks.containsOldPreviewHost);
  check('Robots declares production sitemap', robotsChecks.sitemapDeclared);
  check('Robots disallows /admin and /api/', robotsChecks.disallowsAdmin && robotsChecks.disallowsApi);
  check('robots.txt includes core AI crawler groups', robotsChecks.aiAgents.length >= 4, robotsChecks.aiAgents.join(', '));

  const pageSummaries = fetched.map(p => {
    const m = p.meta || {};
    const isHtml = p.status === 200 && m.title;
    return {
      url: p.url, status: p.status, finalUrl: p.finalUrl, ms: p.ms,
      title: m.title, titleLength: (m.title || '').length,
      descriptionLength: (m.description || '').length,
      robots: m.robots, canonical: m.canonical || '', selfCanonical: !!m.selfCanonical,
      ogUrlMatchesCanonical: !!m.canonical && m.ogUrl === m.canonical,
      h1Count: m.h1Count ?? null,
      jsonLdCount: (m.jsonLd || []).length,
      jsonLdValid: (m.jsonLd || []).every(x => x.valid),
      jsonLdTypes: (m.jsonLd || []).flatMap(x => x.types || []),
      _isHtml: isHtml,
    };
  }).map(({ _isHtml, ...rest }) => rest);

  const htmlPages = fetched.filter(p => p.status === 200 && p.meta && p.meta.title);
  for (const p of htmlPages) {
    const m = p.meta;
    const label = new URL(p.url).pathname;
    check(`${label}: 200`, p.status === 200, `status ${p.status}`);
    check(`${label}: self canonical`, m.canonical === m.selfCanonicalExpected, `${m.canonical} vs ${m.selfCanonicalExpected}`);
    check(`${label}: og:url matches canonical`, m.ogUrl === m.canonical, `${m.ogUrl} vs ${m.canonical}`);
    check(`${label}: title 10-65 chars`, m.title.length >= 10 && m.title.length <= 65, `${m.title.length}: ${m.title}`);
    check(`${label}: description 70-170 chars`, m.description.length >= 70 && m.description.length <= 170, `${m.description.length}`);
    check(`${label}: indexable robots meta`, /index/i.test(m.robots) && !/noindex/i.test(m.robots), m.robots || '(empty)');
    check(`${label}: has one h1`, m.h1Count === 1, `h1=${m.h1Count}`);
    check(`${label}: valid JSON-LD present`, m.jsonLd.length > 0 && m.jsonLd.every(x => x.valid), `${m.jsonLd.length} block(s)`);
  }
  check('No broken same-site links/assets', brokenInternal.length === 0, `${brokenInternal.length} broken of ${internalResults.length} checked`);
  check('No temporary/old preview URLs in live pages', !htmlPages.some(p => /naina-portfolio-blush|localhost|127\.0\.0\.1/.test(p.html)), '');

  const evidence = {
    auditedAt: startedAt,
    base: BASE,
    summary: {
      pagesChecked: htmlPages.length,
      checksPassed: checks.filter(c => c.pass).length,
      checksFailed: checks.filter(c => !c.pass).length,
      internalUrlsChecked: internalResults.length,
      brokenInternalUrls: brokenInternal.length,
      externalLinksFound: externalLinks.length,
      sitemapUrlCount: sitemapUrls.length,
    },
    checks,
    failures: checks.filter(c => !c.pass),
    sitemapUrls,
    robots: { checks: robotsChecks, text: robotsText },
    llms: llmsChecks,
    pages: pageSummaries,
    brokenInternal,
    internalUrls: internalResults.map(r => ({ url: r.url, status: r.status, asset: r.asset })),
    externalLinks,
    extraChecks,
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence.summary, null, 2));
  if (evidence.failures.length) {
    console.log('\nFAILURES:');
    for (const f of evidence.failures) console.log(`- ${f.name}${f.detail ? ' :: ' + f.detail : ''}`);
  }
  console.log('\nSaved: ' + OUT);
}

main().catch(err => { console.error(err); process.exit(1); });
