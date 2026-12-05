const { createClient } = require('@supabase/supabase-js');

const COVERS = [
  [/about naina|naina jangra|portrait|about me/i, 'naina-portrait.webp'],
  [/kaithal|local shop|small business|\bshop\b|business/i, 'kaithal-shop.jpg'],
  [/vibe coding/i, 'vibe-coding.jpg'],
  [/prompt/i, 'prompt-engineering.jpg'],
  [/chatbot|chat bot|\bbot\b/i, 'chatbot-code.jpg'],
  [/youtube|algorithm|video app/i, 'youtube-algorithm.jpg'],
  [/chatgpt|chat gpt|artificial intelligence|\bai\b/i, 'chatgpt-ai.jpg'],
  [/\bseo\b|search engine/i, 'seo.jpg'],
  [/without coding|no-code|no code/i, 'no-code-website.jpg'],
  [/marketing|social media|analytics|digital/i, 'digital-marketing.jpg'],
  [/website|web development|laptop|code/i, 'no-code-website.jpg'],
];
const CATS = ['AI', 'Vibe Coding', 'Digital Marketing', 'Small Business', 'About Me'];
const DEFAULTS = { enabled: false, autopublish: false, per_day: 1, days: [1, 2, 3, 4, 5], time: '09:00', topics: '', history: [], status: 'idle', last_run: null, next_run: null };

function pickImage(title, category) {
  const t = title || '';
  for (const [re, f] of COVERS) if (re.test(t)) return f;
  const byCat = { 'AI': 'chatgpt-ai.jpg', 'Vibe Coding': 'vibe-coding.jpg', 'Digital Marketing': 'digital-marketing.jpg', 'Small Business': 'kaithal-shop.jpg', 'About Me': 'naina-portrait.webp' };
  return byCat[category] || 'no-code-website.jpg';
}

function sb() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
}

async function groq(prompt, json) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY not configured');
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4000, temperature: 0.7,
      response_format: json ? { type: 'json_object' } : { type: 'text' }
    })
  });
  if (!r.ok) throw new Error('Groq ' + r.status + ': ' + (await r.text()));
  const d = await r.json();
  let c = d.choices[0].message.content;
  if (json) { c = c.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim(); return JSON.parse(c); }
  return c;
}

async function loadSettings(client) {
  try {
    const { data } = await client.from('site_settings').select('ai_agent').eq('id', 1).maybeSingle();
    if (data && data.ai_agent) return Object.assign({}, DEFAULTS, JSON.parse(data.ai_agent));
  } catch (e) {}
  return Object.assign({}, DEFAULTS);
}
async function saveSettings(client, s) {
  try { await client.from('site_settings').update({ ai_agent: JSON.stringify(s) }).eq('id', 1); } catch (e) {}
}

async function uploadCover(client, file) {
  const fs = require('fs');
  const path = require('path');
  const buf = fs.readFileSync(path.join(process.cwd(), 'assets', 'images', 'blog', file));
  const ext = file.split('.').pop();
  const mime = ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const name = `agent/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const up = await client.storage.from('blog-images').upload(name, buf, { upsert: true, contentType: mime });
  if (up.error) throw up.error;
  return client.storage.from('blog-images').getPublicUrl(name).data.publicUrl;
}

async function uniqueSlug(client, base) {
  let s = base, n = 2;
  while (true) {
    const { data } = await client.from('blog_posts').select('id').eq('slug', s).maybeSingle();
    if (!data) return s;
    s = base + '-' + n++;
  }
}

async function runAgent(client, settings) {
  const s = Object.assign({}, DEFAULTS, settings);
  s.status = 'running'; s.last_run = new Date().toISOString();
  await saveSettings(client, s);

  const { data: existing } = await client.from('blog_posts').select('title').eq('status', 'published');
  const existingTitles = (existing || []).map(p => p.title.toLowerCase());

  const topicRes = await groq(
    `You are a topic discovery assistant for a personal brand (AI, web development, digital marketing, SEO, social media, business websites, creator journey).\n` +
    `Existing titles (DO NOT repeat): ${JSON.stringify(existingTitles)}\n` +
    `Preferred topics (optional): ${s.topics || 'none'}\n` +
    `Return JSON: {"topics":[{"title":"...","category":"one of ${CATS.join(', ')}"}]} with ${s.per_day} fresh, specific topics.`,
    true
  );
  const topics = (topicRes.topics || []).slice(0, s.per_day);
  const generated = [];

  for (const t of topics) {
    try {
      const article = await groq(
        `Write an original, accurate, useful blog article. Do NOT invent facts, statistics, quotes or sources.\n` +
        `Topic: ${t.title}. Category: ${t.category}. Audience: beginners in India.\n` +
        `Return JSON with keys: title, slug, meta_title, meta_description, excerpt, content (markdown with one H1, 5-7 H2, optional H3, 800-1500 words, intro+conclusion, examples), faq (array of {question,answer}), tags (array 3-6), read_time (number).`,
        true
      );
      const slug = await uniqueSlug(client, article.slug || t.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
      const coverUrl = await uploadCover(client, pickImage(t.title, t.category));
      const row = {
        title: article.title || t.title, slug, category: t.category,
        excerpt: article.excerpt || '', content: article.content || '',
        meta_title: article.meta_title || article.title, meta_description: article.meta_description || '',
        cover_url: coverUrl, cover_alt: article.title || t.title,
        tags: (article.tags || []).join(', '), faq: JSON.stringify(article.faq || []),
        read_time: article.read_time || Math.max(1, Math.round((article.content || '').split(/\s+/).length / 200)),
        author: 'Naina Jangra', status: s.autopublish ? 'published' : 'draft',
        published: !!s.autopublish, hide_from_google: false, facts_checked: !!s.autopublish
      };
      const { error } = await client.from('blog_posts').insert(row);
      if (error) throw error;
      generated.push({ title: row.title, slug, status: row.status });
      s.history = (s.history || []).concat([{ title: row.title, slug, at: new Date().toISOString(), status: row.status }]).slice(-50);
    } catch (e) {
      s.history = (s.history || []).concat([{ title: t.title, error: e.message, at: new Date().toISOString() }]).slice(-50);
    }
  }

  s.status = 'idle';
  s.next_run = null;
  await saveSettings(client, s);
  return { generated, count: generated.length };
}

function auth(req) {
  const h = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!h) return false;
  if (process.env.CRON_SECRET && h === process.env.CRON_SECRET) return true;
  return null;
}

module.exports = async function handler(req, res) {
  try {
    const a = auth(req);
    if (a === false) return res.status(401).json({ error: 'Unauthorized' });
    if (a === null) {
      const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, { global: { headers: { Authorization: 'Bearer ' + (req.headers.authorization || '').replace('Bearer ', '') } } });
      const { data: { user } } = await client.auth.getUser((req.headers.authorization || '').replace('Bearer ', ''));
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data: admin } = await client.rpc('is_admin');
      if (!admin) return res.status(403).json({ error: 'Forbidden' });
    }
    const client = sb();
    const settings = await loadSettings(client);

    if (req.method === 'GET') {
      return res.status(200).json({ settings });
    }
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (body.action === 'settings') {
      const s = Object.assign({}, settings, body.settings || {});
      await saveSettings(client, s);
      return res.status(200).json({ settings: s });
    }
    if (body.action === 'run' || a === true) {
      const result = await runAgent(client, settings);
      return res.status(200).json({ ok: true, ...result });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    console.error('agent-run error:', e && e.message);
    return res.status(500).json({ error: e.message });
  }
};
module.exports.runAgent = runAgent;
module.exports.loadSettings = loadSettings;