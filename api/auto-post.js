/**
 * Blogger automation - Vercel Cron entrypoint (4 posts per week).
 *
 *   GET  /api/auto-post   (Vercel Cron; Authorization: Bearer <CRON_SECRET>)
 *                         a LIVE run also requires CRON_AUTOMATION_ENABLED=true
 *   POST /api/auto-post   (manual run or validation)
 *   ?action=validate      read-only diagnostics; never publishes or writes
 *   ?action=preview       safe dry run: generates an article preview in memory,
 *                         never writes history, creates a draft, notifies or publishes
 *   ?action=probe         verifies history storage write; never publishes
 *   ?action=run           default: publish one original post LIVE when the
 *                         AUTO_PUBLISH_ENABLED approval gate is true
 *                         (scheduled GET runs additionally require
 *                         CRON_AUTOMATION_ENABLED=true)
 *
 * Schedule: 0 5 * * 1,3,5,0 UTC = 10:30 AM Asia/Kolkata (IST) on
 * Monday, Wednesday, Friday and Sunday (4 posts/week).
 * One run key per IST date. History prefers Supabase
 * public.site_settings.ai_agent when a server-writable key is configured and
 * falls back to a compact internal Blogger draft otherwise.
 */

const crypto = require('node:crypto');
const blogger = require('./_lib/blogger.js');
const auto = require('./_lib/blog-automation.js');
const topics = require('./_lib/blog-topics.js');
const store = require('./_lib/automation-store.js');
const notify = require('./_lib/notify.js');
const bloggerState = require('./_lib/blogger-state.js');
const { uploadFromUrl, isConfigured: cloudinaryConfigured } = require('./_lib/cloudinary.js');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
const GROQ_PREFERRED_MODELS = [
  'openai/gpt-oss-120b',
  'llama-3.3-70b-versatile',
  'moonshotai/kimi-k2-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'qwen/qwen3-32b',
  'openai/gpt-oss-20b',
  'llama-3.1-8b-instant',
];
const RUN_BUDGET_MS = 50000;
const WEEKLY_POST_LIMIT = 4;
const AUTOMATION_SCHEDULE = Object.freeze({
  cron_utc: '0 5 * * 1,3,5,0',
  timezone: 'Asia/Kolkata',
  days_ist: ['Monday', 'Wednesday', 'Friday', 'Sunday'],
  time_ist: '10:30 AM',
  hobby_window_ist: '10:30 AM - 11:29 AM',
  posts_per_day: 1,
  posts_per_week: 4,
});

let groqModelsCache = null;

class StageError extends Error {
  constructor(stage, message, meta = {}) {
    super(message);
    this.name = 'StageError';
    this.stage = stage;
    this.meta = meta;
  }
}

function log(step, message) {
  const safe = auto.redactSecrets(String(message || '')).replace(/\s+/g, ' ').slice(0, 500);
  console.log(`[auto-post][${new Date().toISOString()}][${step}] ${safe}`);
}

function logFailure(step, error) {
  log(step, `ERROR: ${auto.describeError(error).message}`);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function siteUrl() {
  return String(
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://naina-jangra.vercel.app'
  ).trim().replace(/\/+$/, '');
}

function send(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(status).json(body);
}

function cronSecret() {
  return String(process.env.CRON_SECRET || process.env.Cron_Secret || '').trim();
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  if (left.length !== right.length || !left.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function verifyAuth(req) {
  const secret = cronSecret();
  if (!secret) return { ok: false, status: 500, error: 'CRON_SECRET is not configured on the server' };
  const match = /^Bearer\s+(.+)$/i.exec(String(req.headers.authorization || ''));
  if (!match) return { ok: false, status: 401, error: 'Authorization header missing' };
  if (!safeEqual(match[1].trim(), secret)) return { ok: false, status: 401, error: 'Invalid cron secret' };
  return { ok: true };
}

// Live publishing is intentionally approval-gated. Missing, false or any value
// other than "true" keeps both Vercel Cron and manual run requests non-publishing.
function autoPublishEnabled() {
  return String(process.env.AUTO_PUBLISH_ENABLED || '').trim().toLowerCase() === 'true';
}

// Scheduled publishing has a second independent gate. Enabling the manual
// approval gate for a single approved test must not activate the Vercel Cron
// schedule until CRON_AUTOMATION_ENABLED is explicitly set to true and deployed.
function cronAutomationEnabled() {
  return String(process.env.CRON_AUTOMATION_ENABLED || '').trim().toLowerCase() === 'true';
}

function weekKeyForRunKey(runKey) {
  const date = new Date(`${String(runKey || '')}T12:00:00+05:30`);
  return Number.isNaN(date.getTime()) ? '' : auto.weekKeyIST(date);
}

function weeklyPublishedCount(state, runKey) {
  const targetWeek = weekKeyForRunKey(runKey);
  if (!targetWeek) return 0;
  const publishedKeys = new Set();
  for (const item of (state && Array.isArray(state.history) ? state.history : [])) {
    if (!item || item.status !== 'published') continue;
    const key = String(item.run_key || item.date_ist || '').trim();
    if (!key || weekKeyForRunKey(key) !== targetWeek) continue;
    publishedKeys.add(key);
  }
  return publishedKeys.size;
}

function readBody(req) {
  let body = req.body;
  if (Buffer.isBuffer(body)) body = body.toString('utf8');
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (_) { body = {}; }
  }
  return body && typeof body === 'object' ? body : {};
}

function remainingBudget(startedAt, reserveMs = 0) {
  return RUN_BUDGET_MS - (Date.now() - startedAt) - reserveMs;
}

function upsertHistoryRecord(state, record) {
  state.history = Array.isArray(state.history) ? state.history : [];
  const index = state.history.findIndex(item => item && item.run_key === record.run_key);
  if (index >= 0) state.history[index] = { ...state.history[index], ...record };
  else state.history.push(record);
  state.history = state.history.slice(-store.HISTORY_LIMIT);
}

function historyRecordForDay(state, runKey) {
  return (state.history || []).find(item => item && item.run_key === runKey) || null;
}

function summarizeNotification(result) {
  if (!result) return { ok: false, skipped: true, channels: [] };
  return {
    ok: Boolean(result.ok),
    skipped: Boolean(result.skipped),
    channels: (result.channels || []).map(channel => ({
      channel: channel.channel,
      ok: Boolean(channel.ok),
      ...(channel.error ? { error: String(channel.error).slice(0, 160) } : {}),
    })),
  };
}

function isRetryableError(error) {
  if (!error) return false;
  const kind = error.kind || '';
  if (['config', 'auth', 'permission', 'notfound'].includes(kind)) return false;
  const status = Number(error.status || (error.response && error.response.status) || 0);
  if (status === 400 || status === 401 || status === 403 || status === 404) return false;
  if (status === 429 || status >= 500) return true;
  if (status === 0) return true;
  return true;
}

async function retryCall(fn, { label, delays = [1500, 3000], deadlineAt = Infinity }) {
  let lastError;
  for (let attempt = 0; attempt < delays.length + 1; attempt += 1) {
    try {
      return await fn(attempt + 1);
    } catch (error) {
      lastError = error;
      if (attempt >= delays.length || !isRetryableError(error)) break;
      const delay = delays[attempt];
      if (Date.now() + delay > deadlineAt) break;
      log('retry', `${label} attempt ${attempt + 1} failed (${auto.describeError(error).message}); retrying in ${delay}ms`);
      await sleep(delay);
    }
  }
  throw lastError;
}

// ---------------------------------------------------------------------------
// Topic research
// ---------------------------------------------------------------------------

async function researchTopic(topic, timeoutMs) {
  const base = {
    ok: false,
    source: 'none',
    query: topic.researchQuery || topic.title,
    relatedQuestions: [],
    relatedSearches: [],
    topTitles: [],
    fetched_at: auto.isoNow(),
  };
  if (!String(process.env.SERPAPI_KEY || '').trim()) {
    return { ...base, reason: 'SERPAPI_KEY not configured; using curated topic angles' };
  }

  try {
    const url = new URL('https://serpapi.com/search.json');
    url.searchParams.set('engine', 'google');
    url.searchParams.set('q', base.query);
    url.searchParams.set('hl', 'en');
    url.searchParams.set('gl', 'in');
    url.searchParams.set('num', '5');
    url.searchParams.set('api_key', process.env.SERPAPI_KEY);
    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(Math.max(1500, Math.min(7000, timeoutMs))),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`SerpAPI HTTP ${res.status}`);
    const data = await res.json();
    const relatedQuestions = (data.related_questions || [])
      .map(item => auto.singleLine(item && (item.question || item.title), 160))
      .filter(Boolean).slice(0, 6);
    const relatedSearches = (data.related_searches || [])
      .map(item => auto.singleLine(typeof item === 'string' ? item : item && item.query, 120))
      .filter(Boolean).slice(0, 8);
    const topTitles = (data.organic_results || [])
      .map(item => auto.singleLine(item && item.title, 140))
      .filter(Boolean).slice(0, 5);
    const ok = relatedQuestions.length + relatedSearches.length + topTitles.length > 0;
    return {
      ...base,
      ok,
      relatedQuestions,
      relatedSearches,
      topTitles,
      ...(ok ? {} : { reason: 'SerpAPI returned no related research signals' }),
    };
  } catch (error) {
    return { ...base, error: auto.describeError(error).message.slice(0, 300) };
  }
}

// ---------------------------------------------------------------------------
// AI topic fallback + article generation
// ---------------------------------------------------------------------------

async function discoverGroqModels(key, timeoutMs) {
  if (Array.isArray(groqModelsCache)) return groqModelsCache;
  const res = await fetch(GROQ_MODELS_URL, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(Math.max(2000, Math.min(8000, timeoutMs))),
  });
  if (!res.ok) throw new Error(`Groq models HTTP ${res.status}`);
  const data = await res.json();
  const ids = (Array.isArray(data && data.data) ? data.data : [])
    .map(item => item && typeof item.id === 'string' ? item.id.trim() : '')
    .filter(Boolean);
  groqModelsCache = ids;
  return ids;
}

