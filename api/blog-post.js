module.exports = async function handler(req, res) {
  const PUB_URL = 'https://ffughegviaujhdatcmtt.supabase.co';
  const PUB_KEY = 'sb_publishable_hWm_dQCe86QBuUFKOd1WUg_CHOA1oSm';
  const URL_ = (process.env.SUPABASE_URL || PUB_URL).replace(/\/+$/, '');
  const KEY = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || PUB_KEY;
  const RAW_BASE = String(process.env.BASE_URL || '').trim().replace(/\/+$/, '');
  const BASE = /^https?:\/\/[^/\s]+/i.test(RAW_BASE) ? RAW_BASE : 'https://naina-jangra.vercel.app';
  const WA = 'https://wa.me/917082014381';
  const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="100%" height="100%" fill="#161616"/><text x="50%" y="55%" font-size="140" font-family="Arial" font-weight="700" text-anchor="middle" fill="#ff5a2a">N</text></svg>');
  const slug = String(req.query.slug || '').toLowerCase().replace(/\.html$/, '').replace(/\/+$/, '').trim();
  const info = { env_url: !!URL_, env_key: !!KEY, slug_received: slug, rows_found: 0, error: null };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const attr = s => esc(s).replace(/'/g, '&#39;');
  const fmtDate = d => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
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

  const ABOUT_NAINA_HTML = `
<div class="about-naina" style="margin:28px 0;padding:24px;border:1px solid var(--line);border-radius:18px;background:var(--card)">
  <img src="/assets/images/blog/naina-portrait.webp" alt="Naina Jangra, web developer from Kaithal" loading="lazy" width="440" height="550" style="width:100%;max-width:440px;height:auto;border-radius:16px;display:block;margin:0 auto 20px">
  <h2>About Naina Jangra</h2>
  <p>I'm <strong>Naina Jangra</strong>, a BCA student at MDU University and a web developer from Kaithal, Haryana. I build responsive websites, AI chatbots and games for local shops, salons and schools.</p>
  <p>I'm also trained in AI-powered digital marketing and love turning ideas into real products that people can actually use.</p>
  <h3>What I do</h3>
  <ul>
    <li>Responsive website development for local businesses</li>
    <li>AI chatbots and automation using Groq and Supabase</li>
    <li>Digital marketing, SEO and social media setup</li>
    <li>Portfolio and school websites with contact forms</li>
  </ul>
  <h3>Skills</h3>
  <p>HTML, CSS, JavaScript, React, Node.js, Supabase, Python, Git, AI tools, SEO, digital marketing and social media management.</p>
  <h3>Projects</h3>
  <ul>
    <li>Maa Mansa Devi Glass Works website</li>
    <li>School website with a Groq-powered chatbot and AI robot tour</li>
    <li>This portfolio and blog system</li>
  </ul>
  <h3>Contact</h3>
  <p><a href="${WA}" target="_blank" rel="noopener">WhatsApp</a> · <a href="https://www.linkedin.com/in/nainajangra/" target="_blank" rel="noopener">LinkedIn</a> · <a href="https://github.com/jangra200806-tech" target="_blank" rel="noopener">GitHub</a></p>
</div>`;

  const STYLE = `
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#2a2a2a;--tx:#fff;--mut:#8d8d8d;--p1:#ff5a2a;--p2:#ffb347;--eye:#ff7a4a;--ok:#16a34a}
:root[data-theme=light]{--bg:#fafafa;--bg2:#f5f5f5;--card:#fff;--line:#e5e5e5;--tx:#0c0c0c;--mut:#525252;--p1:#ff5a2a;--p2:#ffb347;--eye:#c93a12}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;scroll-padding-top:90px}
body{font-family:Poppins,system-ui,sans-serif;background:var(--bg);color:var(--tx);line-height:1.7;overflow-x:hidden}
body::before{content:"";position:fixed;inset:0;background:radial-gradient(600px 400px at 0 0,color-mix(in srgb,var(--p1) 55%,transparent),transparent),radial-gradient(600px 500px at 100% 20%,color-mix(in srgb,var(--p2) 40%,transparent),transparent);pointer-events:none;z-index:0}
section,header,footer,main,article,nav{position:relative;z-index:1}
a{color:inherit;text-decoration:none}
.wrap{max-width:900px;margin:0 auto;padding:0 20px}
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
h1{font-size:clamp(1.8rem,5vw,2.8rem);line-height:1.2;margin-bottom:12px;font-weight:800}
h2{font-size:clamp(1.4rem,3.5vw,2rem);line-height:1.3;margin:2rem 0 1rem;font-weight:700}
h3{font-size:clamp(1.15rem,2.8vw,1.4rem);line-height:1.35;margin:1.5rem 0 .75rem;font-weight:600}
p{margin-bottom:1rem;color:var(--mut);font-size:1rem;line-height:1.8}
.breadcrumb{display:flex;flex-wrap:wrap;gap:8px;font-size:.8rem;color:var(--mut);margin-bottom:16px}
.breadcrumb a:hover{color:var(--p1)}
.breadcrumb span{color:var(--mut)}
.post-header{margin-bottom:24px}
.cat{display:inline-block;padding:4px 12px;border-radius:20px;font-size:.7rem;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#fff;background:linear-gradient(90deg,var(--p1),var(--p2));margin-bottom:10px}
.post-meta{display:flex;flex-wrap:wrap;gap:16px;font-size:.8rem;color:var(--mut);margin-bottom:16px}
.post-meta span{display:flex;align-items:center;gap:6px}
.post-cover{width:100%;height:auto;max-height:500px;object-fit:cover;border-radius:16px;margin-bottom:24px;background:var(--card)}
.post-content{font-size:1.05rem;line-height:1.85}
.post-content h2{scroll-margin-top:100px}
.post-content h3{scroll-margin-top:100px}
.post-content ul,.post-content ol{margin:1rem 0 1rem 1.5rem}
.post-content li{margin-bottom:.5rem}
.post-content strong{color:var(--tx)}
.post-content a{color:var(--p1);text-decoration:underline;text-underline-offset:2px}
.post-content blockquote{border-left:3px solid var(--p1);padding-left:1rem;margin:1.5rem 0;color:var(--mut);font-style:italic}
.post-content code{background:var(--bg2);padding:2px 6px;border-radius:4px;font-size:.9em;font-family:monospace}
.post-content pre{background:var(--bg2);padding:1rem;border-radius:12px;overflow-x:auto;margin:1rem 0}
.post-content img{max-width:100%;height:auto;border-radius:12px;margin:1rem 0}
.post-content table{width:100%;border-collapse:collapse;margin:1rem 0}
.post-content th,.post-content td{border:1px solid var(--line);padding:.75rem;text-align:left}
.toc{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin-bottom:24px}
.toc h4{font-size:.9rem;font-weight:700;margin-bottom:12px;color:var(--tx)}
.toc ul{list-style:none;padding:0;margin:0}
.toc li{margin-bottom:6px}
.toc a{color:var(--mut);font-size:.9rem}
.toc a:hover{color:var(--p1)}
.toc .toc-h3{padding-left:16px;font-size:.85rem}
.post-tags{display:flex;flex-wrap:wrap;gap:8px;margin:24px 0}
.tag{padding:6px 14px;border-radius:20px;border:1px solid var(--line);background:var(--card);color:var(--mut);font-size:.75rem;font-weight:500}
.share-box{display:flex;align-items:center;gap:12px;padding:16px 0;border-top:1px dashed var(--line);border-bottom:1px dashed var(--line);margin:24px 0;flex-wrap:wrap}
.share-label{font-size:.8rem;color:var(--mut);font-weight:600}
.share-btn{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:var(--card);display:grid;place-items:center;color:var(--mut)}
.share-btn:hover{border-color:var(--p1);color:var(--p1)}
.share-btn svg{width:20px;height:20px}
.author-box{display:flex;gap:16px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;margin:32px 0;align-items:center}
.author-avatar{width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,var(--p1),var(--p2));display:grid;place-items:center;color:#fff;font-weight:800;font-size:1.4rem;flex:none}
.author-info h4{font-size:1rem;margin-bottom:4px;color:var(--tx)}
.author-info p{color:var(--mut);font-size:.9rem;margin:0 0 8px}
.author-links{display:flex;gap:12px}
.author-links a{font-size:.8rem;color:var(--p1);font-weight:600}
.related{margin-top:48px;padding-top:32px;border-top:1px solid var(--line)}
.related h3{font-size:1.3rem;margin-bottom:20px}
.related-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.related-card{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;transition:border-color .25s,transform .25s}
.related-card:hover{border-color:var(--p1);transform:translateY(-3px)}
.related-card .rc-th{height:130px;position:relative;overflow:hidden;display:grid;place-items:center;font-size:2rem;background:linear-gradient(135deg,var(--p1),var(--p2))}
.related-card .rc-th img{width:100%;height:100%;object-fit:cover}
.related-card .rc-in{padding:14px}
.related-card .rc-cat{font-size:.65rem;font-weight:700;color:var(--p1);margin-bottom:6px;text-transform:uppercase}
.related-card h4{font-size:.95rem;margin-bottom:6px;line-height:1.3}
.related-card h4 a{color:var(--tx)}
.related-card .rc-meta{font-size:.7rem;color:var(--mut)}
.faq{margin-top:40px}
.faq h3{margin-bottom:16px}
.faq-item{background:var(--card);border:1px solid var(--line);border-radius:12px;margin-bottom:12px;overflow:hidden}
.faq-q{width:100%;padding:16px 20px;text-align:left;background:none;border:none;color:var(--tx);font:600 1rem Poppins,sans-serif;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px}
.faq-q::after{content:"+";font-size:1.2rem;color:var(--p1);flex:none}
.faq-item.open .faq-q::after{transform:rotate(45deg)}
.faq-a{max-height:0;overflow:hidden;transition:max-height .3s ease}
.faq-a-inner{padding:0 20px 16px;color:var(--mut);line-height:1.7}
.pager{display:flex;justify-content:space-between;gap:12px;margin-top:40px;flex-wrap:wrap}
.pager a{flex:1;min-width:200px;padding:14px 18px;border:1px solid var(--line);background:var(--card);border-radius:12px;transition:border-color .25s}
.pager a:hover{border-color:var(--p1)}
.pager .pl{text-align:left}
.pager .pr{text-align:right}
.pager small{color:var(--mut);font-size:.72rem;display:block;margin-bottom:4px}
.pager b{color:var(--tx);font-size:.9rem;font-weight:600}
.cta-box{margin-top:40px;padding:24px;border-radius:16px;background:linear-gradient(135deg,color-mix(in srgb,var(--p1) 18%,var(--card)),color-mix(in srgb,var(--p2) 14%,var(--card)));border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.cta-box b{font-size:1.1rem}
.cta-box a{padding:12px 22px;border-radius:30px;background:linear-gradient(90deg,var(--p1),var(--p2));color:#fff;font-weight:700;font-size:.9rem;white-space:nowrap}
.backlink{display:inline-block;margin-top:32px;padding:11px 22px;border-radius:30px;font-weight:600;font-size:.9rem;border:1px solid var(--p2);color:var(--tx)}
.backlink:hover{background:color-mix(in srgb,var(--p1) 15%,transparent);border-color:var(--p1)}
.notfound{text-align:center;padding:80px 0}
footer{text-align:center;padding:30px 0 40px;color:var(--mut);font-size:.82rem;border-top:1px solid var(--line);margin-top:20px}
@media(max-width:820px){.nav-links{display:none}}
:focus-visible{outline:2px solid var(--p1);outline-offset:3px;border-radius:6px}
/* ===== Cream editorial article theme ===== */
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#e3d7c3;--tx:#1a1613;--mut:#6b6155;--p1:#1a1613;--p2:#1a1613;--eye:#ff7a4a}
body{background:radial-gradient(1100px 520px at 12% -12%,rgba(255,90,42,.40),transparent 60%),radial-gradient(900px 460px at 100% 0%,rgba(255,179,71,.32),transparent 55%),var(--bg);color:var(--tx)}
body::before{background:radial-gradient(600px 400px at 0 0,rgba(255,90,42,.30),transparent),radial-gradient(600px 500px at 100% 20%,rgba(255,179,71,.26),transparent)}
body::after{content:"";position:fixed;width:420px;height:420px;top:-130px;right:-120px;border:1px solid rgba(255,90,42,.28);border-radius:50%;pointer-events:none;z-index:0}
nav{position:fixed;top:0;left:0;right:0;z-index:60;background:#0c0c0ccc;backdrop-filter:blur(12px);border-bottom:1px solid var(--line);box-shadow:none}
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
.cat{background:#1a1613;color:#fff}
.post-cover{border-radius:20px;box-shadow:0 12px 34px rgba(120,90,60,.14)}
.post-header h1{font-family:'Archivo Black','Poppins',sans-serif;font-weight:800;text-transform:uppercase;line-height:1.05;letter-spacing:-.01em;font-size:clamp(2rem,6vw,3.4rem)}
.post-content strong{color:#1a1613}.post-content a{color:#1a1613}
.post-content blockquote{border-left-color:#ff7a4a}
.toc,.author-box,.faq-item,.related-card,.pager a{background:var(--card);border-color:var(--line);box-shadow:0 8px 24px rgba(120,90,60,.08)}
.author-avatar{background:#1a1613;color:#fff;object-fit:cover;object-position:50% 18%}
.share-btn:hover,.toc a:hover,.author-links a{color:#1a1613;border-color:#1a1613}
.related-card:hover{border-color:#1a1613}
.related-card .rc-cat{color:#ff7a4a}
.cta-box{background:linear-gradient(135deg,rgba(255,90,42,.25),var(--card));border-color:var(--line)}
.cta-box a{background:#1a1613;color:#fff}
.backlink{border-color:#1a1613;color:#1a1613}
.backlink:hover{background:#1a1613;color:#fff}
.pager b{color:#1a1613}
footer{color:var(--mut);border-color:var(--line)}
/* ===== restore original dark/orange palette ===== */
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#2a2a2a;--tx:#fff;--mut:#8d8d8d;--p1:#ff5a2a;--p2:#ffb347;--eye:#ff7a4a}
body{background:radial-gradient(600px 400px at 0 0,rgba(255,90,42,.55),transparent),radial-gradient(600px 500px at 100% 20%,rgba(255,179,71,.40),transparent),var(--bg)}
body::before{background:radial-gradient(600px 400px at 0 0,rgba(255,90,42,.55),transparent),radial-gradient(600px 500px at 100% 20%,rgba(255,179,71,.40),transparent)}
body::after{border-color:rgba(255,90,42,.20)}
.post-header h1,.post-content strong{color:#fff}
.cat,.author-avatar,.cta-box a,.backlink:hover{background:#ff5a2a;color:#fff;border-color:#ff5a2a}
.post-content a,.share-btn:hover,.toc a:hover,.author-links a,.related-card:hover,.backlink{color:#ff5a2a}
.related-card .rc-cat{color:#ff7a4a}
.cta-box{background:linear-gradient(135deg,rgba(255,90,42,.18),var(--card))}
.backlink{border-color:#ff5a2a;color:#fff}
.pager b{color:#fff}
/* ===== pastel theme ===== */
:root{--bg:#E9DFFF;--card:rgba(255,255,255,.55);--line:rgba(32,29,37,.12);--tx:#201D25;--mut:#6b6675;--p1:#8b5cf6;--p2:#f0abfc}
body{background:linear-gradient(135deg,#E9DFFF,#FADCE5 35%,#E3F4E8 68%,#DCEEFF)}
nav{background:rgba(255,255,255,.55)!important;border-bottom:1px solid rgba(255,255,255,.6)!important}
nav .logo{color:#201D25}nav .logo i{color:#8b5cf6}
.links a{color:#4b4655}.links a:hover{color:#8b5cf6}
.cta{background:#201D25!important;color:#fff!important;border-radius:999px}
.post-header h1,.post-content strong,.author-info h4{color:#201D25}
.post-cover{border-radius:20px;box-shadow:0 18px 44px rgba(139,92,246,.15)}
.post-content a,.share-btn:hover,.toc a:hover,.author-links a,.backlink{color:#8b5cf6}
.cat,.author-avatar,.cta-box a{background:#8b5cf6;color:#fff;border-color:#8b5cf6}
.toc,.author-box,.faq-item,.related-card,.pager a{background:rgba(255,255,255,.55);border-color:rgba(255,255,255,.7);backdrop-filter:blur(14px);box-shadow:0 18px 44px rgba(139,92,246,.12)}
.related-card:hover{border-color:#8b5cf6}
.related-card .rc-cat{color:#8b5cf6}
.cta-box{background:linear-gradient(135deg,rgba(233,223,255,.8),rgba(255,255,255,.55));border-color:rgba(255,255,255,.7)}
.backlink{border-color:#8b5cf6;color:#8b5cf6}
.backlink:hover{background:#8b5cf6;color:#fff}
.pager b{color:#201D25}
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
<main id="main"><section class="sec" style="padding-top:40px"><div class="wrap">${body}</div></section></main>
<footer><div class="fl2"><a href="/#about">About</a><a href="/#projects">Projects</a><a href="/#blog">Blog</a><a href="/#contact">Contact</a></div>© 2026 Naina Jangra. Made in Kaithal, Haryana.</footer>
<script>
(function(){
  var mb=document.getElementById('mb'),lk=document.getElementById('lk');if(mb&&lk){mb.onclick=function(){lk.classList.toggle('open')};lk.querySelectorAll('a').forEach(function(a){a.onclick=function(){lk.classList.remove('open')}})};
  var content=document.getElementById('postContent');
  if(content){var hs=content.querySelectorAll('h2,h3');if(hs.length>=2){var h='';hs.forEach(function(x,i){if(!x.id)x.id='h-'+i;var cls=x.tagName==='H3'?'toc-h3':'';h+='<li class="'+cls+'"><a href="#'+x.id+'">'+x.textContent+'</a></li>'});document.getElementById('tocList').innerHTML=h;document.getElementById('toc').hidden=false;}}
  document.querySelectorAll('.faq-q').forEach(function(b){b.onclick=function(){var it=b.parentElement;var o=it.classList.toggle('open');b.setAttribute('aria-expanded',o)}});
  var cp=document.getElementById('shareCopy');if(cp)cp.onclick=function(e){e.preventDefault();navigator.clipboard.writeText(location.href);var t=document.createElement('div');t.textContent='Link copied!';t.style.cssText='position:fixed;bottom:24px;right:24px;z-index:100;background:var(--card);border:1px solid var(--p1);color:var(--p1);padding:12px 20px;border-radius:12px;font:500 .9rem Poppins';document.body.appendChild(t);setTimeout(function(){t.remove()},3000)};
})();
</script></body></html>`;

  const notFound = () => page('Post not found', '<div class="notfound"><h1>Post not found</h1><p>This post may have been moved or is not published yet.</p><a class="backlink" href="/blog">← Back to Blog</a></div>', '<meta name="robots" content="noindex">');
  const errorPage = () => page('Temporarily unavailable', '<div class="notfound"><h1>Page temporarily unavailable</h1><p>Please try again in a minute.</p><a class="backlink" href="/blog">← Back to Blog</a></div>', '<meta name="robots" content="noindex">');

  const rest = async (query) => {
    const r = await fetch(`${URL_}/rest/v1/blog_posts?${query}`, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } });
    const data = await r.json();
    if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (data.message || JSON.stringify(data)));
    return data;
  };

  try {
    if (!URL_ || !KEY) throw new Error('SUPABASE_URL ya SUPABASE_KEY Vercel mein missing hai');
    const rows = await rest(`select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`);
    info.rows_found = Array.isArray(rows) ? rows.length : 0;

    if (req.query.debug === '1') { res.setHeader('Content-Type', 'application/json'); return res.status(200).send(JSON.stringify(info)); }

    const p = rows && rows[0];
    if (!p || p.published === false || (p.status && p.status !== 'published')) {
      return res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8').send(notFound());
    }

    // related + prev/next from published list
    let list = [];
    try { list = await rest(`select=id,title,slug,category,cover_url,cover_alt,excerpt,read_time,cover_image_url,cover_image_alt,reading_time,created_at,updated_at&published=eq.true&status=eq.published&order=created_at.desc`); }
    catch (e) { console.error('blog-post related query error:', e && e.message); }
    const others = (list || []).filter(x => x.id !== p.id);
    const related = others.filter(x => (x.category || '') === (p.category || '')).slice(0, 3);
    const idx = (list || []).findIndex(x => x.id === p.id);
    const newer = idx > 0 ? list[idx - 1] : null;
    const older = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;

    const raw0 = p.content || '';
    const raw = raw0.replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, '').replace(/<h[4-6][^>]*>[\s\S]*?<\/h[4-6]>/gi, '');
    const isAboutNaina = /about-naina|naina-jangra|about-me/i.test(slug);
    const contentHtml = (isAboutNaina ? ABOUT_NAINA_HTML : '') + (/<(p|h2|h3|ul|ol|div|figure)[\s>]/i.test(raw) ? raw : raw.split(/\n{2,}/).map(t => '<p>' + esc(t) + '</p>').join(''));
    const words = raw.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    const title = p.title || 'Untitled';
    const baseMeta = (p.meta_title && String(p.meta_title).trim()) ? String(p.meta_title).trim() : (title + ' | Naina Jangra');
    const metaTitle = baseMeta.length > 60 ? baseMeta.slice(0, 57).trimEnd() + '...' : baseMeta;
    const metaDesc = p.meta_description || p.excerpt || title;
    const cover = coverFor(p);
    const coverAlt = p.cover_image_alt || p.cover_alt || title;
    const canonical = p.canonical_url || `${BASE}/blog/${p.slug}`;
    const datePublished = p.published_at || p.created_at || new Date().toISOString();
    const dateModified = p.updated_at || p.created_at || datePublished;
    const author = p.author_name || p.author || 'Naina Jangra';
    const rtMin = p.reading_time || p.read_time || (words ? Math.max(1, Math.ceil(words / 200)) : 0);
    const readTime = rtMin ? `${rtMin} min read` : '';
    const robots = p.hide_from_google ? 'noindex,follow' : 'index,follow,max-image-preview:large';

    let tags = [];
    if (p.tags) {
      if (Array.isArray(p.tags)) tags = p.tags.map(t => String(t).trim()).filter(Boolean);
      else if (typeof p.tags === 'string') {
        const r0 = p.tags.trim();
        if (r0.charAt(0) === '[') { try { const a = JSON.parse(r0); tags = Array.isArray(a) ? a.map(t => String(t).trim()).filter(Boolean) : []; } catch (e) {} }
        if (!tags.length) tags = r0.split(',').map(t => t.trim()).filter(Boolean);
      }
    }
    let faqs = [];
    const faqRaw = p.faqs || p.faq;
    if (faqRaw) {
      try { faqs = typeof faqRaw === 'string' ? JSON.parse(faqRaw) : faqRaw; } catch (e) { faqs = []; }
      if (!Array.isArray(faqs)) faqs = [];
    }

    const articleSchema = {
      '@context': 'https://schema.org', '@type': p.schema_type || 'BlogPosting',
      headline: title, description: metaDesc, image: cover || `${BASE}/og-image.svg`,
      datePublished, dateModified,
      author: { '@type': 'Person', name: author, url: `${BASE}/` },
      publisher: { '@type': 'Organization', name: 'Naina Jangra Portfolio', logo: { '@type': 'ImageObject', url: `${BASE}/og-image.svg` } },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical }
    };
    if (tags.length) articleSchema.keywords = tags;
    if (p.category) articleSchema.articleSection = p.category;
    let faqSchema = null;
    if (faqs.length) faqSchema = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) };

    const head = `<meta name="description" content="${attr(metaDesc)}"><meta name="author" content="${attr(author)}"><meta name="robots" content="${robots}">
<link rel="canonical" href="${attr(canonical)}">
<meta property="og:type" content="article"><meta property="og:title" content="${attr(p.og_title || title)}"><meta property="og:description" content="${attr(p.og_description || metaDesc)}"><meta property="og:url" content="${attr(canonical)}"><meta property="og:site_name" content="Naina Jangra Portfolio">${(p.og_image || cover) ? `<meta property="og:image" content="${attr(p.og_image || cover)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : ''}
<meta property="article:published_time" content="${attr(datePublished)}"><meta property="article:modified_time" content="${attr(dateModified)}"><meta property="article:author" content="${attr(author)}">${p.category ? `<meta property="article:section" content="${attr(p.category)}">` : ''}
<meta name="twitter:card" content="${attr(p.twitter_card || 'summary_large_image')}"><meta name="twitter:title" content="${attr(p.twitter_title || title)}"><meta name="twitter:description" content="${attr(p.twitter_description || metaDesc)}">${(p.twitter_image || p.og_image || cover) ? `<meta name="twitter:image" content="${attr(p.twitter_image || p.og_image || cover)}">` : ''}
<script type="application/ld+json">${JSON.stringify(articleSchema)}</script>${faqSchema ? `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>` : ''}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: BASE + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: BASE + '/blog' }, { '@type': 'ListItem', position: 3, name: title, item: canonical }] })}</script>`;

    const tagsHtml = tags.length ? `<div class="post-tags">${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : '';
    const faqHtml = faqs.length ? `<section class="faq"><h3>Frequently Asked Questions</h3>${faqs.map(f => `<div class="faq-item"><button class="faq-q" aria-expanded="false">${esc(f.question)}</button><div class="faq-a"><div class="faq-a-inner">${esc(f.answer)}</div></div></div>`).join('')}</section>` : '';
    const relatedHtml = related.length ? `<section class="related"><h3>Related Articles</h3><div class="related-grid">${related.map(r => `<a class="related-card" href="/blog/${esc(r.slug)}"><div class="rc-th">${coverFor(r) ? `<img src="${attr(coverFor(r))}" alt="${attr(r.cover_image_alt || r.cover_alt || r.title)}" loading="lazy" width="400" height="300" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">` : '📝'}</div><div class="rc-in"><div class="rc-cat">${esc(r.category || '')}</div><h4>${esc(r.title)}</h4><div class="rc-meta">${esc(fmtDate(r.updated_at || r.created_at))}${(r.reading_time || r.read_time) ? ' · ' + esc(r.reading_time || r.read_time) + ' min read' : ''}</div></div></a>`).join('')}</div></section>` : '';
    const pagerHtml = (newer || older) ? `<nav class="pager">${newer ? `<a class="pl" href="/blog/${esc(newer.slug)}"><small>← Newer</small><b>${esc(newer.title)}</b></a>` : '<span></span>'}${older ? `<a class="pr" href="/blog/${esc(older.slug)}"><small>Older →</small><b>${esc(older.title)}</b></a>` : ''}</nav>` : '';

    const body = `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/blog">Blog</a><span>/</span><span>${esc(title)}</span></nav>
<article class="post-header">
  ${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}
  <h1>${esc(title)}</h1>
  <div class="post-meta"><span>📅 ${esc(fmtDate(datePublished))}</span>${readTime ? `<span>⏱ ${esc(readTime)}</span>` : ''}<span>✍️ ${esc(author)}</span>${p.updated_at ? `<span>🔄 ${esc(fmtDate(dateModified))}</span>` : ''}</div>
</article>
${cover ? `<img class="post-cover" src="${attr(cover)}" alt="${attr(coverAlt)}" loading="eager" fetchpriority="high" width="1200" height="630" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">` : `<div class="post-cover" style="display:grid;place-items:center;background:linear-gradient(135deg,#ff5a2a,#ffb347);color:#fff;font-size:2rem;font-weight:800">N</div>`}
<div class="toc" id="toc" hidden><h4>Table of Contents</h4><ul id="tocList"></ul></div>
<div class="post-content" id="postContent">${contentHtml}</div>
${tagsHtml}
<div class="share-box"><span class="share-label">Share:</span>
  <a class="share-btn" href="https://wa.me/?text=${encodeURIComponent(title + ' ' + canonical)}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.454.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.472.099-.174.05-.371-.025-.52-.075-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.465 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg></a>
  <a class="share-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}" target="_blank" rel="noopener" aria-label="Share on LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>
  <a class="share-btn" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&amp;url=${encodeURIComponent(canonical)}" target="_blank" rel="noopener" aria-label="Share on X"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 9.724h-3.308l-7.227-8.26-8.502 9.724h-3.308l7.227-8.26L.827 12.25h3.308l7.227 8.26L15.25 2.25h-3.308l-7.227 8.26L3.58 2.25h3.308Z"/></svg></a>
  <a class="share-btn" id="shareCopy" href="#" aria-label="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></a>
</div>
${faqHtml}
<div class="author-box"><img class="author-avatar" src="/assets/images/blog/naina-portrait.webp" alt="Naina Jangra" loading="lazy"><div class="author-info"><h4>${esc(author)}</h4><p>BCA student at MDU University &amp; web developer from Kaithal, Haryana. I build responsive websites, AI chatbots &amp; games for local shops, salons and schools.</p><div class="author-links"><a href="/">Portfolio</a><a href="/#projects">Projects</a><a href="https://www.linkedin.com/in/nainajangra/" target="_blank" rel="noopener">LinkedIn</a><a href="https://github.com/jangra200806-tech" target="_blank" rel="noopener">GitHub</a></div></div></div>
${relatedHtml}
${pagerHtml}
<div class="cta-box"><b>Website chahiye?</b><a href="${WA}" target="_blank" rel="noopener">WhatsApp pe baat karo</a></div>
<a class="backlink" href="/blog">← Back to Blog</a>`;

    res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.send(page(metaTitle, body, head));
  } catch (e) {
    info.error = String((e && e.message) || e);
    console.error('blog-post error:', info.error);
    if (req.query.debug === '1') { res.setHeader('Content-Type', 'application/json'); return res.status(200).send(JSON.stringify(info)); }
    return res.status(500).setHeader('Content-Type', 'text/html; charset=utf-8').send(errorPage());
  }
};