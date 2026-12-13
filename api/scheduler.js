const { createClient } = require('@supabase/supabase-js');

const IST_OFFSET = 5 * 60 + 30; // Asia/Kolkata = UTC+5:30
const DEFAULTS = {
  enabled: false,
  autopublish: false,
  per_day: 2,
  timezone: 'Asia/Kolkata',
  time: '09:00',
  topics: '',
  history: [],
  status: 'idle',
  last_run: null,
  next_run: null,
  paused: false,
  retry_count: 0,
  max_retries: 3,
  logs: [],
};

function sb() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
}

function nowIst() {
  return new Date(Date.now() + IST_OFFSET * 60 * 1000);
}

function istDateString() {
  const d = nowIst();
  return d.toISOString().slice(0, 10);
}

function istTimeString() {
  const d = nowIst();
  return d.toISOString().slice(11, 16); // HH:MM
}

function addLog(logs, level, message, meta) {
  const entry = {
    ts: new Date(Date.now() + IST_OFFSET * 60 * 1000).toISOString(),
    level,
    message,
    meta: meta || null,
  };
  return [entry, ...(logs || [])].slice(0, 200);
}

async function loadSettings(client) {
  try {
    const { data } = await client.from('site_settings').select('ai_agent').eq('id', 1).maybeSingle();
    if (data && data.ai_agent) return Object.assign({}, DEFAULTS, JSON.parse(data.ai_agent));
  } catch (e) {}
  return Object.assign({}, DEFAULTS);
}

async function saveSettings(client, s) {
  try {
    await client.from('site_settings').update({ ai_agent: JSON.stringify(s) }).eq('id', 1);
  } catch (e) {
    // settings table may not exist yet - non-fatal
  }
}

async function groq(prompt, json) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY not configured');
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4000,
      temperature: 0.7,
      response_format: json ? { type: 'json_object' } : { type: 'text' },
    }),
  });
  if (!r.ok) throw new Error('Groq ' + r.status + ': ' + (await r.text()));
  const d = await r.json();
  let c = d.choices[0].message.content;
  if (json) { c = c.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim(); return JSON.parse(c); }
  return c;
}

async function uniqueSlug(client, base) {
  let s = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/-+/g, '-');
  let n = 2;
  while (true) {
    const { data } = await client.from('blog_posts').select('id').eq('slug', s).maybeSingle();
    if (!data) return s;
    s = base + '-' + n++;
  }
}

async function getPublishedTitles(client) {
  const { data } = await client.from('blog_posts').select('title').eq('status', 'published');
  return (data || []).map(p => p.title.toLowerCase());
}

