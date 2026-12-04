import { createClient } from '@supabase/supabase-js';

const BASE_URL = (process.env.BASE_URL || 'https://naina-jangra.vercel.app').replace(/\/$/, '');

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

const E = { 'Artificial Intelligence': '🧠', 'Web Development': '💻', 'Digital Marketing': '📈', 'Social Media': '📱', 'Personal Branding': '✨', 'Content Creation': '🎬' };
const CAT_COLORS = {
  'Artificial Intelligence': ['var(--p1)', 'var(--p2)'],
  'Web Development': ['var(--p2)', 'var(--p1)'],
  'Digital Marketing': ['var(--eye)', 'var(--p1)'],
  'Social Media': ['#ec4899', '#f97316'],
  'Personal Branding': ['#8b5cf6', '#a855f7'],
  'Content Creation': ['#06b6d4', '#0891b2']
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

const STYLE = `
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#2a2a2a;--tx:#fff;--mut:#8d8d8d;--p1:#ff5a2a;--p2:#ffb347;--eye:#ff7a4a}
:root[data-theme=light]{--bg:#fafafa;--bg2:#f5f5f5;--card:#fff;--line:#e5e5e5;--tx:#0c0c0c;--mut:#525252;--p1:#ff5a2a;--p2:#ffb347;--eye:#c93a12}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{font-family:Poppins,system-ui,sans-serif;background:var(--bg);color:var(--tx);line-height:1.6;overflow-x:hidden}
body::before{content:"";position:fixed;inset:0;background:radial-gradient(600px 400px at 0 0,color-mix(in srgb,var(--p1) 55%,transparent),transparent),radial-gradient(600px 500px at 100% 20%,color-mix(in srgb,var(--p2) 40%,transparent),transparent);pointer-events:none;z-index:0}
section,header,footer,nav{position:relative;z-index:1}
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
.eye{color:var(--eye);font-size:.82rem;font-weight:600;margin-bottom:4px}
h2{font-size:clamp(1.6rem,4vw,2.2rem);line-height:1.2;margin-bottom:14px}
.lead{color:var(--mut);max-width:60ch;font-size:.95rem}
.bhead{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:10px}
.bt{font-size:clamp(1.6rem,4vw,2.2rem);line-height:1.2}
.bbar{flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--p1),transparent)}
.search-box{margin:16px 0 24px}
.search-input{width:100%;padding:12px 18px;border-radius:30px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:500 .95rem Poppins,sans-serif}
.search-input:focus{outline:none;border-color:var(--p1);box-shadow:0 0 0 3px rgba(255,90,42,.2)}
.filters{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 24px}
.fl{padding:7px 16px;border-radius:30px;border:1px solid var(--line);background:transparent;color:var(--mut);font:500 .82rem Poppins,sans-serif;cursor:pointer}
.fl:hover{border-color:var(--p1);color:var(--tx)}
.fl.on{background:linear-gradient(90deg,var(--p1),var(--p2));border-color:transparent;color:#fff}
.bgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
.post{padding:0;overflow:hidden;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:16px;transition:border-color .25s,transform .3s,box-shadow .3s}
.post:hover{border-color:var(--p1);transform:translateY(-3px);box-shadow:0 14px 34px -22px rgba(255,90,42,.5)}
.post .th{height:180px;display:grid;place-items:center;font-size:2.4rem;overflow:hidden;position:relative}
.post .th img{width:100%;height:100%;object-fit:cover;display:block}
.post .th .cat-badge{position:absolute;bottom:12px;left:12px;padding:4px 10px;border-radius:20px;font-size:.65rem;font-weight:600;color:#fff;background:rgba(0,0,0,.7);backdrop-filter:blur(8px)}
.post .in{padding:16px;display:flex;flex-direction:column;flex:1}
.post .meta-row{display:flex;gap:12px;align-items:center;margin-bottom:8px;font-size:.72rem;color:var(--mut)}
.post .meta-row .dot::before{content:"";display:inline-block;width:4px;height:4px;border-radius:50%;background:var(--mut);margin-right:8px}
.post h3{font-size:1.05rem;margin:6px 0;line-height:1.35}
.post h3 a{color:var(--tx)}
.post h3 a:hover{color:var(--p1)}
.post p{flex:1;color:var(--mut);font-size:.9rem;line-height:1.6}
.post .ft{display:flex;justify-content:space-between;gap:8px;border-top:1px dashed var(--line);margin-top:14px;padding-top:10px;font-size:.76rem;color:var(--mut)}
.post .ft b{color:var(--p1);font-weight:600}
.pagination{display:flex;justify-content:center;gap:8px;margin-top:32px;flex-wrap:wrap}
.page-btn{padding:10px 16px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:500 .9rem Poppins,sans-serif;cursor:pointer}
.page-btn.on{background:linear-gradient(90deg,var(--p1),var(--p2));border-color:transparent;color:#fff}
.page-btn:disabled{opacity:.4;cursor:not-allowed}
footer{text-align:center;padding:30px 0 40px;color:var(--mut);font-size:.82rem;border-top:1px solid var(--line);margin-top:20px}
@media(max-width:820px){.nav-links{display:none}}
`;

export default async function handler(req, res) {
  let posts = [];
  let dbError = null;
  try {
    const { data, error } = await sb
      .from('blog_posts')
      .select('id, title, slug, excerpt, category, cover_url, cover_alt, read_time, created_at, tags')
      .eq('published', true)
      .eq('status', 'published')
      .order('sort', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) throw error;
    posts = data || [];
  } catch (e) {
    dbError = e.message;
  }

  const cards = posts.map(p => {
    const cat = p.category || 'Web Development';
    const colors = CAT_COLORS[cat] || CAT_COLORS['Web Development'];
    const date = p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    const readTime = p.read_time ? `${p.read_time} min read` : '';
    const cover = p.cover_url
      ? `<img src="${esc(p.cover_url)}" alt="${esc(p.cover_alt || p.title)}" loading="lazy">`
      : (E[cat] || '📝');
    const excerpt = p.excerpt || '';
    return `<article class="post" data-cat="${esc(cat)}" data-search="${esc((p.title + ' ' + excerpt).toLowerCase())}">
      <div class="th">${cover}<span class="cat-badge">${esc(cat)}</span></div>
      <div class="in">
        <div class="meta-row"><span class="dot">${esc(date)}</span>${readTime ? `<span class="dot">${esc(readTime)}</span>` : ''}</div>
        <h3><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h3>
        <p>${esc(excerpt)}</p>
        <div class="ft"><a href="/blog/${esc(p.slug)}"><b>Read more →</b></a></div>
      </div>
    </article>`;
  }).join('');

  const cats = ['All', ...new Set(posts.map(p => p.category || 'Web Development'))];
  const filters = cats.map((c, i) => `<button class="fl${i === 0 ? ' on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');

  const emptyMsg = dbError
    ? `<p class="lead" style="grid-column:1/-1">Could not load posts right now. Please try again later.</p>`
    : `<p class="lead" style="grid-column:1/-1">No posts yet. Check back soon.</p>`;

  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Naina Jangra Blog',
    url: `${BASE_URL}/blog/`,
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
<meta property="og:url" content="${BASE_URL}/blog/">
<meta property="og:site_name" content="Naina Jangra Portfolio">
<meta property="og:image" content="${BASE_URL}/og-image.svg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Blog | Naina Jangra - Digital Marketer &amp; Web Developer">
<meta name="twitter:description" content="Read Naina Jangra's blog posts about web development, AI tools, digital marketing, SEO, and vibe coding.">
<meta name="twitter:image" content="${BASE_URL}/og-image.svg">
<link rel="canonical" href="${BASE_URL}/blog/">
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
  <div class="nav-links"><a href="/">Home</a><a href="/about/">About</a><a href="/services/">What I Do</a><a href="/skills/">Skills</a><a href="/journey/">Journey</a><a href="/projects/">Projects</a><a href="/blog/" class="on">Blog</a><a href="/contact/">Contact</a></div>
  <button type="button" id="theme" aria-label="Switch theme">☾</button>
</nav>
<main id="main">
<section class="sec"><div class="wrap">
  <div class="bhead"><span class="eye">My Blog</span><h2 class="bt">Web development notes <span class="grad">from Kaithal</span></h2><span class="bbar"></span></div>
  <p class="lead">Tips and stories about digital marketing, AI tools and building things with vibe coding.</p>
  <div class="search-box"><input type="search" class="search-input" id="searchInput" placeholder="Search articles..." aria-label="Search blog posts"></div>
  <div class="filters" id="flt">${filters}</div>
  <div class="bgrid" id="posts">${cards || emptyMsg}</div>
  <div class="pagination" id="pagination"></div>
</div></section>
</main>
<footer>© 2026 Naina Jangra. Made in Kaithal, Haryana.</footer>
<script>
(function(){
  var posts=[].slice.call(document.querySelectorAll('#posts .post'));
  var curCat='All',curPage=1,perPage=9;
  var flt=document.getElementById('flt'),search=document.getElementById('searchInput'),grid=document.getElementById('posts'),pag=document.getElementById('pagination');
  function apply(){
    var q=(search.value||'').toLowerCase().trim();
    var filtered=posts.filter(function(p){
      var catOk=curCat==='All'||p.dataset.cat===curCat;
      var searchOk=!q||(p.dataset.search||'').indexOf(q)>-1;
      return catOk&&searchOk;
    });
    posts.forEach(function(p){p.style.display='none'});
    var pages=Math.ceil(filtered.length/perPage)||1;
    if(curPage>pages)curPage=pages;
    var start=(curPage-1)*perPage;
    filtered.slice(start,start+perPage).forEach(function(p){p.style.display='flex'});
    renderPag(pages);
  }
  function renderPag(total){
    if(total<=1){pag.innerHTML='';return}
    var h='';
    h+='<button class="page-btn" data-p="'+(curPage-1)+'" '+(curPage===1?'disabled':'')+'>← Prev</button>';
    for(var i=1;i<=total;i++){h+='<button class="page-btn'+(i===curPage?' on':'')+'" data-p="'+i+'">'+i+'</button>'}
    h+='<button class="page-btn" data-p="'+(curPage+1)+'" '+(curPage===total?'disabled':'')+'>Next →</button>';
    pag.innerHTML=h;
    pag.querySelectorAll('.page-btn:not(:disabled)').forEach(function(b){b.onclick=function(){curPage=+b.dataset.p;apply();window.scrollTo({top:0,behavior:'smooth'})}});
  }
  flt.addEventListener('click',function(e){var b=e.target.closest('.fl');if(!b)return;flt.querySelectorAll('.fl').forEach(function(x){x.classList.remove('on')});b.classList.add('on');curCat=b.dataset.c;curPage=1;apply()});
  var t;search.addEventListener('input',function(){clearTimeout(t);t=setTimeout(function(){curPage=1;apply()},300)});
  var th=document.getElementById('theme');function setT(x){document.documentElement.dataset.theme=x;th.textContent=x==='light'?'☀':'☾';try{localStorage.theme=x}catch(e){}}
  th.textContent=document.documentElement.dataset.theme==='light'?'☀':'☾';th.onclick=function(){setT(document.documentElement.dataset.theme==='light'?'dark':'light')};
  apply();
})();
</script>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  return res.status(200).send(html);
}