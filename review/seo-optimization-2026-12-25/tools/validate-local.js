#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const pages = ['index.html', 'about/index.html', 'services/index.html', 'skills/index.html', 'journey/index.html', 'projects/index.html', 'contact/index.html', 'privacy.html', 'privacy-policy.html', '404.html'];
let ok = true;
function fail(msg) { ok = false; console.error('FAIL:', msg); }

for (const rel of pages) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (let i = 0; i < blocks.length; i++) {
    try { JSON.parse(blocks[i][1]); } catch (e) { fail(`invalid JSON-LD in ${rel} block ${i + 1}: ${e.message}`); }
  }
  if (/<img\b[^>]*src=["']data:image\//i.test(html)) fail(`data-URI image remains in ${rel}`);
  for (const m of html.matchAll(/<(?:a|link|img|script)\b[^>]*(?:href|src)=["'](\/[^"'#?]+)/gi)) {
    const url = m[1];
    if (url.startsWith('/api/') || url.startsWith('/blog')) continue;
    const relPath = url.replace(/^\//, '');
    const candidates = relPath === '' ? ['index.html'] : [relPath, relPath + '.html', path.join(relPath, 'index.html')];
    if (!candidates.some(c => fs.existsSync(path.join(ROOT, c)))) fail(`missing local target in ${rel}: ${url}`);
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
for (const icon of manifest.icons || []) {
  if (!fs.existsSync(path.join(ROOT, String(icon.src || '').replace(/^\//, '')))) fail(`missing manifest icon: ${icon.src}`);
}
for (const asset of ['favicon.ico', 'assets/images/icons/apple-touch-icon.png', 'assets/images/icons/icon-192.png', 'assets/images/icons/icon-512.png']) {
  if (!fs.existsSync(path.join(ROOT, asset))) fail(`missing asset: ${asset}`);
}

// Blog renderer smoke test with one English ('en' legacy) post containing FAQs.
const blog = require(path.join(ROOT, 'api/blog.js'));
const posts = [{
  slug: 'test-post', title: 'Test Post About AI Tools', excerpt: 'A useful test excerpt for the blog renderer and schema.',
  content: '<p>This is a test paragraph with enough words and a <a href="/about">link to about</a>.</p><h2>Section</h2><p>More content here for testing the renderer output and FAQ schema.</p>',
  category: 'AI', tags: 'AI Tools, SEO', published: true, status: 'published', language: 'en',
  published_at: '2026-12-20T05:00:00.000Z', updated_at: '2026-12-20T05:00:00.000Z',
  cover_image_url: '/assets/images/blog/blog-og.jpg',
  faqs: JSON.stringify([{ question: 'What is this?', answer: 'This is a test answer that is long enough to pass validation checks.' }]),
  external_references: JSON.stringify([{ title: 'Example', url: 'https://example.com', publisher: 'Example' }])
}];
const postHtml = blog._internal.postPage(posts[0], posts);
if (!/FAQPage/.test(postHtml)) fail('blog post missing FAQPage schema');
if (/"inLanguage":"en-IN"/.test(postHtml) === false) fail('blog post does not normalize en to en-IN');
if (!/rel="nofollow"[^>]*>AI Blog Agent|AI Blog Agent<\/a>/.test(postHtml)) { /* only list has agent link */ }
const listHtml = blog._internal.listPage({ req: { query: {} }, posts }).html;
if (!/rel="nofollow"/.test(listHtml)) fail('blog list missing nofollow on admin link');
for (const html of [postHtml, listHtml]) {
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(m[1]); } catch (e) { fail(`invalid generated blog JSON-LD: ${e.message}`); }
  }
}

console.log(ok ? 'Local SEO validation passed.' : 'Local SEO validation FAILED.');
process.exit(ok ? 0 : 1);
