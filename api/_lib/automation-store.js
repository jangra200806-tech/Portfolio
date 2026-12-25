/**
 * Durable history persistence for the scheduled Blogger automation.
 *
 * Preferred backend: Supabase public.site_settings row (id = 1), ai_agent field.
 * The field is written as JSONB or TEXT and verified by readback. When Supabase
 * is only readable (for example with a publishable key), history automatically
 * falls back to a compact internal Blogger draft managed by blogger-state.js.
 * The same preflight write check guards both backends before any article draft
 * is created, and Supabase is preferred again automatically once a writable
 * server key is configured and permitted.
 */

const { isoNow, redactSecrets } = require('./blog-automation.js');
const bloggerState = require('./blogger-state.js');

const ROW_ID = 1;
const HISTORY_LIMIT = 120;
const LOG_LIMIT = 120;

function cleanUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function supabaseConfig() {
  const url = cleanUrl(process.env.SUPABASE_URL);
  const writeKey = String(
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_KEY ||
    ''
  ).trim();
  const readKey = String(
    writeKey ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    ''
  ).trim();
  return { url, writeKey, readKey };
}

function keyKind(key) {
  const value = String(key || '');
  if (!value) return 'missing';
  if (value.startsWith('sb_secret_')) return 'secret';
  if (value.startsWith('sb_publishable_')) return 'publishable';
  const parts = value.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (payload && payload.role) return `jwt-${payload.role}`;
      return 'jwt';
    } catch (_) {
      return 'unknown';
    }
  }
  return value.length >= 20 ? 'unknown-long' : 'unknown-short';
}

