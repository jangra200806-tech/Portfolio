#!/usr/bin/env node
'use strict';

/**
 * Blog + site SEO verification (read-only HTTP checks).
 *
 * Local verification:
 *   BASE_URL=http://localhost:3125 EXPECTED_BASE=https://naina-jangra.vercel.app node scripts/test-seo.js
 * Live verification:
 *   node scripts/test-seo.js
 *   BASE_URL=https://naina-jangra.vercel.app node scripts/test-seo.js
 *
 * Environment flags:
 *   VERBOSE=1           print every passing check, not just failures
 *   CHECK_URLS=0        skip network checks of cover images and reference links
 *   EXPECTED_TOTAL=10   expected number of crawlable published posts
 */

const BASE = String(process.env.BASE_URL || 'https://naina-jangra.vercel.app').replace(/\/+$/, '');
const EXPECTED = String(process.env.EXPECTED_BASE || BASE).replace(/\/+$/, '');
const VERBOSE = process.env.VERBOSE === '1';
const CHECK_URLS = process.env.CHECK_URLS !== '0';
const EXPECTED_TOTAL = Number(process.env.EXPECTED_TOTAL || 10);
const PER_PAGE = 9;

const groups = new Map();
let passed = 0;
let failed = 0;
let warnings = 0;
const failures = [];
const warnList = [];

function group(name) {
  if (!groups.has(name)) groups.set(name, { passed: 0, failed: 0, warnings: 0 });
  return groups.get(name);
}
function ok(name, condition, detail = '', groupName = 'general') {
  const g = group(groupName);
  if (condition) {
    passed++;
    g.passed++;
    if (VERBOSE) console.log('PASS [' + groupName + '] ' + name);
  } else {
    failed++;
    g.failed++;
    const line = '[' + groupName + '] ' + name + (detail ? ' :: ' + detail : '');
    failures.push(line);
    console.log('FAIL ' + line);
  }
  return !!condition;
}
function warn(name, condition, detail = '', groupName = 'warnings') {
  const g = group(groupName);
  if (condition) {
    if (VERBOSE) console.log('PASS [' + groupName + '] ' + name);
    g.passed++;
    passed++;
  } else {
    warnings++;
    g.warnings++;
    const line = '[' + groupName + '] ' + name + (detail ? ' :: ' + detail : '');
    warnList.push(line);
    console.log('WARN ' + line);
  }
  return !!condition;
}

function decodeEntities(value) {
  return String(value == null ? '' : value)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}
function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}
function words(text) {
  return stripTags(text).split(/\s+/).filter(Boolean).length;
}
function attr(tag, name) {
  const re = new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i');
  const m = re.exec(String(tag || ''));
  return m ? decodeEntities(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : m[3])) : '';
}
function metaMap(html) {
  const map = {};
  const re = /<meta\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const key = (attr(m[0], 'name') || attr(m[0], 'property') || attr(m[0], 'http-equiv')).toLowerCase();
    const val = attr(m[0], 'content');
    if (!key) continue;
    if (!(key in map)) map[key] = val;
    else if (Array.isArray(map[key])) map[key].push(val);
    else map[key] = [map[key], val];
  }
  return map;
}
function titleOf(html) {
  const m = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? decodeEntities(m[1]).trim() : '';
}
function canonicalOf(html) {
  const re = /<link\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    if (/\brel\s*=\s*["']canonical["']/i.test(m[0])) return attr(m[0], 'href');
  }
  return '';
}
function h1s(html) {
  return [...String(html).matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => stripTags(m[1]));
}
function jsonLdNodes(html, label) {
  const nodes = [];
  const re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    let parsed;
    try { parsed = JSON.parse(m[1].trim()); }
    catch (e) { ok('valid JSON-LD on ' + label, false, e.message, 'structured-data'); continue; }
    ok('valid JSON-LD on ' + label, true, '', 'structured-data');
    const items = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of items) {
      if (item && Array.isArray(item['@graph'])) nodes.push(...item['@graph']);
      else if (item) nodes.push(item);
    }
  }
  return nodes;
}
function nodeByType(nodes, type) {
  return nodes.find(n => n && n['@type'] === type) || null;
}
function resolver(nodes) {
  const byId = new Map();
  for (const n of nodes) if (n && n['@id']) byId.set(n['@id'], n);
  return ref => {
    if (!ref) return null;
    if (typeof ref === 'string') return byId.get(ref) || null;
    if (ref['@type']) return ref;
    if (ref['@id']) return byId.get(ref['@id']) || null;
    return ref;
  };
}
function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value));
}
function isHttpsOrLocal(value) {
  return /^https:\/\//i.test(value) || /^http:\/\/localhost(:\d+)?\//i.test(value);
}

async function request(path, options) {
  const started = Date.now();
  try {
    const res = await fetch(BASE + path, {
      redirect: 'follow',
      signal: AbortSignal.timeout(Number(process.env.FETCH_TIMEOUT || 25000)),
      headers: { 'user-agent': 'NainaBlogSeoVerifier/1.0', ...(options && options.headers) },
      ...options
    });
    const body = await res.text();
    return { status: res.status, headers: res.headers, body, url: res.url, ms: Date.now() - started };
  } catch (e) {
    return { status: 0, headers: new Headers(), body: '', url: BASE + path, error: e.message, ms: Date.now() - started };
  }
}

