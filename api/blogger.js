const { google } = require('googleapis');

const SCOPES = ['https://www.googleapis.com/auth/blogger'];
const TOKEN_URI = 'https://oauth2.googleapis.com/token';

let _auth = null;
let _blogger = null;

function buildAuth() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  const missing = [];
  if (!clientId) missing.push('GOOGLE_CLIENT_ID');
  if (!clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (!refreshToken) missing.push('GOOGLE_REFRESH_TOKEN');
  if (missing.length) {
    const err = new Error('Missing Google credential(s): ' + missing.join(', '));
    err.kind = 'config';
    throw err;
  }

  const auth = new google.auth.OAuth2(clientId, clientSecret, 'urn:ietf:wg:oauth:2.0:oob');
  auth.setCredentials({ refresh_token: refreshToken });
  return auth;
}

function getAuth() {
  if (!_auth) _auth = buildAuth();
  return _auth;
}

function getBlogger() {
  if (!_blogger) {
    _blogger = google.blogger({ version: 'v3', auth: getAuth() });
  }
  return _blogger;
}

function blogId() {
  const id = process.env.BLOGGER_BLOG_ID;
  if (!id) {
    const err = new Error('BLOGGER_BLOG_ID missing in environment variables');
    err.kind = 'config';
    throw err;
  }
  return id;
}

function envStatus() {
  return {
    GOOGLE_CLIENT_ID: Boolean(process.env.GOOGLE_CLIENT_ID),
    GOOGLE_CLIENT_SECRET: Boolean(process.env.GOOGLE_CLIENT_SECRET),
    GOOGLE_REFRESH_TOKEN: Boolean(process.env.GOOGLE_REFRESH_TOKEN),
    BLOGGER_BLOG_ID: Boolean(process.env.BLOGGER_BLOG_ID),
  };
}

function isConfigured() {
  const s = envStatus();
  return s.GOOGLE_CLIENT_ID && s.GOOGLE_CLIENT_SECRET && s.GOOGLE_REFRESH_TOKEN && s.BLOGGER_BLOG_ID;
}

function mapError(what, err) {
  const e = new BloggerError('unknown', String(err && err.message || err));
  try {
    const status = err && err.code;
    const errors = err && err.errors;
    const reason = errors && Array.isArray(errors) && errors[0] && errors[0].reason;
    const message = errors && Array.isArray(errors) && errors[0] && errors[0].message;

    if (reason === 'invalid_grant' || String(message).includes('invalid_grant')) {
      e.kind = 'auth';
      e.message = what + ': REFRESH TOKEN EXPIRED - naya token banao.';
    } else if (status === 401 || status === 403 && reason === 'authError') {
      e.kind = 'auth';
      e.message = what + ': Google token expired or invalid. Refresh GOOGLE_REFRESH_TOKEN.';
    } else if (status === 403) {
      if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
        e.kind = 'quota';
        e.message = what + ': Blogger API daily quota reached. Try tomorrow.';
      } else {
        e.kind = 'permission';
        e.message = what + ': Permission denied (403). Is the account an author on this blog?';
      }
    } else if (status === 404) {
      e.kind = 'notfound';
      e.message = what + ': Blog or post not found (404). Check BLOGGER_BLOG_ID.';
    } else if (status === 429) {
      e.kind = 'quota';
      e.message = what + ': Too many requests (429). Wait and retry.';
    } else if (status && status >= 500) {
      e.kind = 'server';
      e.message = what + ': Blogger server error (' + status + ').';
    } else if (message) {
      e.message = what + ': ' + message;
    }
  } catch (_) {}
  return e;
}

class BloggerError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
    this.name = 'BloggerError';
  }
}

async function refreshAccessToken() {
  const auth = getAuth();
  await auth.getAccessToken();
  return auth.credentials.access_token || '';
}

async function getBlogInfo() {
  const blogger = getBlogger();
  const res = await blogger.blogs.get({ blogId: blogId() });
  const d = res.data;
  return { id: d.id || '', name: d.name || '', url: d.url || '' };
}

async function listLivePosts(maxResults = 100) {
  const blogger = getBlogger();
  const posts = [];
  let pageToken = null;

  while (posts.length < maxResults) {
    const res = await blogger.posts.list({
      blogId: blogId(),
      status: 'live',
      maxResults: Math.min(100, maxResults - posts.length),
      fetchBodies: false,
      pageToken,
    });
    const data = res.data;
    for (const item of (data.items || [])) {
      posts.push({
        id: item.id || '',
        title: item.title || '',
        url: item.url || '',
        labels: item.labels || [],
        published: item.published || '',
      });
    }
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }
  return posts;
}

async function getPost(postId) {
  const blogger = getBlogger();
  const res = await blogger.posts.get({
    blogId: blogId(),
    postId,
    fields: 'id,title,url,status,published,content,labels',
  });
  return res.data;
}

function rfc3339(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  const d = new Date(value);
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

async function createDraft(title, contentHtml, labels, publishDate) {
  const blogger = getBlogger();
  const body = {
    title: String(title || '').trim(),
    content: String(contentHtml || ''),
    labels: _cleanLabels(labels),
  };
  const when = rfc3339(publishDate);
  if (when) body.published = when;

  const res = await blogger.posts.insert({
    blogId: blogId(),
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

async function updatePost(postId, title, contentHtml, labels) {
  const blogger = getBlogger();
  const res = await blogger.posts.patch({
    blogId: blogId(),
    postId,
    body: {
      title: String(title || '').trim(),
      content: String(contentHtml || ''),
      labels: _cleanLabels(labels),
    },
  });
  const d = res.data;
  return {
    id: d.id || postId,
    url: d.url || '',
    title: d.title || title,
    status: d.status || 'DRAFT',
  };
}

async function publishPost(postId, publishDate) {
  const blogger = getBlogger();
  const when = rfc3339(publishDate);
  if (when) {
    await blogger.posts.patch({
      blogId: blogId(),
      postId,
      body: { published: when },
    });
  }
  const res = await blogger.posts.publish({ blogId: blogId(), postId });
  const d = res.data;
  return {
    id: d.id || postId,
    url: d.url || '',
    status: d.status || 'LIVE',
    published: d.published || '',
  };
}

async function listDrafts(maxResults = 50) {
  const blogger = getBlogger();
  const res = await blogger.posts.list({
    blogId: blogId(),
    status: 'draft',
    maxResults,
    fetchBodies: false,
  });
  return (res.data.items || []).map(i => ({
    id: i.id || '',
    title: i.title || '',
    url: i.url || '',
    updated: i.updated || '',
  }));
}

function _cleanLabels(labels) {
  const out = [];
  const seen = new Set();
  for (const label of (labels || [])) {
    const clean = String(label || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean.slice(0, 200));
  }
  return out.slice(0, 20);
}

async function verifyLink(url) {
  if (!url) return 0;
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(10000) });
    if (res.status === 405) {
      const res2 = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(10000) });
      return res2.status;
    }
    return res.status;
  } catch (_) {
    return 0;
  }
}

module.exports = {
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
  verifyLink,
  blogId,
};
