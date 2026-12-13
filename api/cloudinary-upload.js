const { createClient } = require('@supabase/supabase-js');
const { isConfigured, uploadFromBuffer, uploadFromUrl } = require('./cloudinary.js');

function verifyAdmin(req) {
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

  if (req.method === 'GET') {
    return send(res, 200, {
      configured: isConfigured(),
      message: isConfigured() ? 'Cloudinary is configured.' : 'CLOUDINARY_URL not set. Add it in Vercel env vars.',
    });
  }

  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Method not allowed' });
  }

  if (!isConfigured()) {
    return send(res, 400, {
      ok: false,
      error: 'CLOUDINARY_URL environment variable is not set. Get it from Cloudinary dashboard → API environment variable.',
      kind: 'config',
    });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch (_) {
    body = {};
  }

  const { image_url, public_id, folder } = body;

  if (!image_url) {
    return send(res, 400, { ok: false, error: 'image_url is required.' });
  }

  try {
    const result = await uploadFromUrl(image_url, {
      folder: folder || 'blog-covers',
      public_id: public_id || `cover-${Date.now()}`,
    });

    return send(res, 200, {
      ok: true,
      url: result.secure_url,
      public_id: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
    });
  } catch (e) {
    console.error('cloudinary upload error:', e && e.message);
    return send(res, 500, { ok: false, error: e.message || 'Cloudinary upload failed.' });
  }
};
