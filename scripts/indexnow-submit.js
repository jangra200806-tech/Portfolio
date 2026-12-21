#!/usr/bin/env node
/**
 * IndexNow submitter for the official portfolio domain.
 *
 * Reads URLs from the production sitemap and submits them to IndexNow.
 * The public key file must be deployed at:
 *   https://naina-jangra.vercel.app/<INDEXNOW_KEY>.txt
 *
 * Usage:
 *   node scripts/indexnow-submit.js --dry-run
 *   node scripts/indexnow-submit.js
 *   node scripts/indexnow-submit.js --dry-run --url https://naina-jangra.vercel.app/
 *
 * Environment:
 *   INDEXNOW_KEY=<your key>
 *
 * The script also loads INDEXNOW_KEY from .env.local (or .env) when present.
 * An already-set process environment variable takes precedence.
 */
const fs = require('fs');
const path = require('path');

const BASE = 'https://naina-jangra.vercel.app';
const HOST = 'naina-jangra.vercel.app';
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS_PER_REQUEST = 10000;

function loadEnvFile(filename) {
  if (!fs.existsSync(filename)) return;
  let text;
  try {
    text = fs.readFileSync(filename, 'utf8');
  } catch (err) {
    return;
  }
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    const key = match[1];
    let value = match[2].trim();
    const quoted = (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"));
    if (quoted) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? (process.argv[i + 1] || '') : '';
}

function normalizeUrl(raw) {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.hostname !== HOST) return null;
    return parsed.href;
  } catch (err) {
    return null;
  }
}

async function getKeyFile(key) {
  const keyLocation = `${BASE}/${encodeURIComponent(key)}.txt`;
  const res = await fetch(keyLocation, { redirect: 'follow' });
  const body = (await res.text()).trim();
  if (!res.ok || body !== key) {
    throw new Error(
      `IndexNow key file is not live at ${keyLocation} (status ${res.status}). ` +
      'Deploy the project and verify the file contains exactly the same key.'
    );
  }
  return keyLocation;
}

async function getSitemapUrls() {
  const res = await fetch(`${BASE}/sitemap.xml`, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Sitemap request failed with status ${res.status}.`);
  const xml = await res.text();
  const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)]
    .map(match => normalizeUrl(match[1].replace(/&amp;/g, '&')))
    .filter(Boolean);
  return [...new Set(urls)];
}

async function sendBatch(payload) {
  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const body = (await res.text()).trim();
  if (!res.ok) {
    throw new Error(`IndexNow request failed: ${res.status} ${res.statusText}${body ? ` — ${body.slice(0, 300)}` : ''}`);
  }
  return `${res.status} ${res.statusText}`;
}

async function main() {
  loadEnvFile(path.join(__dirname, '..', '.env.local'));
  loadEnvFile(path.join(__dirname, '..', '.env'));

  const key = String(process.env.INDEXNOW_KEY || '').trim();
  const dryRun = process.argv.includes('--dry-run');
  const single = argValue('--url');

  if (!key) {
    console.error('INDEXNOW_KEY is not set. Set it in the environment or .env.local with the generated key.');
    process.exit(2);
  }
  if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
    console.error('INDEXNOW_KEY must be 8-128 alphanumeric characters (hyphen allowed).');
    process.exit(2);
  }

  let urls;
  if (single) {
    const url = normalizeUrl(single);
    if (!url) {
      console.error('--url must be an https URL on https://naina-jangra.vercel.app.');
      process.exit(2);
    }
    urls = [url];
  } else {
    urls = await getSitemapUrls();
  }

  if (!urls.length) throw new Error('No production URLs found to submit.');

  const keyLocation = dryRun
    ? `${BASE}/${encodeURIComponent(key)}.txt`
    : await getKeyFile(key);

  if (dryRun) {
    console.log(JSON.stringify({ host: HOST, key, keyLocation, urlList: urls }, null, 2));
    return;
  }

  let submitted = 0;
  for (let i = 0; i < urls.length; i += MAX_URLS_PER_REQUEST) {
    const batch = urls.slice(i, i + MAX_URLS_PER_REQUEST);
    const result = await sendBatch({ host: HOST, key, keyLocation, urlList: batch });
    submitted += batch.length;
    console.log(`IndexNow response: ${result} (${batch.length} URLs)`);
  }
  console.log(`Submitted ${submitted} URL(s) from ${BASE}/sitemap.xml`);
}

main().catch(err => {
  console.error(err.message || String(err));
  process.exit(1);
});
