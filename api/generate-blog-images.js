const {
  BloggerError,
  envStatus,
  isConfigured,
  refreshAccessToken,
  getBlogInfo,
  listLivePosts,
  getPost,
  createDraft,
  updatePost,
  publishPost,
  listDrafts,
  blogId,
} = require('./_lib/blogger.js');
const { uploadFromUrl } = require('./_lib/cloudinary.js');

function send(res, status, body) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  return res.status(status).json(body);
}

async function verifyAdmin(req) {
  const header = String(req.headers.authorization || '');
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return { status: 401, error: 'Login token missing hai.' };
  const token = match[1].trim();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return { status: 500, error: 'SUPABASE_URL ya SUPABASE_KEY missing hai.' };

  let userRes;
  try {
    userRes = await fetch(url + '/auth/v1/user', {
      headers: { apikey: key, Authorization: 'Bearer ' + token },
    }, { signal: AbortSignal.timeout(15000) });
  } catch (e) {
    return { status: 502, error: 'Supabase auth check nahi hua.' };
  }
  if (userRes.status === 401 || userRes.status === 403) return { status: 401, error: 'Token invalid ya expire ho gaya.' };
  if (!userRes.ok) return { status: 502, error: 'Supabase auth check failed.' };
  const user = await userRes.json().catch(() => null);
  if (!user || !user.id) return { status: 401, error: 'Login user verify nahi hua.' };

  let rpcRes;
  try {
    rpcRes = await fetch(url + '/rest/v1/rpc/is_admin', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: '{}',
    }, { signal: AbortSignal.timeout(15000) });
  } catch (e) {
    return { status: 502, error: 'Admin check nahi hua.' };
  }
  if (rpcRes.status === 401 || rpcRes.status === 403) return { status: 403, error: 'Aap admin nahi ho.' };
  if (!rpcRes.ok) return { status: 502, error: 'Admin check failed.' };
  const isAdmin = await rpcRes.json().catch(() => false);
  if (isAdmin !== true && isAdmin !== 'true') return { status: 403, error: 'Aap admin nahi ho.' };
  return { user, token };
}

async function groqGenerate(prompt, maxTokens = 4000) {
  const key = process.env.GROQ_API_KEY || process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('AI API key (GROQ_API_KEY or ANTHROPIC_API_KEY) not configured');
  const isAnthropic = !!process.env.ANTHROPIC_API_KEY;
  const apiKey = isAnthropic ? process.env.ANTHROPIC_API_KEY : process.env.GROQ_API_KEY;
  const apiUrl = isAnthropic
    ? 'https://api.anthropic.com/v1/messages'
    : 'https://api.groq.com/openai/v1/chat/completions';

  const body = isAnthropic
    ? {
        model: process.env.AI_MODEL || 'claude-3-haiku-20240307',
        max_tokens: Math.min(maxTokens, 8000),
        temperature: 0.7,
        system: 'You are an expert blog writer. Write original, helpful content.',
        messages: [{ role: 'user', content: prompt }],
      }
    : {
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: Math.min(maxTokens, 8000),
        temperature: 0.7,
        response_format: { type: 'text' },
      };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`AI API error (${response.status}): ${text}`);
  }

  const data = await response.json();
  if (isAnthropic) {
    const contentBlock = data.content?.[0];
    return contentBlock ? contentBlock.text : '';
  }
  return data.choices?.[0]?.message?.content || '';
}

