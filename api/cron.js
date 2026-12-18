/**
 * AI Blog Agent - Consolidated Cron Handler
 * Single serverless function replacing:
 *   api/cron-agent.js, api/cron-publish.js, api/scheduler.js, api/agent-run.js
 * 
 * Actions:
 *   (none) + Authorization: Bearer <CRON_SECRET>  -> Run agent (was cron-agent.js)
 *   action=settings                              -> Update scheduler settings (was scheduler.js)
 *   action=toggle_pause                          -> Pause/resume scheduler (was scheduler.js)
 *   action=clear_logs                            -> Clear execution logs (was scheduler.js)
 *   action=publish_scheduled                     -> Publish scheduled posts (was cron-publish.js)
 *   action=agent_run                             -> Run agent logic (was agent-run.js)
 *   action=validate                              -> Validation-only check (new)
 *   GET                                          -> Get scheduler settings (was scheduler.js)
 */

const { createClient } = require('@supabase/supabase-js');
const { google } = require('googleapis');

const SCOPES = ['https://www.googleapis.com/auth/blogger'];
const TOKEN_URI = 'https://oauth2.googleapis.com/token';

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

// ---------- Supabase client ----------
function sb() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
}

async function sbAnon() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
}

// ---------- Blogger auth (for publish_scheduled) ----------
function buildAuth() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const missing = [];
  if (!clientId) missing.push('GOOGLE_CLIENT_ID');
  if (!clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (!refreshToken) missing.push('GOOGLE_REFRESH_TOKEN');
  if (missing.length) throw new Error('Missing Google credential(s): ' + missing.join(', '));
  const auth = new google.auth.OAuth2(clientId, clientSecret, 'urn:ietf:wg:oauth:2.0:oob');
  auth.setCredentials({ refresh_token: refreshToken });
  return auth;
}

async function getBlogger() {
  const auth = buildAuth();
  return google.blogger({ version: 'v3', auth });
}

async function publishPost(postId) {
  const blogger = await getBlogger();
  const res = await blogger.posts.publish({ blogId: process.env.BLOGGER_BLOG_ID, postId });
  return res.data;
}

// ---------- Settings helpers ----------
async function loadSettings(client) {
  try {
    const { data } = await client.from('site_settings').select('ai_agent').eq('id', 1).maybeSingle();
    if (data && data.ai_agent) return Object.assign({}, { enabled: false, autopublish: false, per_day: 1, timezone: 'Asia/Kolkata', time: '09:00', topics: '', history: [], status: 'idle', last_run: null, next_run: null, paused: false, retry_count: 0, max_retries: 3, logs: [] }, JSON.parse(data.ai_agent));
  } catch (e) {}
  return { enabled: false, autopublish: false, per_day: 1, timezone: 'Asia/Kolkata', time: '09:00', topics: '', history: [], status: 'idle', last_run: null, next_run: null, paused: false, retry_count: 0, max_retries: 3, logs: [] };
}

async function saveSettings(client, s) {
  try { await client.from('site_settings').update({ ai_agent: JSON.stringify(s) }).eq('id', 1); } catch (e) {}
}

function addLog(logs, level, message, meta) {
  const entry = { ts: new Date().toISOString(), level, message, meta: meta || null };
  return [entry, ...(logs || [])].slice(0, 200);
}

// ---------- Groq ----------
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

// ---------- Run agent (full pipeline) ----------
async function runAgent(client, settings) {
  const s = Object.assign({}, { enabled: false, autopublish: false, per_day: 1, timezone: 'Asia/Kolkata', time: '09:00', topics: '', history: [], status: 'idle', last_run: null, next_run: null, paused: false, retry_count: 0, max_retries: 3, logs: [] }, settings);
  s.status = 'running'; s.last_run = new Date().toISOString(); await saveSettings(client, s);

  const { data: existing } = await client.from('blog_posts').select('title').eq('status', 'published');
  const existingTitles = (existing || []).map(p => p.title.toLowerCase());

  const topicRes = await groq(
    `You are a topic discovery assistant for Naina Jangra's blog.\nExisting titles (DO NOT repeat): ${JSON.stringify(existingTitles)}\nPreferred topics: ${s.topics || 'none'}\nReturn JSON: {"topics":[{"title":"...","category":"..."}]}\nGenerate ${s.per_day} fresh, specific topics.`,
    true
  );
  const topics = (topicRes.topics || []).slice(0, s.per_day);
  const generated = [];

  for (const t of topics) {
    try {
      const article = await groq(
        `Write an original blog article. Topic: ${t.title}. Category: ${t.category}.\nReturn JSON with keys: title, htmlContent, labels (3-5), description (max 160 chars), imageKeyword (1-3 words).\n600-800 words, simple English, no fake facts.`,
        true
      );
      const slug = await uniqueSlug(client, article.title || t.title);
      const title = article.title || t.title;

      // Duplicate check in Supabase
      const { data: existing } = await client.from('blog_posts').select('id').eq('title', title).limit(1);
      if (existing && existing.length > 0) {
        log('agent', `Skipped - duplicate title in Supabase: ${title}`);
        continue;
      }

      const body = {
        title: title,
        content: article.htmlContent || '',
        labels: article.labels || [],
      };
      const isDraft = s.autopublish ? false : true; // respect autopublish setting
      const created = await createDraft(title, body.content, body.labels, null);

      let status = 'draft';
      let url = created.url;
      if (!isDraft) {
        const published = await publishPost(created.id);
        status = 'live';
        url = published.url || created.url;
      }

      await client.from('blog_posts').insert({
        title, slug, category: t.category || 'Web Development',
        excerpt: article.excerpt || '', content: article.htmlContent || '',
        meta_title: article.title, meta_description: article.description || '',
        cover_url: '', cover_alt: '', tags: (article.labels || []).join(', '),
        facts_to_check: JSON.stringify(article.facts_to_check || []),
        read_time: article.read_time || 5,
        author: 'Naina Jangra', status, published: status === 'live',
        hide_from_google: false, focus_keyword: '',
        updated_at: new Date().toISOString(),
      });

      generated.push({ title, slug, status });
      s.history = (s.history || []).concat([{ title, slug, at: new Date().toISOString(), status }]).slice(-50);
    } catch (e) {
      log('agent', `Failed: ${t.title} - ${e.message}`);
    }
  }

  s.status = 'idle'; s.next_run = null; s.retry_count = 0;
  s.logs = addLog(s.logs, 'info', `Scheduler ran: ${generated.length} posts`);
  await saveSettings(client, s);
  return { ok: true, generated, count: generated.length };
}