function chooseGroqModels(envModel, available) {
  const out = [];
  const add = model => {
    if (model && !out.includes(model)) out.push(model);
  };
  if (envModel) add(envModel);
  const list = Array.isArray(available) ? available : [];
  if (list.length) {
    for (const preferred of GROQ_PREFERRED_MODELS) {
      if (list.includes(preferred)) add(preferred);
    }
    for (const id of list) {
      if (!/(whisper|tts|guard|embed|moderation|playai|allam|vision|audio|realtime|transcrib|speech)/i.test(id)) add(id);
    }
  } else {
    for (const preferred of GROQ_PREFERRED_MODELS) add(preferred);
  }
  return out.slice(0, 6);
}

async function groqModelPlan(timeoutMs = 8000) {
  const key = String(process.env.GROQ_API_KEY || '').trim();
  if (!key) throw new Error('GROQ_API_KEY is not configured');
  const envModel = String(process.env.GROQ_MODEL || '').trim();
  let available = [];
  let warning = '';
  try {
    available = await discoverGroqModels(key, timeoutMs);
  } catch (error) {
    warning = auto.describeError(error).message;
  }
  const models = chooseGroqModels(envModel, available);
  if (!models.length) {
    throw new Error(`No Groq chat model is available${warning ? `: ${warning}` : ''}`);
  }
  return { models, available, warning, selected: models[0] };
}

async function callGroqJson(prompt, timeoutMs) {
  const key = String(process.env.GROQ_API_KEY || '').trim();
  if (!key) throw new Error('GROQ_API_KEY is not configured');
  const totalBudget = Math.max(5000, Math.min(32000, timeoutMs));
  const started = Date.now();
  const plan = await groqModelPlan(Math.min(6000, totalBudget));
  let lastModelError = '';

  for (const model of plan.models) {
    const remaining = totalBudget - (Date.now() - started);
    if (remaining < 4000) break;
    let res;
    try {
      res = await fetch(GROQ_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: 'You are a careful SEO editor and original writer. Return valid JSON only.' },
            { role: 'user', content: prompt },
          ],
          max_tokens: 8000,
          temperature: 0.65,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(Math.max(5000, remaining)),
      });
    } catch (error) {
      throw new Error(`Groq request failed: ${auto.describeError(error).message}`);
    }

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const modelUnavailable = res.status === 404 ||
        /model_not_found|does not exist|do not have access/i.test(text);
      if (modelUnavailable) {
        lastModelError = `${model} unavailable (HTTP ${res.status})`;
        continue;
      }
      const extra = auto.redactSecrets(text.replace(/\s+/g, ' ').slice(0, 260));
      throw new Error(`Groq HTTP ${res.status}${extra ? `: ${extra}` : ''}`);
    }
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : '';
    if (!content || !String(content).trim()) throw new Error('Groq returned an empty response');
    const parsed = auto.parseJsonObject(content);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Groq response was not a JSON object');
    }
    if (model !== plan.selected) log('article', `Using fallback Groq model ${model}`);
    return parsed;
  }

  throw new Error(`Groq model unavailable${lastModelError ? `: ${lastModelError}` : ''}`);
}

async function generateFreshTopic({ existingTitles, usedKeywords, previousErrors = [], timeoutMs }) {
  const recentTitles = existingTitles.map(t => auto.singleLine(t, 100)).filter(Boolean).slice(-15);
  const prompt = `Choose ONE fresh, evergreen blog topic for Naina Jangra's blog.

Choose exactly one category from: ${topics.CATEGORIES.join('; ')}.
The topic must be useful for students, small business owners and beginner creators in India. It must not repeat or closely resemble any existing title or used keyword.

Existing titles to avoid:
${recentTitles.map(t => `- ${t}`).join('\n') || '- (none)'}

Used keywords to avoid:
${Array.from(usedKeywords).slice(-25).map(k => `- ${k}`).join('\n') || '- (none)'}

Return ONLY valid JSON with these keys:
{"title":"SEO-friendly title, 40-100 characters, includes the focus keyword","category":"one exact category from the list","keyword":"2-5 word natural focus keyword included in the title","imageQuery":"2-5 word safe stock photo search phrase","inlineImageQuery":"2-5 word different stock photo search phrase"}

Rules:
- Original evergreen topic, not news, not a statistic, not a product review.
- Simple Indian English; no clickbait, no ALL CAPS, no year unless essential.
${previousErrors.length ? `\nPrevious attempt failed. Fix these issues: ${previousErrors.join('; ')}` : ''}`;

  const raw = await callGroqJson(prompt, timeoutMs);
  const errors = [];
  const title = auto.singleLine(raw.title, 118);
  const category = topics.CATEGORIES.find(c => auto.normalizeText(c) === auto.normalizeText(raw.category)) || '';
  const keyword = auto.singleLine(raw.keyword || raw.focus_keyword, 80).toLowerCase();
  const keywordWords = keyword ? keyword.split(/\s+/).filter(Boolean) : [];

  if (title.length < 25 || title.length > 115) errors.push('title must be 25-115 characters');
  if (!category) errors.push('category must be one of the seven allowed categories');
  if (keywordWords.length < 2 || keywordWords.length > 5) errors.push('keyword must be 2-5 words');
  if (keyword && title && !auto.containsKeyword(title, keyword)) errors.push('title must include the keyword');
  if (keyword && usedKeywords.has(auto.normalizeText(keyword))) errors.push('keyword was already used');
  if (existingTitles.some(t => auto.areTitlesSimilar(title, t, 0.6))) errors.push('title is too similar to an existing title');

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    topic: {
      title,
      category,
      keyword,
      researchQuery: title,
      imageQuery: auto.singleLine(raw.imageQuery || raw.cover_image_query || keyword, 80) || keyword,
      inlineImageQuery: auto.singleLine(raw.inlineImageQuery || raw.inline_image_query || `${category} workspace`, 80) || `${category} workspace`,
      source: 'ai-fallback',
    },
  };
}

