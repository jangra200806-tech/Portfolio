/**
 * AI Blog Agent - Auto Post
 * Serverless route: POST /api/auto-post
 * 
 * Flow (har step try/catch mein):
 *   1. SerpAPI -> niche pick -> related_searches/related_questions se topic
 *   2. Blogger posts.list -> purane titles check (duplicate nahi hona chahiye)
 *   3. Groq (llama-3.3-70b-versatile) -> article JSON (title, htmlContent, labels, description, imageKeyword)
 *   4. Pixabay -> imageKeyword se image search -> pehli horizontal image
 *   5. Cloudinary -> image upload -> secure_url
 *   6. Blogger API -> isDraft=true (PUBLISH_MODE=draft) ya seedha publish (PUBLISH_MODE=live)
 * 
 * Security: Authorization: Bearer <CRON_SECRET> header chahiye.
 * 
 * Env vars: GROQ_API_KEY, PIXABAY_API_KEY, SERPAPI_KEY, CLOUDINARY_URL,
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN,
 *   BLOGGER_BLOG_ID, CRON_SECRET, PUBLISH_MODE
 */

const { google } = require('googleapis');
const { createDraft, publishPost, listLivePosts } = require('./blogger.js');
const { uploadFromUrl } = require('./cloudinary.js');

const NICHES = [
  "digital marketing tips",
  "AI tools for students",
  "web development for beginners",
  "BCA career",
  "prompt engineering",
  "social media content ideas",
];

function send(res, status, body) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  return res.status(status).json(body);
}

function log(step, message) {
  console.log(`[auto-post][${step}] ${message}`);
}

// ---------- Security ----------
function verifyCronSecret(req) {
  const header = String(req.headers.authorization || '');
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return { ok: false, status: 401, error: 'Authorization header missing' };
  const token = match[1].trim();
  if (!process.env.CRON_SECRET || token !== process.env.CRON_SECRET) {
    return { ok: false, status: 401, error: 'Invalid cron secret' };
  }
  return { ok: true };
}

// ---------- PART 1: SerpAPI Topic ----------
async function fetchTopic() {
  const niche = NICHES[Math.floor(Math.random() * NICHES.length)];
  log('topic', `Selected niche: ${niche}`);

  const serpUrl =
    `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(niche)}&api_key=${process.env.SERPAPI_KEY}`;
  const res = await fetch(serpUrl, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`SerpAPI error ${res.status}: ${text}`);
  }
  const data = await res.json();

  const candidates = [];
  for (const rs of (data.related_searches || [])) {
    if (rs.query) candidates.push(rs.query);
  }
  for (const rq of (data.related_questions || [])) {
    if (rq.question) candidates.push(rq.question);
  }

  if (!candidates.length) throw new Error('No related searches or questions from SerpAPI');

  // Random shuffle for variety
  candidates.sort(() => 0.5 - Math.random());
  const topic = candidates[0];
  log('topic', `Picked topic: ${topic}`);
  return topic;
}

// ---------- PART 1 continued: Duplicate title check ----------
function normalizeTitle(title) {
  return String(title || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ').trim();
}

function titlesAreSimilar(t1, t2) {
  const a = normalizeTitle(t1).split(/\s+/).filter(Boolean);
  const b = normalizeTitle(t2).split(/\s+/).filter(Boolean);
  if (!a.length || !b.length) return false;
  const common = a.filter(w => b.includes(w)).length;
  return common / Math.max(a.length, b.length) >= 0.6;
}

async function isTitleUnique(title) {
  const existing = await listLivePosts(100);
  const normalized = normalizeTitle(title);
  for (const p of (existing || [])) {
    if (titlesAreSimilar(title, p.title || '')) return false;
  }
  return true;
}

async function postedToday() {
  const existing = await listLivePosts(100);
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD UTC
  return (existing || []).some(p => {
    const pub = String(p.published || '');
    return pub.startsWith(today);
  });
}

// ---------- PART 2: Groq Article ----------
async function generateArticle(topic) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY not configured');

  const prompt = `You are an expert blog writer for Naina Jangra's blog. Write an original, human-sounding blog article in simple, student-friendly English (Indian context).

Topic: "${topic}"

Requirements:
- Output ONLY valid JSON object. No markdown fences, no commentary outside JSON.
- JSON fields: title, htmlContent, labels (array of 3-5 strings), description (meta description, max 160 chars), imageKeyword (English, 1-3 words).
- htmlContent: complete HTML body with <h2> headings and <p> tags. No <h1> tag. About 600-800 words.
- Write like a human, not copy-paste. Simple language for students.
- No fake statistics, quotes, or studies.

Return JSON: {"title":"...","htmlContent":"...","labels":["tag1","tag2","tag3"],"description":"...","imageKeyword":"..."}`;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4000,
      temperature: 0.7,
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Groq API error ${res.status}: ${text}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '';
  const clean = content.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
  return JSON.parse(clean);
}