// ---------- Handler ----------
module.exports = async function handler(req, res) {
  const auth = verifyCronSecret(req);
  if (!auth.ok) {
    return send(res, auth.status, { error: auth.error });
  }

  if (req.method === 'GET') {
    const client = sb();
    const settings = await loadSettings(client);
    return send(res, 200, { settings });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const action = String(req.query.action || body.action || '');

  const client = sb();

  try {
    if (action === 'settings') {
      const s = Object.assign({}, await loadSettings(client), body.settings || {});
      await saveSettings(client, s);
      return send(res, 200, { settings: s });
    }

    if (action === 'toggle_pause') {
      const settings = await loadSettings(client);
      settings.paused = !settings.paused;
      await saveSettings(client, settings);
      return send(res, 200, { ok: true, paused: settings.paused });
    }

    if (action === 'clear_logs') {
      const settings = await loadSettings(client);
      settings.logs = [];
      await saveSettings(client, settings);
      return send(res, 200, { ok: true, logs: [] });
    }

    if (action === 'publish_scheduled') {
      const sbAnonClient = await sbAnon();
      const now = new Date().toISOString();
      const { data: posts, error } = await sbAnonClient
        .from('blog_posts')
        .select('id, slug, title')
        .eq('status', 'scheduled')
        .lte('publish_at', now);
      if (error) throw error;
      let published = 0, errors = [];
      for (const post of (posts || [])) {
        try {
          await publishPost(post.id);
          await client.from('blog_posts').update({ status: 'published', published: true, published_at: now, updated_at: now }).eq('id', post.id);
          published++;
        } catch (e) {
          errors.push({ slug: post.slug, error: e.message });
        }
      }
      return send(res, 200, { ok: true, published, errors, message: `Published ${published} post(s)` });
    }

    if (action === 'agent_run') {
      const settings = await loadSettings(client);
      const result = await runAgent(client, settings);
      return send(res, 200, result);
    }

    if (action === 'validate') {
      const envVars = ['GROQ_API_KEY', 'PIXABAY_API_KEY', 'SERPAPI_KEY', 'CLOUDINARY_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'BLOGGER_BLOG_ID', 'SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'CRON_SECRET'];
      const checks = [];
      for (const v of envVars) {
        checks.push({ name: v, ok: !!process.env[v] });
      }
      try {
        if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REFRESH_TOKEN) {
          const auth = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, 'urn:ietf:wg:oauth:2.0:oob');
          auth.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
          await auth.getAccessToken();
          checks.push({ name: 'BLOGGER', ok: true });
        } else {
          checks.push({ name: 'BLOGGER', ok: false });
        }
      } catch (e) {
        checks.push({ name: 'BLOGGER', ok: false });
      }
      try {
        const { data, error } = await client.from('blog_posts').select('id').limit(1);
        checks.push({ name: 'SUPABASE', ok: !error });
      } catch (e) {
        checks.push({ name: 'SUPABASE', ok: false });
      }
      const allOk = checks.every(c => c.ok);
      return send(res, allOk ? 200 : 500, { ok: allOk, checks, message: allOk ? 'All checks passed' : 'Some checks failed' });
    }

    // Default: run agent (cron trigger)
    if (action === 'run' || !action) {
      const settings = await loadSettings(client);
      if (!settings.enabled) return send(res, 200, { skipped: 'scheduler disabled' });
      if (settings.paused) return send(res, 200, { skipped: 'scheduler paused' });
      const result = await runAgent(client, settings);
      return send(res, 200, result);
    }

    return send(res, 400, { error: 'Unknown action: ' + action });
  } catch (e) {
    console.error('cron error:', e && e.message);
    return send(res, 500, { error: e.message || 'Internal server error' });
  }
};
