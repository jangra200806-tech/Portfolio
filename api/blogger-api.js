const { createClient } = require('@supabase/supabase-js');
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
  verifyLink,
} = require('./_lib/blogger.js');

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

function send(res, status, body) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  return res.status(status).json(body);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  const auth = await verifyAdmin(req);
  if (auth.status) return send(res, auth.status, { error: auth.error });

  const action = String(req.query.action || (req.body && req.body.action) || '');

  try {
    switch (action) {
      case 'status':
        return send(res, 200, {
          configured: isConfigured(),
          credentials: envStatus(),
        });

      case 'test':
        try {
          const info = await getBlogInfo();
          return send(res, 200, { ok: true, blog: info });
        } catch (e) {
          if (e instanceof BloggerError) {
            return send(res, 400, { ok: false, error: e.message, kind: e.kind });
          }
          return send(res, 500, { ok: false, error: String(e && e.message || e) });
        }

      case 'refresh':
        try {
          const token = await refreshAccessToken();
          return send(res, 200, { ok: true, token: token ? 'refreshed' : 'no-token' });
        } catch (e) {
          if (e instanceof BloggerError) {
            return send(res, 400, { ok: false, error: e.message, kind: e.kind });
          }
          return send(res, 500, { ok: false, error: String(e && e.message || e) });
        }

      case 'list':
        try {
          const posts = await listLivePosts(60);
          return send(res, 200, { ok: true, posts, count: posts.length });
        } catch (e) {
          if (e instanceof BloggerError) {
            return send(res, 400, { ok: false, error: e.message, kind: e.kind });
          }
          return send(res, 500, { ok: false, error: String(e && e.message || e) });
        }

      case 'drafts':
        try {
          const drafts = await listDrafts(20);
          return send(res, 200, { ok: true, drafts, count: drafts.length });
        } catch (e) {
          if (e instanceof BloggerError) {
            return send(res, 400, { ok: false, error: e.message, kind: e.kind });
          }
          return send(res, 500, { ok: false, error: String(e && e.message || e) });
        }

      case 'create_draft':
      case 'publish': {
        let body;
        try {
          body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
        } catch (_) {
          body = {};
        }
        const { title, content, labels, publish_date, post_id } = body;

        if (action === 'create_draft') {
          if (!title || !content) {
            return send(res, 400, { ok: false, error: 'Title aur content dono chahiye.' });
          }
          try {
            const result = await createDraft(title, content, labels || [], publish_date || null);
            return send(res, 200, { ok: true, post: result });
          } catch (e) {
            if (e instanceof BloggerError) {
              return send(res, 400, { ok: false, error: e.message, kind: e.kind });
            }
            return send(res, 500, { ok: false, error: String(e && e.message || e) });
          }
        }

        if (action === 'publish') {
          if (!post_id) {
            return send(res, 400, { ok: false, error: 'Post id chahiye. Pehle draft save karo.' });
          }
          try {
            const result = await publishPost(post_id, publish_date || null);
            return send(res, 200, { ok: true, post: result });
          } catch (e) {
            if (e instanceof BloggerError) {
              return send(res, 400, { ok: false, error: e.message, kind: e.kind });
            }
            return send(res, 500, { ok: false, error: String(e && e.message || e) });
          }
        }
        break;
      }

      case 'post': {
        const postId = req.query.post_id || (req.body && req.body.post_id);
        if (!postId) return send(res, 400, { ok: false, error: 'post_id chahiye.' });
        try {
          const post = await getPost(postId);
          return send(res, 200, { ok: true, post });
        } catch (e) {
          if (e instanceof BloggerError) {
            return send(res, 400, { ok: false, error: e.message, kind: e.kind });
          }
          return send(res, 500, { ok: false, error: String(e && e.message || e) });
        }
      }

      case 'verify_link': {
        let body;
        try {
          body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
        } catch (_) {
          body = {};
        }
        const { url } = body;
        const code = await verifyLink(url);
        return send(res, 200, { ok: true, url, status: code });
      }

      default:
        return send(res, 400, { error: 'Unknown action. Use: status, test, refresh, list, drafts, create_draft, publish, post, verify_link' });
    }
  } catch (e) {
    console.error('blogger-api error:', e && e.message);
    return send(res, 500, { error: String(e && e.message || e) });
  }
};
