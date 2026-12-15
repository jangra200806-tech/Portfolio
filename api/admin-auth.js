const crypto = require('crypto');

const COOKIE = 'admin_auth';
const PW = process.env.ADMIN_PASSWORD || '';

function token() {
  return crypto.createHash('sha256').update(PW).digest('hex');
}
function parseCookies(req) {
  const out = {};
  const raw = req.headers && req.headers.cookie ? req.headers.cookie : '';
  raw.split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function readBody(req) {
  return new Promise(resolve => {
    let d = '';
    req.on('data', c => { d += c; });
    req.on('end', () => {
      if (!d) return resolve({});
      try { resolve(JSON.parse(d)); }
      catch (e) {
        const o = {};
        d.split('&').forEach(p => { const i = p.indexOf('='); if (i > -1) o[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' ')); });
        resolve(o);
      }
    });
  });
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function loginPage(msg) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin Login | Naina Jangra</title><meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;800&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box}body{margin:0;background:#0c0c0c;color:#fff;font-family:Poppins,system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}
.box{width:min(380px,92%);background:#161616;border:1px solid #2a2a2a;border-radius:18px;padding:28px}
h1{margin:0 0 6px;font-size:1.4rem}.s{color:#8d8d8d;font-size:.85rem;margin-bottom:18px}
label{display:block;font-size:.8rem;color:#8d8d8d;margin-bottom:6px}
input{width:100%;padding:12px 14px;border-radius:12px;border:1px solid #2a2a2a;background:#0c0c0c;color:#fff;font:500 1rem Poppins;margin-bottom:14px}
input:focus{outline:none;border-color:#ff5a2a}
button{width:100%;padding:12px;border:none;border-radius:12px;background:linear-gradient(90deg,#ff5a2a,#ffb347);color:#fff;font:700 1rem Poppins;cursor:pointer}
.err{color:#ff5a2a;font-size:.8rem;min-height:18px;margin-bottom:8px}</style></head>
<body><form class="box" method="POST" action="/admin"><h1>Admin Login</h1><div class="s">Restricted area</div>
${msg ? `<div class="err">${esc(msg)}</div>` : ''}
<label>Password</label><input type="password" name="password" required autofocus autocomplete="current-password">
<button type="submit">Sign in</button></form></body></html>`;
}

module.exports = async function handler(req, res) {
  if (!PW) {
    console.error('ADMIN_PASSWORD env var missing');
    res.status(500).setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(loginPage('Server not configured (ADMIN_PASSWORD missing).'));
  }
  const cookies = parseCookies(req);
  const authed = cookies[COOKIE] === token();

  if (String(req.query.verify || '') === '1') {
    res.status(200).setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(JSON.stringify({ authed: authed }));
  }

  if (req.method === 'POST') {
    const body = await readBody(req);
    if (String(body.password || '') === PW) {
      res.setHeader('Set-Cookie', `${COOKIE}=${token()}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`);
      res.status(302).setHeader('Location', '/admin/index.html');
      return res.end();
    }
    res.status(401).setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(loginPage('Galat password.'));
  }

  if (authed) {
    res.status(302).setHeader('Location', '/admin/index.html');
    return res.end();
  }
  res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.send(loginPage(''));
};