function buildArticlePrompt({ topic, research, existingTitles, previousErrors = [] }) {
  const recentTitles = existingTitles.map(t => auto.singleLine(t, 100)).filter(Boolean).slice(-10);
  const researchLines = [
    ...(research && research.relatedQuestions || []).map(q => `- Question readers may have: ${q}`),
    ...(research && research.relatedSearches || []).map(q => `- Related search: ${q}`),
  ].slice(0, 14);

  return `Write one original, useful, detailed blog article for Naina Jangra's blog.

Author context: Naina Jangra writes about websites, digital marketing, AI tools, personal branding and beginner-friendly online growth. Her readers include students, small business owners and new creators, mostly in India. Use simple Indian English. Do not invent personal stories, client results, awards, credentials, statistics, prices, dates, studies or quotes.

TOPIC DETAILS
- Planned title: ${topic.title}
- Category: ${topic.category}
- Focus keyword: ${topic.keyword}
- Topic source: ${topic.source || 'curated'}

RESEARCH SIGNALS (use only for coverage/angles; never copy wording, links or claims from them)
${researchLines.join('\n') || '- No external signals were available. Use only general, evergreen explanations and practical steps.'}

Existing titles to avoid duplicating:
${recentTitles.map(t => `- ${t}`).join('\n') || '- (none)'}

RETURN ONLY ONE VALID JSON OBJECT with exactly these keys:
{"title":"","meta_title":"","meta_description":"","excerpt":"","focus_keyword":"","labels":["","",""],"content_html":"","cover_image_query":"","inline_image_query":"","cover_alt":"","inline_alt":""}

STRICT REQUIREMENTS
1. title: SEO-friendly, 45-70 characters preferred (max 110), natural, no clickbait. It MUST contain the exact focus keyword "${topic.keyword}" as a natural phrase. Do not add a year.
2. meta_title: 45-60 characters and includes the focus keyword. meta_description: MUST be 140-158 characters when counted (hard limits 110-165), useful, includes the focus keyword naturally. Verify the character count before answering.
3. excerpt: 150-200 characters, plain text summary.
4. focus_keyword: exactly "${topic.keyword}".
5. labels: 3-5 short Blogger labels. Include "${topic.category}" first, then 2-4 specific labels (max 40 characters each).
6. content_html: original, full-length article of 1300-1600 words of visible text. The validator counts words after removing HTML tags and rejects anything under 900, and shorter drafts are rejected in practice, so do not stop early. Start with 2 substantial introduction paragraphs (NO heading). Then write at least 7 H2 sections and at least 3 H3 subsections. Each main section must have 2-3 developed paragraphs plus practical steps, an example, or a short checklist (include bullet lists in at least 3 sections). End with a conclusion/H2 such as "Final Thoughts" and a practical next-step checklist. Use only clean HTML tags: p, h2, h3, ul, ol, li, strong, em, blockquote, br. Do NOT use an H1 tag (the Blogger post title is the page's H1), images, links, scripts, styles, spans/divs, tables, iframes, markdown or code fences.
7. Use the focus keyword naturally in the title, in the introduction, in at least one H2 and a few times in the body (about one percent density, but write the phrase in words—never use the percent symbol). Use related terms instead of keyword stuffing.
8. Be genuinely helpful: explain the "why", give practical steps, include short examples or checklists, and answer relevant reader questions from the research signals without copying. Write like a thoughtful human editor, not generic AI filler. Use "you" and occasional "I" only for general editorial observations.
9. FACT SAFETY: Never include percent signs, percentages, numerical statistics, studies, surveys, reports, prices, currency amounts, user counts, quotes from people, or specific dates. Never write "100%" or phrases like "fully original" with a number. Do not invent facts. Prefer clear evergreen explanations and practical advice; use words like "complete", "fully" or "many" instead of numbers.
10. cover_image_query and inline_image_query: two DIFFERENT, safe stock-photo search phrases (2-5 words each) that fit the article, e.g. "keyword research laptop" or "blog planning notebook". Avoid sensitive, medical or violent imagery. inline_image_query should fit a middle section.
11. cover_alt and inline_alt: descriptive alt text, 8-16 words each, accurate to the image phrase and article, no keyword stuffing.
${previousErrors.length ? `\nPREVIOUS ATTEMPT FAILED VALIDATION. Fix every issue:\n- ${previousErrors.join('\n- ')}` : ''}

Return valid JSON only.`;
}

async function buildArticle({ topic, research, existingTitles, startedAt }) {
  const errorsHistory = [];
  let lastErrors = [];
  let lastResult = null;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const reserve = attempt === 1 ? 17000 : 14000;
    const budget = remainingBudget(startedAt, reserve);
    if (budget < 5000) {
      throw new StageError('article', 'Not enough time left in the serverless run to generate the article safely');
    }
    const timeoutMs = Math.min(attempt === 1 ? 28000 : 16000, budget);
    const prompt = buildArticlePrompt({
      topic,
      research,
      existingTitles,
      previousErrors: lastErrors,
    });

    let raw;
    try {
      raw = await callGroqJson(prompt, timeoutMs);
    } catch (error) {
      throw new StageError('article', `AI generation failed: ${auto.describeError(error).message}`);
    }

    const validation = auto.validateArticle(raw, topic);
    if (validation.ok) {
      const conflict = existingTitles.find(existing => auto.areTitlesSimilar(validation.article.title, existing, 0.6));
      if (!conflict) {
        log('article', `Generated "${validation.article.title}" (${validation.article.word_count} words, ${validation.article.h2_count} H2, ${validation.article.h3_count} H3, attempt ${attempt})`);
        return validation.article;
      }
      validation.ok = false;
      validation.errors.push(`title is too similar to existing post: "${conflict}"`);
    }

    lastResult = validation;
    lastErrors = validation.errors.slice(0, 8);
    errorsHistory.push(...lastErrors);
    log('article', `Validation failed on attempt ${attempt}: ${lastErrors.join('; ')}`);
  }

  const finalErrors = (lastResult && lastResult.errors) || errorsHistory;
  throw new StageError('article', `Article failed quality checks: ${finalErrors.slice(0, 8).join('; ')}`);
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

function categoryFallbackImage(category, kind, alt) {
  const fallback = auto.CATEGORY_FALLBACKS[category] || auto.CATEGORY_FALLBACKS['Blogging & Online Growth'];
  const path = kind === 'inline' ? fallback.inline : fallback.cover;
  const isPortrait = path.includes('naina-portrait.webp');
  return {
    url: `${siteUrl()}${path}`,
    width: isPortrait ? 600 : 1200,
    height: isPortrait ? 600 : 675,
    alt: alt || (kind === 'inline' ? fallback.inlineAlt : fallback.coverAlt),
    provider: 'category-fallback',
  };
}