async function fetchOpenverseImage(query) {
  try {
    const q = encodeURIComponent(String(query).trim());
    const response = await fetch(
      `https://api.openverse.org/v1/images/?q=${q}&page_size=10&license_type=all`,
      { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(15000) }
    );
    if (!response.ok) return null;
    const data = await response.json();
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
  if (!process.env.CLOUDINARY_URL) return null;
  try {
    const result = await uploadFromUrl(imageUrl, {
      folder: 'blog-covers',
      public_id: `cover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    });
    return result && result.secure_url ? result.secure_url : null;
  } catch (e) {
    console.error('Cloudinary upload error:', e.message);
    return null;
  }
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Method not allowed' });
  }

  const auth = await verifyAdmin(req);
  if (auth.status) return send(res, auth.status, { error: auth.error });

  try {
    const { mode = 'draft', count = 1, topic } = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    if (!isConfigured()) {
      return send(res, 400, {
        ok: false,
        error: 'Blogger credentials not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, BLOGGER_BLOG_ID in env vars.',
      });
    }

    let existingTitles = [];
    try {
      const existing = await listLivePosts(100);
      existingTitles = existing.map(p => p.title.toLowerCase().trim());
    } catch (e) {
      console.error('Failed to fetch existing posts:', e.message);
    }

    let topics = [];
    if (topic) {
      topics = [{ title: topic, category: 'AI' }];
    } else {
      try {
        const topicRes = await groqGenerate(
          `You are a topic discovery assistant for Naina Jangra's blog. Suggest ${count} fresh, specific blog topics about web development, AI, digital marketing, small business, and technology for beginners in India. Return JSON: {"topics":[{"title":"...","category":"..."}]}`,
          1000
        );
        const parsed = JSON.parse(topicRes.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim());
        topics = (parsed.topics || []).slice(0, count);
      } catch (e) {
        console.error('Topic generation failed:', e.message);
        topics = [
          { title: 'How to Start a Blog in 2026', category: 'Digital Marketing' },
          { title: 'Best AI Tools for Small Business', category: 'AI' },
        ].slice(0, count);
      }
    }

    const results = [];
    let processed = 0;
    let skipped = 0;
    let failed = 0;

    for (const topic of topics) {
      const topicTitle = String((topic && topic.title) || '').trim();
      const category = String((topic && topic.category) || 'AI').trim() || 'AI';
      try {
        const normalizedTitle = topicTitle.toLowerCase();
        if (!topicTitle) throw new Error('Topic title is missing');
        if (existingTitles.includes(normalizedTitle)) {
          skipped++;
          results.push({ id: null, title: topicTitle, status: 'skipped', reason: 'Duplicate title' });
          continue;
        }

        const articlePrompt = `Write a complete, original, helpful blog article for Naina Jangra's blog.
Topic: "${topicTitle}"
Category: ${category}
Audience: beginners in India
Requirements:
- Output ONLY HTML (h2, h3, p, ul, ol, strong, em, blockquote)
- NO H1 tag (title is separate)
- Focus keyword in title, first paragraph, and one H2
- 800-1500 words
- Reader-friendly, simple Indian English
- No fake facts, statistics, or quotes
Return JSON: {"title":"...","content_html":"...","meta_description":"...","excerpt":"...","tags":["tag1","tag2"],"facts_to_check":["fact1","fact2"]}`;
        const articleRes = await groqGenerate(articlePrompt, 6000);
        let articleData;
        try {
          articleData = JSON.parse(articleRes.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim());
        } catch (e) {
          throw new Error(`Failed to parse article JSON: ${e.message}`);
        }

        const title = String(articleData.title || topicTitle).trim();
        const contentHtml = articleData.content_html || '';
        if (!contentHtml) throw new Error('AI response did not include content_html');
        const tags = Array.isArray(articleData.tags) ? articleData.tags : [];

        let imageUrl = '';
        try {
          const imageUrlResult = await fetchOpenverseImage(`${title} ${category}`);
          imageUrl = imageUrlResult || '';
          if (imageUrl) {
            const cloudResult = await uploadToCloudinary(imageUrl);
            if (cloudResult) imageUrl = cloudResult;
          }
        } catch (e) {
          console.error('Image fetch/upload error:', e.message);
        }

        const labels = [...new Set([...tags, category, 'AI-generated']
          .map(label => String(label || '').trim())
          .filter(Boolean))];
        const created = await createDraft(title, contentHtml, labels, null);

        results.push({
          id: created.id || null,
          title,
          status: 'draft',
          bloggerPostId: created.id || null,
          bloggerUrl: created.url || '',
          imageUrl: imageUrl || '',
        });
        processed++;
      } catch (err) {
        failed++;
        results.push({ id: null, title: topicTitle, status: 'failed', reason: err.message });
        console.error(`Failed to process topic "${topicTitle}":`, err.message);
      }
    }

    return send(res, 200, {
      ok: true,
      message: `Processed ${topics.length} topics: ${processed} drafts created, ${skipped} skipped, ${failed} failed`,
      total: topics.length,
      processed,
      skipped,
      failed,
      results,
    });
  } catch (e) {
    console.error('generate-blog-images error:', e);
    return send(res, 500, { ok: false, error: e.message || 'Internal server error' });
  }
};