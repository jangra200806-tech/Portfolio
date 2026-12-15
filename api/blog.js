const RAW_BASE_URL = String(process.env.BASE_URL || '').trim().replace(/\/+$/, '');
const BASE_URL = /^https?:\/\/[^/\s]+/i.test(RAW_BASE_URL) ? RAW_BASE_URL : 'https://naina-jangra.vercel.app';

const PUB_URL = 'https://ffughegviaujhdatcmtt.supabase.co';
const PUB_KEY = 'sb_publishable_hWm_dQCe86QBuUFKOd1WUg_CHOA1oSm';
let _sbEnv = null, _sbPub = null;
function getSb(usePublic) {
  if (usePublic) { if (!_sbPub) _sbPub = { url: PUB_URL, key: PUB_KEY }; return _sbPub; }
  if (_sbEnv) return _sbEnv;
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_KEY;
  if (!url || !key) return getSb(true);
  _sbEnv = { url, key };
  return _sbEnv;
}

const PER_PAGE = 9;
const CATEGORIES = ['Web Development', 'AI', 'Video Editing', 'Digital Marketing'];
const E = { 'Web Development': '💻', 'AI': '🧠', 'Video Editing': '🎬', 'Digital Marketing': '📈' };
const COVERS = [
  [/about naina|naina jangra|portrait|about me/i, '/assets/images/blog/naina-portrait.webp'],
  [/kaithal|local shop|small business|\bshop\b|business/i, '/assets/images/blog/kaithal-shop.jpg'],
  [/vibe coding/i, '/assets/images/blog/vibe-coding.jpg'],
  [/prompt/i, '/assets/images/blog/prompt-engineering.jpg'],
  [/chatbot|chat bot|\bbot\b/i, '/assets/images/blog/chatbot-code.jpg'],
  [/youtube|algorithm|video app/i, '/assets/images/blog/youtube-algorithm.jpg'],
  [/chatgpt|chat gpt|artificial intelligence|\bai\b/i, '/assets/images/blog/chatgpt-ai.jpg'],
  [/\bseo\b|search engine/i, '/assets/images/blog/seo.jpg'],
  [/without coding|no-code|no code/i, '/assets/images/blog/no-code-website.jpg'],
  [/marketing|social media|analytics|digital/i, '/assets/images/blog/digital-marketing.jpg'],
  [/website|web development|laptop|code/i, '/assets/images/blog/no-code-website.jpg'],
];
const coverFor = p => p.cover_image_url || p.cover_url || p.cover_image || (COVERS.find(([re]) => re.test(p.title || '')) || [])[1] || '';

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const attr = s => esc(s).replace(/'/g, '&#39;');
const fmtDate = d => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
const trunc = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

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
.sec{padding:140px 0 70px}
.hero{margin-bottom:28px}
.eye{color:var(--eye);font-size:.82rem;font-weight:600;margin-bottom:6px}
.hero h1{font-size:clamp(1.8rem,4.5vw,2.6rem);line-height:1.15;font-weight:800;margin-bottom:12px}
.lead{color:var(--mut);max-width:60ch;font-size:.95rem}
.stats{display:flex;flex-wrap:wrap;gap:14px;margin:0 0 30px}
.stat{flex:1;min-width:140px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 20px}
.stat b{display:block;font-size:1.9rem;font-weight:800;line-height:1;background:linear-gradient(90deg,var(--p1),var(--p2));-webkit-background-clip:text;background-clip:text;color:transparent}
.stat span{color:var(--mut);font-size:.82rem;font-weight:500}
.latest{display:grid;grid-template-columns:1.1fr 1fr;background:var(--card);border:1px solid var(--line);border-radius:20px;overflow:hidden;margin-bottom:34px;transition:border-color .25s,transform .3s,box-shadow .3s}
.latest:hover{border-color:var(--p1);transform:translateY(-3px);box-shadow:0 18px 44px -24px rgba(255,90,42,.6)}
.latest .lth{min-height:240px;position:relative;overflow:hidden;display:grid;place-items:center;font-size:3.2rem}
.latest .lth img{width:100%;height:100%;object-fit:cover;display:block;position:absolute;inset:0}
.latest .lin{padding:26px;display:flex;flex-direction:column;justify-content:center}
.cat-badge{display:inline-block;padding:4px 12px;border-radius:20px;font-size:.66rem;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#fff;background:linear-gradient(90deg,var(--p1),var(--p2))}
.latest .lbadge{margin-bottom:12px}
.latest h2{font-size:clamp(1.3rem,2.6vw,1.8rem);line-height:1.25;margin-bottom:10px}
.latest p{color:var(--mut);font-size:.92rem;line-height:1.6;margin-bottom:14px}
.latest .lmeta{display:flex;gap:14px;flex-wrap:wrap;font-size:.76rem;color:var(--mut);margin-bottom:16px}
.latest .lmeta .dot::before{content:"";display:inline-block;width:4px;height:4px;border-radius:50%;background:var(--mut);margin-right:8px}
.latest .read{font-size:.85rem;font-weight:700;color:var(--p1)}
.filters{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 26px}
.fl{padding:8px 16px;border-radius:30px;border:1px solid var(--line);background:transparent;color:var(--mut);font:600 .82rem Poppins,sans-serif;cursor:pointer;transition:.2s}
.fl:hover{border-color:var(--p1);color:var(--tx)}
.fl.on{background:linear-gradient(90deg,var(--p1),var(--p2));border-color:transparent;color:#fff}
.bgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
@media(max-width:1024px){.bgrid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.bgrid{grid-template-columns:1fr}}
.post{display:flex;flex-direction:column;min-width:0;overflow:hidden;background:var(--card);border:1px solid var(--line);border-radius:16px;transition:border-color .25s,transform .3s,box-shadow .3s}
.post:hover{border-color:var(--p1);transform:translateY(-3px);box-shadow:0 14px 34px -22px rgba(255,90,42,.5)}
.post .th{position:relative;aspect-ratio:16/9;width:100%;overflow:hidden;background:linear-gradient(135deg,var(--p1),var(--p2))}
.post .th img{width:100%;height:100%;object-fit:cover;display:block}
.post .th .ph{position:absolute;inset:0;display:grid;place-items:center;font-size:2rem;color:#fff}
.post .th .go{position:absolute;top:10px;right:10px;width:24px;height:24px;display:grid;place-items:center;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:14px;line-height:1}
.post .th .cat-badge{position:absolute;bottom:10px;left:10px}
.post .in{padding:16px;display:flex;flex-direction:column;flex:1;min-width:0}
.post .meta-row{display:flex;gap:8px;align-items:center;margin-bottom:8px;font-size:.72rem;color:var(--mut);flex-wrap:wrap}
.post .meta-row .sep{color:var(--mut)}
.post h3{font-size:1.05rem;margin:6px 0;line-height:1.35;overflow-wrap:anywhere}
.post h3 a{color:var(--tx)}
.post:hover h3 a{color:var(--p1)}
.post p{flex:1;color:var(--mut);font-size:.9rem;line-height:1.6;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.post .ft{display:flex;justify-content:space-between;gap:8px;border-top:1px dashed var(--line);margin-top:14px;padding-top:10px;font-size:.76rem;color:var(--mut)}
.post .ft b{color:var(--p1);font-weight:600}
.pagination{display:flex;justify-content:center;gap:8px;margin-top:34px;flex-wrap:wrap}
.page-btn{min-width:42px;text-align:center;padding:10px 16px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:600 .9rem Poppins,sans-serif}
.page-btn.on{background:linear-gradient(90deg,var(--p1),var(--p2));border-color:transparent;color:#fff}
.page-btn.disabled{opacity:.4}
.empty{grid-column:1/-1;color:var(--mut);font-size:.95rem;padding:20px 0}
footer{text-align:center;padding:30px 0 40px;color:var(--mut);font-size:.82rem;border-top:1px solid var(--line);margin-top:20px}
@media(max-width:900px){.nav-links{display:none}.latest{grid-template-columns:1fr}.latest .lth{min-height:200px}}
@media(max-width:520px){.bgrid{grid-template-columns:1fr}}
:focus-visible{outline:2px solid var(--p1);outline-offset:3px;border-radius:6px}
/* ===== Cream editorial blog theme ===== */
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#e3d7c3;--tx:#1a1613;--mut:#6b6155;--p1:#1a1613;--p2:#1a1613;--eye:#ff7a4a}
body{background:radial-gradient(1100px 520px at 12% -12%,rgba(255,90,42,.40),transparent 60%),radial-gradient(900px 460px at 100% 0%,rgba(255,179,71,.32),transparent 55%),var(--bg);color:var(--tx)}
body::before,body::after{content:"";position:fixed;border:1px solid rgba(255,90,42,.28);border-radius:50%;pointer-events:none;z-index:0}
body::before{width:420px;height:420px;top:-130px;right:-120px}
body::after{width:300px;height:300px;bottom:-110px;left:-90px}
nav,main,footer{position:relative;z-index:1}
nav{position:fixed;top:0;left:0;right:0;z-index:50;background:#0c0c0ccc;backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
nav .wrap{display:flex;align-items:center;justify-content:space-between;height:68px;max-width:1100px}
.logo{font-weight:800;font-size:1.5rem;letter-spacing:1px;color:#fff}.logo i{color:#ff5a2a;font-style:normal}
.links{display:flex;gap:30px;font-size:.78rem;font-weight:500;letter-spacing:1.5px;text-transform:uppercase}
.links a{color:#cfcfcf}.links a:hover{color:#ff5a2a}
.cta{background:#ff5a2a;color:#fff;font-weight:600;font-size:.8rem;padding:10px 20px;border-radius:4px;display:inline-block;transition:.2s}
.cta:hover{transform:translateY(-2px);box-shadow:0 8px 24px #ff5a2a55}
#mb{display:none;background:none;border:1px solid var(--line);color:#fff;width:40px;height:40px;border-radius:6px;font-size:1.2rem}
.fl2{display:flex;gap:22px;justify-content:center;flex-wrap:wrap;margin-bottom:10px}
.fl2 a{color:var(--mut)}.fl2 a:hover{color:#ff5a2a}
@media(max-width:820px){.links{display:none;position:absolute;top:68px;left:0;right:0;background:#0c0c0cf5;flex-direction:column;padding:20px 22px;gap:16px;border-bottom:1px solid var(--line)}.links.open{display:flex}#mb{display:block}nav .cta{display:none}}
.hero{text-align:center;padding:56px 0 8px;max-width:840px;margin:0 auto}
.hero .eye{color:#ff7a4a;font-weight:600;letter-spacing:.18em;text-transform:uppercase;font-size:.85rem}
.hero h1{font-family:'Archivo Black','Poppins',sans-serif;font-weight:800;font-size:clamp(4rem,16vw,11rem);line-height:.9;letter-spacing:-.02em;margin:6px 0 16px;text-transform:uppercase;color:#1a1613}
.hero h1 .grad{background:none;color:#1a1613;-webkit-text-fill-color:#1a1613}
.hero .lead{color:var(--mut);font-size:1.05rem;max-width:560px;margin:0 auto}
.stats{max-width:520px;margin:22px auto 0;gap:14px}
.stat{background:var(--card);border-color:var(--line);box-shadow:0 8px 24px rgba(120,90,60,.08)}
.stat b{color:#1a1613}
.filters a.fl{background:var(--card);border-color:var(--line);color:var(--tx)}
.filters a.fl.on{background:#1a1613;color:#fff;border-color:#1a1613}
#blogSearch{background:var(--card)!important;border-color:var(--line)!important;color:var(--tx)!important}
.bgrid{gap:26px;max-width:1080px;margin:30px auto 0}
.post{background:var(--card);border:1px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(120,90,60,.10);transition:transform .25s ease,box-shadow .25s ease}
.post:hover{transform:translateY(-6px);box-shadow:0 20px 44px rgba(120,90,60,.18)}
.post .th{position:relative}
.post .th img,.post .th .ph{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
.post .cat-badge{position:absolute;top:12px;left:12px;background:#1a1613;color:#fff;border:0}
.post .in{padding:20px;display:flex;flex-direction:column}
.post .meta-row{color:var(--mut);font-size:.74rem;margin-bottom:8px}
.post h3{font-family:'Oswald','Poppins',sans-serif;text-transform:uppercase;font-weight:700;font-size:1.35rem;line-height:1.15;letter-spacing:.01em;color:#1a1613}
.post h3 a{color:#1a1613}
.post:hover h3 a{color:#1a1613}
.post p{color:var(--mut);font-size:.92rem;line-height:1.6}
.post .ft{border-top:0;margin-top:16px;padding-top:0}
.post .ft span{display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:999px;font-weight:600;font-size:.85rem}
.post .ft b{display:none}
footer{color:var(--mut);border-color:var(--line)}
.page-btn{background:var(--card);border-color:var(--line);color:var(--tx)}
.page-btn.on{background:#1a1613;color:#fff;border-color:#1a1613}
/* ===== restore original dark/orange palette ===== */
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#2a2a2a;--tx:#fff;--mut:#8d8d8d;--p1:#ff5a2a;--p2:#ffb347;--eye:#ff7a4a}
body{background:radial-gradient(600px 400px at 0 0,rgba(255,90,42,.55),transparent),radial-gradient(600px 500px at 100% 20%,rgba(255,179,71,.40),transparent),var(--bg)}
body::before,body::after{border-color:rgba(255,90,42,.20)}
.hero h1,.hero h1 .grad,.post h3,.post h3 a,.stat b{color:#fff}
.hero h1 .grad{background:none;-webkit-text-fill-color:#fff}
.post .cat-badge{background:#ff5a2a;color:#fff}
.post .ft span{background:#ff5a2a;color:#fff}
.filters a.fl.on,.page-btn.on{background:#ff5a2a;border-color:#ff5a2a;color:#fff}
/* ===== pastel theme ===== */
:root{--bg:#E9DFFF;--card:rgba(255,255,255,.55);--line:rgba(32,29,37,.12);--tx:#201D25;--mut:#6b6675;--p1:#8b5cf6;--p2:#f0abfc}
body{background:linear-gradient(135deg,#E9DFFF,#FADCE5 35%,#E3F4E8 68%,#DCEEFF)}
nav{background:rgba(255,255,255,.55)!important;border-bottom:1px solid rgba(255,255,255,.6)!important}
nav .logo{color:#201D25}nav .logo i{color:#8b5cf6}
.links a{color:#4b4655}.links a:hover{color:#8b5cf6}
.cta{background:#201D25!important;color:#fff!important;border-radius:999px}
.hero h1,.post h3,.post h3 a,.stat b{color:#201D25}
.hero h1 .grad{background:none;-webkit-text-fill-color:#201D25;color:#201D25}
.hero .lead,.post p,.post .meta-row{color:#6b6675}
.post,.stat,.page-btn{background:rgba(255,255,255,.55);border-color:rgba(255,255,255,.7);backdrop-filter:blur(14px);box-shadow:0 18px 44px rgba(139,92,246,.12)}
.post:hover{box-shadow:0 24px 54px rgba(139,92,246,.22)}
.post .cat-badge,.post .ft span{background:#8b5cf6;color:#fff}
.filters a.fl{background:rgba(255,255,255,.55);border-color:rgba(255,255,255,.7);color:#201D25}
.filters a.fl.on{background:#201D25;color:#fff}
.page-btn.on{background:#201D25;color:#fff;border-color:#201D25}
footer{color:#6b6675;border-color:rgba(255,255,255,.6)}
`;

const page = (title, body, extraHead) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>${extraHead || ''}
<meta name="theme-color" content="#0c0c0c">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23ff5a2a'/%3E%3Ctext x='32' y='44' font-size='34' font-family='Arial' font-weight='700' text-anchor='middle' fill='white'%3EN%3C/text%3E%3C/svg%3E">
<script>try{var t=localStorage.theme||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Archivo+Black&family=Oswald:wght@600;700&display=swap" rel="stylesheet">
<style>${STYLE}</style></head><body>
<nav><div class="wrap"><a href="/#home" class="logo">NAINA<i>.</i></a>
<div class="links" id="lk"><a href="/#home">Home</a><a href="/#about">About</a><a href="/#goals">Goals</a><a href="/#services">What I do</a><a href="/#skills">Skills</a><a href="/#journey">Journey</a><a href="/#projects">Projects</a><a href="/#blog">Blog</a><a href="/#contact">Contact</a></div>
<a class="cta" href="https://wa.me/917082014381" target="_blank" rel="noopener">Let’s talk</a><button id="mb" aria-label="Menu">☰</button></div></nav>
<main id="main"><section class="sec"><div class="wrap">${body}</div></section></main>
<footer><div class="fl2"><a href="/#about">About</a><a href="/#projects">Projects</a><a href="/#blog">Blog</a><a href="/#contact">Contact</a></div>© 2026 Naina Jangra. Made in Kaithal, Haryana.</footer>
<script>(function(){var mb=document.getElementById('mb'),lk=document.getElementById('lk');if(mb&&lk){mb.onclick=function(){lk.classList.toggle('open')};lk.querySelectorAll('a').forEach(function(a){a.onclick=function(){lk.classList.remove('open')}})}})();</script>
</body></html>`;

const errorPage = () => page('Temporarily unavailable', '<div style="text-align:center;padding:80px 0"><h1 style="margin-bottom:12px">Page temporarily unavailable</h1><p class="lead" style="margin:0 auto 20px">Please try again in a minute.</p><a class="fl" href="/">← Back to Home</a></div>', '<meta name="robots" content="noindex">');

const notFound = () => page('Post not found', '<div class="notfound"><h1>Post not found</h1><p>This post may have been moved or is not published yet.</p><a class="backlink" href="/blog">← Back to Blog</a></div>', '<meta name="robots" content="noindex">');

async function rest(query) {
  const { url, key } = getSb(false);
  const r = await fetch(`${url}/rest/v1/blog_posts?${query}`, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
  const data = await r.json();
  if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (data.message || JSON.stringify(data)));
  return data;
}

async function restPost(query) {
  const { url, key } = getSb(false);
  const r = await fetch(`${url}/rest/v1/blog_posts?${query}`, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
  const data = await r.json();
  if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (data.message || JSON.stringify(data)));
  return data;
}

function postPage(p) {
  const title = p.title || 'Untitled';
  const baseMeta = (p.meta_title && String(p.meta_title).trim()) ? String(p.meta_title).trim() : (title + ' | Naina Jangra');
  const metaTitle = baseMeta.length > 60 ? baseMeta.slice(0, 57).trimEnd() + '...' : baseMeta;
  const metaDesc = p.meta_description || p.excerpt || title;
  const cover = coverFor(p);
  const coverAlt = p.cover_image_alt || p.cover_alt || title;
  const canonical = p.canonical_url || `${BASE_URL}/blog/${p.slug}`;
  const datePublished = p.published_at || p.created_at || new Date().toISOString();
  const dateModified = p.updated_at || p.created_at || datePublished;
  const author = p.author_name || p.author || 'Naina Jangra';
  const raw0 = p.content || '';
  const raw = raw0.replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, '').replace(/<h[4-6][^>]*>[\s\S]*?<\/h[4-6]>/gi, '');
  const isAboutNaina = /about-naina|naina-jangra|about-me/i.test(p.slug);
  const contentHtml = (isAboutNaina ? `<div class="about-naina" style="margin:28px 0;padding:24px;border:1px solid var(--line);border-radius:18px;background:var(--card)"><img src="/assets/images/blog/naina-portrait.webp" alt="Naina Jangra, web developer from Kaithal" loading="lazy" width="440" height="550" style="width:100%;max-width:440px;height:auto;border-radius:16px;display:block;margin:0 auto 20px"><h2>About Naina Jangra</h2><p>I'm <strong>Naina Jangra</strong>, a BCA student at MDU University and a web developer from Kaithal, Haryana. I build responsive websites, AI chatbots and games for local shops, salons and schools.</p><p>I'm also trained in AI-powered digital marketing and love turning ideas into real products that people can actually use.</p></div>` : '') + (/<(p|h2|h3|ul|ol|div|figure)[\s>]/i.test(raw) ? raw : raw.split(/\n{2,}/).map(t => '<p>' + esc(t) + '</p>').join(''));

  const tagsHtml = [];
  if (p.tags) {
    let tags = [];
    if (Array.isArray(p.tags)) tags = p.tags.map(t => String(t).trim()).filter(Boolean);
    else if (typeof p.tags === 'string') {
      const r0 = p.tags.trim();
      if (r0.charAt(0) === '[') { try { const a = JSON.parse(r0); tags = Array.isArray(a) ? a.map(t => String(t).trim()).filter(Boolean) : []; } catch (e) {} }
      if (!tags.length) tags = r0.split(',').map(t => t.trim()).filter(Boolean);
    }
    tagsHtml.push(`<div class="post-tags">${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>`);
  }

  const head = `<meta name="description" content="${attr(metaDesc)}"><meta name="author" content="${attr(author)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${attr(canonical)}"><meta property="og:type" content="article"><meta property="og:title" content="${attr(p.og_title || title)}"><meta property="og:description" content="${attr(p.og_description || metaDesc)}"><meta property="og:url" content="${attr(canonical)}"><meta property="og:site_name" content="Naina Jangra Portfolio">${(p.og_image || cover) ? `<meta property="og:image" content="${attr(p.og_image || cover)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : ''}`;

  const body = `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/blog">Blog</a><span>/</span><span>${esc(title)}</span></nav><article class="post-header">${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}<h1>${esc(title)}</h1><div class="post-meta"><span>📅 ${esc(fmtDate(datePublished))}</span><span>✍️ ${esc(author)}</span></div></article>${cover ? `<img class="post-cover" src="${attr(cover)}" alt="${attr(coverAlt)}" loading="eager" fetchpriority="high" width="1200" height="630">` : `<div class="post-cover" style="display:grid;place-items:center;background:linear-gradient(135deg,#ff5a2a,#ffb347);color:#fff;font-size:2rem;font-weight:800">N</div>`}<div class="post-content" id="postContent">${contentHtml}</div>${tagsHtml.join('')}<div class="share-box"><span class="share-label">Share:</span><a class="share-btn" href="https://wa.me/?text=${encodeURIComponent(title + ' ' + canonical)}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.454.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.472.099-.174.05-.371-.025-.52-.075-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.465 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg></a><a class="share-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}" target="_blank" rel="noopener" aria-label="Share on LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a><a class="share-btn" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&amp;url=${encodeURIComponent(canonical)}" target="_blank" rel="noopener" aria-label="Share on X"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 9.724h-3.308l-7.227-8.26-8.502 9.724h-3.308l7.227-8.26L.827 12.25h3.308l7.227 8.26L15.25 2.25h-3.308l-7.227 8.26L3.58 2.25h3.308Z"/></svg></a><a class="share-btn" id="shareCopy" href="#" aria-label="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></a></div><div class="author-box"><img class="author-avatar" src="/assets/images/blog/naina-portrait.webp" alt="Naina Jangra" loading="lazy"><div class="author-info"><h4>${esc(author)}</h4><p>BCA student at MDU University &amp; web developer from Kaithal, Haryana. I build responsive websites, AI chatbots &amp; games for local shops, salons and schools.</p><div class="author-links"><a href="/">Portfolio</a><a href="/#projects">Projects</a><a href="https://www.linkedin.com/in/nainajangra/" target="_blank" rel="noopener">LinkedIn</a><a href="https://github.com/jangra200806-tech" target="_blank" rel="noopener">GitHub</a></div></div></div>`;

  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>${head}<meta name="theme-color" content="#0c0c0c"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23ff5a2a'/%3E%3Ctext x='32' y='44' font-size='34' font-family='Arial' font-weight='700' text-anchor='middle' fill='white'%3EN%3C/text%3E%3C/svg%3E"><script>try{var t=localStorage.theme||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t}catch(e){}</script><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Archivo+Black&family=Oswald:wght@600;700&display=swap" rel="stylesheet"><style>${STYLE}</style></head><body><main id="main"><section class="sec" style="padding-top:40px"><div class="wrap">${body}</div></section></main><footer><div class="fl2"><a href="/#about">About</a><a href="/#projects">Projects</a><a href="/#blog">Blog</a><a href="/#contact">Contact</a></div>© 2026 Naina Jangra. Made in Kaithal, Haryana.</footer><script>(function(){var mb=document.getElementById('mb'),lk=document.getElementById('lk');if(mb&&lk){mb.onclick=function(){lk.classList.toggle('open')};lk.querySelectorAll('a').forEach(function(a){a.onclick=function(){lk.classList.remove('open')}})}})();</script></body></html>`;
}

module.exports = async function handler(req, res) {
  // Single post serving: if slug query param present, serve individual post
  if (req.query && req.query.slug) {
    try {
      const slug = String(req.query.slug || '').toLowerCase().replace(/\.html$/, '').replace(/\/+$/, '').trim();
      if (!slug) {
        return res.status(400).setHeader('Content-Type', 'text/html; charset=utf-8').send(errorPage());
      }
      const rows = await restPost(`select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`);
      if (!Array.isArray(rows) || rows.length === 0 || !rows[0] || rows[0].published === false || (rows[0].status && rows[0].status !== 'published')) {
        return res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8').send(notFound());
      }
      const p = rows[0];
      res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
      return res.send(postPage(p));
    } catch (e) {
      console.error('blog single post error:', e && e.message);
      return res.status(500).setHeader('Content-Type', 'text/html; charset=utf-8').send(errorPage());
    }
  }

  try {
    let rows = [];
    try { rows = await rest(`select=id,title,slug,excerpt,category,cover_url,cover_alt,read_time,cover_image_url,cover_image_alt,reading_time,created_at,updated_at,sort&published=eq.true&status=eq.published&order=created_at.desc`); }
    catch (e) { console.error('blog list query error:', e && e.message); }

    const total = rows.length;
    const presentCats = [...new Set(rows.map(p => p.category).filter(Boolean))];
    const catCount = presentCats.length;
    const latest = rows[0] || null;

    const category = String(req.query.category || 'All');

    let gridBase = category === 'All' ? rows.slice() : rows.filter(p => (p.category || '') === category);
    gridBase.sort((a, b) => {
      const sa = a.sort == null ? 0 : a.sort, sb = b.sort == null ? 0 : b.sort;
      if (sa !== sb) return sa - sb;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    const pageNum = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const totalPages = Math.max(1, Math.ceil(gridBase.length / PER_PAGE));
    const pageRows = gridBase.slice((pageNum - 1) * PER_PAGE, pageNum * PER_PAGE);

    const cards = pageRows.map(p => {
      const cat = p.category || 'Web Development';
      const rt = (p.reading_time || p.read_time) ? `${p.reading_time || p.read_time} min read` : '';
      const cover = coverFor(p)
        ? `<img src="${attr(coverFor(p))}" alt="${attr(p.cover_image_alt || p.cover_alt || p.title)}" loading="lazy" width="600" height="400" onerror="this.onerror=null;this.style.display='none'">`
        : `<div class="ph">${E[cat] || '📝'}</div>`;
      return `<a class="post" href="/blog/${esc(p.slug)}">
        <div class="th">${cover}</div>
        <div class="in">
          <div class="meta-row"><span>${esc(cat)}</span><span class="sep">·</span><span>${esc(fmtDate(p.updated_at || p.created_at))}</span>${rt ? `<span class="sep">·</span><span>${esc(rt)}</span>` : ''}</div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(trunc(p.excerpt || '', 200))}</p>
          <div class="ft"><span>Read more</span><b>→</b></div>
        </div>
      </a>`;
    }).join('');

    const emptyMsg = `<p class="empty">Jaldi aa raha hai — naye blogs jald hi yahan dikhenge.</p>`;

    const pageLink = n => `/blog${category === 'All' ? '' : '?category=' + encodeURIComponent(category) + '&'}page=${n}`;
    const pagination = totalPages > 1 ? `<div class="pagination">${Array.from({ length: totalPages }, (_, i) => i + 1).map(n => `<a class="page-btn${n === pageNum ? ' on' : ''}" href="${pageLink(n)}">${n}</a>`).join('')}</div>` : '';

    const filterCats = ['All', ...new Set([...CATEGORIES.filter(c => presentCats.includes(c)), ...presentCats])];
    const filterLinks = filterCats.map(c => `<a class="fl${category === c ? ' on' : ''}" href="/blog${category === c || c === 'All' ? '' : '?category=' + encodeURIComponent(c)}">${esc(c)}</a>`).join('');

    const schema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Blog', name: 'Naina Jangra Blog', url: `${BASE_URL}/blog`, description: "Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and vibe coding.", author: { '@type': 'Person', name: 'Naina Jangra', url: `${BASE_URL}/` } });
    const itemListSchema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: pageRows.map((p, i) => ({ '@type': 'ListItem', position: (pageNum - 1) * PER_PAGE + i + 1, item: { '@type': 'BlogPosting', headline: p.title, url: `${BASE_URL}/blog/${p.slug}`, description: trunc(p.excerpt || '', 200), image: coverFor(p) || `${BASE_URL}/og-image.svg`, datePublished: p.created_at, dateModified: p.updated_at || p.created_at, author: { '@type': 'Person', name: 'Naina Jangra' } } })) });
    const head = `<meta name="description" content="Read Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and building websites with vibe coding. Practical guides from Kaithal, Haryana."><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${BASE_URL}/blog">
<meta property="og:type" content="website"><meta property="og:title" content="Blog | Naina Jangra - Digital Marketer &amp; Web Developer"><meta property="og:description" content="Read Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and vibe coding."><meta property="og:url" content="${BASE_URL}/blog"><meta property="og:site_name" content="Naina Jangra Portfolio"><meta property="og:image" content="${BASE_URL}/og-image.svg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="Blog | Naina Jangra"><meta name="twitter:description" content="Read Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and vibe coding."><meta name="twitter:image" content="${BASE_URL}/og-image.svg">
<script type="application/ld+json">${schema}</script><script type="application/ld+json">${itemListSchema}</script><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: BASE_URL + '/blog' }] })}</script>`;

    const body = `<header class="hero"><div class="eye">From My Journey</div><h1>BLOG</h1><p class="lead">Tips and stories about digital marketing, AI tools and building things with vibe coding.</p><div style="margin:16px 0 0"><a class="fl" href="/admin" style="background:linear-gradient(90deg,#D94F80,#E88EAD);color:#fff;border-color:transparent">🤖 AI Blog Agent</a></div></header>
<div class="stats"><div class="stat"><b>${total}</b><span>Published articles</span></div><div class="stat"><b>${catCount}</b><span>Categories</span></div></div>
<div class="filters">${filterLinks}</div>
<div style="margin:18px 0"><input id="blogSearch" type="search" placeholder="Search blogs by title…" style="width:100%;padding:12px 16px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:500 .95rem Poppins,sans-serif"></div>
<div class="bgrid">${cards || emptyMsg}<p class="empty" id="blogEmpty" style="display:none">No blogs match your search.</p></div>
${pagination}
<script>(function(){var s=document.getElementById('blogSearch'),g=document.querySelector('.bgrid'),e=document.getElementById('blogEmpty');if(!s||!g)return;s.addEventListener('input',function(){var q=s.value.trim().toLowerCase(),any=false;g.querySelectorAll('.post').forEach(function(c){var h=c.querySelector('h3'),t=(h&&h.textContent||'').toLowerCase(),m=!q||t.indexOf(q)>-1;c.style.display=m?'':'none';if(m)any=true});if(e)e.style.display=(q&&!any)?'':'none';});})();</script>`;

    res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.send(page('Blog | Naina Jangra - Digital Marketer & Web Developer', body, head));
  } catch (e) {
    console.error('blog list error:', e && e.message, e && e.stack);
    return res.status(500).setHeader('Content-Type', 'text/html; charset=utf-8').send(errorPage());
  }
};