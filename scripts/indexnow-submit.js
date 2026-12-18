#!/usr/bin/env node
/**
 * Optional IndexNow submitter for the official portfolio domain.
 * Requires INDEXNOW_KEY and a hosted key file at https://naina-jangra.vercel.app/<key>.txt
 * Usage: node scripts/indexnow-submit.js [--dry-run] [--url https://...]
 */
const BASE = 'https://naina-jangra.vercel.app';
const HOST = 'naina-jangra.vercel.app';

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : '';
}

async function main() {
  const key = String(process.env.INDEXNOW_KEY || '').trim();
  const dryRun = process.argv.includes('--dry-run');
  const single = argValue('--url');
  if (!key) {
    console.error('INDEXNOW_KEY is not set. Generate a key in Bing Webmaster Tools and host it at /<key>.txt first.');
    process.exit(2);
  }
  if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
    console.error('INDEXNOW_KEY must be 8-128 alphanumeric characters (hyphen allowed).');
    process.exit(2);
  }
  const keyLocation = `${BASE}/${key}.txt`;
  if (!dryRun) {
    const keyRes = await fetch(keyLocation, { redirect: 'follow' });
    const keyBody = (await keyRes.text()).trim();
    if (!keyRes.ok || keyBody !== key) {
      console.error(`IndexNow key file is not live at ${keyLocation} (status ${keyRes.status}).`);
      process.exit(1);
    }
  }
  let urls = [];
  if (single) {
    urls = [single];
  } else {
    const res = await fetch(`${BASE}/sitemap.xml`, { redirect: 'follow' });
    if (!res.ok) throw new Error(`Sitemap request failed with ${res.status}`);
    const xml = await res.text();
    urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m => m[1].replace(/&amp;/g, '&'));
  }
  urls = [...new Set(urls)].filter(u => u.startsWith(`${BASE}/`));
  if (!urls.length) throw new Error('No production URLs found to submit.');
  const payload = { host: HOST, key, keyLocation, urlList: urls };
  if (dryRun) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  });
  console.log(`IndexNow response: ${res.status} ${res.statusText} (${urls.length} URLs)`);
  if (!res.ok) process.exit(1);
}

main().catch(err => { console.error(err.message); process.exit(1); });
