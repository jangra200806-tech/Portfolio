const { google } = require('google');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

/**
 * AI Blog Agent - Auto-generates blog posts and publishes to Blogger
 *
 * Environment variables required:
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, BLOGGER_BLOG_ID
 *   GEMINI_API_KEY (for content generation)
 *   DRAFT_MODE=true/false  (default: true = drafts only)
 *   CLOUDINARY_URL (optional, for image upload)
 */

// ---------- Blogger API Client ----------
function buildAuth() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const blogId = process.env.BLOGGER_BLOG_ID;

  const missing = [];
  if (!clientId) missing.push('GOOGLE_CLIENT_ID');
  if (!clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (!refreshToken) missing.push('GOOGLE_REFRESH_TOKEN');
  if (!blogId) missing.push('BLOGGER_BLOG_ID');
  if (missing.length) {
    const err = new Error('Missing env var(s): ' + missing.join(', '));
    err.kind = 'config';
    throw err;
  }

  const auth = new google.auth.OAuth2(clientId, clientSecret, 'urn:ietf:wg:oauth:2.0:oob');
  auth.setCredentials({ refresh_token: refreshToken });
  return auth;
}

async function getAuth() {
  return buildAuth();
}

async function getBlogger() {
  const auth = await getAuth();
  return google.blogger({ version: 'v3', auth });
}

async function createDraft(title, contentHtml, labels, publishDate) {
  const blogger = await getBlogger();
  const body = {
    title: String(title || '').trim(),
    content: String(contentHtml || ''),
    labels: labels || [],
  };
  if (publishDate) body.published = publishDate;

  const res = await blogger.posts.insert({
    blogId: process.env.BLOGGER_BLOG_ID,
    body,
    isDraft: true,
    fetchBody: false,
  });
  const d = res.data;
  return {
    id: d.id || '',
    url: d.url || '',
    title: d.title || title,
    status: d.status || 'DRAFT',
    published: d.published || '',
  };
}

async function publishPost(postId, publishDate) {
  const blogger = await getBlogger();
  const when = rfc3339(publishDate);
  if (when) {
    await blogger.posts.patch({
      blogId: process.env.BLOGGER_BLOG_ID,
      postId,
      body: { published: when },
    });
  }
  const res = await blogger.posts.publish({ blogId: process.env.BLOGGER_BLOG_ID, postId });
  const d = res.data;
  return {
    id: d.id || postId,
    url: d.url || '',
    title: d.title || '',
    status: d.status || 'LIVE',
    published: d.published || '',
  };
}

function rfc3339(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  const d = new Date(value);
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

// ---------- AI Content Generation ----------
async function generateArticle(topic) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY not configured');

  const prompt = `You are an expert blog writer. Write a complete, original, SEO-friendly blog article in HTML format.

Topic: "${topic.title}"
Category: ${topic.category}
Language: Hindi-English mix (Hinglish) is allowed but keep it natural.

Requirements:
- Output ONLY valid HTML. Use <h2>, <h3>, <p>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote>, <img> tags.
- NO <h1> tag - the title is separate.
- Focus keyword "${topic.title}" must appear in the first paragraph and at least one H2.
- Write 600-800 words.
- Use Indian context (₹, metres, kg) where relevant.
- Write for Indian readers.
- No fake statistics, quotes, or studies.
- Make it engaging and readable.

Return ONLY the JSON object: {"title":"...","content_html":"...","meta_description":"...","excerpt":"...","tags":["tag1","tag2"],"facts_to_check":["fact1","fact2"]}`;

  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + encodeURIComponent(key), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 4000 },
    }),
  });

  if (!res.ok) {
    const text = await response.text().catch(() => '');
    throw new Error('Gemini API error (' + response.status + '): ' + text);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const clean = text.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
  return JSON.parse(clean);
}

