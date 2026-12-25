#!/usr/bin/env node
'use strict';

/**
 * Read-only backlink tracker validator, live-link checker and weekly report builder.
 *
 * Usage:
 *   node review/offpage/tools/backlink-tracker.js --check --report
 *   node review/offpage/tools/backlink-tracker.js --report
 *   node review/offpage/tools/backlink-tracker.js --validate
 *
 * What it DOES:
 *   - Validates backlink-tracking.csv headers/statuses/required fields
 *   - Optionally checks live backlink URLs with a plain GET request
 *   - Writes JSON evidence and a weekly markdown report
 *
 * What it deliberately DOES NOT DO:
 *   - No submissions, emails, posts, comments, profile edits, account login, CAPTCHA bypass,
 *     payment, link buying, or status edits. The CSV is only changed by a human.
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CSV_PATH = process.env.TRACKER_CSV || path.join(ROOT, 'backlink-tracking.csv');
const CHECK_OUT = path.join(ROOT, 'evidence', 'backlink-check.json');
const AUDIT_PATH = path.join(ROOT, 'evidence', 'live-site-audit.json');
const REPORTS_DIR = path.join(ROOT, 'reports');
const UA = 'NainaOffpageTracker/1.0 (+https://naina-jangra.vercel.app/)';
const ALLOWED_STATUSES = [
  'Research Pending',
  'Draft Ready',
  'Approval Required',
  'Submitted',
  'Published',
  'Verified',
  'Rejected',
];
const EXPECTED_HEADERS = [
  'Website Name',
  'Website URL',
  'Submission URL',
  'Backlink Target Page',
  'Anchor Text',
  'Link Type',
  'Domain Authority (only if reliably available)',
  'Submission Date',
  'Publication Status',
  'Live Backlink URL',
  'Verification Status',
  'Notes',
];

function parseCsv(text) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"' && field === '') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const headers = rows.shift() || [];
  const records = rows.map((cells, idx) => {
    const rec = { __row: idx + 2 };
    headers.forEach((h, i) => { rec[h] = (cells[i] ?? '').trim(); });
    rec.__extraCells = Math.max(0, cells.length - headers.length);
    return rec;
  });
  return { headers, records };
}

function validateTracker(headers, records) {
  const errors = [];
  const warnings = [];
  if (JSON.stringify(headers) !== JSON.stringify(EXPECTED_HEADERS)) {
    errors.push(`Columns do not exactly match required 12 columns.\nExpected: ${EXPECTED_HEADERS.join(' | ')}\nActual:   ${headers.join(' | ')}`);
  }
  for (const r of records) {
    const label = `Row ${r.__row} (${r['Website Name'] || 'unnamed'})`;
    if (r.__extraCells > 0) errors.push(`${label}: has ${r.__extraCells} extra unquoted/misparsed cell(s).`);
    if (!r['Website Name']) errors.push(`${label}: missing Website Name.`);
    if (!r['Website URL']) errors.push(`${label}: missing Website URL.`);
    else if (!/^https?:\/\//i.test(r['Website URL'])) warnings.push(`${label}: Website URL is not http(s): ${r['Website URL']}`);
    if (!r['Publication Status']) errors.push(`${label}: missing Publication Status.`);
    else if (!ALLOWED_STATUSES.includes(r['Publication Status'])) errors.push(`${label}: invalid Publication Status "${r['Publication Status']}". Allowed: ${ALLOWED_STATUSES.join(', ')}.`);
    if (!r['Verification Status']) warnings.push(`${label}: Verification Status is blank.`);
    const live = r['Live Backlink URL'];
    if (live && !/^https?:\/\//i.test(live)) errors.push(`${label}: Live Backlink URL is not http(s): ${live}`);
    if (['Submitted', 'Published', 'Verified'].includes(r['Publication Status']) && !live) {
      warnings.push(`${label}: status is ${r['Publication Status']} but Live Backlink URL is blank.`);
    }
    if (r['Publication Status'] === 'Verified' && !live) {
      errors.push(`${label}: status Verified requires a Live Backlink URL.`);
    }
    if (live && ['Research Pending', 'Draft Ready', 'Approval Required', 'Rejected'].includes(r['Publication Status'])) {
      warnings.push(`${label}: has a Live Backlink URL while status is ${r['Publication Status']} — confirm status is current.`);
    }
    const da = r['Domain Authority (only if reliably available)'];
    if (da && !/^\d+(\.\d+)?$/.test(da)) warnings.push(`${label}: Domain Authority should be blank or a verified numeric value; got "${da}".`);
  }
  return { errors, warnings };
}

async function fetchLive(url) {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/json;q=0.8,*/*;q=0.5' },
    });
    const html = await res.text();
    let title = '';
    const tm = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    if (tm) {
      title = tm[1].replace(/\s+/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').trim().slice(0, 140);
    }
    const s = res.status;
    let classification;
    if (s >= 200 && s < 300) classification = 'reachable';
    else if ([401, 403, 429, 999].includes(s)) classification = 'manual verification required (anti-bot/access block)';
    else classification = 'broken or error';
    return {
      requestedUrl: url,
      status: s,
      finalUrl: res.url,
      reachable: classification === 'reachable',
      classification,
      title,
      containsPortfolioDomain: /naina-jangra\.vercel\.app/i.test(html),
      length: html.length,
      ms: Date.now() - started,
      error: null,
    };
  } catch (err) {
    return {
      requestedUrl: url,
      status: 0,
      finalUrl: url,
      reachable: false,
      classification: 'request failed / network error',
      title: '',
      containsPortfolioDomain: false,
      length: 0,
      ms: Date.now() - started,
      error: err.message,
    };
  }
}