async function runScheduler(client, settings) {
  const s = Object.assign({}, DEFAULTS, settings);
  const logs = s.logs || [];

  if (s.paused) {
    return { skipped: 'scheduler paused', logs: addLog(logs, 'info', 'Scheduler is paused') };
  }

  if (!s.enabled) {
    return { skipped: 'scheduler disabled', logs: addLog(logs, 'info', 'Scheduler is disabled') };
  }

  const nowIstTime = istTimeString();
  if (s.time && nowIstTime < s.time) {
    return { skipped: 'before preferred time', logs: addLog(logs, 'info', `Before preferred time ${s.time}`) };
  }

  const today = istDateString();
  const ranToday = s.last_run && new Date(s.last_run).toISOString().slice(0, 10) === today;
  if (ranToday) {
    return { skipped: 'already ran today', logs: addLog(logs, 'info', 'Already ran today') };
  }

  s.status = 'running';
  s.last_run = new Date(Date.now() + IST_OFFSET * 60 * 60 * 1000).toISOString();
  s.retry_count = 0;
  await saveSettings(client, s);

  const existingTitles = await getPublishedTitles(client);
  const topicsPrompt =
    `You are a topic discovery assistant for Naina Jangra's blog (web development, AI, digital marketing, small business, local Kaithal angle).\n` +
    `Existing titles (DO NOT repeat): ${JSON.stringify(existingTitles.slice(0, 100))}\n` +
    `Preferred topics (optional): ${s.topics || 'none'}\n` +
    `Return JSON: {"topics":[{"title":"...","category":"Web Development | AI | Digital Marketing | Small Business | About Me"}]}\n` +
    `Generate exactly ${s.per_day} fresh, specific, beginner-friendly topics. No duplicates.`;

  let topics;
  try {
    const topicRes = await groq(topicsPrompt, true);
    topics = (topicRes.topics || []).slice(0, s.per_day);
  } catch (e) {
    s.status = 'error';
    s.logs = addLog(logs, 'error', 'Topic generation failed: ' + e.message);
    await saveSettings(client, s);
    return { ok: false, error: e.message, logs: s.logs };
  }

  const generated = [];
  const errors = [];

  for (const t of topics) {
    let attempt = 0;
    let success = false;
    while (attempt < s.max_retries && !success) {
      attempt++;
      try {
        const article = await groq(
          `Write an original, accurate, useful blog article. Do NOT invent facts, statistics, quotes or sources.\n` +
          `Topic: ${t.title}. Category: ${t.category}.\n` +
          `Audience: beginners in India. Use Indian context (₹, metres, kg).\n` +
          `Return JSON with keys: title, slug, meta_title, meta_description, excerpt, content (HTML with h2, h3, p, ul, ol), faq (array of {question,answer}), tags (array 3-6), read_time (number), facts_to_check (array of strings).\n` +
          `Target 800-1500 words. Include focus keyword in title, first paragraph, and one H2.\n` +
          `Every factual claim must go in facts_to_check list.\n`,
          true
        );

        const slug = await uniqueSlug(client, article.slug || t.title);
        const coverUrl = ''; // scheduler does not auto-fetch cover; admin adds later

        const row = {
          title: article.title || t.title,
          slug,
          category: t.category || 'Web Development',
          excerpt: article.excerpt || '',
          content: article.content || '',
          meta_title: article.meta_title || article.title,
          meta_description: article.meta_description || '',
          cover_url: coverUrl,
          cover_alt: '',
          tags: (article.tags || []).join(', '),
          faq: JSON.stringify(article.faq || []),
          facts_to_check: JSON.stringify(article.facts_to_check || []),
          facts_checked_ok: false,
          read_time: article.read_time || Math.max(1, Math.round((article.content || '').split(/\s+/).length / 200)),
          author: 'Naina Jangra',
          status: s.autopublish ? 'published' : 'draft',
          published: !!s.autopublish,
          hide_from_google: false,
          focus_keyword: article.title ? article.title.split(' ').slice(0, 3).join(' ') : '',
          updated_at: new Date(Date.now() + IST_OFFSET * 60 * 60 * 1000).toISOString(),
        };

        if (s.autopublish) {
          row.published_at = row.updated_at;
        }

        const { error } = await client.from('blog_posts').insert(row);
        if (error) throw error;

        generated.push({ title: row.title, slug, status: row.status });
        s.history = (s.history || []).concat([{
          title: row.title, slug, at: new Date(Date.now() + IST_OFFSET * 60 * 60 * 1000).toISOString(),
          status: row.status,
        }]).slice(-50);
        success = true;
      } catch (e) {
        errors.push({ title: t.title, error: e.message, attempt });
        if (attempt >= s.max_retries) {
          s.logs = addLog(logs, 'error', `Failed after ${s.max_retries} attempts: ${t.title} - ${e.message}`);
        } else {
          await new Promise(r => setTimeout(r, 2000 * attempt));
        }
      }
    }
  }

  s.status = 'idle';
  s.next_run = null;
  s.retry_count = errors.length;
  s.logs = addLog(s.logs, 'info', `Scheduler ran: ${generated.length} published, ${errors.length} errors`);
  await saveSettings(client, s);

  return { ok: true, generated, count: generated.length, errors, logs: s.logs };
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
      const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, { global: { headers: { Authorization: (req.headers.authorization || '').replace('Bearer ', '') } } });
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
      const result = await runScheduler(client, settings);
      return res.status(200).json({ ok: true, ...result });
    }

    if (body.action === 'toggle_pause') {
      settings.paused = !settings.paused;
      await saveSettings(client, settings);
      return res.status(200).json({ ok: true, paused: settings.paused });
    }

    if (body.action === 'clear_logs') {
      settings.logs = [];
      await saveSettings(client, settings);
      return res.status(200).json({ ok: true, logs: [] });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    console.error('scheduler error:', e && e.message);
    return res.status(500).json({ error: e.message });
  }
};