// ---------- Image Fetching (Openverse) ----------
async function fetchOpenverseImage(query) {
  try {
    const q = encodeURIComponent(String(query).trim());
    const res = await fetch(
      `https://api.openverse.org/v1/images/?q=${q}&page_size=10&license_type=all`,
      { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(15000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const results = data.results || [];
    if (!results.length) return null;
    let chosen = null;
    for (const img of results) {
      if (img.width >= 800 && img.height >= 400) {
        chosen = img;
        break;
      }
    }
    if (!chosen) chosen = results[0];
    return chosen.url || chosen.thumbnail || null;
  } catch (e) {
    console.error('Openverse fetch error:', e.message);
    return null;
  }
}

async function uploadToCloudinary(imageUrl) {
  try {
    const res = await fetch('/api/cloudinary-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image_url: imageUrl }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Cloudinary upload failed');
    }
    const data = await res.json();
    return data.url || null;
  } catch (e) {
    console.error('Cloudinary upload error:', e.message);
    return null;
  }
}

// ---------- Topic Management ----------
function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function loadTopics() {
  try {
    const data = fs.readFileSync(path.join(process.cwd(), 'topics.json'), 'utf8');
    const parsed = JSON.parse(data);
    return parsed.topics || parsed;
  } catch (e) {
    return [
      { title: 'How to Start a Blog in 2026', category: 'Digital Marketing' },
      { title: 'Best AI Tools for Small Business', category: 'AI' },
      { title: 'Digital Marketing Basics for Beginners', category: 'Digital Marketing' },
      { title: 'How to Make Money Online in India', category: 'Small Business' },
      { title: 'Top 10 YouTube Channel Ideas for 2026', category: 'AI' },
      { title: 'SEO Basics for New Bloggers', category: 'Digital Marketing' },
      { title: 'How to Create Engaging Instagram Reels', category: 'Digital Marketing' },
      { title: 'Best Laptop for Students Under ₹50000', category: 'Technology' },
      { title: 'Time Management Tips for Students', category: 'Lifestyle' },
      { title: 'How to Earn Money from YouTube Shorts', category: 'AI' },
    ];
  }
}

function loadUsedTopics() {
  try {
    const data = fs.readFileSync(path.join(process.cwd(), 'used-topics.json'), 'utf8');
    const parsed = JSON.parse(data);
    return parsed.usedTitles || [];
  } catch (e) {
    return [];
  }
}

function saveUsedTopic(title) {
  try {
    const usedPath = path.join(process.cwd(), 'used-topics.json');
    let existing = [];
    try {
      existing = JSON.parse(fs.readFileSync(usedPath, 'utf8')).usedTitles || [];
    } catch (e) {}
    existing.push(title.toLowerCase().trim());
    fs.writeFileSync(usedPath, JSON.stringify({ usedTitles: existing }, null, 2));
  } catch (e) {
    console.error('Failed to save used topic:', e.message);
  }
}

// ---------- Main Handler ----------
async function runAgent(req) {
  const { count = 1, mode = 'draft', topic: singleTopic } = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  // Load topics
  const allTopics = loadTopics();
  const usedTopics = loadUsedTopics();

  // Filter out used topics
  const availableTopics = allTopics.filter(t => !usedTopics.includes(t.title.toLowerCase().trim()));

  if (availableTopics.length === 0) {
    return {
      ok: false,
      error: 'All topics have been used. Add new topics to topics.json or reset used-topics.json',
    };
  }

  // Select topic(s)
  const selectedTopics = [];
  if (singleTopic) {
    const found = availableTopics.find(t => t.title.toLowerCase().trim() === singleTopic.toLowerCase().trim());
    if (!found) throw new Error('Topic not found: ' + singleTopic);
    selectedTopics.push(found);
  } else {
    const countNum = Math.min(count || 1, availableTopics.length);
    const shuffled = [...availableTopics].sort(() => 0.5 - Math.random());
    for (let i = 0; i < countNum; i++) {
      selectedTopics.push(shuffled[i]);
    }
  }

  const results = [];
  let processed = 0;
  let skipped = 0;
  let failed = 0;

  for (const topic of selectedTopics) {
    try {
      console.log('Generating article for:', topic.title);

      // Generate article via Gemini
      const articleData = await generateArticle(topic);
      const title = articleData.title || topic.title;
      const contentHtml = articleData.content_html || '';
      const metaDescription = articleData.meta_description || title;
      const excerpt = articleData.excerpt || '';
      const tags = articleData.tags || [];
      const factsToCheck = articleData.facts_to_check || [];

      // Fetch image from Openverse
      let imageUrl = '';
      try {
        imageUrl = await fetchOpenverseImage(`${topic.title} ${topic.category}`);
      } catch (e) {
        console.error('Image fetch error:', e.message);
      }

      // Upload image to Cloudinary if available
      let finalImageUrl = imageUrl;
      if (imageUrl) {
        try {
          const cloudResult = await uploadToCloudinary(imageUrl);
          if (cloudResult) imageUrl = cloudResult;
        } catch (e) {
          console.error('Image upload error:', e.message);
        }
      }

      // Create draft or publish on Blogger
      const isDraft = mode !== 'publish';
      const created = await createDraft(title, contentHtml, tags, !isDraft ? new Date().toISOString() : null);

      results.push({
        id: created.id,
        title: created.title,
        status: created.status,
        bloggerPostId: created.id,
        bloggerUrl: created.url,
        imageUrl: imageUrl || '',
        slug: slugify(title),
      });
      processed++;

      // Mark topic as used
      saveUsedTopic(title);
    } catch (err) {
      failed++;
      results.push({ id: null, title: topic.title, status: 'failed', reason: err.message });
      console.error(`Failed to process post "${topic.title}":`, err.message);
    }
  }

  return {
    ok: true,
    message: `Processed ${selectedTopics.length} posts: ${processed} generated, ${skipped} skipped, ${failed} failed`,
    total: selectedTopics.length,
    processed,
    skipped,
    failed,
    results,
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Method not allowed' });
  }

  try {
    const result = await runAgent(req);
    return send(res, 200, result);
  } catch (e) {
    console.error('generate-blog-images error:', e);
    return send(res, 500, { ok: false, error: e.message || 'Internal server error' });
  }
};