async function restRequest(method, path, options = {}) {
  const { url, writeKey } = supabaseConfig();
  const key = options.key || writeKey;
  if (!url) return { ok: false, status: 0, error: 'SUPABASE_URL is not configured' };
  if (!key) return { ok: false, status: 0, error: 'Supabase server key is not configured' };

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
  };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.prefer) headers.Prefer = options.prefer;

  let response;
  try {
    response = await fetch(`${url}/rest/v1/${path}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(options.timeoutMs || 15000),
    });
  } catch (error) {
    return { ok: false, status: 0, error: redactSecrets(error && error.message || 'Supabase request failed') };
  }

  const text = await response.text().catch(() => '');
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch (_) { data = text; }
  }
  if (!response.ok) {
    let message = '';
    if (data && typeof data === 'object') {
      message = data.message || data.error_description || data.error || '';
      if (data.details) message += ` (${data.details})`;
      if (data.hint) message += ` Hint: ${data.hint}`;
    } else {
      message = String(text || '');
    }
    return {
      ok: false,
      status: response.status,
      error: redactSecrets(message || `Supabase HTTP ${response.status}`).slice(0, 500),
      data,
    };
  }
  return { ok: true, status: response.status, data };
}

function parseAgentValue(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch (_) {
      return {};
    }
  }
  return {};
}

function normalizeState(raw) {
  const state = parseAgentValue(raw);
  const history = Array.isArray(state.history) ? state.history.filter(x => x && typeof x === 'object') : [];
  const logs = Array.isArray(state.logs) ? state.logs.filter(x => x && typeof x === 'object') : [];

  return {
    ...state,
    enabled: state.enabled !== undefined ? state.enabled : true,
    autopublish: true,
    per_day: 1,
    per_week: 4,
    publish_days_ist: ['Monday', 'Wednesday', 'Friday', 'Sunday'],
    timezone: 'Asia/Kolkata',
    time: '10:30',
    cron_schedule_utc: '0 5 * * 1,3,5,0',
    history: history.slice(-HISTORY_LIMIT),
    logs: logs.slice(-LOG_LIMIT),
  };
}

function trimState(state) {
  return {
    ...state,
    history: (Array.isArray(state.history) ? state.history : []).slice(-HISTORY_LIMIT),
    logs: (Array.isArray(state.logs) ? state.logs : []).slice(-LOG_LIMIT),
  };
}

function appendLog(state, level, stage, message) {
  state.logs = Array.isArray(state.logs) ? state.logs : [];
  state.logs.push({
    at: isoNow(),
    level: String(level || 'info'),
    stage: String(stage || 'run'),
    message: redactSecrets(String(message || '')).slice(0, 800),
  });
  state.logs = state.logs.slice(-LOG_LIMIT);
  return state;
}

async function readRawField() {
  const result = await restRequest(
    'GET',
    `site_settings?select=id,ai_agent&id=eq.${ROW_ID}&limit=1`,
    { key: supabaseConfig().readKey || supabaseConfig().writeKey }
  );
  if (!result.ok) return result;
  const rows = Array.isArray(result.data) ? result.data : [];
  if (!rows.length) return { ok: true, exists: false, raw: null };
  return { ok: true, exists: true, raw: rows[0].ai_agent };
}

function supabaseCanWrite(config = supabaseConfig()) {
  if (!config.url || !config.writeKey) return false;
  return !['missing', 'publishable', 'jwt-anon', 'unknown-short'].includes(keyKind(config.writeKey));
}

function stateHasData(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return false;
  return Boolean(
    (Array.isArray(state.history) && state.history.length > 0) ||
    (Array.isArray(state.logs) && state.logs.length > 0) ||
    state.last_run ||
    state.last_status ||
    state.last_published_date ||
    state.last_write_probe_at ||
    state.updated_at
  );
}

async function loadAgentState() {
  const config = supabaseConfig();
  let sbRead = { ok: false, exists: false, error: 'SUPABASE_URL and a Supabase key are required' };
  if (config.url && config.readKey) sbRead = await readRawField();

  const canWriteSupabase = supabaseCanWrite(config);
  const sbRawState = sbRead.ok && sbRead.exists ? parseAgentValue(sbRead.raw) : {};
  const sbHasData = Boolean(sbRead.ok && sbRead.exists && stateHasData(sbRawState));
  const sbUsable = Boolean(sbRead.ok && sbRead.exists);

  const fallbackConfigured = bloggerState.configured();
  let fallbackResult = {
    ok: false,
    configured: false,
    exists: false,
    error: 'Blogger state fallback is not configured',
  };
  const shouldReadFallback = fallbackConfigured && (!sbHasData || !canWriteSupabase);
  if (shouldReadFallback) fallbackResult = await bloggerState.loadState();

  const fallbackHasData = Boolean(fallbackResult.ok && fallbackResult.exists && stateHasData(fallbackResult.state));
  const fallbackUsable = Boolean(fallbackResult.ok);

  let backend = '';
  if (fallbackHasData && (!sbHasData || !canWriteSupabase)) {
    backend = 'blogger-draft';
  } else if (sbHasData) {
    backend = 'supabase';
  } else if (!canWriteSupabase && fallbackUsable) {
    backend = 'blogger-draft';
  } else if (sbUsable) {
    backend = 'supabase';
  } else if (fallbackUsable) {
    backend = 'blogger-draft';
  }

  if (!backend) {
    const errors = [];
    if (!sbRead.ok) errors.push(`Supabase: ${sbRead.error || 'read failed'}`);
    if (fallbackConfigured && !fallbackResult.ok) errors.push(`Blogger fallback: ${fallbackResult.error || 'read failed'}`);
    if (!fallbackConfigured) errors.push('Blogger state fallback is not configured');
    return {
      ok: false,
      error: errors.join('; ') || 'Could not read automation history',
      state: normalizeState(null),
      backend: '',
    };
  }

  if (backend === 'blogger-draft') {
    return {
      ok: true,
      exists: Boolean(fallbackResult.exists),
      hasExistingValue: Boolean(fallbackResult.exists),
      state: normalizeState(fallbackResult.state),
      rawType: 'blogger-draft',
      backend: 'blogger-draft',
      ...(fallbackResult.postId ? { state_post_id: fallbackResult.postId } : {}),
    };
  }

  if (!sbRead.ok) {
    return {
      ok: false,
      error: sbRead.error || 'Could not read site_settings',
      state: normalizeState(null),
      status: sbRead.status,
      backend: 'supabase',
    };
  }
  if (!sbRead.exists) {
    return {
      ok: false,
      error: `site_settings row id=${ROW_ID} was not found`,
      state: normalizeState(null),
      backend: 'supabase',
    };
  }
  return {
    ok: true,
    exists: true,
    hasExistingValue: sbRead.raw !== null && sbRead.raw !== undefined && sbRead.raw !== '',
    state: normalizeState(sbRead.raw),
    rawType: typeof sbRead.raw,
    backend: 'supabase',
    ...(shouldReadFallback && !fallbackResult.ok ? { warning: `Blogger fallback read failed: ${fallbackResult.error}` } : {}),
  };
}

async function patchAgentField(value) {
  return restRequest(
    'PATCH',
    `site_settings?id=eq.${ROW_ID}`,
    {
      body: { ai_agent: value },
      prefer: 'return=representation',
      key: supabaseConfig().writeKey,
    }
  );
}

async function saveSupabaseState(state) {
  const config = supabaseConfig();
  if (!config.url || !config.writeKey) {
    return { ok: false, backend: 'supabase', error: 'SUPABASE_URL and a Supabase server key are required' };
  }
  const marker = state.updated_at;

  // Try JSONB/object first, then TEXT/string. Some production deployments
  // store site_settings.ai_agent as TEXT while others use JSONB.
  const attempts = [
    { mode: 'object', value: state },
    { mode: 'text', value: JSON.stringify(state) },
  ];
  let lastError = '';
  let sawSuccess = false;

  for (const attempt of attempts) {
    const patched = await patchAgentField(attempt.value);
    if (patched.ok) sawSuccess = true;
    if (!patched.ok) {
      lastError = patched.error || 'Supabase update failed';
      continue;
    }

    // Read back and verify the exact save. This catches silent RLS no-ops and
    // confirms which storage format is actually in use.
    const verify = await readRawField();
    if (verify.ok && verify.exists) {
      const stored = parseAgentValue(verify.raw);
      if (stored && stored.updated_at === marker) {
        return { ok: true, mode: attempt.mode, backend: 'supabase' };
      }
      lastError = 'Supabase write did not persist (check RLS / service-role key)';
    } else {
      lastError = verify.error || 'Could not verify Supabase write';
    }
  }

  if (!sawSuccess && !lastError) lastError = 'Supabase update failed';
  return { ok: false, backend: 'supabase', error: lastError };
}

async function saveAgentState(inputState) {
  const config = supabaseConfig();
  const state = trimState({
    ...normalizeState(inputState),
    updated_at: isoNow(),
  });

  const canWriteSupabase = supabaseCanWrite(config);
  const fallbackConfigured = bloggerState.configured();

  let supabaseResult = null;
  if (canWriteSupabase || !fallbackConfigured) {
    supabaseResult = await saveSupabaseState(state);
    if (supabaseResult.ok) return supabaseResult;
  }

  if (fallbackConfigured) {
    const fallbackSaved = await bloggerState.saveState(state);
    if (fallbackSaved.ok) {
      return {
        ok: true,
        mode: fallbackSaved.mode,
        backend: 'blogger-draft',
        ...(fallbackSaved.state_post_id ? { state_post_id: fallbackSaved.state_post_id } : {}),
        ...(supabaseResult && !supabaseResult.ok ? { supabase_warning: supabaseResult.error } : {}),
      };
    }
    return {
      ok: false,
      backend: 'blogger-draft',
      error: `History write failed. Blogger state fallback: ${fallbackSaved.error || 'unknown error'}${supabaseResult && !supabaseResult.ok ? `; Supabase: ${supabaseResult.error}` : ''}`,
    };
  }

  return supabaseResult || { ok: false, error: 'No history storage backend is configured' };
}

async function getPortfolioPosts(limit = 500) {
  const config = supabaseConfig();
  if (!config.url || !config.readKey) {
    return { ok: false, error: 'Supabase env missing', posts: [] };
  }
  const safeLimit = Math.max(1, Math.min(1000, Number(limit) || 500));
  const result = await restRequest(
    'GET',
    `blog_posts?select=id,title,slug,status,published&order=created_at.desc&limit=${safeLimit}`,
    { key: config.readKey }
  );
  if (!result.ok) {
    return { ok: false, error: result.error || 'Could not read blog_posts', posts: [] };
  }
  const posts = (Array.isArray(result.data) ? result.data : []).map(row => ({
    id: row.id || '',
    title: row.title || '',
    slug: row.slug || '',
    status: row.status || '',
    published: Boolean(row.published),
  }));
  return { ok: true, posts };
}

function storageInfo() {
  const config = supabaseConfig();
  const fallback = bloggerState.storageInfo();
  const writeKeyKind = keyKind(config.writeKey);
  const supabaseWriteReady = Boolean(config.url && config.writeKey) &&
    !['missing', 'publishable', 'jwt-anon', 'unknown-short'].includes(writeKeyKind);
  const historyWriteReady = Boolean(supabaseWriteReady || fallback.ready);
  return {
    configured: Boolean(config.url && config.readKey),
    writeKeyPresent: Boolean(config.writeKey),
    writeKeyKind,
    readKeyKind: keyKind(config.readKey),
    supabaseWriteReady,
    bloggerFallbackConfigured: fallback.configured,
    bloggerFallbackReady: fallback.ready,
    bloggerFallback: fallback,
    historyWriteReady,
    preferredBackend: supabaseWriteReady ? 'supabase' : (fallback.ready ? 'blogger-draft' : 'none'),
    row: `site_settings.id=${ROW_ID}.ai_agent`,
  };
}

module.exports = {
  ROW_ID,
  HISTORY_LIMIT,
  LOG_LIMIT,
  supabaseConfig,
  supabaseCanWrite,
  keyKind,
  loadAgentState,
  saveAgentState,
  getPortfolioPosts,
  normalizeState,
  appendLog,
  storageInfo,
  restRequest,
};
