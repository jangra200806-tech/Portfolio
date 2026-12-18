/**
 * Durable automation-state fallback stored in a reserved Blogger draft.
 *
 * Blogger is already the publishing backend and has working OAuth credentials,
 * so this fallback keeps history, idempotency and failure logs working even when
 * Supabase is only readable with a publishable key. The draft is never
 * published, is excluded from duplicate checks, and contains gzip+base64 state
 * so the payload stays compact and opaque in the Blogger editor.
 */

const zlib = require('node:zlib');
const blogger = require('./blogger.js');
const { isoNow, redactSecrets } = require('./blog-automation.js');

const STATE_TITLE = '__naina_auto_post_state_v1__';
const PAYLOAD_PREFIX = 'NAINA_AUTO_POST_STATE_V1:';
const MAX_STATE_DRAFTS = 200;

let cachedStatePostId = '';

function safeError(error) {
  return redactSecrets(error && error.message ? error.message : String(error || 'Blogger state error')).slice(0, 400);
}

function configured() {
  return Boolean(blogger.isConfigured && blogger.isConfigured());
}

function isStateDraftTitle(title) {
  return String(title || '').trim().toLowerCase() === STATE_TITLE.toLowerCase();
}

function encodeState(state) {
  const compressed = zlib.gzipSync(Buffer.from(JSON.stringify(state), 'utf8'), { level: 9 });
  return PAYLOAD_PREFIX + compressed.toString('base64');
}

function decodeState(content) {
  const text = String(content || '');
  let token = '';
  const marker = text.indexOf(PAYLOAD_PREFIX);
  if (marker >= 0) {
    const match = /^[A-Za-z0-9+/=]+/.exec(text.slice(marker + PAYLOAD_PREFIX.length));
    token = match ? match[0] : '';
  }
  if (!token) {
    // Tolerate Blogger wrapping/formatting the payload in HTML.
    const runs = text.match(/[A-Za-z0-9+/=]{80,}/g) || [];
    runs.sort((a, b) => b.length - a.length);
    token = runs[0] || '';
  }
  if (!token) throw new Error('Blogger state draft has no encoded payload');
  const compressed = Buffer.from(token, 'base64');
  const json = zlib.gunzipSync(compressed).toString('utf8');
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Blogger state draft payload is not an object');
  }
  return parsed;
}

async function locateStateDraft(forceRefresh = false) {
  if (cachedStatePostId && !forceRefresh) return cachedStatePostId;
  const drafts = await blogger.listDrafts(MAX_STATE_DRAFTS);
  const found = (drafts || []).find(item => item && isStateDraftTitle(item.title));
  cachedStatePostId = found && found.id ? found.id : '';
  return cachedStatePostId;
}

async function loadState() {
  if (!configured()) {
    return { ok: false, configured: false, exists: false, error: 'Google/Blogger credentials are required for the state fallback' };
  }
  try {
    const id = await locateStateDraft();
    if (!id) return { ok: true, configured: true, exists: false, state: null };
    const post = await blogger.getPost(id);
    if (!post || String(post.status || '').toUpperCase() !== 'DRAFT') {
      cachedStatePostId = '';
      return { ok: false, configured: true, exists: false, error: 'Reserved Blogger state post is not a draft; refusing to use it' };
    }
    const state = decodeState(post.content);
    return { ok: true, configured: true, exists: true, state, postId: id };
  } catch (error) {
    if (error && error.kind === 'notfound') {
      cachedStatePostId = '';
      return { ok: true, configured: true, exists: false, state: null };
    }
    return { ok: false, configured: true, exists: false, error: safeError(error) };
  }
}

async function saveState(state) {
  if (!configured()) {
    return { ok: false, backend: 'blogger-draft', error: 'Google/Blogger credentials are required for the state fallback' };
  }
  const payload = encodeState(state);
  try {
    let id = await locateStateDraft();
    if (id) {
      try {
        await blogger.updatePost(id, STATE_TITLE, payload, []);
      } catch (error) {
        if (!error || error.kind !== 'notfound') throw error;
        cachedStatePostId = '';
        id = '';
      }
    }
    if (!id) {
      const created = await blogger.createDraft(STATE_TITLE, payload, []);
      if (!created || !created.id) throw new Error('Blogger did not return an ID for the state draft');
      id = created.id;
      cachedStatePostId = id;
    }
    const verify = await blogger.getPost(id);
    const stored = decodeState(verify.content);
    if (!stored || stored.updated_at !== state.updated_at) {
      throw new Error('Blogger state draft write verification failed');
    }
    return { ok: true, mode: 'blogger-draft', backend: 'blogger-draft', state_post_id: id, verified_at: isoNow() };
  } catch (error) {
    if (error && error.kind === 'notfound') cachedStatePostId = '';
    return { ok: false, backend: 'blogger-draft', error: safeError(error) };
  }
}

function storageInfo() {
  return {
    configured: configured(),
    ready: configured(),
    title: STATE_TITLE,
    encoding: 'gzip+base64',
    maxDraftsScanned: MAX_STATE_DRAFTS,
  };
}

module.exports = {
  STATE_TITLE,
  configured,
  isStateDraftTitle,
  encodeState,
  decodeState,
  loadState,
  saveState,
  storageInfo,
};