async function fetchPixabayImage(query, timeoutMs) {
  const key = String(process.env.PIXABAY_API_KEY || '').trim();
  if (!key) throw new Error('PIXABAY_API_KEY is not configured');
  const url = new URL('https://pixabay.com/api/');
  url.searchParams.set('key', key);
  url.searchParams.set('q', query);
  url.searchParams.set('image_type', 'photo');
  url.searchParams.set('orientation', 'horizontal');
  url.searchParams.set('per_page', '20');
  url.searchParams.set('safesearch', 'true');
  url.searchParams.set('order', 'popular');

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(Math.max(1500, Math.min(6000, timeoutMs))),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Pixabay HTTP ${res.status}`);
  const data = await res.json();
  const hits = Array.isArray(data.hits) ? data.hits : [];
  if (!hits.length) throw new Error('Pixabay returned no images');
  const suitable = hits.find(hit => hit && (hit.largeImageURL || hit.webformatURL) &&
    Number(hit.imageWidth || 0) >= 800 && Number(hit.imageHeight || 0) >= 450);
  const image = suitable || hits.find(hit => hit && (hit.largeImageURL || hit.webformatURL));
  if (!image) throw new Error('Pixabay returned no usable image URL');
  return {
    url: image.largeImageURL || image.webformatURL,
    width: Number(image.imageWidth) || 1200,
    height: Number(image.imageHeight) || 675,
    pageUrl: image.pageURL || '',
  };
}

async function uploadToCloudinary(sourceUrl, publicId, timeoutMs) {
  if (!cloudinaryConfigured()) return null;
  let timer;
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Cloudinary upload timed out')), Math.max(2000, timeoutMs));
    });
    return await Promise.race([
      uploadFromUrl(sourceUrl, { folder: 'auto-blog-covers', public_id: publicId }),
      timeoutPromise,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function resolveImage({ kind, category, query, alt, runKey, timeoutMs, dryRun = false }) {
  const fallback = categoryFallbackImage(category, kind, alt);
  if (!String(process.env.PIXABAY_API_KEY || '').trim()) {
    log('image', `Pixabay not configured; using category fallback for ${kind} image`);
    return fallback;
  }

  try {
    const source = await fetchPixabayImage(query, timeoutMs);
    let uploaded = null;
    if (!dryRun) {
      try {
        uploaded = await uploadToCloudinary(
          source.url,
          `auto-${runKey}-${kind}-${Date.now()}`,
          Math.max(2000, Math.min(6000, timeoutMs - 1500))
        );
      } catch (error) {
        log('image', `Cloudinary ${kind} upload failed (${auto.describeError(error).message}); using category fallback`);
      }
    }

    if (uploaded && uploaded.secure_url) {
      const width = Number(uploaded.width) || 1200;
      const height = Number(uploaded.height) || Math.round(width * (source.height / source.width || 0.5625));
      return {
        url: uploaded.secure_url,
        width,
        height,
        alt: alt || fallback.alt,
        provider: 'pixabay+cloudinary',
        sourceImageUrl: source.url,
      };
    }
    // Never publish raw Pixabay /get/ URLs: they are hotlink-protected and start
    // returning HTTP 400 after a short time, leaving Blogger posts with broken
    // images. Use the bundled, same-origin category image instead.
    log('image', `Pixabay ${kind} image was not re-hosted; using bundled category fallback`);
    return fallback;
  } catch (error) {
    log('image', `Pixabay ${kind} image failed (${auto.describeError(error).message}); using category fallback`);
    return fallback;
  }
}

async function resolveImages({ article, topic, runKey, startedAt, dryRun = false }) {
  const timeoutMs = Math.max(2000, Math.min(7000, remainingBudget(startedAt, 9000)));
  const [coverImage, inlineImage] = await Promise.all([
    resolveImage({
      kind: 'cover',
      category: topic.category,
      query: article.cover_image_query,
      alt: article.cover_alt,
      runKey,
      timeoutMs,
      dryRun,
    }),
    resolveImage({
      kind: 'inline',
      category: topic.category,
      query: article.inline_image_query,
      alt: article.inline_alt,
      runKey,
      timeoutMs,
      dryRun,
    }),
  ]);

  // If both searches happened to pick the same source photo, use the curated
  // category fallback for the inline image so the article has two distinct images.
  if (inlineImage && coverImage && inlineImage.sourceImageUrl &&
      coverImage.sourceImageUrl && inlineImage.sourceImageUrl === coverImage.sourceImageUrl) {
    inlineImage = categoryFallbackImage(topic.category, 'inline', article.inline_alt);
  }
  return { coverImage, inlineImage };
}

// ---------------------------------------------------------------------------
// Publishing + verification
// ---------------------------------------------------------------------------

async function verifyPublicUrl(url, maxTotalMs = 8000) {
  if (!url) return 0;
  const started = Date.now();
  const fetchStatus = async timeoutMs => {
    try {
      let res = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NainaBlogAgent/1.0)' },
        signal: AbortSignal.timeout(Math.max(1500, timeoutMs)),
      });
      if (res.status === 405 || res.status === 501) {
        res = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NainaBlogAgent/1.0)' },
          signal: AbortSignal.timeout(Math.max(1500, timeoutMs)),
        });
      }
      return res.status;
    } catch (_) {
      return 0;
    }
  };

  let status = await fetchStatus(Math.min(5000, maxTotalMs));
  if (status !== 200 && Date.now() - started < maxTotalMs - 2500) {
    await sleep(800);
    status = await fetchStatus(Math.max(1500, maxTotalMs - (Date.now() - started)));
  }
  return status;
}

async function publishDraftWithRetry(postId, title, runKey) {
  const delays = [2000, 5000, 9000];
  let lastError;

  for (let attempt = 0; attempt < delays.length + 1; attempt += 1) {
    try {
      await blogger.publishPost(postId, null);
      // Verify using ADMIN view; do not trust the publish response alone.
      let post = null;
      try { post = await blogger.getPost(postId); } catch (_) { post = null; }
      if (post && String(post.status || '').toUpperCase() === 'LIVE' && post.url) {
        return post;
      }
      throw new Error('Blogger publish returned without a verified LIVE post URL');
    } catch (error) {
      lastError = error;
      // The request may have succeeded even if the response was lost. Check
      // before retrying so we never create a second post.
      try {
        const current = await blogger.getPost(postId);
        if (current && String(current.status || '').toUpperCase() === 'LIVE' && current.url) {
          log('verify', `Recovered LIVE status for post ${postId}`);
          return current;
        }
      } catch (_) {}
      try {
        const live = await blogger.listLivePosts(100);
        const match = live.find(item =>
          auto.areTitlesSimilar(item.title, title, 0.8) &&
          item.published &&
          auto.dateKeyIST(new Date(item.published)) === runKey
        );
        if (match) {
          log('verify', `Recovered live post by title for ${postId}`);
          return { id: match.id, title: match.title, url: match.url, status: 'LIVE', published: match.published };
        }
      } catch (_) {}

      if (attempt >= delays.length || !isRetryableError(error)) break;
      log('retry', `publish attempt ${attempt + 1} failed (${auto.describeError(error).message}); retrying in ${delays[attempt]}ms`);
      await sleep(delays[attempt]);
    }
  }
  throw lastError;
}

async function finalizePublished({ state, runKey, baseRecord, post, startedAt }) {
  const now = auto.isoNow();
  const postId = String(post && post.id || baseRecord.post_id || '').trim();
  const url = String(post && post.url || baseRecord.url || '').trim();
  const status = String(post && post.status || '').toUpperCase();
  if (!postId || !url) throw new StageError('verify', 'Blogger did not return a post ID and URL', baseRecord);
  if (status !== 'LIVE') throw new StageError('verify', `Blogger post status is ${status || 'unknown'}, not LIVE`, { ...baseRecord, post_id: postId, url });

  const verificationBudget = Math.max(3000, Math.min(8000, 57000 - (Date.now() - startedAt)));
  const httpStatus = await verifyPublicUrl(url, verificationBudget);

  const record = {
    ...baseRecord,
    run_key: runKey,
    run_id: `daily-${runKey}`,
    date_ist: runKey,
    status: 'published',
    post_id: postId,
    url,
    published_at: (post && post.published) || baseRecord.published_at || now,
    verified_status: 'LIVE',
    verified_at: now,
    http_status: httpStatus,
    http_ok: httpStatus === 200,
    error: null,
    duration_ms: Date.now() - startedAt,
    updated_at: now,
  };

  upsertHistoryRecord(state, record);
  state.last_run = now;
  state.last_status = 'published';
  state.last_run_key = runKey;
  state.last_published_date = runKey;
  state.last_title = record.title || '';
  state.last_url = url;
  state.last_post_id = postId;
  state.last_error = null;
  state.last_success_at = now;
  store.appendLog(state, 'info', 'published', `Published "${record.title || ''}" (${postId}) at ${url}; HTTP ${httpStatus || 0}`);
  const saved = await store.saveAgentState(state);
  if (!saved.ok) log('history', `Final history save failed: ${saved.error}`);

  record.history_saved = saved.ok;
  if (!saved.ok) record.history_error = saved.error;
  const notification = await notify.sendNotification({ ...record, status: 'published' });
  const notificationSummary = summarizeNotification(notification);
  record.notification = notificationSummary;

  if (saved.ok) {
    upsertHistoryRecord(state, record);
    const second = await store.saveAgentState(state);
    if (!second.ok) log('history', `Notification log save failed: ${second.error}`);
  }

  if (!record.http_ok) {
    log('verify', `Blogger reports LIVE for ${postId}, but public URL check returned HTTP ${httpStatus || 0}`);
  }
  log('done', `Published "${record.title || ''}" (${record.word_count || 0} words) -> ${url}`);

  return {
    statusCode: 200,
    body: {
      ok: true,
      status: 'published',
      run_key: runKey,
      title: record.title || '',
      slug: record.slug || '',
      category: record.category || '',
      focus_keyword: record.focus_keyword || '',
      meta_title: record.meta_title || '',
      meta_description: record.meta_description || '',
      labels: record.labels || [],
      internal_links: record.internal_links || [],
      word_count: record.word_count || 0,
      post_id: postId,
      url,
      verified_status: 'LIVE',
      http_status: httpStatus,
      http_ok: httpStatus === 200,
      images: {
        cover: record.cover_image || null,
        inline: record.inline_image || null,
      },
      research: {
        source: record.research && record.research.source || 'none',
        related_questions: (record.research && record.research.related_questions || []).length,
        related_searches: (record.research && record.research.related_searches || []).length,
      },
      history_saved: saved.ok,
      ...(saved.backend ? { history_backend: saved.backend } : {}),
      ...(saved.ok ? {} : { history_error: saved.error }),
      notification: notificationSummary,
      duration_ms: record.duration_ms,
      timezone: 'Asia/Kolkata',
    },
  };
}

function buildBaseRecord({ article, topic, research, coverImage, inlineImage, relatedLinks = [], runKey }) {
  const now = auto.isoNow();
  return {
    run_key: runKey,
    run_id: `daily-${runKey}`,
    date_ist: runKey,
    schedule_slot_ist: runKey,
    status: 'running',
    title: article.title,
    slug: article.slug,
    category: topic.category,
    topic_title: topic.title,
    topic_source: topic.source || 'curated',
    focus_keyword: article.focus_keyword || topic.keyword,
    meta_title: article.meta_title,
    meta_description: article.meta_description,
    excerpt: article.excerpt,
    labels: article.labels,
    word_count: article.word_count,
    h2_count: article.h2_count,
    h3_count: article.h3_count,
    internal_links: Array.isArray(relatedLinks) ? relatedLinks : [],
    post_id: '',
    url: '',
    draft_url: '',
    cover_image: coverImage || null,
    inline_image: inlineImage || null,
    research: {
      source: research && research.source || 'none',
      query: research && research.query || topic.researchQuery || topic.title,
      ok: Boolean(research && research.ok),
      related_questions: research && research.relatedQuestions || [],
      related_searches: research && research.relatedSearches || [],
      top_titles: research && research.topTitles || [],
      fetched_at: research && research.fetched_at || now,
    },
    created_at: now,
    updated_at: now,
    error: null,
  };
}

function duplicateTitleConflict(title, existingTitles, threshold = 0.6) {
  return existingTitles.find(existing => auto.areTitlesSimilar(title, existing, threshold)) || '';
}

// ---------------------------------------------------------------------------
// Scheduled run
// ---------------------------------------------------------------------------

async function handleRunFailure({ error, state, runKey, startedAt, stage }) {
  const stageName = (error && error.stage) || stage || 'run';
  const message = auto.describeError(error).message;
  const meta = (error && error.meta) || {};
  let historySaved = false;
  let historyBackend = '';
  let notification;
  let failedRecord = null;

  if (state) {
    const now = auto.isoNow();
    const existing = historyRecordForDay(state, runKey) || {};
    const postId = String((error && error.postId) || meta.post_id || existing.post_id || '').trim();
    failedRecord = {
      ...existing,
      ...meta,
      run_key: runKey,
      run_id: `daily-${runKey}`,
      date_ist: runKey,
      status: postId ? 'publish_failed' : 'failed',
      stage: stageName,
      error: message.slice(0, 1200),
      post_id: postId,
      duration_ms: Date.now() - startedAt,
      failed_at: now,
      updated_at: now,
    };
    upsertHistoryRecord(state, failedRecord);
    state.last_run = now;
    state.last_status = 'failed';
    state.last_run_key = runKey;
    state.last_error = message.slice(0, 800);
    state.last_stage = stageName;
    state.last_failed_at = now;
    store.appendLog(state, 'error', stageName, message);

    const saved = await store.saveAgentState(state);
    historySaved = saved.ok;
    historyBackend = saved.backend || '';
    if (!saved.ok) log('history', `Failure history save failed: ${saved.error}`);
    failedRecord.history_saved = historySaved;
    notification = await notify.sendNotification({ ...failedRecord, status: 'failed', error: message, stage: stageName });
    const summary = summarizeNotification(notification);
    failedRecord.notification = summary;
    if (historySaved) {
      upsertHistoryRecord(state, failedRecord);
      const second = await store.saveAgentState(state);
      if (!second.ok) log('history', `Failure notification log save failed: ${second.error}`);
    }
  } else {
    notification = await notify.sendNotification({
      run_key: runKey,
      status: 'failed',
      stage: stageName,
      title: meta.title || '',
      post_id: (error && error.postId) || meta.post_id || '',
      error: message,
    });
  }

  logFailure(stageName, error);
  return {
    statusCode: 500,
    body: {
      ok: false,
      status: failedRecord ? failedRecord.status : 'failed',
      run_key: runKey,
      stage: stageName,
      error: message,
      title: (failedRecord && failedRecord.title) || meta.title || '',
      post_id: (failedRecord && failedRecord.post_id) || (error && error.postId) || meta.post_id || '',
      history_saved: historySaved,
      ...(historyBackend ? { history_backend: historyBackend } : {}),
      notification: summarizeNotification(notification),
      duration_ms: Date.now() - startedAt,
    },
  };
}

async function executeRun(startedAt, { dryRun = false, scheduled = false } = {}) {
  const runKey = auto.dateKeyIST();
  let state = null;
  let stage = 'init';

  if (!dryRun && !autoPublishEnabled()) {
    log('skip', 'Live publishing is disabled (AUTO_PUBLISH_ENABLED is not true); no draft or post will be created');
    return {
      statusCode: 200,
      body: {
        ok: true,
        skipped: true,
        published: false,
        reason: 'auto_publish_disabled',
        run_key: runKey,
        live_publish_enabled: false,
        cron_automation_enabled: cronAutomationEnabled(),
        message: 'Live automatic publishing is disabled until AUTO_PUBLISH_ENABLED=true is explicitly set in Vercel Production and the project is redeployed. No history, draft, or post was created.',
      },
    };
  }

  if (!dryRun && scheduled && !cronAutomationEnabled()) {
    log('skip', 'Scheduled publishing is disabled (CRON_AUTOMATION_ENABLED is not true); no draft or post will be created');
    return {
      statusCode: 200,
      body: {
        ok: true,
        skipped: true,
        published: false,
        reason: 'cron_automation_disabled',
        run_key: runKey,
        live_publish_enabled: true,
        cron_automation_enabled: false,
        message: 'The scheduled Vercel Cron run is disabled until CRON_AUTOMATION_ENABLED=true is explicitly set in Vercel Production and the project is redeployed. No history, draft, or post was created.',
      },
    };
  }

  try {
    stage = 'history_read';
    const loaded = await store.loadAgentState();
    if (!loaded.ok) {
      throw new StageError('history_read', `History read failed: ${loaded.error || 'unknown error'}`);
    }
    state = loaded.state;

    const previous = historyRecordForDay(state, runKey);
    if (previous && previous.status === 'published') {
      log('skip', `Already published for ${runKey} (${previous.title || 'untitled'}); skipping duplicate run`);
      return {
        statusCode: 200,
        body: {
          ok: true,
          skipped: true,
          published: false,
          reason: 'already_published_today',
          run_key: runKey,
          message: 'One post per scheduled IST date only. This date is already published.',
          title: previous.title || '',
          post_id: previous.post_id || '',
          url: previous.url || '',
        },
      };
    }

    const weeklyPublished = weeklyPublishedCount(state, runKey);
    if (weeklyPublished >= WEEKLY_POST_LIMIT) {
      log('skip', `Weekly limit reached (${weeklyPublished}/${WEEKLY_POST_LIMIT}) for week ${weekKeyForRunKey(runKey)}; skipping ${runKey}`);
      return {
        statusCode: 200,
        body: {
          ok: true,
          skipped: true,
          published: false,
          reason: 'weekly_limit_reached',
          run_key: runKey,
          weekly_published: weeklyPublished,
          weekly_limit: WEEKLY_POST_LIMIT,
          message: `Weekly limit of ${WEEKLY_POST_LIMIT} published posts has already been reached for this IST week. No new post was created.`,
        },
      };
    }

    if (!dryRun) {
      // Preflight write: history must be writable before we touch Blogger.
      stage = 'history_write';
      state.last_run = auto.isoNow();
      state.last_status = 'running';
      state.last_run_key = runKey;
      state.last_error = null;
      const preflight = await store.saveAgentState(state);
      if (!preflight.ok) {
        // We know history is not writable; do not publish an untracked post.
        state = null;
        throw new StageError('history_write', `History write failed: ${preflight.error || 'unknown error'}`);
      }
      store.appendLog(state, 'info', 'start', `Scheduled run started for ${runKey}`);
      await store.saveAgentState(state);

      // Reuse a draft created earlier for this IST date by a failed publish
      // attempt. This is the key retry-safety behavior: no second draft/post
      // is created, even though Vercel Cron may retry a failed invocation.
      const pending = historyRecordForDay(state, runKey);
      if (pending && pending.post_id && ['draft_created', 'publish_failed'].includes(pending.status)) {
        log('pending', `Found earlier draft/post for ${runKey}: ${pending.post_id}; checking its status`);
        let existing = null;
        try {
          existing = await blogger.getPost(pending.post_id);
        } catch (error) {
          if (error && error.kind === 'notfound') {
            existing = null;
          } else {
            throw new StageError('pending_draft', `Could not read earlier draft: ${auto.describeError(error).message}`, pending);
          }
        }
        if (existing && String(existing.status || '').toUpperCase() === 'LIVE') {
          return await finalizePublished({ state, runKey, baseRecord: pending, post: existing, startedAt });
        }
        if (existing && String(existing.status || '').toUpperCase() === 'DRAFT') {
          let post;
          try {
            post = await publishDraftWithRetry(pending.post_id, pending.title || existing.title || '', runKey);
          } catch (error) {
            error.stage = 'publish';
            error.postId = pending.post_id;
            error.meta = { ...pending, post_id: pending.post_id };
            throw error;
          }
          return await finalizePublished({ state, runKey, baseRecord: pending, post, startedAt });
        }
        if (existing) {
          throw new StageError('pending_draft', `Earlier post has unexpected status ${existing.status || 'unknown'}`, pending);
        }
        log('pending', 'Earlier draft no longer exists; continuing with a fresh topic');
      }
    }

    // Fresh or existing titles: Blogger live + draft, Supabase portfolio, history.
    stage = 'dedupe';
    const [livePosts, drafts] = await Promise.all([
      blogger.listLivePosts(100),
      blogger.listDrafts(100),
    ]);
    const portfolioResult = await store.getPortfolioPosts(500);
    if (!portfolioResult.ok) {
      log('dedupe', `Portfolio title read warning: ${portfolioResult.error}`);
    }

    const existingTitles = [];
    const usedKeywords = new Set();
    for (const post of [...livePosts, ...drafts]) {
      if (post && post.title && !bloggerState.isStateDraftTitle(post.title)) existingTitles.push(post.title);
    }
    for (const post of portfolioResult.posts || []) {
      if (post && post.title) existingTitles.push(post.title);
    }
    for (const item of state.history || []) {
      if (!item) continue;
      if (item.title) existingTitles.push(item.title);
      if (['published', 'draft_created', 'publish_failed', 'running'].includes(item.status)) {
        const keyword = auto.normalizeText(item.focus_keyword || item.keyword || '');
        if (keyword) usedKeywords.add(keyword);
      }
    }

    stage = 'topic';
    let topic = topics.selectTopic({
      existingTitles,
      history: state.history,
      usedKeywords,
      dateKey: runKey,
    });
    if (topic) {
      log('topic', `Selected curated topic "${topic.title}" (${topic.category})`);
    } else {
      const budget = remainingBudget(startedAt, 24000);
      if (budget < 6000) throw new StageError('topic', 'Curated backlog exhausted and not enough time to generate a fresh topic');
      let fresh = null;
      let topicErrors = [];
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        try {
          const result = await generateFreshTopic({
            existingTitles,
            usedKeywords,
            previousErrors: topicErrors,
            timeoutMs: Math.min(14000, 20000, budget),
          });
          if (result.ok) { fresh = result.topic; break; }
          topicErrors = result.errors;
          log('topic', `Fresh topic attempt ${attempt} rejected: ${result.errors.join('; ')}`);
        } catch (error) {
          topicErrors = [auto.describeError(error).message];
          log('topic', `Fresh topic attempt ${attempt} failed: ${topicErrors[0]}`);
        }
      }
      if (!fresh) throw new StageError('topic', `Curated backlog exhausted and fresh topic generation failed: ${topicErrors.join('; ')}`);
      topic = fresh;
      log('topic', `Selected AI-generated topic "${topic.title}" (${topic.category})`);
    }

    stage = 'research';
    const research = await researchTopic(topic, Math.max(2000, Math.min(7000, remainingBudget(startedAt, 19000))));
    if (research.ok) {
      log('research', `SerpAPI signals: ${research.relatedQuestions.length} questions, ${research.relatedSearches.length} related searches`);
    } else {
      log('research', `Research fallback (${auto.describeError({ message: research.error || research.reason || 'no signals' }).message})`);
    }

    stage = 'article';
    const article = await buildArticle({
      topic,
      research,
      existingTitles,
      startedAt,
    });

    stage = 'images';
    const { coverImage, inlineImage } = await resolveImages({ article, topic, runKey, startedAt, dryRun });
    if (!article.title || !article.title.trim()) {
      throw new StageError('images', 'Refusing to publish because title is empty');
    }
    log('images', `Images ready: cover=${coverImage.provider}, inline=${inlineImage.provider}`);

    // Fresh duplicate check immediately before creating anything on Blogger.
    stage = 'publish';
    const [liveNow, draftsNow] = await Promise.all([
      blogger.listLivePosts(100),
      blogger.listDrafts(100),
    ]);
    const relatedLinks = auto.selectRelatedPosts(article, liveNow);
    const finalHtml = auto.buildFinalHtml(article, coverImage, inlineImage, relatedLinks);
    if (!finalHtml.trim()) {
      throw new StageError('images', 'Refusing to publish because final HTML is empty');
    }
    if (relatedLinks.length) {
      log('links', `Selected ${relatedLinks.length} relevant internal link(s) from existing Blogger posts`);
    }

    const conflict = duplicateTitleConflict(article.title, [
      ...liveNow.map(p => p && p.title || ''),
      ...draftsNow
        .filter(p => p && !bloggerState.isStateDraftTitle(p.title))
        .map(p => p && p.title || ''),
    ].filter(Boolean), 0.6);
    if (conflict) {
      const liveMatch = liveNow.find(p =>
        p && auto.areTitlesSimilar(p.title, article.title, 0.72) &&
        p.published && auto.dateKeyIST(new Date(p.published)) === runKey
      );
      if (liveMatch) {
        if (dryRun) {
          return {
            statusCode: 200,
            body: {
              ok: true,
              dry_run: true,
              skipped: true,
              published: false,
              reason: 'already_published_today',
              run_key: runKey,
              title: liveMatch.title || '',
              post_id: liveMatch.id || '',
              url: liveMatch.url || '',
              message: 'A matching live post already exists for this IST date; nothing was written or published.',
            },
          };
        }
        const baseRecord = buildBaseRecord({ article, topic, research, coverImage, inlineImage, relatedLinks, runKey });
        baseRecord.post_id = liveMatch.id || '';
        baseRecord.url = liveMatch.url || '';
        log('dedupe', `Recovered a live post published today: ${liveMatch.id || 'unknown'}`);
        return await finalizePublished({
          state,
          runKey,
          baseRecord,
          post: { ...liveMatch, status: 'LIVE' },
          startedAt,
        });
      }
      throw new StageError('duplicate', `Similar title already exists on Blogger: "${conflict}"`);
    }

    const baseRecord = buildBaseRecord({ article, topic, research, coverImage, inlineImage, relatedLinks, runKey });
    if (dryRun) {
      log('preview', `Preview generated "${baseRecord.title}" (${baseRecord.word_count} words, ${baseRecord.h2_count} H2, ${baseRecord.h3_count} H3, ${relatedLinks.length} internal links); nothing written or published`);
      return {
        statusCode: 200,
        body: {
          ...baseRecord,
          ok: true,
          dry_run: true,
          published: false,
          status: 'preview',
          history_saved: false,
          content_html: finalHtml,
          schedule: AUTOMATION_SCHEDULE,
          note: 'Preview only: no Blogger draft was created, no history was saved, no notification was sent, and nothing was published.',
        },
      };
    }
    const deadlineAt = startedAt + RUN_BUDGET_MS;

    let created;
    try {
      created = await retryCall(
        () => blogger.createDraft(article.title, finalHtml, article.labels, null),
        { label: 'createDraft', delays: [1500, 3500], deadlineAt }
      );
    } catch (error) {
      throw new StageError('publish', `Could not create Blogger draft: ${auto.describeError(error).message}`, baseRecord);
    }
    if (!created || !created.id) {
      throw new StageError('publish', 'Blogger did not return a draft post ID', baseRecord);
    }
    log('draft', `Draft created: ${created.id} (${created.url || 'no-url-yet'})`);

    const draftRecord = {
      ...baseRecord,
      status: 'draft_created',
      post_id: created.id,
      draft_url: created.url || '',
      draft_created_at: auto.isoNow(),
      updated_at: auto.isoNow(),
    };
    upsertHistoryRecord(state, draftRecord);
    state.last_status = 'draft_created';
    state.last_run_key = runKey;
    state.last_post_id = created.id;
    state.last_title = article.title;
    store.appendLog(state, 'info', 'draft', `Draft created: ${created.id}`);
    const draftSaved = await store.saveAgentState(state);
    if (!draftSaved.ok) log('history', `Draft history save warning: ${draftSaved.error}`);

    let post;
    try {
      post = await publishDraftWithRetry(created.id, article.title, runKey);
    } catch (error) {
      error.stage = 'publish';
      error.postId = created.id;
      error.meta = { ...draftRecord, post_id: created.id };
      throw error;
    }

    return await finalizePublished({ state, runKey, baseRecord: draftRecord, post, startedAt });
  } catch (error) {
    if (dryRun) {
      const stageName = (error && error.stage) || stage || 'run';
      logFailure(stageName, error);
      return {
        statusCode: 500,
        body: {
          ok: false,
          dry_run: true,
          published: false,
          status: 'preview_failed',
          run_key: runKey,
          stage: stageName,
          error: auto.describeError(error).message,
        },
      };
    }
    return await handleRunFailure({ error, state, runKey, startedAt, stage });
  }
}

// ---------------------------------------------------------------------------
// Read-only validation
// ---------------------------------------------------------------------------

async function runValidation() {
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), ...(detail ? { detail: String(detail).slice(0, 300) } : {}) });

  const secret = cronSecret();
  add('CRON_SECRET', Boolean(secret), secret ? 'present' : 'missing');

  const required = ['GROQ_API_KEY', 'SERPAPI_KEY', 'PIXABAY_API_KEY'];
  for (const name of required) add(name, Boolean(String(process.env[name] || '').trim()), String(process.env[name] || '').trim() ? 'present' : 'missing');
  add('CLOUDINARY_UPLOAD', true,
    cloudinaryConfigured()
      ? 'configured'
      : (String(process.env.CLOUDINARY_URL || '').trim()
        ? 'placeholder/invalid URL; images use bundled category fallback URLs'
        : 'not configured; images use bundled category fallback URLs'));

  try {
    const plan = await groqModelPlan(8000);
    add('GROQ_CHAT_MODEL', Boolean(plan.selected),
      `${plan.selected}; available=${plan.available.length}; models=${plan.available.slice(0, 20).join(', ')}${plan.warning ? `; listWarning=${plan.warning}` : ''}`);
  } catch (error) {
    add('GROQ_CHAT_MODEL', false, auto.describeError(error).message);
  }

  const bEnv = blogger.envStatus();
  for (const name of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'BLOGGER_BLOG_ID']) {
    add(name, bEnv[name], bEnv[name] ? 'present' : 'missing');
  }

  const storage = store.storageInfo();
  add('SUPABASE_URL', Boolean(String(process.env.SUPABASE_URL || '').trim()), process.env.SUPABASE_URL ? 'present' : 'missing');
  add('HISTORY_WRITE', storage.historyWriteReady,
    `backend=${storage.preferredBackend}; supabaseKey=${storage.writeKeyKind}; bloggerFallback=${storage.bloggerFallbackReady ? 'ready' : 'not-ready'}`);

  const channels = notify.channelStatus();
  const configuredChannels = Object.entries(channels).filter(([, on]) => on).map(([name]) => name);
  add('NOTIFICATION_CHANNEL', configuredChannels.length > 0, configuredChannels.join(', ') || 'none configured (configure NTFY_TOPIC or a webhook/email)');

  // Blogger OAuth refresh + blog lookup (read-only).
  let blogInfo = null;
  try {
    const token = await blogger.refreshAccessToken();
    add('BLOGGER_OAUTH', Boolean(token), 'access token refreshed');
    blogInfo = await blogger.getBlogInfo();
    add('BLOGGER_BLOG', Boolean(blogInfo && blogInfo.id), `blog=${(blogInfo && blogInfo.name) || ''}; url=${(blogInfo && blogInfo.url) || ''}`);
  } catch (error) {
    add('BLOGGER_OAUTH', false, auto.describeError(error).message);
  }

  // Blogger read access + current counts.
  try {
    const [live, drafts] = await Promise.all([blogger.listLivePosts(100), blogger.listDrafts(100)]);
    const articleDrafts = drafts.filter(item => !bloggerState.isStateDraftTitle(item && item.title));
    const internalStateDrafts = drafts.length - articleDrafts.length;
    add('BLOGGER_READ', true,
      `live=${live.length}; drafts=${articleDrafts.length}${internalStateDrafts ? `; internalStateDrafts=${internalStateDrafts}` : ''}`);
  } catch (error) {
    add('BLOGGER_READ', false, auto.describeError(error).message);
  }

  // Supabase read-only checks.
  try {
    const loaded = await store.loadAgentState();
    add('SUPABASE_READ', loaded.ok, loaded.ok
      ? `backend=${loaded.backend || 'unknown'}; history=${loaded.state.history.length}; logs=${loaded.state.logs.length}; rawType=${loaded.rawType || 'null'}`
      : loaded.error);
    if (loaded.ok) {
      const last = loaded.state.history[loaded.state.history.length - 1];
      add('SUPABASE_STATE', true, last
        ? `backend=${loaded.backend || 'unknown'}; lastRun=${last.run_key || ''}; lastStatus=${last.status || ''}`
        : `ready (history empty; backend=${loaded.backend || 'unknown'})`);
    }
  } catch (error) {
    add('SUPABASE_READ', false, auto.describeError(error).message);
  }

  try {
    const portfolio = await store.getPortfolioPosts(1);
    add('SUPABASE_BLOG_READ', portfolio.ok, portfolio.ok ? `postsSample=${portfolio.posts.length}` : portfolio.error);
  } catch (error) {
    add('SUPABASE_BLOG_READ', false, auto.describeError(error).message);
  }

  const allOk = checks.every(check => check.ok);
  const livePublishingEnabled = autoPublishEnabled();
  const cronPublishingEnabled = cronAutomationEnabled();
  return {
    ok: allOk,
    checks,
    timestamp: auto.isoNow(),
    timezone: AUTOMATION_SCHEDULE.timezone,
    schedule: '0 5 * * 1,3,5,0 UTC = 10:30 AM IST on Monday, Wednesday, Friday and Sunday (4 posts/week)',
    schedule_details: AUTOMATION_SCHEDULE,
    live_publish_enabled: livePublishingEnabled,
    cron_automation_enabled: cronPublishingEnabled,
    ready_for_manual_live: allOk && livePublishingEnabled,
    ready_for_live: allOk && livePublishingEnabled && cronPublishingEnabled,
    publishing_gate: {
      env: 'AUTO_PUBLISH_ENABLED',
      enabled: livePublishingEnabled,
      status: livePublishingEnabled ? 'enabled' : 'disabled_until_explicit_approval',
    },
    cron_publishing_gate: {
      env: 'CRON_AUTOMATION_ENABLED',
      enabled: cronPublishingEnabled,
      status: cronPublishingEnabled ? 'enabled' : 'disabled_until_explicit_approval',
    },
    weekly_post_limit: WEEKLY_POST_LIMIT,
    preview_action: 'available (?action=preview; non-writing, non-publishing)',
    storage,
    notificationChannels: channels,
    blog: blogInfo,
  };
}

// ---------------------------------------------------------------------------
// Non-publishing storage probe
// ---------------------------------------------------------------------------

async function runWriteProbe() {
  const loaded = await store.loadAgentState();
  if (!loaded.ok) {
    return {
      ok: false,
      error: loaded.error || 'Could not read Supabase history state',
      storage: store.storageInfo(),
      timestamp: auto.isoNow(),
    };
  }
  const state = loaded.state;
  state.last_write_probe_at = auto.isoNow();
  store.appendLog(state, 'info', 'setup', 'Write probe: history storage write verified (no article published)');
  const saved = await store.saveAgentState(state);
  return {
    ok: Boolean(saved.ok),
    ...(saved.ok
      ? { mode: saved.mode, backend: saved.backend || '' }
      : { error: saved.error || 'History write failed' }),
    read_backend: loaded.backend || '',
    live_publish_enabled: autoPublishEnabled(),
    cron_automation_enabled: cronAutomationEnabled(),
    storage: store.storageInfo(),
    history_count: state.history.length,
    logs_count: state.logs.length,
    timestamp: auto.isoNow(),
  };
}

// ---------------------------------------------------------------------------
// HTTP entrypoint
// ---------------------------------------------------------------------------

module.exports = async function handler(req, res) {
  const startedAt = Date.now();
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (!['GET', 'POST'].includes(req.method)) {
    return send(res, 405, { ok: false, error: 'Only GET and POST are allowed' });
  }

  const auth = verifyAuth(req);
  if (!auth.ok) return send(res, auth.status, { ok: false, error: auth.error });

  const body = readBody(req);
  const rawAction = (req.query && req.query.action) || body.action || 'run';
  const action = String(Array.isArray(rawAction) ? rawAction[0] : rawAction || 'run').trim().toLowerCase();

  try {
    if (action === 'validate') {
      const result = await runValidation();
      return send(res, result.ok ? 200 : 500, result);
    }
    if (action === 'preview') {
      const result = await executeRun(startedAt, { dryRun: true });
      return send(res, result.statusCode, result.body);
    }
    if (action === 'probe') {
      const result = await runWriteProbe();
      return send(res, result.ok ? 200 : 500, result);
    }
    if (action !== 'run') {
      return send(res, 400, { ok: false, error: 'Unknown action. Use action=run, action=preview, action=validate or action=probe.' });
    }
    // Vercel Cron uses GET. Manual live runs must use POST so enabling the
    // manual publishing gate cannot trigger scheduled automation on its own.
    const scheduled = req.method === 'GET';
    log('request', `Authorized ${req.method} ${scheduled ? 'scheduled' : 'manual'} run request received`);
    const result = await executeRun(startedAt, { scheduled });
    return send(res, result.statusCode, result.body);
  } catch (error) {
    const message = auto.describeError(error).message;
    log('fatal', `Unhandled error: ${message}`);
    return send(res, 500, { ok: false, status: 'failed', error: message, duration_ms: Date.now() - startedAt });
  }
};
