import { createClient } from '@supabase/supabase-js';

const BASE_URL = (process.env.BASE_URL || 'https://naina-jangra.vercel.app').replace(/\/$/, '');

let _sb = null;
function getSb() {
  if (_sb) return _sb;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY;
  if (!url) throw new Error('Missing env var: SUPABASE_URL');
  if (!key) throw new Error('Missing env var: SUPABASE_KEY');
  _sb = createClient(url, key);
  return _sb;
}

const PER_PAGE = 9;

const CATEGORIES = ['AI', 'Vibe Coding', 'Digital Marketing', 'Small Business', 'About Me'];
const E = { 'AI': '🧠', 'Vibe Coding': '💻', 'Digital Marketing': '📈', 'Small Business': '🏪', 'About Me': '👩‍💻' };

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function attr(s) { return esc(s).replace(/'/g, '&#39;'); }

function fmtDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function readTime(p) {
  return p.read_time ? `${p.read_time} min read` : '';
}
function coverHtml(p, cls) {
  if (p.cover_url) {
    return `<img class="${cls}" src="${attr(p.cover_url)}" alt="${attr(p.cover_alt || p.title)}" loading="lazy">`;
  }
  return `<div class="${cls} ph">${E[p.category] || '📝'}</div>`;
}

const STYLE = `
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#2a2a2a;--tx:#fff;--mut:#8d8d8d;--p1:#ff5a2a;--p2:#ffb347;--eye:#ff7a4a}
:root[data-theme=light]{--bg:#fafafa;--bg2:#f5f5f5;--card:#fff;--line:#e5e5e5;--tx:#0c0c0c;--mut:#525252;--p1:#ff5a2a;--p2:#ffb347;--eye:#c93a12}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{font-family:Poppins,system-ui,sans-serif;background:var(--bg);color:var(--tx);line-height:1.6;overflow-x:hidden}
body::before{content:"";position:fixed;inset:0;background:radial-gradient(600px 400px at 0 0,color-mix(in srgb,var(--p1) 55%,transparent),transparent),radial-gradient(600px 500px at 100% 20%,color-mix(in srgb,var(--p2) 40%,transparent),transparent);pointer-events:none;z-index:0}
section,header,footer,nav,main{position:relative;z-index:1}
a{color:inherit;text-decoration:none}
.wrap{max-width:1100px;margin:0 auto;padding:0 20px}
.grad{background:linear-gradient(90deg,var(--p1),var(--p2));-webkit-background-clip:text;background-clip:text;color:transparent}
nav{position:fixed;top:20px;left:50%;transform:translateX(-50%);width:min(1100px,92%);z-index:60;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 26px;border-radius:50px;background:#1a1a1a;border:1px solid var(--line);box-shadow:0 24px 48px -14px rgba(255,90,42,.14);backdrop-filter:blur(24px)}
.brand{display:flex;align-items:center;gap:12px}
.logo-box{width:46px;height:46px;border-radius:16px;background:linear-gradient(135deg,var(--p1),var(--p2));display:grid;place-items:center;color:#fff;font-weight:800;font-size:1.5rem}
.brand-name{font-weight:800;font-size:1.15rem;color:#fff}
.brand-name span{color:var(--p2)}
.nav-links{display:flex;gap:6px;align-items:center;flex:1;justify-content:flex-end}
.nav-links a{color:var(--mut);font-size:.9rem;font-weight:600;padding:11px 18px;border-radius:16px;white-space:nowrap}
.nav-links a:hover{background:rgba(255,90,42,.12);color:var(--p1)}
.nav-links a.on{background:linear-gradient(135deg,var(--p1),var(--p2));color:#fff}
#theme{width:42px;height:42px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--mut);cursor:pointer;font-size:1.2rem}
.sec{padding:130px 0 70px}
.hero{margin-bottom:28px}
.eye{color:var(--eye);font-size:.82rem;font-weight:600;margin-bottom:6px}
.hero h1{font-size:clamp(1.8rem,4.5vw,2.6rem);line-height:1.15;font-weight:800;margin-bottom:12px}
.lead{color:var(--mut);max-width:60ch;font-size:.95rem}
.stats{display:flex;flex-wrap:wrap;gap:14px;margin:0 0 30px}
.stat{flex:1;min-width:140px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 20px}
.stat b{display:block;font-size:1.9rem;font-weight:800;line-height:1;background:linear-gradient(90deg,var(--p1),var(--p2));-webkit-background-clip:text;background-clip:text;color:transparent}
.stat span{color:var(--mut);font-size:.82rem;font-weight:500}
.latest{display:grid;grid-template-columns:1.1fr 1fr;gap:0;background:var(--card);border:1px solid var(--line);border-radius:20px;overflow:hidden;margin-bottom:34px;transition:border-color .25s,transform .3s,box-shadow .3s}
.latest:hover{border-color:var(--p1);transform:translateY(-3px);box-shadow:0 18px 44px -24px rgba(255,90,42,.6)}
.latest .lth{min-height:240px;position:relative;overflow:hidden}
.latest .lth img{width:100%;height:100%;object-fit:cover;display:block;position:absolute;inset:0}
.latest .lth.ph{display:grid;place-items:center;font-size:3.4rem}
.latest .lin{padding:26px 26px;display:flex;flex-direction:column;justify-content:center}
.cat-badge{display:inline-block;padding:4px 12px;border-radius:20px;font-size:.66rem;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#fff;background:linear-gradient(90deg,var(--p1),var(--p2))}
.latest .lin .lbadge{margin-bottom:12px}
.latest h2{font-size:clamp(1.3rem,2.6vw,1.8rem);line-height:1.25;margin-bottom:10px}
.latest p{color:var(--mut);font-size:.92rem;line-height:1.6;margin-bottom:14px}
.latest .lmeta{display:flex;gap:14px;flex-wrap:wrap;font-size:.76rem;color:var(--mut);margin-bottom:16px}
.latest .lmeta .dot::before{content:"";display:inline-block;width:4px;height:4px;border-radius:50%;background:var(--mut);margin-right:8px}
.latest .read{font-size:.85rem;font-weight:700;color:var(--p1)}
.filters{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 26px}
.fl{padding:8px 16px;border-radius:30px;border:1px solid var(--line);background:transparent;color:var(--mut);font:600 .82rem Poppins,sans-serif;cursor:pointer;transition:.2s}
.fl:hover{border-color:var(--p1);color:var(--tx)}
.fl.on{background:linear-gradient(90deg,var(--p1),var(--p2));border-color:transparent;color:#fff}
.bgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
.post{padding:0;overflow:hidden;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:16px;transition:border-color .25s,transform .3s,box-shadow .3s}
.post:hover{border-color:var(--p1);transform:translateY(-3px);box-shadow:0 14px 34px -22px rgba(255,90,42,.5)}
.post .th{height:180px;position:relative;overflow:hidden;display:grid;place-items:center;font-size:2.4rem}
.post .th img{width:100%;height:100%;object-fit:cover;display:block}
.post .th .cat-badge{position:absolute;bottom:12px;left:12px}
.post .in{padding:16px;display:flex;flex-direction:column;flex:1}
.post .meta-row{display:flex;gap:12px;align-items:center;margin-bottom:8px;font-size:.72rem;color:var(--mut);flex-wrap:wrap}
.post .meta-row .dot::before{content:"";display:inline-block;width:4px;height:4px;border-radius:50%;background:var(--mut);margin-right:8px}
.post h3{font-size:1.05rem;margin:6px 0;line-height:1.35}
.post h3 a{color:var(--tx)}
.post h3 a:hover{color:var(--p1)}
.post p{flex:1;color:var(--mut);font-size:.9rem;line-height:1.6}
.post .ft{display:flex;justify-content:space-between;gap:8px;border-top:1px dashed var(--line);margin-top:14px;padding-top:10px;font-size:.76rem;color:var(--mut)}
.post .ft b{color:var(--p1);font-weight:600}
.pagination{display:flex;justify-content:center;gap:8px;margin-top:34px;flex-wrap:wrap}
.page-btn{min-width:42px;text-align:center;padding:10px 16px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:600 .9rem Poppins,sans-serif;cursor:pointer}
.page-btn.on{background:linear-gradient(90deg,var(--p1),var(--p2));border-color:transparent;color:#fff}
.page-btn.disabled{opacity:.4;cursor:not-allowed}
.empty{grid-column:1/-1;color:var(--mut);font-size:.95rem;padding:20px 0}
footer{text-align:center;padding:30px 0 40px;color:var(--mut);font-size:.82rem;border-top:1px solid var(--line);margin-top:20px}
@media(max-width:820px){.nav-links{display:none}.latest{grid-template-columns:1fr}.latest .lth{min-height:200px}}
`;

function errorPage() {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page temporarily unavailable | Naina Jangra</title><meta name="robots" content="noindex"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;800&display=swap" rel="stylesheet"><style>${STYLE}</style></head><body><main><section class="sec"><div class="wrap" style="text-align:center;padding:80px 0"><h1 style="margin-bottom:12px">Page temporarily unavailable</h1><p class="lead" style="margin:0 auto 20px">Something went wrong on our side. Please try again in a moment.</p><a class="fl" href="/">← Back to Home</a></div></section></main></body></html>`;
}

async function run(req, res) {
  let rows = [];
  let dbError = null;
  try {
    const { data, error } = await getSb()
      .from('blog_posts')
      .select('id, title, slug, excerpt, category, cover_url, cover_alt, read_time, created_at, sort')
      .eq('published', true)
      .eq('status', 'published')
      .order('created_at', { ascending: false });
    if (error) throw error;
    rows = data || [];
  } catch (e) {
    dbError = e.message;
  }

  const total = rows.length;

  // real distinct categories present in published posts
  const presentCats = [...new Set(rows.map(p => p.category).filter(Boolean))];
  const catCount = presentCats.length;

  // newest post = "Latest"
  const latest = rows[0] || null;

  // query params
  const qCat = (req.query.category || 'All').toString();
  const category = qCat || 'All';
  let page = parseInt((req.query.page || '1').toString(), 10);
  if (!Number.isFinite(page) || page < 1) page = 1;

  // grid base: filter by category
  let gridBase = category === 'All' ? rows.slice() : rows.filter(p => (p.category || '') === category);
  // sort grid: sort asc, then newest first
  gridBase.sort((a, b) => {
    const sa = a.sort == null ? 0 : a.sort;
    const sb2 = b.sort == null ? 0 : b.sort;
    if (sa !== sb2) return sa - sb2;
    return new Date(b.created_at) - new Date(a.created_at);
  });
  // avoid duplicating the Latest card on page 1 / All
  if (page === 1 && category === 'All' && latest) {
    gridBase = gridBase.filter(p => p.id !== latest.id);
  }

  const gridCount = gridBase.length;
  const totalPages = Math.max(1, Math.ceil(gridCount / PER_PAGE));
  if (page > totalPages) page = totalPages;
  const start = (page - 1) * PER_PAGE;
  const pagePosts = gridBase.slice(start, start + PER_PAGE);

  // build a query string preserving category
  const qs = (p, cat) => {
    const parts = [];
    if (cat && cat !== 'All') parts.push('category=' + encodeURIComponent(cat));
    if (p && p > 1) parts.push('page=' + p);
    return parts.length ? '?' + parts.join('&') : '';
  };

  const cards = pagePosts.map(p => {
    const cat = p.category || 'Web Development';
    const date = fmtDate(p.created_at);
    const rt = readTime(p);
    const excerpt = p.excerpt || '';
    return `<article class="post">
      <div class="th">${coverHtml(p, 'cover')}<span class="cat-badge">${esc(cat)}</span></div>
      <div class="in">
        <div class="meta-row"><span class="dot">${esc(date)}</span>${rt ? `<span class="dot">${esc(rt)}</span>` : ''}</div>
        <h3><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h3>
        <p>${esc(excerpt)}</p>
        <div class="ft"><a href="/blog/${esc(p.slug)}"><b>Read more →</b></a></div>
      </div>
    </article>`;
  }).join('');

  const emptyMsg = dbError
    ? `<p class="empty">Could not load posts right now. Please try again later.</p>`
    : `<p class="empty">No posts yet. Check back soon.</p>`;

  // Latest card (only page 1, All)
  const latestCard = (page === 1 && category === 'All' && latest) ? `
    <a class="latest" href="/blog/${esc(latest.slug)}">
      <div class="lth">${coverHtml(latest, 'cover')}</div>
      <div class="lin">
        <span class="cat-badge lbadge">${esc(latest.category || 'Web Development')}</span>
        <h2>${esc(latest.title)}</h2>
        <p>${esc(latest.excerpt || '')}</p>
        <div class="lmeta"><span class="dot">${esc(fmtDate(latest.created_at))}</span>${readTime(latest) ? `<span class="dot">${esc(readTime(latest))}</span>` : ''}</div>
        <span class="read">Read more →</span>
      </div>
    </a>` : '';

  // filter links (All + 5 categories)
  const filterLinks = ['All', ...CATEGORIES].map(c =>
    `<a class="fl${category === c ? ' on' : ''}" href="/blog${qs(1, c)}">${esc(c)}</a>`
  ).join('');

  // pagination (crawlable <a> links)
  let pag = '';
  if (totalPages > 1) {
    let h = '<nav class="pagination" aria-label="Pagination">';
    if (page > 1) h += `<a class="page-btn" href="/blog${qs(page - 1, category)}">← Prev</a>`;
    else h += `<span class="page-btn disabled">← Prev</span>`;
    for (let i = 1; i <= totalPages; i++) {
      h += i === page
        ? `<span class="page-btn on">${i}</span>`
        : `<a class="page-btn" href="/blog${qs(i, category)}">${i}</a>`;
    }
    if (page < totalPages) h += `<a class="page-btn" href="/blog${qs(page + 1, category)}">Next →</a>`;
    else h += `<span class="page-btn disabled">Next →</span>`;
    h += '</nav>';
    pag = h;
  }

  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Naina Jangra Blog',
    url: `${BASE_URL}/blog`,
    description: "Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and vibe coding.",
    author: { '@type': 'Person', name: 'Naina Jangra', url: `${BASE_URL}/` }
  });

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Blog | Naina Jangra - Digital Marketer &amp; Web Developer</title>
<meta name="description" content="Read Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and building websites with vibe coding. Practical guides from Kaithal, Haryana.">
<meta name="author" content="Naina Jangra">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#0c0c0c">
<meta property="og:type" content="website">
<meta property="og:title" content="Blog | Naina Jangra - Digital Marketer &amp; Web Developer">
<meta property="og:description" content="Read Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and vibe coding.">
<meta property="og:url" content="${BASE_URL}/blog">
<meta property="og:site_name" content="Naina Jangra Portfolio">
<meta property="og:image" content="${BASE_URL}/og-image.svg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Blog | Naina Jangra - Digital Marketer &amp; Web Developer">
<meta name="twitter:description" content="Read Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and vibe coding.">
<meta name="twitter:image" content="${BASE_URL}/og-image.svg">
<link rel="canonical" href="${BASE_URL}/blog">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23ff5a2a'/%3E%3Ctext x='32' y='44' font-size='34' font-family='Arial' font-weight='700' text-anchor='middle' fill='white'%3EN%3C/text%3E%3C/svg%3E">
<script type="application/ld+json">${schema}</script>
<script>try{var t=localStorage.theme||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${STYLE}</style>
</head>
<body>
<nav>
  <div class="brand"><div class="logo-box">N</div><div class="brand-name">Naina<span>Jangra</span></div></div>
  <div class="nav-links"><a href="/">Home</a><a href="/about/">About</a><a href="/services/">What I Do</a><a href="/skills/">Skills</a><a href="/journey/">Journey</a><a href="/projects/">Projects</a><a href="/blog" class="on">Blog</a><a href="/contact/">Contact</a></div>
  <button type="button" id="theme" aria-label="Switch theme">☾</button>
</nav>
<main id="main">
<section class="sec"><div class="wrap">
  <header class="hero">
    <div class="eye">My Blog</div>
    <h1>Web development notes <span class="grad">from Kaithal</span></h1>
    <p class="lead">Tips and stories about digital marketing, AI tools and building things with vibe coding.</p>
  </header>
  <div class="stats">
    <div class="stat"><b>${total}</b><span>Published articles</span></div>
    <div class="stat"><b>${catCount}</b><span>Categories</span></div>
  </div>
  ${latestCard}
  <div class="filters">${filterLinks}</div>
  <div class="bgrid">${cards || emptyMsg}</div>
  ${pag}
</div></section>
</main>
<footer>© 2026 Naina Jangra. Made in Kaithal, Haryana.</footer>
<script>
(function(){
  var th=document.getElementById('theme');
  function setT(x){document.documentElement.dataset.theme=x;th.textContent=x==='light'?'☀':'☾';try{localStorage.theme=x}catch(e){}}
  th.textContent=document.documentElement.dataset.theme==='light'?'☀':'☾';
  th.onclick=function(){setT(document.documentElement.dataset.theme==='light'?'dark':'light')};
})();
</script>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  return res.status(200).send(html);
}

export default async function handler(req, res) {
  try {
    return await run(req, res);
  } catch (error) {
    console.error('blog list error:', error && error.message, error && error.stack);
    try {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(500).send(errorPage());
    } catch (e) {
      return res.status(500).end();
    }
  }
}