function table(headers, rows) {
  const esc = v => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  const out = ['| ' + headers.map(esc).join(' | ') + ' |', '| ' + headers.map(() => '---').join(' | ') + ' |'];
  for (const row of rows) out.push('| ' + row.map(esc).join(' | ') + ' |');
  return out.join('\n');
}

function loadJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function buildReport({ records, validation, audit, check }) {
  const day = new Date().toISOString().slice(0, 10);
  const counts = Object.fromEntries(ALLOWED_STATUSES.map(s => [s, 0]));
  for (const r of records) if (counts[r['Publication Status']] !== undefined) counts[r['Publication Status']]++;
  const lines = [];
  lines.push(`# Weekly SEO & Backlink Report — ${day}`);
  lines.push('');
  lines.push('**Generated by:** `review/offpage/tools/backlink-tracker.js` (read-only checks/report).  ');
  lines.push('**Important:** This report does not submit, publish, edit profiles, send email or modify the tracking CSV. Statuses are human-maintained.');
  lines.push('');
  lines.push('## 1. Live portfolio audit snapshot');
  lines.push('');
  if (audit && audit.summary) {
    lines.push(`- Audited at: ${audit.auditedAt || 'unknown'}`);
    lines.push(`- Base URL: ${audit.base || 'unknown'}`);
    lines.push(`- Pages checked: **${audit.summary.pagesChecked}**`);
    lines.push(`- Checks passed / failed: **${audit.summary.checksPassed} passed, ${audit.summary.checksFailed} failed**`);
    lines.push(`- Internal links/assets checked / broken: **${audit.summary.internalUrlsChecked} / ${audit.summary.brokenInternalUrls}**`);
    lines.push(`- Sitemap URLs: **${audit.summary.sitemapUrlCount}**`);
    if (audit.summary.checksFailed > 0) {
      lines.push('');
      lines.push('**Failures:**');
      for (const f of (audit.failures || [])) lines.push(`- ${f.name}${f.detail ? ` — ${f.detail}` : ''}`);
    }
  } else {
    lines.push('- No live audit JSON found yet. Run `node review/offpage/tools/live-site-audit.js`.');
  }
  lines.push('');
  lines.push('## 2. Backlink tracking overview');
  lines.push('');
  lines.push(`- CSV file: \`review/offpage/backlink-tracking.csv\`  `);
  lines.push(`- Total rows: **${records.length}**`);
  lines.push('');
  lines.push(table(['Publication Status', 'Rows'], ALLOWED_STATUSES.map(s => [s, counts[s]])));
  lines.push('');
  lines.push('## 3. Validation');
  lines.push('');
  lines.push(`- Errors: **${validation.errors.length}**  `);
  lines.push(`- Warnings: **${validation.warnings.length}**`);
  if (validation.errors.length) {
    lines.push('');
    lines.push('### Errors (fix before relying on tracker)');
    validation.errors.forEach(e => lines.push(`- ${e}`));
  }
  if (validation.warnings.length) {
    lines.push('');
    lines.push('### Warnings');
    validation.warnings.slice(0, 20).forEach(w => lines.push(`- ${w}`));
    if (validation.warnings.length > 20) lines.push(`- … ${validation.warnings.length - 20} more warning(s); run \`--validate\` to see all.`);
  }
  lines.push('');
  lines.push('## 4. Live backlink checks');
  lines.push('');
  if (check && check.results) {
    lines.push(`Checked at: ${check.checkedAt}. Only URLs that are present in the CSV \`Live Backlink URL\` column are checked.`);
    lines.push('');
    const rows = check.results.map(x => [
      x.websiteName || '—',
      x.requestedUrl,
      x.status || 'ERR',
      x.classification,
      x.containsPortfolioDomain ? 'yes' : 'not observed',
    ]);
    if (rows.length) lines.push(table(['Website', 'Live URL', 'HTTP', 'Result', 'Portfolio domain observed in HTML'], rows));
    else lines.push('No Live Backlink URLs populated yet.');
    if (check.note) {
      lines.push('');
      lines.push(`> ${check.note}`);
    }
  } else {
    lines.push('No live link check JSON found. Run with `--check` to populate; network-dependent checks are optional and read-only.');
  }
  lines.push('');
  lines.push('## 5. Next actions (human review)');
  lines.push('');
  const byStatus = s => records.filter(r => r['Publication Status'] === s);
  for (const status of ['Approval Required', 'Draft Ready', 'Submitted', 'Published', 'Verified', 'Research Pending']) {
    const rows = byStatus(status);
    if (!rows.length) continue;
    lines.push(`### ${status} (${rows.length})`);
    for (const r of rows) {
      const live = r['Live Backlink URL'] ? ` — ${r['Live Backlink URL']}` : '';
      lines.push(`- **${r['Website Name']}**${live} — ${r['Verification Status'] || 'verification status missing'}`);
    }
    lines.push('');
  }
  const stale = records.filter(r => /stale|needs correction/i.test(`${r['Verification Status']} ${r['Notes']}`));
  if (stale.length) {
    lines.push('### Stale/incorrect links to correct after approval');
    for (const r of stale) lines.push(`- **${r['Website Name']}**: ${r['Notes']}`);
    lines.push('');
  }
  lines.push('## 6. Reminder');
  lines.push('');
  lines.push('- Live link checks can be blocked (e.g. LinkedIn 999) or may not show profile-field links in HTML. Manual logged-in verification is required before calling those links verified.');
  lines.push('- A reachable profile/page is not the same as a confirmed backlink. Mark **Verified** only after checking the live page and actually seeing the link to the target URL.');
  lines.push('- No paid links, fake engagement, mass submissions or automated posting. Explicit approval is required before any outbound action.');
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help') || args.has('-h')) {
    console.log('Usage: node review/offpage/tools/backlink-tracker.js [--validate] [--check] [--report]');
    return;
  }
  if (!fs.existsSync(CSV_PATH)) {
    console.error('Tracker CSV not found: ' + CSV_PATH);
    process.exitCode = 1;
    return;
  }
  const { headers, records } = parseCsv(fs.readFileSync(CSV_PATH, 'utf8'));
  const validation = validateTracker(headers, records);
  console.log(`Tracker rows: ${records.length}; validation errors: ${validation.errors.length}; warnings: ${validation.warnings.length}`);
  for (const e of validation.errors) console.log('ERROR: ' + e);
  for (const w of validation.warnings) console.log('WARN: ' + w);
  if (validation.errors.length) process.exitCode = 1;

  let check = null;
  if (args.has('--check')) {
    const uniqueUrls = [...new Set(records.map(r => r['Live Backlink URL']).filter(u => /^https?:\/\//i.test(u)))];
    const results = [];
    for (const url of uniqueUrls) {
      const row = records.find(r => r['Live Backlink URL'] === url);
      const res = await fetchLive(url);
      results.push({ websiteName: row ? row['Website Name'] : '', ...res });
      console.log(`CHECK ${res.status || 'ERR'} (${res.classification}) ${url}`);
    }
    check = {
      checkedAt: new Date().toISOString(),
      note: 'HTTP 401/403/429/999 means automated access is blocked; it is not proof of a broken link. A 2xx profile page does not by itself prove the target link is present or followed. Verify profile-field links manually while logged in.',
      results,
      summary: {
        urlsChecked: results.length,
        reachable: results.filter(x => x.reachable).length,
        blockedManual: results.filter(x => /manual verification/i.test(x.classification)).length,
        brokenOrError: results.filter(x => !x.reachable && !/manual verification/i.test(x.classification)).length,
      },
    };
    fs.mkdirSync(path.dirname(CHECK_OUT), { recursive: true });
    fs.writeFileSync(CHECK_OUT, JSON.stringify(check, null, 2) + '\n');
    console.log('Saved: ' + CHECK_OUT);
  } else {
    check = loadJson(CHECK_OUT);
  }

  if (args.has('--report')) {
    const audit = loadJson(AUDIT_PATH);
    const report = buildReport({ records, validation, audit, check });
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
    const day = new Date().toISOString().slice(0, 10);
    const reportPath = path.join(REPORTS_DIR, `weekly-seo-report-${day}.md`);
    fs.writeFileSync(reportPath, report + '\n');
    console.log('Saved: ' + reportPath);
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
