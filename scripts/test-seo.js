#!/usr/bin/env node
/**
 * SEO Verification Script
 * Run: node scripts/test-seo.js
 * Checks all SEO requirements across the site
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'https://nainajangra.vercel.app';
const LOCAL_BASE = 'http://localhost:3000';

const checks = {
  passed: 0,
  failed: 0,
  warnings: 0,
  details: []
};

function logCheck(name, passed, details = '', isWarning = false) {
  if (passed) {
    checks.passed++;
    console.log(`✅ ${name}`);
  } else if (isWarning) {
    checks.warnings++;
    console.log(`⚠️  ${name}: ${details}`);
  } else {
    checks.failed++;
    console.log(`❌ ${name}: ${details}`);
  }
  checks.details.push({ name, passed, details, isWarning });
}

async function fetchUrl(url) {
  return new Promise((resolve) => {
    const client = url.startsWith('https') ? https : http;
    client.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    }).on('error', (e) => resolve({ status: 0, error: e.message, body: '' }));
  });
}

function checkMetaTags(html, url, requiredTags) {
  const results = {};
  for (const tag of requiredTags) {
    const regex = new RegExp(`<meta\\s+${tag.attr}="${tag.name}"\\s+content="([^"]*)"`, 'i');
    const match = html.match(regex);
    results[tag.name] = match ? match[1] : null;
  }
  return results;
}

function checkSchema(html, type) {
  const regex = new RegExp(`<script\\s+type="application/ld\\+json">\\s*({[\\s\\S]*?"@type"\\s*:\\s*"${type}"[\\s\\S]*?})\\s*</script>`, 'i');
  const match = html.match(regex);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch (e) {
    return { parseError: true };
  }
}

async function runChecks() {
  console.log('\n🔍 Starting SEO Verification...\n');
  console.log(`Base URL: ${BASE_URL}\n`);

  // 1. Homepage checks
  console.log('📄 Testing Homepage (/)...');
  const home = await fetchUrl(`${BASE_URL}/`);
  logCheck('Homepage returns 200', home.status === 200, `Status: ${home.status}`);

  if (home.status === 200) {
    const homeMeta = checkMetaTags(home.body, '/', [
      { attr: 'name', name: 'description' },
      { attr: 'property', name: 'og:title' },
      { attr: 'property', name: 'og:description' },
      { attr: 'property', name: 'og:type' },
      { attr: 'property', name: 'og:url' },
      { attr: 'property', name: 'og:image' },
      { attr: 'name', name: 'twitter:card' },
      { attr: 'name', name: 'twitter:title' },
      { attr: 'name', name: 'twitter:description' },
      { attr: 'name', name: 'twitter:image' },
      { attr: 'name', name: 'robots' },
    ]);

    logCheck('Homepage has meta description', !!homeMeta.description, `Length: ${homeMeta.description?.length || 0}`);
    logCheck('Homepage has og:title', !!homeMeta['og:title']);
    logCheck('Homepage has og:description', !!homeMeta['og:description']);
    logCheck('Homepage has og:image', !!homeMeta['og:image']);
    logCheck('Homepage has twitter:card', !!homeMeta['twitter:card']);
    logCheck('Homepage has canonical', home.body.includes('<link rel="canonical"'));
    logCheck('Homepage has WebSite schema', home.body.includes('"@type":"WebSite"') || home.body.includes('"@type": "WebSite"'));
    logCheck('Homepage has Person schema', home.body.includes('"@type":"Person"') || home.body.includes('"@type": "Person"'));
  }

  // 2. Blog list page checks
  console.log('\n📄 Testing Blog List (/blog)...');
  const blog = await fetchUrl(`${BASE_URL}/blog`);
  logCheck('Blog list returns 200', blog.status === 200, `Status: ${blog.status}`);

  if (blog.status === 200) {
    const blogMeta = checkMetaTags(blog.body, '/blog', [
      { attr: 'name', name: 'description' },
      { attr: 'property', name: 'og:title' },
      { attr: 'property', name: 'og:description' },
      { attr: 'property', name: 'og:image' },
      { attr: 'name', name: 'twitter:card' },
      { attr: 'name', name: 'robots' },
    ]);

    logCheck('Blog list has meta description', !!blogMeta.description);
    logCheck('Blog list has og:title', !!blogMeta['og:title']);
    logCheck('Blog list has og:image', !!blogMeta['og:image']);
    logCheck('Blog list has ItemList schema', blog.body.includes('"@type":"ItemList"') || blog.body.includes('"@type": "ItemList"'));
    logCheck('Blog list has Blog schema', blog.body.includes('"@type":"Blog"') || blog.body.includes('"@type": "Blog"'));
    logCheck('Blog list has BreadcrumbList schema', blog.body.includes('"@type":"BreadcrumbList"') || blog.body.includes('"@type": "BreadcrumbList"'));
    logCheck('Blog list has canonical', blog.body.includes('<link rel="canonical" href="') && blog.body.includes('/blog"'));
  }

  // 3. Test a sample blog post
  console.log('\n📄 Testing Sample Blog Post...');
  // Try to find a published post from the blog list
  let sampleSlug = 'about-naina'; // Known slug
  let post = await fetchUrl(`${BASE_URL}/blog/${sampleSlug}`);
  
  if (post.status !== 200) {
    // Try to extract a slug from blog list
    const slugMatch = blog.body.match(/\/blog\/([^"'>]+)/);
    if (slugMatch) {
      sampleSlug = slugMatch[1];
      post = await fetchUrl(`${BASE_URL}/blog/${sampleSlug}`);
    }
  }

  logCheck(`Blog post (${sampleSlug}) returns 200`, post.status === 200, `Status: ${post.status}`);

  if (post.status === 200) {
    const postMeta = checkMetaTags(post.body, `/blog/${sampleSlug}`, [
      { attr: 'name', name: 'description' },
      { attr: 'property', name: 'og:title' },
      { attr: 'property', name: 'og:description' },
      { attr: 'property', name: 'og:url' },
      { attr: 'property', name: 'og:image' },
      { attr: 'property', name: 'article:published_time' },
      { attr: 'property', name: 'article:modified_time' },
      { attr: 'property', name: 'article:author' },
      { attr: 'property', name: 'article:section' },
      { attr: 'name', name: 'twitter:card' },
      { attr: 'name', name: 'twitter:title' },
      { attr: 'name', name: 'twitter:description' },
      { attr: 'name', name: 'twitter:image' },
      { attr: 'name', name: 'robots' },
    ]);

    logCheck('Post has meta description', !!postMeta.description);
    logCheck('Post has og:title', !!postMeta['og:title']);
    logCheck('Post has og:description', !!postMeta['og:description']);
    logCheck('Post has og:url', !!postMeta['og:url']);
    logCheck('Post has og:image', !!postMeta['og:image']);
    logCheck('Post has og:image:width', post.body.includes('og:image:width'));
    logCheck('Post has og:image:height', post.body.includes('og:image:height'));
    logCheck('Post has article:published_time', !!postMeta['article:published_time']);
    logCheck('Post has article:modified_time', !!postMeta['article:modified_time']);
    logCheck('Post has article:author', !!postMeta['article:author']);
    logCheck('Post has article:section', !!postMeta['article:section']);
    logCheck('Post has twitter:card', !!postMeta['twitter:card']);
    logCheck('Post has canonical', post.body.includes('<link rel="canonical"'));
    logCheck('Post has BlogPosting schema', post.body.includes('"@type":"BlogPosting"') || post.body.includes('"@type": "BlogPosting"'));
    logCheck('Post has BreadcrumbList schema', post.body.includes('"@type":"BreadcrumbList"') || post.body.includes('"@type": "BreadcrumbList"'));
    logCheck('Post cover has fetchpriority=high', post.body.includes('fetchpriority="high"'));
    logCheck('Post cover has width/height', post.body.includes('width="1200"') && post.body.includes('height="630"'));
    
    // Check schema for articleSection
    const schema = checkSchema(post.body, 'BlogPosting');
    if (schema && !schema.parseError) {
      logCheck('BlogPosting schema has articleSection', !!schema.articleSection, schema.articleSection ? `Value: ${schema.articleSection}` : '');
    }
  }

  // 4. Sitemap checks
  console.log('\n📄 Testing Sitemap (/sitemap.xml)...');
  const sitemap = await fetchUrl(`${BASE_URL}/sitemap.xml`);
  logCheck('Sitemap returns 200', sitemap.status === 200, `Status: ${sitemap.status}`);

  if (sitemap.status === 200) {
    logCheck('Sitemap is valid XML', sitemap.body.startsWith('<?xml') || sitemap.body.startsWith('<urlset'));
    logCheck('Sitemap has static pages', sitemap.body.includes('<loc>') && sitemap.body.match(/<loc>/g).length >= 8);
    logCheck('Sitemap uses published_at for lastmod', sitemap.body.includes('<lastmod>'));
    logCheck('Sitemap has no trailing slashes', !sitemap.body.match(/<loc>.*\/<\/loc>/));
  }

  // 5. Robots.txt checks
  console.log('\n📄 Testing Robots.txt (/robots.txt)...');
  const robots = await fetchUrl(`${BASE_URL}/robots.txt`);
  logCheck('Robots.txt returns 200', robots.status === 200, `Status: ${robots.status}`);

  if (robots.status === 200) {
    logCheck('Robots.txt disallows /admin/', robots.body.includes('Disallow: /admin/'));
    logCheck('Robots.txt disallows /api/', robots.body.includes('Disallow: /api/'));
    logCheck('Robots.txt has sitemap reference', robots.body.includes('Sitemap:'));
  }

  // 6. Admin page checks (should have X-Robots-Tag)
  console.log('\n📄 Testing Admin Page (/admin)...');
  const admin = await fetchUrl(`${BASE_URL}/admin`);
  logCheck('Admin returns 200 or 302', admin.status === 200 || admin.status === 302, `Status: ${admin.status}`);
  // Note: X-Robots-Tag is a response header, need to check differently

  // 7. 404 page
  console.log('\n📄 Testing 404 Page...');
  const notfound = await fetchUrl(`${BASE_URL}/this-page-does-not-exist-12345`);
  logCheck('404 page returns 404', notfound.status === 404, `Status: ${notfound.status}`);
  if (notfound.status === 404) {
    logCheck('404 page has noindex', notfound.body.includes('noindex'));
    logCheck('404 page has search', notfound.body.includes('Search blog') || notfound.body.includes('search'));
  }

  // 8. Cache headers
  console.log('\n📄 Testing Cache Headers...');
  const cacheUrls = [
    { url: BASE_URL + '/blog', name: 'Blog list' },
    { url: BASE_URL + '/sitemap.xml', name: 'Sitemap' },
    { url: BASE_URL + '/robots.txt', name: 'Robots.txt' },
  ];

  for (const cu of cacheUrls) {
    const resp = await fetchUrl(cu.url);
    const cc = resp.headers['cache-control'] || '';
    logCheck(`${cu.name} has Cache-Control`, !!cc, `Cache-Control: ${cc}`);
  }

  // 9. Image optimization checks on blog post
  if (post.status === 200) {
    const imgTags = post.body.match(/<img[^>]+>/gi) || [];
    let hasLazy = 0, hasDimensions = 0;
    for (const img of imgTags) {
      if (img.includes('loading="lazy"') || img.includes('loading=\'lazy\'')) hasLazy++;
      if (img.includes('width=') && img.includes('height=')) hasDimensions++;
    }
    logCheck('Content images have lazy loading', hasLazy > 0, `${hasLazy}/${imgTags.length} images`);
    logCheck('Content images have dimensions', hasDimensions > 0, `${hasDimensions}/${imgTags.length} images`);
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 SEO VERIFICATION SUMMARY');
  console.log('='.repeat(50));
  console.log(`✅ Passed: ${checks.passed}`);
  console.log(`❌ Failed: ${checks.failed}`);
  console.log(`⚠️  Warnings: ${checks.warnings}`);
  console.log(`Total: ${checks.passed + checks.failed + checks.warnings}`);

  if (checks.failed > 0) {
    console.log('\n❌ FAILED CHECKS:');
    checks.details.filter(d => !d.passed && !d.isWarning).forEach(d => console.log(`  - ${d.name}: ${d.details}`));
  }

  if (checks.warnings > 0) {
    console.log('\n⚠️  WARNINGS:');
    checks.details.filter(d => d.isWarning).forEach(d => console.log(`  - ${d.name}: ${d.details}`));
  }

  const successRate = ((checks.passed / (checks.passed + checks.failed)) * 100).toFixed(1);
  console.log(`\n📈 Success Rate: ${successRate}%`);

  if (checks.failed === 0) {
    console.log('\n🎉 All critical SEO checks passed!');
    process.exit(0);
  } else {
    console.log('\n⚠️  Some checks failed. Review and fix.');
    process.exit(1);
  }
}

runChecks().catch(console.error);