// ---------- PART 3: Pixabay Image ----------
async function fetchPixabayImage(keyword) {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) throw new Error('PIXABAY_API_KEY not configured');

  const url =
    `https://pixabay.com/api/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(keyword)}&image_type=photo&orientation=horizontal&per_page=20&safesearch=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pixabay error ${res.status}: ${text}`);
  }
  const data = await res.json();

  const hits = data.hits || [];
  if (!hits.length) throw new Error('No images found on Pixabay');

  const image = hits[0];
  const imageUrl = image.webformatURL || image.largeImageURL;
  if (!imageUrl) throw new Error('No image URL from Pixabay');

  log('image', `Pixabay image found for "${keyword}": ${imageUrl}`);
  return imageUrl;
}

// ---------- PART 3 continued: Cloudinary Upload ----------
async function uploadImageToCloudinary(imageUrl) {
  if (!process.env.CLOUDINARY_URL) throw new Error('CLOUDINARY_URL not configured');

  const result = await uploadFromUrl(imageUrl, {
    folder: 'auto-blog-covers',
    public_id: `auto-${Date.now()}`,
  });

  const secureUrl = result.secure_url;
  log('image', `Cloudinary upload done: ${secureUrl}`);
  return secureUrl;
}

// ---------- PART 4: Blogger Publish ----------
async function publishToBlogger(article, imageUrl, publishMode) {
  const blogId = process.env.BLOGGER_BLOG_ID;
  if (!blogId) throw new Error('BLOGGER_BLOG_ID not configured');

  const body = {
    title: article.title,
    content:
      `<img src="${imageUrl}" alt="${article.title}" style="width:100%;max-width:800px;height:auto;display:block;margin:0 auto 20px;">\n\n` +
      article.htmlContent,
    labels: article.labels || [],
  };

  const isDraft = publishMode !== 'live';

  if (isDraft) {
    const created = await createDraft(article.title, body.content, body.labels, null);
    log('publish', `Draft created: ${created.id} (${created.url})`);
    return { status: 'draft', postId: created.id, url: created.url };
  }

  // Live publish: pehle draft, phir publish
  const created = await createDraft(article.title, body.content, body.labels, null);
  const published = await publishPost(created.id, null);
  log('publish', `Published live: ${published.id} (${published.url})`);
  return { status: 'live', postId: published.id, url: published.url };
}