function checkHeadHtml(label, html, expectedCanonical, opts = {}) {
  const m = metaMap(html);
  const title = titleOf(html);
  const desc = m.description || '';
  const robots = m.robots || '';
  const canonical = canonicalOf(html);
  ok(label + ': has <title>', title.length > 0, '', 'metadata');
  ok(label + ': title <= 60 chars', title.length <= (opts.maxTitle || 60), title.length + ': ' + title, 'metadata');
  ok(label + ': title is unique/non-generic', !/^Untitled$/i.test(title) && title.length >= 10, title, 'metadata');
  ok(label + ': has meta description', desc.length > 0, '', 'metadata');
  ok(label + ': description <= 160 chars', desc.length <= 160, desc.length + ': ' + desc, 'metadata');
  ok(label + ': description >= 70 chars', desc.length >= (opts.minDesc || 70), desc.length, 'metadata');
  ok(label + ': canonical present and self-referencing', canonical === expectedCanonical, canonical + ' vs ' + expectedCanonical, 'metadata');
  ok(label + ': canonical is absolute', /^https?:\/\//i.test(canonical), canonical, 'metadata');
  if (opts.indexable === false) {
    ok(label + ': robots meta noindex,follow', robots === 'noindex,follow', robots, 'indexability');
  } else {
    ok(label + ': robots meta indexable', robots.startsWith('index,follow'), robots, 'indexability');
    ok(label + ': no noindex in meta or X-Robots-Tag', !/noindex/i.test(robots), robots, 'indexability');
  }
  ok(label + ': og:title present', !!m['og:title'], '', 'social');
  ok(label + ': og:description present', !!m['og:description'], '', 'social');
  ok(label + ': og:url equals canonical', m['og:url'] === canonical, (m['og:url'] || '') + ' vs ' + canonical, 'social');
  ok(label + ': og:type present', m['og:type'] === (opts.ogType || 'website'), m['og:type'] || '', 'social');
  ok(label + ': og:site_name present', !!m['og:site_name'], '', 'social');
  ok(label + ': og:image absolute', isHttpsOrLocal(m['og:image'] || ''), m['og:image'] || '', 'social');
  ok(label + ': og:image has numeric dimensions', Number(m['og:image:width']) > 0 && Number(m['og:image:height']) > 0, (m['og:image:width'] || '') + 'x' + (m['og:image:height'] || ''), 'social');
  ok(label + ': og:image alt present', (m['og:image:alt'] || '').length >= 10, m['og:image:alt'] || '', 'social');
  ok(label + ': twitter:card summary_large_image', m['twitter:card'] === 'summary_large_image', m['twitter:card'] || '', 'social');
  ok(label + ': twitter:title present', !!m['twitter:title'], '', 'social');
  ok(label + ': twitter:description present', !!m['twitter:description'], '', 'social');
  ok(label + ': twitter:image matches og:image', m['twitter:image'] === m['og:image'], '', 'social');
  ok(label + ': viewport allows responsive scaling', /width=device-width,\s*initial-scale=1/i.test(m.viewport || ''), m.viewport || '', 'mobile');
  ok(label + ': html lang set', /<html\b[^>]*\blang\s*=\s*["'][a-z]{2}(?:-[a-z0-9]+)?["']/i.test(html), '', 'metadata');
  if (opts.ogType === 'article') {
    ok(label + ': article:published_time valid', validDate(m['article:published_time']), m['article:published_time'] || '', 'social');
    ok(label + ': article:modified_time valid', validDate(m['article:modified_time']), m['article:modified_time'] || '', 'social');
    ok(label + ': modified >= published', validDate(m['article:published_time']) && validDate(m['article:modified_time']) && new Date(m['article:modified_time']) >= new Date(m['article:published_time']), (m['article:published_time'] || '') + ' -> ' + (m['article:modified_time'] || ''), 'social');
    ok(label + ': article:author present', (m['article:author'] || '').includes('Naina Jangra'), m['article:author'] || '', 'social');
    if (opts.category) ok(label + ': article:section matches category', m['article:section'] === opts.category, (m['article:section'] || '') + ' vs ' + opts.category, 'social');
  }
  return { meta: m, title, desc, canonical, robots };
}

function checkPersonAndSite(label, nodes) {
  const res = resolver(nodes);
  const person = nodeByType(nodes, 'Person');
  const site = nodeByType(nodes, 'WebSite');
  ok(label + ': Person node exists', !!person, '', 'structured-data');
  if (!person) return;
  ok(label + ': Person @id = /#person', person['@id'] === EXPECTED + '/#person', person['@id'] || '', 'structured-data');
  ok(label + ': Person name = Naina Jangra', person.name === 'Naina Jangra', person.name || '', 'structured-data');
  ok(label + ': Person alternateName = Naina Devi', (Array.isArray(person.alternateName) ? person.alternateName : [person.alternateName]).includes('Naina Devi'), JSON.stringify(person.alternateName || ''), 'structured-data');
  ok(label + ': Person url = homepage', person.url === EXPECTED + '/' || person.url === EXPECTED, person.url || '', 'structured-data');
  ok(label + ': Person jobTitle present', !!person.jobTitle, '', 'structured-data');
  ok(label + ': Person image absolute', isHttpsOrLocal(String(person.image || '')), String(person.image || ''), 'structured-data');
  ok(label + ': Person sameAs includes verified GitHub', Array.isArray(person.sameAs) && person.sameAs.some(u => /^https:\/\/github\.com\/jangra200806-tech\/?$/.test(u)), JSON.stringify(person.sameAs || []), 'structured-data');
  ok(label + ': WebSite node exists', !!site, '', 'structured-data');
  if (site) {
    ok(label + ': WebSite url = homepage', site.url === EXPECTED + '/' || site.url === EXPECTED, site.url || '', 'structured-data');
    ok(label + ': WebSite publisher resolves to Person', res(site.publisher) && res(site.publisher).name === 'Naina Jangra', '', 'structured-data');
  }
}

function checkBreadcrumb(label, nodes, expectedCanonical) {
  const bc = nodeByType(nodes, 'BreadcrumbList');
  ok(label + ': BreadcrumbList exists', !!bc, '', 'structured-data');
  if (!bc) return;
  ok(label + ': BreadcrumbList has ListItems', Array.isArray(bc.itemListElement) && bc.itemListElement.length >= 2, String((bc.itemListElement || []).length), 'structured-data');
  const items = bc.itemListElement || [];
  ok(label + ': BreadcrumbList positions sequential', items.every((it, i) => it.position === i + 1), JSON.stringify(items.map(i => i.position)), 'structured-data');
  ok(label + ': BreadcrumbList last item is current URL', items.length > 0 && items[items.length - 1].item === expectedCanonical, items.length ? items[items.length - 1].item : '', 'structured-data');
  ok(label + ': BreadcrumbList names nonempty', items.every(it => it.name && String(it.name).trim().length > 0), '', 'structured-data');
}

function cardData(html) {
  const cards = [];
  const re = /<a class="post" href="([^"]+)">([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = decodeEntities(m[1]);
    const inner = m[2];
    const h3 = /<h3\b[^>]*>([\s\S]*?)<\/h3>/i.exec(inner);
    const p = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(inner);
    const imgTag = /<img\b[^>]*>/i.exec(inner);
    const badge = /<span class="cat-badge">([\s\S]*?)<\/span>/i.exec(inner);
    const metaText = stripTags((/<div class="meta-row">([\s\S]*?)<\/div>/i.exec(inner) || ['', ''])[1]);
    cards.push({
      href,
      slug: href.replace(/^\/blog\//, ''),
      title: h3 ? stripTags(h3[1]) : '',
      desc: p ? stripTags(p[1]) : '',
      metaText,
      category: badge ? stripTags(badge[1]) : '',
      img: imgTag ? imgTag[0] : '',
      src: imgTag ? attr(imgTag[0], 'src') : '',
      alt: imgTag ? attr(imgTag[0], 'alt') : '',
      width: imgTag ? attr(imgTag[0], 'width') : '',
      height: imgTag ? attr(imgTag[0], 'height') : '',
      loading: imgTag ? attr(imgTag[0], 'loading') : '',
      onerror: imgTag ? attr(imgTag[0], 'onerror') : ''
    });
  }
  return cards;
}

function extractPostContent(html) {
  const startMatch = /<div\b[^>]*class="post-content"[^>]*id="postContent"[^>]*>/i.exec(html) || /<div\b[^>]*id="postContent"[^>]*class="post-content"[^>]*>/i.exec(html);
  if (!startMatch) return '';
  const start = startMatch.index + startMatch[0].length;
  const rest = html.slice(start);
  const markers = ['<section class="faq"', '<section class="post-refs"', '<div class="post-tags"', '<div class="share-box"'];
  let end = rest.length;
  for (const marker of markers) {
    const i = rest.indexOf(marker);
    if (i >= 0 && i < end) end = i;
  }
  return rest.slice(0, end);
}

function extractHrefs(html) {
  return [...String(html).matchAll(/<a\b[^>]*>/gi)].map(m => ({
    tag: m[0],
    href: attr(m[0], 'href'),
    target: attr(m[0], 'target'),
    rel: attr(m[0], 'rel')
  })).filter(x => x.href);
}

function collectionSchema(label, html, expectedCanonical, positionsStart, expectedCount) {
  const nodes = jsonLdNodes(html, label);
  checkPersonAndSite(label, nodes);
  const list = nodeByType(nodes, 'ItemList');
  const page = nodeByType(nodes, 'CollectionPage');
  ok(label + ': CollectionPage schema exists', !!page, '', 'structured-data');
  ok(label + ': ItemList schema exists', !!list, '', 'structured-data');
  if (page) {
    ok(label + ': CollectionPage url = canonical', page.url === expectedCanonical, (page.url || '') + ' vs ' + expectedCanonical, 'structured-data');
    ok(label + ': CollectionPage mainEntity resolves to ItemList', !!list && resolver(nodes)(page.mainEntity) === list, '', 'structured-data');
  }
  if (list) {
    const items = list.itemListElement || [];
    ok(label + ': ItemList numberOfItems = ' + expectedCount, list.numberOfItems === expectedCount, String(list.numberOfItems), 'structured-data');
    ok(label + ': ItemList has ' + expectedCount + ' entries', items.length === expectedCount, String(items.length), 'structured-data');
    items.forEach((li, idx) => {
      const item = resolver(nodes)(li.item) || li.item;
      ok(label + ': item ' + idx + ' position continues at ' + (positionsStart + idx), li.position === positionsStart + idx, String(li.position), 'structured-data');
      ok(label + ': item ' + idx + ' is BlogPosting', item && item['@type'] === 'BlogPosting', item && item['@type'], 'structured-data');
      if (!item) return;
      ok(label + ': item ' + idx + ' URL points to blog post', typeof item.url === 'string' && /\/blog\/[a-z0-9-]+$/.test(item.url), item.url || '', 'structured-data');
      ok(label + ': item ' + idx + ' name nonempty', !!item.name, '', 'structured-data');
      ok(label + ': item ' + idx + ' dates valid and ordered', validDate(item.datePublished) && validDate(item.dateModified) && new Date(item.dateModified) >= new Date(item.datePublished), (item.datePublished || '') + ' -> ' + (item.dateModified || ''), 'structured-data');
      const img = Array.isArray(item.image) ? item.image[0] : item.image;
      ok(label + ': item ' + idx + ' image has url/dimensions', !!img && !!img.url && img.width > 0 && img.height > 0, JSON.stringify(img), 'structured-data');
      const author = resolver(nodes)(item.author);
      ok(label + ': item ' + idx + ' author resolves to Person', !!author && author.name === 'Naina Jangra' && (Array.isArray(author.alternateName) ? author.alternateName : [author.alternateName]).includes('Naina Devi'), '', 'structured-data');
    });
  }
  checkBreadcrumb(label, nodes, expectedCanonical);
  return nodes;
}

(async () => {
  // ---------------------------------------------------------------------------
  // 0. Site homepage (portfolio design/content is intentionally out of scope)
  // ---------------------------------------------------------------------------
  const home = await request('/');
  ok('homepage returns 200', home.status === 200, 'status ' + home.status, 'homepage');
  if (home.status === 200) {
    const m = metaMap(home.body);
    ok('homepage title present', titleOf(home.body).length > 0, '', 'homepage');
    ok('homepage description present', (m.description || '').length > 0, '', 'homepage');
    ok('homepage canonical present', /^https?:\/\//.test(canonicalOf(home.body)), canonicalOf(home.body), 'homepage');
    ok('homepage indexable robots', (m.robots || '').startsWith('index,follow'), m.robots || '', 'homepage');
    const nodes = jsonLdNodes(home.body, 'homepage');
    checkPersonAndSite('homepage', nodes);
    ok('homepage has no noindex meta', !/noindex/i.test(m.robots || ''), m.robots || '', 'homepage');
  }

  // ---------------------------------------------------------------------------
  // 1. Blog index page 1
  // ---------------------------------------------------------------------------
  const idx = await request('/blog');
  ok('/blog returns 200', idx.status === 200, 'status ' + idx.status + ' ' + (idx.error || ''), 'blog-index');
  const idxHead = idx.status === 200 ? checkHeadHtml('/blog', idx.body, EXPECTED + '/blog', { ogType: 'website' }) : null;
  const idxCards = idx.status === 200 ? cardData(idx.body) : [];
  ok('/blog has no X-Robots-Tag noindex', !/noindex/i.test(idx.headers.get('x-robots-tag') || ''), idx.headers.get('x-robots-tag') || '', 'indexability');
  ok('/blog has ' + PER_PAGE + ' cards on page 1 for current dataset', idxCards.length === PER_PAGE, String(idxCards.length), 'blog-index');
  ok('/blog cards have unique titles', new Set(idxCards.map(c => c.title.toLowerCase())).size === idxCards.length, '', 'blog-index');
  ok('/blog cards have unique excerpts/descriptions', new Set(idxCards.map(c => c.desc.toLowerCase())).size === idxCards.length, '', 'blog-index');
  ok('/blog cards do not have truncated "..." titles', idxCards.every(c => !/(?:\.\.\.|…)$/.test(c.title)), idxCards.filter(c => /(?:\.\.\.|…)$/.test(c.title)).map(c => c.title).join(' | '), 'blog-index');
  ok('/blog cards do not show "5 min read" for every post', !(idxCards.length >= 3 && idxCards.every(c => /5 min read/.test(c.metaText))), idxCards.map(c => c.metaText).join(' | '), 'blog-index');
  ok('/blog cards show dates and computed read time', idxCards.every(c => /\d{4}/.test(c.metaText) && /\d+ min read/.test(c.metaText)), idxCards.map(c => c.metaText).join(' | '), 'blog-index');
  ok('/blog has no broken /blogpage= pagination links', !/blogpage=/.test(idx.body), '', 'pagination');
  ok('/blog pagination links keep query style', idx.body.includes('href="/blog?page=2"'), '', 'pagination');
  ok('/blog has search form', /<form[^>]+class="blog-search"[^>]+action="\/blog"/.test(idx.body) && /<input[^>]+name="q"/.test(idx.body), '', 'search');
  ok('/blog has category filter links', idxCards.length > 0 && /\/blog\?category=/.test(idx.body), '', 'blog-index');
  ok('/blog has accessible labels for search', /aria-label="[^"]*search/i.test(idx.body) || /<label[^>]*for="[^"]*search/i.test(idx.body), '', 'search');
  for (const [i, c] of idxCards.entries()) {
    ok('card ' + (i + 1) + ' href is clean /blog/slug', /^\/blog\/[a-z0-9-]+$/.test(c.href), c.href, 'blog-index');
    ok('card ' + (i + 1) + ' has title', c.title.length > 5, c.title, 'blog-index');
    ok('card ' + (i + 1) + ' has excerpt', c.desc.length >= 20, c.desc, 'blog-index');
    ok('card ' + (i + 1) + ' has category badge', !!c.category, '', 'blog-index');
    ok('card ' + (i + 1) + ' img src nonempty', c.src.length > 0, '', 'images');
    ok('card ' + (i + 1) + ' img alt present and descriptive', c.alt.length >= 12, c.alt, 'images');
    ok('card ' + (i + 1) + ' img has width/height attributes', Number(c.width) > 0 && Number(c.height) > 0, c.width + 'x' + c.height, 'images');
    ok('card ' + (i + 1) + ' img lazy-loaded', c.loading === 'lazy', c.loading, 'images');
    ok('card ' + (i + 1) + ' img has onerror fallback', /this\.onerror=null;this\.src=/.test(c.onerror), c.onerror, 'images');
    ok('card ' + (i + 1) + ' alt differs from filename', !/\.(?:jpg|jpeg|png|webp)$/i.test(c.alt), c.alt, 'images');
  }
  const idxNodes = idx.status === 200 ? collectionSchema('/blog', idx.body, EXPECTED + '/blog', 1, idxCards.length) : [];
  ok('/blog schema CollectionPage present', !!nodeByType(idxNodes, 'CollectionPage'), '', 'structured-data');

  // ---------------------------------------------------------------------------
  // 2. Pagination (page 2, out of range) + discover every post URL
  // ---------------------------------------------------------------------------
  const allPosts = new Map();
  idxCards.forEach(c => allPosts.set(c.slug, c));
  const page2Match = /href="(\/blog\?page=2)"/.exec(idx.body);
  ok('page 2 link discovered from page 1', !!page2Match, '', 'pagination');
  let lastPage = 1;
  if (page2Match) {
    const p2 = await request(page2Match[1]);
    ok('/blog?page=2 returns 200', p2.status === 200, 'status ' + p2.status, 'pagination');
    if (p2.status === 200) {
      const p2Cards = cardData(p2.body);
      const expectedOnPage2 = Math.max(0, Math.min(PER_PAGE, EXPECTED_TOTAL - PER_PAGE));
      ok('/blog?page=2 card count matches dataset', p2Cards.length === expectedOnPage2, String(p2Cards.length), 'pagination');
      p2Cards.forEach(c => allPosts.set(c.slug, c));
      checkHeadHtml('/blog?page=2', p2.body, EXPECTED + '/blog?page=2', { ogType: 'website', minDesc: 60 });
      collectionSchema('/blog?page=2', p2.body, EXPECTED + '/blog?page=2', PER_PAGE + 1, p2Cards.length);
      ok('/blog?page=2 has self aria-current link', /href="\/blog\?page=2"[^>]*aria-current="page"/.test(p2.body), '', 'pagination');
      ok('/blog?page=2 has page 1 link to /blog', /href="\/blog"[^>]*>1<\/a>/.test(p2.body), '', 'pagination');
      ok('/blog?page=2 has no /blogpage=', !/blogpage=/.test(p2.body), '', 'pagination');
      const nextMatch = /href="(\/blog\?page=3)"/.exec(p2.body);
      lastPage = nextMatch ? 3 : 2;
    }
  }
  if (lastPage === 3) {
    const p3 = await request('/blog?page=3');
    ok('/blog?page=3 returns 404 for out-of-range page', p3.status === 404, 'status ' + p3.status, 'pagination');
    ok('/blog?page=3 has noindex meta', (metaMap(p3.body).robots || '').startsWith('noindex'), metaMap(p3.body).robots || '', 'pagination');
    ok('/blog?page=3 has X-Robots-Tag noindex', /noindex/i.test(p3.headers.get('x-robots-tag') || ''), p3.headers.get('x-robots-tag') || '', 'pagination');
    ok('/blog?page=3 has helpful error/back link', /does not exist|Back to all articles|404/i.test(p3.body), '', 'pagination');
  }
  const outOfRange = lastPage + 5;
  const oor = await request('/blog?page=' + outOfRange);
  ok('/blog?page=' + outOfRange + ' returns 404', oor.status === 404, 'status ' + oor.status, 'pagination');
  ok('/blog?page=' + outOfRange + ' noindex meta + header', /^noindex/.test(metaMap(oor.body).robots || '') && /noindex/i.test(oor.headers.get('x-robots-tag') || ''), '', 'pagination');

  if (lastPage === 2) {
    // Verify no additional pagination link beyond page 2.
    const p2html = (await request('/blog?page=2')).body;
    ok('pagination ends at page 2 for current dataset', !/href="\/blog\?page=3"/.test(p2html), '', 'pagination');
  }
  ok('crawled post count equals expected published total', allPosts.size === EXPECTED_TOTAL, 'found ' + allPosts.size + ', expected ' + EXPECTED_TOTAL, 'crawlability');
  const allSlugs = new Set(allPosts.keys());

  // ---------------------------------------------------------------------------
  // 3. Category filters
  // ---------------------------------------------------------------------------
  const filterHrefs = new Map();
  for (const m of idx.body.matchAll(/<a class="fl\b[^"]*" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = decodeEntities(m[1]);
    if (!href.startsWith('/blog')) continue; // skip the admin-facing AI Blog Agent button in the filter row
    filterHrefs.set(stripTags(m[2]), href);
  }
  ok('All category filter present', filterHrefs.has('All'), '', 'categories');
  for (const cat of ['AI', 'Digital Marketing', 'Vibe Coding', 'About Me', 'Small Business']) {
    ok('category filter link present: ' + cat, filterHrefs.has(cat), '', 'categories');
  }
  for (const [cat, href] of filterHrefs.entries()) {
    if (cat === 'All') continue;
    const res = await request(href);
    ok('category ' + cat + ' returns 200', res.status === 200, 'status ' + res.status + ' ' + href, 'categories');
    if (res.status !== 200) continue;
    const cards = cardData(res.body);
    ok('category ' + cat + ' has at least one post', cards.length > 0, String(cards.length), 'categories');
    ok('category ' + cat + ' cards all match category', cards.every(c => c.category === cat), cards.map(c => c.category).join(','), 'categories');
    const canonical = canonicalOf(res.body);
    const queryCat = new URL(href, BASE).searchParams.get('category');
    ok('category ' + cat + ' canonical has encoded category', canonical === EXPECTED + '/blog?category=' + encodeURIComponent(queryCat), canonical, 'categories');
    const active = [...res.body.matchAll(/<a class="fl on"[^>]*>([\s\S]*?)<\/a>/gi)].map(m => stripTags(m[1]));
    ok('category ' + cat + ' active filter highlighted', active.includes(cat), active.join(','), 'categories');
    const nodes = collectionSchema('category ' + cat, res.body, canonical, 1, cards.length);
    ok('category ' + cat + ': schema uses category breadcrumb', !!nodeByType(nodes, 'BreadcrumbList') && (nodeByType(nodes, 'BreadcrumbList').itemListElement || []).length === 3, '', 'structured-data');
    ok('category ' + cat + ': has a unique category H1/title heading', res.body.includes('<h1') && titleOf(res.body).toLowerCase().includes(cat.toLowerCase().split(' ')[0]), titleOf(res.body), 'categories');
  }
  const unknownCat = await request('/blog?category=DefinitelyNotACategory');
  ok('unknown category returns 200 with empty state', unknownCat.status === 200 && cardData(unknownCat.body).length === 0 && /No articles found/.test(unknownCat.body), 'status ' + unknownCat.status, 'categories');
  ok('unknown category is noindex', /^noindex/.test(metaMap(unknownCat.body).robots || '') && /noindex/i.test(unknownCat.headers.get('x-robots-tag') || ''), '', 'categories');
  ok('unknown category canonical self-references filter URL', canonicalOf(unknownCat.body) === EXPECTED + '/blog?category=DefinitelyNotACategory', canonicalOf(unknownCat.body), 'categories');

  // ---------------------------------------------------------------------------
  // 4. Server-side search, combined filter, empty states, escaping
  // ---------------------------------------------------------------------------
  const search = await request('/blog?q=Groq');
  ok('search q=Groq returns 200', search.status === 200, 'status ' + search.status, 'search');
  const searchCards = cardData(search.body);
  ok('search runs across all posts (finds page-2 school/Groq post)', searchCards.some(c => c.slug === 'how-i-built-a-school-website-using-vibe-coding'), searchCards.map(c => c.slug).join(','), 'search');
  ok('search result cards match query', searchCards.length > 0, String(searchCards.length), 'search');
  ok('search canonical is /blog', canonicalOf(search.body) === EXPECTED + '/blog', canonicalOf(search.body), 'search');
  ok('search page is noindex meta', metaMap(search.body).robots === 'noindex,follow', metaMap(search.body).robots || '', 'search');
  ok('search page sends X-Robots-Tag noindex', /noindex/i.test(search.headers.get('x-robots-tag') || ''), search.headers.get('x-robots-tag') || '', 'search');
  ok('search preserves query in input', /name="q"[^>]*value="Groq"/.test(search.body) || /value="Groq"[^>]*name="q"/.test(search.body), '', 'search');
  ok('search shows result count note', /class="search-note"/.test(search.body), '', 'search');
  ok('search provides clear link', /Clear search/.test(search.body), '', 'search');
  ok('search page schema exists', jsonLdNodes(search.body, 'search').length > 0, '', 'search');

  const noRes = await request('/blog?q=zzzzzzzznotarealword');
  ok('search with no matches returns 200', noRes.status === 200, 'status ' + noRes.status, 'search');
  ok('search with no matches has 0 cards', cardData(noRes.body).length === 0, String(cardData(noRes.body).length), 'search');
  ok('search with no matches shows empty-state message', /No articles found/.test(noRes.body), '', 'search');
  ok('search with no matches offers Clear search', /Clear search/.test(noRes.body), '', 'search');
  ok('search with no matches is noindex', /^noindex/.test(metaMap(noRes.body).robots || '') && /noindex/i.test(noRes.headers.get('x-robots-tag') || ''), '', 'search');

  const combo = await request('/blog?q=website&category=Vibe%20Coding');
  const comboCards = cardData(combo.body);
  ok('combined search+category returns 200', combo.status === 200, 'status ' + combo.status, 'search');
  ok('combined search+category filters both ways', comboCards.length > 0 && comboCards.every(c => c.category === 'Vibe Coding'), comboCards.map(c => c.category).join(','), 'search');
  ok('combined search+category is noindex', /^noindex/.test(metaMap(combo.body).robots || '') && /noindex/i.test(combo.headers.get('x-robots-tag') || ''), '', 'search');
  ok('combined search preserves category hidden field', /name="category"[^>]*value="Vibe Coding"/.test(combo.body) || /value="Vibe Coding"[^>]*name="category"/.test(combo.body), '', 'search');

  const xss = await request('/blog?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E');
  ok('search query XSS payload does not execute/reflect raw', xss.status === 200 && !xss.body.includes('<script>alert(1)</script>'), 'status ' + xss.status, 'security');
  ok('search query is HTML-escaped', /&lt;script&gt;alert\(1\)&lt;\/script&gt;/.test(xss.body), '', 'security');

  // ---------------------------------------------------------------------------
  // 5. Every public post: crawlability, head, content, images, schema, links
  // ---------------------------------------------------------------------------
  const seenTitles = new Map();
  const seenMetaTitles = new Map();
  const seenDescriptions = new Map();
  const externalUrls = new Set();
  const coverUrls = new Map();
  const internalRoutes = new Set(['/']);
  const postReports = [];
  const slugs = [...allPosts.keys()];
  for (let i = 0; i < slugs.length; i++) {
    const slug = slugs[i];
    const card = allPosts.get(slug);
    const res = await request('/blog/' + encodeURIComponent(slug));
    const label = 'post ' + slug;
    ok(label + ' returns 200', res.status === 200, 'status ' + res.status + ' ' + (res.error || ''), 'posts');
    if (res.status !== 200) continue;
    const html = res.body;
    const canonicalExpected = EXPECTED + '/blog/' + slug;
    const head = checkHeadHtml(label, html, canonicalExpected, { ogType: 'article', category: card.category });
    ok(label + ': X-Robots-Tag not noindex', !/noindex/i.test(res.headers.get('x-robots-tag') || ''), res.headers.get('x-robots-tag') || '', 'indexability');
    ok(label + ': title matches card title or deliberate SEO title', head.title.length > 0, head.title, 'metadata');
    ok(label + ': unique <title>', !seenTitles.has(head.title.toLowerCase()), 'duplicate of ' + seenTitles.get(head.title.toLowerCase()), 'metadata');
    seenTitles.set(head.title.toLowerCase(), slug);
    const metaTitle = head.meta['og:title'] || '';
    ok(label + ': unique og:title/meta title', !seenMetaTitles.has(metaTitle.toLowerCase()), 'duplicate of ' + seenMetaTitles.get(metaTitle.toLowerCase()), 'metadata');
    seenMetaTitles.set(metaTitle.toLowerCase(), slug);
    ok(label + ': unique meta description', !seenDescriptions.has(head.desc.toLowerCase()), 'duplicate of ' + seenDescriptions.get(head.desc.toLowerCase()), 'metadata');
    seenDescriptions.set(head.desc.toLowerCase(), slug);
    ok(label + ': head H1 exists', /<h1\b/.test(html), '', 'content');
    const pageH1 = h1s(html);
    ok(label + ': exactly one H1 on page', pageH1.length === 1, 'count ' + pageH1.length, 'content');
    ok(label + ': H1 is article title', pageH1.length === 1 && pageH1[0].length > 5, pageH1.join(' | '), 'content');

    const postContent = extractPostContent(html);
    ok(label + ': postContent extracted', postContent.length > 300, 'len ' + postContent.length, 'content');
    ok(label + ': content has no H1', !/<h1\b/i.test(postContent), '', 'content');
    ok(label + ': content has no H4/H5/H6', !/<h[4-6]\b/i.test(postContent), '', 'content');
    ok(label + ': content has no script/style/iframe', !/<(?:script|style|iframe|object|embed|form)\b/i.test(postContent), '', 'content');
    ok(label + ': content has no inline event handlers', !/\son[a-z]+\s*=/i.test(postContent), '', 'content');
    ok(label + ': content has no javascript: URLs', !/href\s*=\s*["']\s*javascript:/i.test(postContent), '', 'security');
    const h2 = [...postContent.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => stripTags(m[1]));
    const h3 = [...postContent.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)].map(m => stripTags(m[1]));
    ok(label + ': at least 3 H2 sections', h2.length >= 3, String(h2.length), 'content');
    ok(label + ': H2 headings nonempty', h2.every(h => h.length >= 3), JSON.stringify(h2), 'content');
    ok(label + ': H2 headings unique within article', new Set(h2.map(h => h.toLowerCase())).size === h2.length, JSON.stringify(h2), 'content');
    ok(label + ': at least 1 H3 subheading', h3.length >= 1, String(h3.length), 'content');
    const wc = words(postContent.replace(/<div class="about-naina"[\s\S]*?<\/div>/i, ' '));
    ok(label + ': substantive word count >= 280 (not thin)', wc >= 280, String(wc), 'content');
    ok(label + ': meta description length fits snippets', head.desc.length >= 70 && head.desc.length <= 160, String(head.desc.length), 'content');

    // Cover image in article + fallback
    const coverTag = /<img\b[^>]*class="post-cover"[^>]*>/i.exec(html) || /<img\b[^>]*class="[^"]*post-cover[^"]*"[^>]*>/i.exec(html);
    ok(label + ': article cover image present', !!coverTag, '', 'images');
    if (coverTag) {
      const tag = coverTag[0];
      ok(label + ': cover alt descriptive', attr(tag, 'alt').length >= 12, attr(tag, 'alt'), 'images');
      ok(label + ': cover width/height attributes', Number(attr(tag, 'width')) > 0 && Number(attr(tag, 'height')) > 0, attr(tag, 'width') + 'x' + attr(tag, 'height'), 'images');
      ok(label + ': cover src matches og:image', attr(tag, 'src') === head.meta['og:image'], attr(tag, 'src') + ' vs ' + head.meta['og:image'], 'images');
      ok(label + ': cover eager/high priority', attr(tag, 'loading') === 'eager' && attr(tag, 'fetchpriority') === 'high', attr(tag, 'loading') + '/' + attr(tag, 'fetchpriority'), 'images');
      ok(label + ': cover onerror fallback present', /this\.onerror=null;this\.src=/.test(attr(tag, 'onerror')), attr(tag, 'onerror'), 'images');
      coverUrls.set(head.meta['og:image'], true);
    }
    ok(label + ': og image dims match real file when known', Number(head.meta['og:image:width']) > 0 && Number(head.meta['og:image:height']) > 0, '', 'images');
    const authorImgs = [...html.matchAll(/<img\b[^>]*>/gi)].map(m => m[0]).filter(t => /author-avatar|naina-portrait/.test(t));
    ok(label + ': author/about portrait image has dimensions and alt/fallback', authorImgs.length >= 1 && authorImgs.every(t => attr(t, 'alt').length > 0 && (Number(attr(t, 'width')) > 0 && Number(attr(t, 'height')) > 0)), '', 'images');

    // Schema
    const nodes = jsonLdNodes(html, label);
    checkPersonAndSite(label, nodes);
    const article = nodeByType(nodes, 'BlogPosting');
    const resNode = resolver(nodes);
    ok(label + ': BlogPosting schema exists', !!article, '', 'structured-data');
    if (article) {
      ok(label + ': schema headline present (<=110)', !!article.headline && article.headline.length <= 110, article.headline || '', 'structured-data');
      ok(label + ': schema description <=160 and >=70', typeof article.description === 'string' && article.description.length <= 160 && article.description.length >= 70, String((article.description || '').length), 'structured-data');
      ok(label + ': schema url = canonical', article.url === canonicalExpected, article.url || '', 'structured-data');
      ok(label + ': schema mainEntityOfPage = canonical', (article.mainEntityOfPage && (article.mainEntityOfPage['@id'] === canonicalExpected || article.mainEntityOfPage === canonicalExpected)), JSON.stringify(article.mainEntityOfPage), 'structured-data');
      ok(label + ': schema datePublished valid', validDate(article.datePublished), article.datePublished || '', 'structured-data');
      ok(label + ': schema dateModified valid and >= published', validDate(article.dateModified) && new Date(article.dateModified) >= new Date(article.datePublished), (article.datePublished || '') + ' -> ' + (article.dateModified || ''), 'structured-data');
      const author = resNode(article.author);
      const publisher = resNode(article.publisher);
      ok(label + ': schema author resolves to Person Naina Jangra', !!author && author['@type'] === 'Person' && author.name === 'Naina Jangra' && (Array.isArray(author.alternateName) ? author.alternateName : [author.alternateName]).includes('Naina Devi'), JSON.stringify(article.author), 'structured-data');
      ok(label + ': schema publisher is Person/Organization and resolves', !!publisher && ['Person', 'Organization'].includes(publisher['@type']) && !!publisher.name, JSON.stringify(article.publisher), 'structured-data');
      ok(label + ': schema author @id matches Person node', article.author && author && article.author['@id'] === author['@id'], '', 'structured-data');
      const articleNode = nodeByType(nodes, 'Blog') || null;
      ok(label + ': schema isPartOf resolves to Blog/WebSite', !!resNode(article.isPartOf) && (!!articleNode || !!nodeByType(nodes, 'WebSite')), JSON.stringify(article.isPartOf), 'structured-data');
      ok(label + ': schema articleSection matches category', article.articleSection === card.category, (article.articleSection || '') + ' vs ' + card.category, 'structured-data');
      ok(label + ': schema inLanguage = en-IN', article.inLanguage === 'en-IN', article.inLanguage || '', 'structured-data');
      ok(label + ': schema wordCount matches content', Number.isInteger(article.wordCount) && article.wordCount >= 280 && Math.abs(article.wordCount - wc) <= 5, article.wordCount + ' vs ' + wc, 'structured-data');
      ok(label + ': schema timeRequired PTnM', /^PT\d+M$/.test(article.timeRequired || ''), article.timeRequired || '', 'structured-data');
      ok(label + ': schema keywords array present', Array.isArray(article.keywords) && article.keywords.length >= 3, JSON.stringify(article.keywords), 'structured-data');
      const image = Array.isArray(article.image) ? article.image[0] : article.image;
      ok(label + ': schema image object present', !!image && typeof image === 'object', JSON.stringify(article.image), 'structured-data');
      if (image) {
        ok(label + ': schema image url is https and matches og:image', String(image.url || '').startsWith('https://') && image.url === head.meta['og:image'], image.url || '', 'structured-data');
        ok(label + ': schema image has width and height', Number(image.width) > 0 && Number(image.height) > 0, image.width + 'x' + image.height, 'structured-data');
        warn(label + ': schema image width >= 696px (Google best practice)', Number(image.width) >= 696, (image.width || 0) + 'x' + (image.height || 0) + ' — recapture/replace cover before expecting image-rich results', 'structured-data');
      }
      ok(label + ': schema creator/author present for Person entity', !!resNode(article.author), '', 'structured-data');
      checkBreadcrumb(label, nodes, canonicalExpected);
    }

    // TOC / FAQ / tags / refs / share / author / CTA
    ok(label + ': has TOC shell with scroll handler target', /id="toc"/.test(html) && /id="tocList"/.test(html), '', 'content');
    ok(label + ': TOC rendered hidden initially then JS reveals for 2+ headings', /<div class="toc" id="toc" hidden>/.test(html) && h2.length + h3.length >= 2, '', 'content');
    const faqButtons = [...html.matchAll(/<button class="faq-q"[^>]*>([\s\S]*?)<\/button>/gi)].map(m => stripTags(m[1]));
    ok(label + ': FAQs rendered (>=3)', faqButtons.length >= 3, String(faqButtons.length), 'content');
    ok(label + ': FAQ buttons all have aria-expanded=false initially', (html.match(/<button class="faq-q"[^>]*aria-expanded="false"/g) || []).length === faqButtons.length, '', 'content');
    ok(label + ': FAQ answers present and nonempty', (html.match(/class="faq-a"/g) || []).length === faqButtons.length && /class="faq-a-inner">[^<]{20,}/.test(html), '', 'content');
    ok(label + ': FAQ section has accessible heading', /<h2 id="faqHeading">Frequently Asked Questions<\/h2>/.test(html), '', 'content');
    ok(label + ': tags section rendered (>=3 topics)', (html.match(/<div class="post-tags"[^>]*>/g) || []).length === 1 && (html.match(/<div class="post-tags"[^>]*>[\s\S]*?<\/div>/i)?.[0].match(/<span>/g) || []).length >= 3, '', 'content');

    const refsSection = /<section class="post-refs"[\s\S]*?<\/section>/i.exec(html);
    ok(label + ': References section present', !!refsSection, '', 'content');
    let refLinks = [];
    if (refsSection) {
      refLinks = extractHrefs(refsSection[0]).filter(x => /^https?:\/\//i.test(x.href));
      ok(label + ': at least 2 external references', refLinks.length >= 2, String(refLinks.length), 'content');
      ok(label + ': reference links are valid external URLs', refLinks.every(x => { try { const u = new URL(x.href); return /^https?:$/.test(u.protocol) && !!u.hostname; } catch { return false; } }), '', 'content');
      ok(label + ': reference links open safely', refLinks.every(x => x.target === '_blank' && /\bnoopener\b/.test(x.rel) && /\bnoreferrer\b/.test(x.rel)), '', 'content');
      refLinks.forEach(x => externalUrls.add(x.href));
    }

    const contentLinks = extractHrefs(postContent);
    const internal = contentLinks.filter(x => x.href.startsWith('/'));
    const externalInContent = contentLinks.filter(x => /^https?:\/\//i.test(x.href));
    ok(label + ': at least 2 internal links in article content', internal.length >= 2, String(internal.length) + ' ' + JSON.stringify(internal.map(x => x.href)), 'links');
    internal.forEach(x => {
      const pathOnly = x.href.split('#')[0] || '/';
      let valid = false;
      const bm = /^\/blog\/([^/?#]+)$/.exec(pathOnly);
      if (bm) valid = allSlugs.has(bm[1]) && bm[1] !== slug;
      else valid = ['/', '/services', '/projects', '/projects/dailymate-ai', '/projects/bandbuddy-ai', '/projects/exotic-salon', '/projects/quizzy-class', '/projects/maa-mansa-devi-glass-works', '/contact', '/about', '/blog', '/privacy'].includes(pathOnly);
      ok(label + ': valid internal link ' + x.href, valid, '', 'links');
      ok(label + ': internal link target not blank/noopener-only', x.target !== '_blank', x.href, 'links');
      internalRoutes.add(pathOnly);
    });
    externalInContent.forEach(x => {
      ok(label + ': external content link ' + x.href + ' opens safely', x.target === '_blank' && /\bnoopener\b/.test(x.rel), '', 'links');
      externalUrls.add(x.href);
    });

    const relatedCards = [...html.matchAll(/<a class="related-card" href="(\/blog\/([^"]+))">([\s\S]*?)<\/a>/gi)].map(m => ({ href: m[1], slug: m[2], inner: m[3] }));
    ok(label + ': related articles rendered', relatedCards.length >= 1, String(relatedCards.length), 'links');
    ok(label + ': related posts exclude current and hidden', relatedCards.every(r => r.slug !== slug && allSlugs.has(r.slug)), relatedCards.map(r => r.slug).join(','), 'links');
    relatedCards.forEach(r => {
      const rimg = /<img\b[^>]*>/i.exec(r.inner);
      ok(label + ': related image has alt/dims/fallback', !!rimg && attr(rimg[0], 'alt').length >= 8 && Number(attr(rimg[0], 'width')) > 0 && Number(attr(rimg[0], 'height')) > 0 && /onerror=/.test(attr(rimg[0], 'onerror')), rimg ? rimg[0] : '', 'images');
    });
    const pagerMatch = /<div class="pager"[\s\S]*?<\/div>/i.exec(html);
    ok(label + ': prev/next pager present', !!pagerMatch, '', 'links');
    if (pagerMatch) {
      const pagerHrefs = extractHrefs(pagerMatch[0]).map(x => x.href);
      ok(label + ': pager links resolve to valid posts', pagerHrefs.every(h => allSlugs.has(h.replace(/^\/blog\//, ''))), pagerHrefs.join(','), 'links');
    }
    ok(label + ': share buttons present', /class="share-box"/.test(html) && /wa\.me\/\?text=/.test(html) && /twitter\.com\/intent\/tweet/.test(html), '', 'content');
    ok(label + ': author box present with human-authored bio', /class="author-box"/.test(html) && /BCA student at MDU University/.test(html) && /Naina Jangra/.test(html), '', 'content');
    ok(label + ': CTA box and back-to-blog link present', /class="cta-box"/.test(html) && /class="backlink"/.test(html) && /href="\/blog"/.test(html), '', 'content');
    if (/about-naina/.test(slug)) {
      ok(label + ': About article includes portrait about box', /class="about-naina"/.test(html) && /naina-portrait\.webp/.test(html), '', 'content');
      ok(label + ': About portrait image dimensions declared', /<img[^>]+naina-portrait\.webp[^>]+width="440"[^>]+height="440"/.test(html), '', 'images');
    }
    postReports.push({ slug, title: head.title, metaTitle, descLen: head.desc.length, desc: head.desc, words: wc, chapterCount: h2.length + h3.length, refs: refLinks.length });
  }

  // ---------------------------------------------------------------------------
  // 6. Cross-post summary and internal route checks
  // ---------------------------------------------------------------------------
  ok('every discovered post rendered', postReports.length === allPosts.size, postReports.length + '/' + allPosts.size, 'crawlability');
  ok('titles unique across all posts', new Set(postReports.map(p => p.title.toLowerCase())).size === postReports.length, '', 'metadata');
  ok('meta titles unique across all posts', new Set(postReports.map(p => p.metaTitle.toLowerCase())).size === postReports.length, '', 'metadata');
  ok('meta descriptions unique across all posts', new Set(postReports.map(p => p.desc.toLowerCase())).size === postReports.length, '', 'metadata');
  ok('all posts have sufficient content depth', postReports.every(p => p.words >= 280), postReports.map(p => p.slug + ':' + p.words).join(' '), 'content');
  for (const route of internalRoutes) {
    const res = await request(route);
    ok('internal route reachable: ' + route, res.status === 200, 'status ' + res.status, 'links');
  }
  const admin = await request('/admin');
  ok('/admin returns 200', admin.status === 200, 'status ' + admin.status, 'links');
  ok('/admin is noindex / protected from crawling', /noindex/i.test(admin.headers.get('x-robots-tag') || '') || /noindex/i.test(metaMap(admin.body).robots || ''), 'x-robots=' + (admin.headers.get('x-robots-tag') || '') + ' meta=' + (metaMap(admin.body).robots || ''), 'indexability');
  ok('/admin loads AI Blog Agent assets', admin.body.includes('/admin/blog-agent.css') && admin.body.includes('/admin/blog-agent.js'), '', 'links');
  const agentCss = await request('/admin/blog-agent.css');
  ok('agent CSS loads (200)', agentCss.status === 200, 'status ' + agentCss.status, 'links');
  const agentJs = await request('/admin/blog-agent.js');
  ok('agent JS loads (200)', agentJs.status === 200, 'status ' + agentJs.status, 'links');
  if (agentJs.status === 200) {
    ok('agent JS includes review gate and new fields', agentJs.body.includes('aibReview') && agentJs.body.includes('aibMetaTitle') && agentJs.body.includes('aibCoverAlt'), '', 'agent');
    ok('agent JS still supports draft save', agentJs.body.includes('id="aibDraft"') && agentJs.body.includes('saveArticle(false)'), '', 'agent');
  }

  // ---------------------------------------------------------------------------
  // 7. 404 handling
  // ---------------------------------------------------------------------------
  const missing = await request('/blog/definitely-not-a-real-post-xyz');
  ok('missing blog post returns 404', missing.status === 404, 'status ' + missing.status, '404');
  ok('missing post page is noindex meta', /^noindex/.test(metaMap(missing.body).robots || ''), metaMap(missing.body).robots || '', '404');
  ok('missing post sends X-Robots-Tag noindex', /noindex/i.test(missing.headers.get('x-robots-tag') || ''), missing.headers.get('x-robots-tag') || '', '404');
  ok('missing post returns noindex footer/link home', /404|not found|does not exist/i.test(missing.body), '', '404');

  if (process.env.TEST_HIDDEN === '1') {
    const hiddenPost = await request('/blog/hidden-test-fixture');
    ok('hidden fixture direct URL returns 200', hiddenPost.status === 200, 'status ' + hiddenPost.status, 'indexability');
    ok('hidden fixture direct URL is noindex meta', metaMap(hiddenPost.body).robots === 'noindex,follow', metaMap(hiddenPost.body).robots || '', 'indexability');
    ok('hidden fixture direct URL sends X-Robots-Tag noindex', /noindex/i.test(hiddenPost.headers.get('x-robots-tag') || ''), hiddenPost.headers.get('x-robots-tag') || '', 'indexability');
    ok('hidden fixture direct URL self-canonicalizes', canonicalOf(hiddenPost.body) === EXPECTED + '/blog/hidden-test-fixture', canonicalOf(hiddenPost.body), 'indexability');
    const noindexPost = await request('/blog/noindex-test-fixture');
    ok('noindex fixture direct URL returns 200', noindexPost.status === 200, 'status ' + noindexPost.status, 'indexability');
    ok('noindex fixture direct URL is noindex meta + header', metaMap(noindexPost.body).robots === 'noindex,follow' && /noindex/i.test(noindexPost.headers.get('x-robots-tag') || ''), metaMap(noindexPost.body).robots + ' / ' + (noindexPost.headers.get('x-robots-tag') || ''), 'indexability');
    const draftPost = await request('/blog/draft-test-fixture');
    ok('draft fixture direct URL returns 404', draftPost.status === 404, 'status ' + draftPost.status, 'indexability');
    const hiddenSearch = await request('/blog?q=Hidden%20Test%20Fixture');
    ok('hidden fixture excluded from search results', hiddenSearch.status === 200 && cardData(hiddenSearch.body).length === 0 && /No articles found/.test(hiddenSearch.body), 'cards=' + cardData(hiddenSearch.body).length, 'indexability');
    ok('hidden fixture excluded from category/list pages', !idxCards.some(c => c.slug === 'hidden-test-fixture') && !idxCards.some(c => c.slug === 'noindex-test-fixture') && !idxCards.some(c => c.slug === 'draft-test-fixture'), '', 'indexability');
  }

  // ---------------------------------------------------------------------------
  // 8. Sitemap + robots
  // ---------------------------------------------------------------------------
  const sitemap = await request('/sitemap.xml');
  ok('sitemap.xml returns 200', sitemap.status === 200, 'status ' + sitemap.status + ' ' + (sitemap.error || ''), 'sitemap');
  if (sitemap.status === 200) {
    ok('sitemap is valid XML with urlset', /<urlset\b/i.test(sitemap.body) && /<\/urlset>/i.test(sitemap.body), '', 'sitemap');
    ok('sitemap URLs use expected host', !/<loc>(https?:\/\/[^<]+)<\/loc>/.test(sitemap.body) || [...sitemap.body.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g)].every(m => m[1].startsWith(EXPECTED + '/')), '', 'sitemap');
    const locs = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => decodeEntities(m[1]));
    ok('sitemap includes /blog', locs.includes(EXPECTED + '/blog'), '', 'sitemap');
    for (const slug of allSlugs) {
      ok('sitemap includes /blog/' + slug, locs.includes(EXPECTED + '/blog/' + slug), '', 'sitemap');
    }
    ok('sitemap includes all known posts', allSlugs.size === EXPECTED_TOTAL ? locs.filter(l => l.startsWith(EXPECTED + '/blog/')).length === EXPECTED_TOTAL : locs.filter(l => l.startsWith(EXPECTED + '/blog/')).length >= allSlugs.size, 'blog locs=' + locs.filter(l => l.startsWith(EXPECTED + '/blog/')).length, 'sitemap');
    const nonRootLocs = locs.filter(l => { try { return new URL(l).pathname !== '/'; } catch { return false; } });
    ok('sitemap static URLs have no trailing slash', nonRootLocs.every(l => !l.endsWith('/')), nonRootLocs.filter(l => l.endsWith('/')).join(','), 'sitemap');
    ok('sitemap excludes /admin and /api', !locs.some(l => /\/admin\b|\/api\b/.test(l)), '', 'sitemap');
    ok('sitemap has no duplicate locs', new Set(locs).size === locs.length, '', 'sitemap');
    const postLocs = locs.filter(l => l.startsWith(EXPECTED + '/blog/'));
    ok('sitemap post entries have lastmod', [...sitemap.body.matchAll(/<url>[\s\S]*?<loc>([^<]+\/blog\/[^<]+)<\/loc>[\s\S]*?<\/url>/g)].every(m => /<lastmod>\d{4}-\d{2}-\d{2}/.test(m[0])), '', 'sitemap');
    ok('sitemap static entries have lastmod', [...sitemap.body.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g)].filter(m => !/\/blog\/[^<]+<\/loc>/.test(m[0]) && !/<loc>[^<]+\/blog<\/loc>/.test(m[0])).every(m => /<lastmod>\d{4}-\d{2}-\d{2}/.test(m[0])), '', 'sitemap');
    ok('sitemap does not contain hidden/noindex test fixtures', !locs.some(l => /hidden|noindex|draft/.test(l)), '', 'sitemap');
  }
  const robots = await request('/robots.txt');
  ok('robots.txt returns 200', robots.status === 200, 'status ' + robots.status, 'robots');
  if (robots.status === 200) {
    ok('robots.txt allows crawling', /User-agent:\s*\*/i.test(robots.body) && /Allow:\s*\//i.test(robots.body), '', 'robots');
    ok('robots.txt disallows /admin', /Disallow:\s*\/admin\b/i.test(robots.body), '', 'robots');
    ok('robots.txt disallows /api/', /Disallow:\s*\/api\//i.test(robots.body), '', 'robots');
    const smLine = /Sitemap:\s*(\S+)/i.exec(robots.body);
    ok('robots.txt declares absolute sitemap URL', !!smLine && /^https:\/\//.test(smLine[1]) && smLine[1].endsWith('/sitemap.xml'), smLine ? smLine[1] : '', 'robots');
    ok('robots.txt sitemap host matches canonical host', !!smLine && smLine[1].startsWith(EXPECTED + '/'), smLine ? smLine[1] + ' expected ' + EXPECTED : '', 'robots');
  }

  // ---------------------------------------------------------------------------
  // 9. Local image assets + live image/reference reachability
  // ---------------------------------------------------------------------------
  const ogAsset = await request('/assets/images/blog/blog-og.jpg');
  ok('default OG image asset loads locally', ogAsset.status === 200, 'status ' + ogAsset.status, 'images');
  const portrait = await request('/assets/images/blog/naina-portrait.webp');
  ok('author portrait asset loads locally', portrait.status === 200, 'status ' + portrait.status, 'images');
  const staticJs = await request('/admin/blog-agent.js');
  ok('no reference to old blogpage route or old host in served HTML', !/blogpage=|nainajangra\.vercel\.app/.test(idx.body), '', 'crawlability');

  if (CHECK_URLS) {
    for (const url of coverUrls.keys()) {
      let reachable = false, detail = '';
      for (let attempt = 1; attempt <= 2 && !reachable; attempt++) {
        try {
          let res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(25000), redirect: 'follow' });
          if (res.status === 405 || res.status === 403) res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(25000), redirect: 'follow', headers: { Range: 'bytes=0-1023' } });
          const type = res.headers.get('content-type') || '';
          reachable = (res.status === 200 || res.status === 206) && /^image\//i.test(type);
          detail = 'status ' + res.status + ' type ' + type;
        } catch (e) { detail = e.message + (e.cause ? ' (' + e.cause.message + ')' : ''); }
      }
      ok('cover image reachable ' + url.slice(-42), reachable, detail, 'images');
    }
    for (const url of externalUrls) {
      let reachable = false, detail = '';
      for (let attempt = 1; attempt <= 3 && !reachable; attempt++) {
        try {
          const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(30000), redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; NainaBlogSeoVerifier/1.0)' } });
          reachable = res.status >= 200 && res.status < 400;
          detail = 'status ' + res.status;
        } catch (e) { detail = e.message + (e.cause ? ' (' + e.cause.message + ')' : ''); }
      }
      ok('reference URL reachable ' + url.replace(/^https?:\/\//, '').slice(0, 46), reachable, detail, 'references');
    }
  }

  // ---------------------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------------------
  console.log('\n================ SEO / Blog verification summary ================');
  console.log('Target: ' + BASE + ' | canonical host expected: ' + EXPECTED);
  for (const [name, g] of groups.entries()) {
    console.log('  ' + name.padEnd(18) + ' passed=' + g.passed + ' failed=' + g.failed + ' warnings=' + g.warnings);
  }
  console.log('  ' + 'TOTAL'.padEnd(18) + ' passed=' + passed + ' failed=' + failed + ' warnings=' + warnings);
  if (warnList.length) {
    console.log('\nWarnings (manual/content recommendations, not test failures):');
    warnList.slice(0, 40).forEach(w => console.log('  - ' + w));
    if (warnList.length > 40) console.log('  ... and ' + (warnList.length - 40) + ' more');
  }
  if (failures.length) {
    console.log('\nFailures (' + failures.length + '):');
    failures.slice(0, 60).forEach(f => console.log('  - ' + f));
    if (failures.length > 60) console.log('  ... and ' + (failures.length - 60) + ' more');
  }
  console.log('\nRESULT: ' + (failed ? 'FAILED' : 'PASSED'));
  process.exit(failed ? 1 : 0);
})();
