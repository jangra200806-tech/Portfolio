#!/usr/bin/env node
'use strict';

/**
 * Unit checks for the AI Blog Agent upgrade (no network / no database writes).
 * Run: node scripts/test-blog-agent-upgrade.js
 */

const agent = require('../api/blog-agent.js');
const I = agent._internal;
const fs = require('fs');
const path = require('path');

let passed = 0, failed = 0;
function check(name, condition, detail) {
  if (condition) { passed++; console.log('PASS ' + name); }
  else { failed++; console.log('FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}

const filler = 'A practical article should explain one clear idea, show a useful example and invite the reader to take one small next step. ';
function longContent() {
  let out = '## Start With One Clear Idea\n' + filler.repeat(5).trim() + '\n\n### A Useful Example\n' + filler.repeat(5).trim() + '\n\n## Next Steps\n' + filler.repeat(4).trim();
  return out;
}

// 1. normalizeArticle fills SEO fields, preserves headings, computes read time and cover
const raw = {
  title: 'A Very Long Title About Making A Simple Website Without Any Coding Skills At All',
  slug: 'Test Article Slug!!',
  category: 'Vibe Coding',
  excerpt: 'A short excerpt about building a simple website without code.',
  meta_title: 'This meta title is deliberately far too long for a search result and should be trimmed at a word boundary to stay within sixty characters',
  meta_description: 'This meta description is deliberately far too long for a search result and should be trimmed at a word boundary to stay within the one hundred and sixty character limit for descriptions used by search engines.',
  keywords: ['Website', 'No-Code', 'website', 'AI Tools'],
  cover_alt: '',
  read_time: 99,
  content: longContent()
};
const normalized = I.normalizeArticle(raw, 'Vibe Coding');
check('title trimmed', normalized.title.length <= 120);
check('slug generated', normalized.slug === 'test-article-slug');
check('meta_title <= 60', normalized.meta_title.length <= 60 && normalized.meta_title.length > 10, normalized.meta_title + ' (' + normalized.meta_title.length + ')');
check('meta_description <= 160', normalized.meta_description.length <= 160 && normalized.meta_description.length > 20, String(normalized.meta_description.length));
check('keywords deduplicated', normalized.keywords.length === 3);
check('content keeps markdown headings', normalized.content.includes('## Start With One Clear Idea') && normalized.content.includes('### A Useful Example'));
check('content HTML headings converted', I.normalizeContent('<h2>Section</h2><p>Hello world.</p>').includes('## Section'));
check('read time computed, not copied', normalized.read_time >= 1 && normalized.read_time < 20 && normalized.read_time !== 99);
check('cover auto-suggested', normalized.cover_url === '/assets/images/blog/no-code-website.jpg', normalized.cover_url);
check('cover alt generated', normalized.cover_alt.length > 10 && normalized.cover_alt.length <= 140);
check('cover dims captured', normalized.cover_image_width === 1200 && normalized.cover_image_height === 630);
check('word count field', normalized.word_count >= 200);

// 2. Minimum content guard
let shortThrew = false;
try { I.normalizeArticle({ title: 'Short article', content: 'Too short.', category: 'AI' }, 'AI'); } catch (e) { shortThrew = /chhota|words/.test(e.message); }
check('thin content rejected', shortThrew);

// 3. Meta title building
const longTitle = 'Why Small Shops in Kaithal Need a Clear Website Before Festive Season';
const mt = I.buildMetaTitle(longTitle, '');
check('generated meta title <= 60', mt.length <= 60 && mt.length > 10, mt);
const exact = I.buildMetaTitle('Some Title', 'Custom SEO Title That Is Under Limit');
check('custom meta title kept', exact === 'Custom SEO Title That Is Under Limit');

// 4. Cover suggestions for every topic/category
const coverCases = [
  ['About Naina Jangra: Website Builder', 'About Me', '/assets/images/blog/naina-portrait.webp'],
  ['Why Small Businesses in Kaithal Need a Website', 'Small Business', '/assets/images/blog/kaithal-shop.jpg'],
  ['Prompt Engineering Guide', 'AI', '/assets/images/blog/prompt-engineering.jpg'],
  ['How to Make Your Own Chatbot With AI', 'AI', '/assets/images/blog/chatbot-code.jpg'],
  ['YouTube Algorithm Explained', 'Digital Marketing', '/assets/images/blog/youtube-algorithm.jpg'],
  ['What Is ChatGPT?', 'AI', '/assets/images/blog/chatgpt-ai.jpg'],
  ['What Is SEO?', 'Digital Marketing', '/assets/images/blog/seo.jpg'],
  ['How to Make a Website Without Coding', 'Vibe Coding', '/assets/images/blog/no-code-website.jpg'],
  ['How I Built a School Website Using Vibe Coding', 'Vibe Coding', '/assets/images/blog/vibe-coding.jpg'],
  ['Digital Marketing for Beginners', 'Digital Marketing', '/assets/images/blog/digital-marketing.jpg'],
  ['A Completely New Topic', 'AI', '/assets/images/blog/chatgpt-ai.jpg'],
  ['A Completely New Topic', 'About Me', '/assets/images/blog/naina-portrait.webp'],
  ['A Completely New Topic', 'Small Business', '/assets/images/blog/kaithal-shop.jpg']
];
for (const [title, category, expected] of coverCases) {
  const got = I.suggestCover(title, category);
  check('cover suggestion: ' + title.slice(0, 28), got === expected, got);
}
check('portrait dims', JSON.stringify(I.coverDimensions('/assets/images/blog/naina-portrait.webp')) === '{"width":600,"height":600}');
check('landscape dims', JSON.stringify(I.coverDimensions('/assets/images/blog/blog-og.jpg')) === '{"width":1200,"height":630}');

// 5. Duplicate detection (exact + near-duplicate + metadata + excerpt + slug)
const existing = [
  { slug: 'what-is-prompt-engineering-a-simple-guide', title: 'What Is Prompt Engineering? A Simple Guide', meta_title: 'Prompt Engineering Guide', excerpt: 'Learn to write clear instructions for AI tools and get better results.' },
  { slug: 'how-to-make-a-website-without-coding', title: 'How to Make a Website Without Coding', meta_title: 'Make a Website Without Coding', excerpt: 'Discover how to build a website by describing it to AI tools.' }
];
const baseArticle = { slug: 'new-post', title: 'A Fresh Article About Local Shops', meta_title: 'Fresh Article | Naina', excerpt: 'A completely new summary about something different for local shops.' };
check('distinct article allowed', I.findDuplicateArticle(baseArticle, existing) === null);
check('duplicate slug caught', I.findDuplicateArticle({ ...baseArticle, slug: 'how-to-make-a-website-without-coding' }, existing).type === 'slug');
check('duplicate title caught', I.findDuplicateArticle({ ...baseArticle, title: 'What Is Prompt Engineering? A Simple Guide' }, existing).type === 'title');
check('near duplicate title caught', I.findDuplicateArticle({ ...baseArticle, title: 'What Is Prompt Engineering? Simple Guide' }, existing).type === 'similar_title');
check('duplicate meta_title caught', I.findDuplicateArticle({ ...baseArticle, meta_title: 'Prompt Engineering Guide' }, existing).type === 'meta_title');
check('meta_title matching another title caught', I.findDuplicateArticle({ ...baseArticle, meta_title: 'What Is Prompt Engineering? A Simple Guide' }, existing).type === 'meta_title');
check('duplicate excerpt caught', I.findDuplicateArticle({ ...baseArticle, excerpt: 'Learn to write clear instructions for AI tools and get better results.' }, existing).type === 'excerpt');
check('own slug ignored on improve', I.findDuplicateArticle({ ...baseArticle, slug: 'how-to-make-a-website-without-coding', title: 'How to Make a Website Without Coding' }, existing, { ignoreSlug: 'how-to-make-a-website-without-coding' }) === null);
check('other duplicate still caught when improving', I.findDuplicateArticle({ ...baseArticle, slug: 'own-post', title: 'What Is Prompt Engineering? A Simple Guide' }, existing, { ignoreSlug: 'own-post' }).type === 'title');

// 6. Body arrays merged with fetched rows
const rows = I.existingRowsFromBody({ existingTitles: ['Old Title'], existingSlugs: ['old-slug'], existingMetaTitles: ['Old Meta'] }, [{ slug: 'db-slug', title: 'DB Title' }]);
check('existing rows merged', rows.length === 4 && rows.some(r => r.slug === 'db-slug') && rows.some(r => r.title === 'Old Title') && rows.some(r => r.slug === 'old-slug') && rows.some(r => r.meta_title === 'Old Meta'));
const fromBody = I.findDuplicateArticle(baseArticle, I.existingRowsFromBody({ existingTitles: ['Old Title'], existingSlugs: ['old-slug'], existingMetaTitles: ['Old Meta'] }, []));
check('body duplicate title caught', I.findDuplicateArticle({ ...baseArticle, title: 'Old Title' }, I.existingRowsFromBody({ existingTitles: ['Old Title'] }, [])).type === 'title');
check('body duplicate slug caught', I.findDuplicateArticle({ ...baseArticle, slug: 'old-slug' }, I.existingRowsFromBody({ existingSlugs: ['old-slug'] }, [])).type === 'slug');
check('body duplicate meta caught', I.findDuplicateArticle({ ...baseArticle, meta_title: 'Old Meta' }, I.existingRowsFromBody({ existingMetaTitles: ['Old Meta'] }, [])).type === 'meta_title');

// 7. Admin UI wiring: publish requires explicit review checkbox and new fields exist
const adminJs = fs.readFileSync(path.join(__dirname, '..', 'admin', 'blog-agent.js'), 'utf8');
check('admin has review checkbox', adminJs.includes('id="aibReview"') && adminJs.includes('Human review required before publishing'));
check('publish blocked without review', /if \(published\)[\s\S]*?aibReview[\s\S]*?return;/.test(adminJs));
check('draft save remains available', adminJs.includes('button type="button" class="btn sec" id="aibDraft"'));
check('admin has SEO fields', adminJs.includes('id="aibMetaTitle"') && adminJs.includes('id="aibCoverAlt"') && adminJs.includes('id="aibMeta"'));
check('admin sends duplicate lists', adminJs.includes('existingTitles: state.existingTitles') && adminJs.includes('existingSlugs: state.existingSlugs') && adminJs.includes('existingMetaTitles: state.existingMetaTitles'));
check('admin uploads and stores cover', adminJs.includes('uploadCover()') && adminJs.includes('cover_image_width') && adminJs.includes('cover_image_alt'));
check('admin resets review after apply/save', (adminJs.match(/checked = false/g) || []).length >= 2);
check('server publish/draft defaults preserved', /published: !!published/.test(adminJs) && /status: published \? "published" : "draft"/.test(adminJs));
check('server duplicate checks before saving', adminJs.indexOf('await findDuplicate(article)') < adminJs.indexOf('await uploadCover()'));
check('agent api rate limit / auth unchanged', fs.readFileSync(path.join(__dirname, '..', 'api', 'blog-agent.js'), 'utf8').includes('verifyAdmin(req)') && fs.readFileSync(path.join(__dirname, '..', 'api', 'blog-agent.js'), 'utf8').includes('RATE_LIMIT = 20'));
check('auto-publish remains false', !/AUTO_PUBLISH\s*=\s*['"]?true/i.test(adminJs));

async function runApiTests() {
  const origFetch = global.fetch;
  const origEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL, SUPABASE_KEY: process.env.SUPABASE_KEY, SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY, AI_MODEL: process.env.AI_MODEL
  };
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_KEY = 'test-anon-key';
  process.env.ANTHROPIC_API_KEY = 'test-key';
  process.env.AI_MODEL = 'claude-test';

  const jsonResponse = (obj, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => obj });
  const existingDb = [{ slug: 'existing-article-slug', title: 'Existing Article Title', meta_title: 'Existing Article Meta Title', excerpt: 'An existing excerpt that is long enough to trigger the duplicate summary check in tests.' }];
  let modelQueue = [];
  let modelCalls = 0;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith('/auth/v1/user')) return jsonResponse({ id: 'test-admin-user' });
    if (u.includes('/rest/v1/rpc/is_admin')) return jsonResponse(true);
    if (u.includes('/rest/v1/blog_posts?select=slug,title,meta_title,excerpt')) return jsonResponse(existingDb);
    if (u.includes('api.anthropic.com')) {
      modelCalls++;
      const next = modelQueue.shift();
      if (!next) throw new Error('unexpected model call');
      return jsonResponse({ content: [{ type: 'text', text: typeof next === 'string' ? next : JSON.stringify(next) }] });
    }
    throw new Error('unexpected mock fetch: ' + u);
  };

  const content = '## What to Check First\n' + 'A clear test explains one useful idea, shows a practical example and asks the reader to check the result before publishing anything online. '.repeat(16).trim() + '\n\n### A Small Example\n' + 'Try one change at a time and test it in a browser so you can see the real result before you continue. '.repeat(8).trim() + '\n\n## Final Thoughts\n' + 'Keep the page focused, check every link and update the content when your details change. '.repeat(5).trim();
  const uniqueArticle = {
    title: 'How to Test a Local Business Website Before Sharing It',
    slug: 'how-to-test-a-local-business-website-before-sharing-it',
    category: 'Vibe Coding', excerpt: 'A practical checklist for testing a local business website before you share the link.',
    meta_title: 'Test a Local Business Website Before Sharing', meta_description: 'A practical checklist to test a local business website before sharing it: mobile layout, links, contact details, images and clear content.',
    keywords: ['Website Testing', 'Small Business', 'Vibe Coding'], cover_alt: 'Illustration of a local business website checklist being tested on a laptop and phone',
    read_time: 99, content
  };
  const dupArticle = { ...uniqueArticle, title: 'Existing Article Title', slug: 'existing-article-slug', meta_title: 'Existing Article Meta Title' };

  function callHandler(body) {
    return new Promise(async (resolve) => {
      const res = {
        statusCode: 200, headers: {}, body: undefined,
        status(code) { this.statusCode = code; return this; },
        setHeader(k, v) { this.headers[k.toLowerCase()] = v; return this; },
        json(obj) { this.body = obj; resolve(this); return this; },
        end(s) { if (s !== undefined) this.body = s; resolve(this); return this; }
      };
      await agent({ method: 'POST', headers: { authorization: 'Bearer test-token' }, body }, res);
    });
  }

  try {
    // Successful generate with unique SEO metadata and deterministic cover
    modelQueue = [uniqueArticle];
    modelCalls = 0;
    let r = await callHandler({ action: 'generate', topic: 'Testing a local website', focusKeyword: 'website testing', category: 'Vibe Coding', length: 'medium', language: 'english', existingTitles: [] });
    check('API generate returns 200', r.statusCode === 200, r.statusCode + ' ' + JSON.stringify(r.body));
    check('API generate returns article', r.body && r.body.article && r.body.article.title === uniqueArticle.title);
    check('API generate returns featured image', r.body.featured_image === '/assets/images/blog/kaithal-shop.jpg', r.body.featured_image);
    check('API generated meta_title <= 60', r.body.article.meta_title.length <= 60 && r.body.article.meta_title.length > 10);
    check('API generated meta_description <= 160', r.body.article.meta_description.length <= 160 && r.body.article.meta_description.length > 40);
    check('API generated cover alt', r.body.article.cover_alt.length > 10 && r.body.article.cover_alt.length <= 140);
    check('API generated read time computed', r.body.article.read_time !== 99 && r.body.article.read_time >= 1);
    check('API generated content has headings', r.body.article.content.includes('## What to Check First') && r.body.article.content.includes('### A Small Example'));
    check('API generated word_count >= 200', r.body.article.word_count >= 200);
    check('API generate calls model once when unique', modelCalls === 1);
    check('API success includes rate headers', r.headers['x-ratelimit-limit'] === '20');

    // Duplicate first output triggers one corrective retry and succeeds
    modelQueue = [dupArticle, uniqueArticle];
    modelCalls = 0;
    r = await callHandler({ action: 'generate', topic: 'Testing a local website', focusKeyword: 'website testing', category: 'Vibe Coding', length: 'medium', language: 'english', existingTitles: [] });
    check('API retries after duplicate', modelCalls === 2, String(modelCalls));
    check('API retry returns unique article', r.statusCode === 200 && r.body.article.title === uniqueArticle.title && r.body.article.slug === uniqueArticle.slug);

    // Persistent duplicate after retry returns 409 and no article
    modelQueue = [dupArticle, dupArticle];
    modelCalls = 0;
    r = await callHandler({ action: 'generate', topic: 'Testing a local website', focusKeyword: 'website testing', category: 'Vibe Coding', length: 'medium', language: 'english', existingTitles: [] });
    check('API duplicate after retry returns 409', r.statusCode === 409 && !r.body.article, r.statusCode + ' ' + JSON.stringify(r.body));
    check('API duplicate error explains conflict', r.body && /duplicate|milta-julta/i.test(r.body.error || ''));
    check('API duplicate retry makes two model calls', modelCalls === 2, String(modelCalls));

    // Improve action also rejects a duplicate title against another saved post
    modelQueue = [dupArticle];
    modelCalls = 0;
    r = await callHandler({
      action: 'improve',
      article: { title: 'My Draft Article About Local Shops', slug: 'my-draft-article', category: 'Small Business', excerpt: 'Draft excerpt', meta_description: 'Draft meta description', keywords: ['Draft'], read_time: 2, content },
      instruction: 'Make it clearer', existingTitles: []
    });
    check('API improve duplicate rejected with 409', r.statusCode === 409 && !r.body.article, r.statusCode + ' ' + JSON.stringify(r.body));

    // Generate missing auth token returns 401 before model call
    modelCalls = 0;
    const unauth = await new Promise(async (resolve) => {
      const res = { statusCode: 200, headers: {}, body: undefined, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k.toLowerCase()] = v; return this; }, json(o) { this.body = o; resolve(this); return this; }, end() { resolve(this); return this; } };
      await agent({ method: 'POST', headers: {}, body: { action: 'generate', topic: 'x' } }, res);
    });
    check('API missing auth rejected 401', unauth.statusCode === 401 && modelCalls === 0, unauth.statusCode + ' ' + JSON.stringify(unauth.body));
  } finally {
    global.fetch = origFetch;
    for (const [k, v] of Object.entries(origEnv)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
}

// 4. Render-time overlay for migration 005 review (no network / no database writes)
const seoOverlay = require('../api/_lib/blog-seo-upgrade.js');
check('Overlay timestamp matches 2026-12-28 release', seoOverlay.PENDING_CONTENT_UPDATED_AT === '2026-12-28T15:49:25.000Z', String(seoOverlay.PENDING_CONTENT_UPDATED_AT));
const chatgptOverlay = seoOverlay.applyPendingSeoUpgrade({
  slug: 'what-is-chatgpt-and-how-does-it-actually-work',
  cover_url: 'https://ffughegviaujhdatcmtt.supabase.co/storage/v1/object/public/media/blog/1797067382187-images__15_.jpg',
  external_references: null
});
check('Overlay replaces low-res ChatGPT cover', chatgptOverlay.cover_url === '/assets/images/blog/chatgpt-ai.jpg' && chatgptOverlay.cover_image_width === 1200 && chatgptOverlay.cover_image_height === 630, chatgptOverlay.cover_url);
check('Overlay sets pending content updated_at', chatgptOverlay.updated_at === '2026-12-28T15:49:25.000Z', String(chatgptOverlay.updated_at));
const chatbotOverlay = seoOverlay.applyPendingSeoUpgrade({
  slug: 'how-to-make-your-own-chatbot-with-ai',
  cover_url: 'https://ffughegviaujhdatcmtt.supabase.co/storage/v1/object/public/media/blog/1797067450466-images__16_.jpg',
  external_references: null
});
check('Overlay replaces low-res Chatbot cover', chatbotOverlay.cover_url === '/assets/images/blog/chatbot-code.jpg' && chatbotOverlay.cover_image_width === 1200 && chatbotOverlay.cover_image_height === 630, chatbotOverlay.cover_url);
const migratedRow = seoOverlay.applyPendingSeoUpgrade({
  slug: 'what-is-chatgpt-and-how-does-it-actually-work',
  external_references: '[]',
  cover_url: '/assets/images/blog/chatgpt-ai.jpg',
  meta_title: 'Database title',
  updated_at: '2026-12-29T00:00:00.000Z'
});
check('Overlay leaves migrated rows untouched', migratedRow.meta_title === 'Database title' && migratedRow.updated_at === '2026-12-29T00:00:00.000Z', JSON.stringify(migratedRow));

runApiTests().then(() => {
  console.log('\n' + '='.repeat(42));
  console.log('Blog agent upgrade checks: ' + passed + ' passed, ' + failed + ' failed');
  if (failed) process.exit(1);
}).catch(e => { console.error(e); process.exit(1); });