// ---------- Main Handler ----------
module.exports = async function handler(req, res) {
  // Security check
  const auth = verifyCronSecret(req);
  if (!auth.ok) {
    return send(res, auth.status, { error: auth.error });
  }

  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Sirf POST request allowed hai.' });
  }

  const publishMode = process.env.PUBLISH_MODE || 'live';

  // Ek din me ek se zyada post na jaye
  try {
    const alreadyPosted = await postedToday();
    if (alreadyPosted) {
      log('cron', 'Skipped - post already published today');
      return send(res, 200, { skipped: 'already_posted_today', message: 'Ek din me sirf ek post publish hoti hai.' });
    }
  } catch (e) {
    log('cron', `Today-check failed: ${e.message}`);
    return send(res, 500, { error: `Today-check failed: ${e.message}`, step: 'today_check' });
  }

  try {
    // ---- PART 1: Topic from SerpAPI ----
    let topic;
    try {
      topic = await fetchTopic();
    } catch (e) {
      log('topic', `FAILED: ${e.message}`);
      return send(res, 500, { error: `Topic step failed: ${e.message}`, step: 'topic' });
    }

    // ---- PART 1 continued: Duplicate check ----
    let unique;
    try {
      unique = await isTitleUnique(topic);
      if (!unique) {
        log('topic', `Skipped - duplicate topic: ${topic}`);
        return send(res, 200, { skipped: 'duplicate_topic', topic });
      }
    } catch (e) {
      log('topic', `Title check failed: ${e.message}`);
      return send(res, 500, { error: `Title check failed: ${e.message}`, step: 'topic_check' });
    }

    // ---- PART 2: Article from Groq ----
    let article;
    try {
      article = await generateArticle(topic);
      log('article', `Generated: ${article.title}`);
    } catch (e) {
      log('article', `FAILED: ${e.message}`);
      return send(res, 500, { error: `Article step failed: ${e.message}`, step: 'article', topic });
    }

    // Check if Groq-generated title is already on Blogger
    try {
      const titleUnique = await isTitleUnique(article.title);
      if (!titleUnique) {
        log('article', `Skipped - duplicate title: ${article.title}`);
        return send(res, 200, { skipped: 'duplicate_title', title: article.title, topic });
      }
    } catch (e) {
      log('article', `Title uniqueness check failed: ${e.message}`);
      return send(res, 500, { error: `Title uniqueness check failed: ${e.message}`, step: 'title_check', topic, article });
    }

    // ---- Quality Check: 500 words min, title present, image URL, labels 3-5 ----
    function wordCount(html) {
      return String(html || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    }

    function isValidUrl(url) {
      try {
        new URL(url);
        return url.startsWith('http://') || url.startsWith('https://');
      } catch (_) {
        return false;
      }
    }

    let articleRetries = 0;
    while (articleRetries < 2) {
      const wc = wordCount(article.htmlContent);
      const titleOk = Boolean(article.title && article.title.trim());
      const labelsOk = Array.isArray(article.labels) && article.labels.length >= 3 && article.labels.length <= 5;
      const imageOk = Boolean(article.imageKeyword && article.imageKeyword.trim());

      if (wc >= 500 && titleOk && labelsOk && imageOk) break;

      articleRetries++;
      log('article', `Quality check failed (attempt ${articleRetries}): words=${wc}, title=${titleOk}, labels=${labelsOk}, imageKeyword=${imageOk}`);
      if (articleRetries >= 2) {
        return send(res, 400, {
          error: 'Article quality check failed after 2 retries',
          step: 'quality_check',
          topic,
          article: { title: article.title, words: wc, labelsCount: article.labels?.length, imageKeyword: article.imageKeyword }
        });
      }
      try {
        article = await generateArticle(topic);
        log('article', `Regenerated (attempt ${articleRetries}): ${article.title}`);
      } catch (e) {
        log('article', `Regenerate failed: ${e.message}`);
        return send(res, 500, { error: `Article regenerate failed: ${e.message}`, step: 'article_retry', topic });
      }
    }

    // ---- PART 3: Image from Pixabay + Cloudinary ----
    let imageUrl = '';
    try {
      const pixabayUrl = await fetchPixabayImage(article.imageKeyword || topic);
      imageUrl = await uploadImageToCloudinary(pixabayUrl);
    } catch (e) {
      log('image', `FAILED: ${e.message}`);
      return send(res, 500, { error: `Image step failed: ${e.message}`, step: 'image', topic, article });
    }

    // ---- PART 4: Publish to Blogger ----
    let publishResult;
    try {
      publishResult = await publishToBlogger(article, imageUrl, publishMode);
      log('publish', `Result: ${publishResult.status} - ${publishResult.url}`);
    } catch (e) {
      log('publish', `FAILED: ${e.message}`);
      return send(res, 500, { error: `Publish step failed: ${e.message}`, step: 'publish', topic, article, imageUrl });
    }

    return send(res, 200, {
      ok: true,
      message: `Auto-post complete: ${publishResult.status}`,
      publishMode,
      result: {
        topic,
        title: article.title,
        status: publishResult.status,
        postId: publishResult.postId,
        url: publishResult.url,
        imageUrl,
        labels: article.labels,
        description: article.description,
        imageKeyword: article.imageKeyword,
      },
    });
  } catch (e) {
    log('fatal', `Unhandled error: ${e.message}`);
    return send(res, 500, { error: e.message || 'Internal server error' });
  }
};
