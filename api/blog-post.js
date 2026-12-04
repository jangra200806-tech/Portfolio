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

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function attr(s) { return esc(s).replace(/'/g, '&#39;'); }

const STYLE = `
:root{--bg:#0c0c0c;--bg2:#101010;--card:#161616;--line:#2a2a2a;--tx:#fff;--mut:#8d8d8d;--p1:#ff5a2a;--p2:#ffb347;--ok:#16a34a;--eye:#ff7a4a}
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
.cat{display:inline-block;padding:4px 12px;border-radius:20px;font-size:.7rem;font-weight:600;color:#fff;background:var(--p1);margin-bottom:10px}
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
.author-box{display:flex;gap:16px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;margin:32px 0}
.author-img{width:64px;height:64px;border-radius:50%;object-fit:cover;flex:none}
.author-info h4{font-size:1rem;margin-bottom:4px;color:var(--tx)}
.author-info p{color:var(--mut);font-size:.9rem;margin:0}
.post-tags{display:flex;flex-wrap:wrap;gap:8px;margin:24px 0}
.tag{padding:6px 14px;border-radius:20px;border:1px solid var(--line);background:var(--card);color:var(--mut);font-size:.75rem;font-weight:500}
.share-box{display:flex;align-items:center;gap:12px;padding:16px 0;border-top:1px dashed var(--line);border-bottom:1px dashed var(--line);margin:24px 0}
.share-label{font-size:.8rem;color:var(--mut);font-weight:600}
.share-btn{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:var(--card);display:grid;place-items:center;color:var(--mut)}
.share-btn:hover{border-color:var(--p1);color:var(--p1)}
.share-btn svg{width:20px;height:20px}
.related{margin-top:48px;padding-top:32px;border-top:1px solid var(--line)}
.related h3{font-size:1.3rem;margin-bottom:20px}
.related-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.related-card{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.related-card img{width:100%;height:140px;object-fit:cover}
.related-card .rc-in{padding:14px}
.related-card .rc-cat{font-size:.65rem;font-weight:600;color:var(--p1);margin-bottom:6px}
.related-card h4{font-size:.95rem;margin-bottom:6px;line-height:1.3}
.related-card h4 a{color:var(--tx)}
.related-card .rc-meta{font-size:.7rem;color:var(--mut)}
.faq{margin-top:40px}
.faq h3{margin-bottom:16px}
.faq-item{background:var(--card);border:1px solid var(--line);border-radius:12px;margin-bottom:12px;overflow:hidden}
.faq-q{width:100%;padding:16px 20px;text-align:left;background:none;border:none;color:var(--tx);font:600 1rem Poppins,sans-serif;cursor:pointer;display:flex;justify-content:space-between;align-items:center}
.faq-q::after{content:"+";font-size:1.2rem;color:var(--p1)}
.faq-item.open .faq-q::after{transform:rotate(45deg)}
.faq-a{max-height:0;overflow:hidden;transition:max-height .3s ease}
.faq-a-inner{padding:0 20px 16px;color:var(--mut);line-height:1.7}
.backlink{display:inline-block;margin-top:40px;padding:11px 22px;border-radius:30px;font-weight:600;font-size:.9rem;border:1px solid var(--p2);color:var(--tx)}
.backlink:hover{background:color-mix(in srgb,var(--p1) 15%,transparent);border-color:var(--p1)}
.notfound{text-align:center;padding:80px 0}
.notfound h1{margin-bottom:12px}
footer{text-align:center;padding:30px 0 40px;color:var(--mut);font-size:.82rem;border-top:1px solid var(--line);margin-top:20px}
@media(max-width:820px){.nav-links{display:none}}
`;

function notFoundPage(slug) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Post Not Found | Naina Jangra</title><meta name="robots" content="noindex"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;800&display=swap" rel="stylesheet"><style>${STYLE}</style></head><body><main><section class="sec"><div class="wrap notfound"><h1>Post not found</h1><p>This post may have been moved or is not published yet.</p><a class="backlink" href="/blog/">← Back to Blog</a></div></section></main></body></html>`;
}

function errorPage() {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page temporarily unavailable | Naina Jangra</title><meta name="robots" content="noindex"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;800&display=swap" rel="stylesheet"><style>${STYLE}</style></head><body><main><section class="sec"><div class="wrap notfound"><h1>Page temporarily unavailable</h1><p>Something went wrong on our side. Please try again in a moment.</p><a class="backlink" href="/blog/">← Back to Blog</a></div></section></main></body></html>`;
}

async function run(req, res) {
  const slug = (req.query.slug || '').replace(/\.html$/, '').replace(/\/$/, '');
  if (!slug) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(404).send(notFoundPage(''));
  }

  let p = null;
  try {
    const { data, error } = await getSb()
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .eq('published', true)
      .eq('status', 'published')
      .maybeSingle();
    if (error) throw error;
    p = data;
  } catch (e) {
    p = null;
  }

  if (!p) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(404).send(notFoundPage(slug));
  }

  const title = p.title || 'Untitled';
  const metaTitle = p.meta_title || title;
  const metaDesc = p.meta_description || p.excerpt || title;
  const coverUrl = p.cover_url || `${BASE_URL}/og-image.svg`;
  const coverAlt = p.cover_alt || title;
  const canonical = `${BASE_URL}/blog/${p.slug}`;
  const datePublished = p.created_at || new Date().toISOString();
  const dateModified = p.updated_at || p.created_at || new Date().toISOString();
  const readTime = p.read_time ? `${p.read_time} min read` : '';
  const author = p.author || 'Naina Jangra';
  const robots = p.hide_from_google ? 'noindex,follow' : 'index,follow,max-image-preview:large';

  // Parse tags (column is TEXT: comma-separated or JSON array string; may be NULL)
  let tags = [];
  if (p.tags) {
    if (Array.isArray(p.tags)) {
      tags = p.tags.map(t => String(t).trim()).filter(Boolean);
    } else if (typeof p.tags === 'string') {
      const raw = p.tags.trim();
      if (raw.charAt(0) === '[') {
        try {
          const arr = JSON.parse(raw);
          tags = Array.isArray(arr) ? arr.map(t => String(t).trim()).filter(Boolean) : [];
        } catch (e) { tags = []; }
      }
      if (!tags.length) tags = raw.split(',').map(t => t.trim()).filter(Boolean);
    }
  }

  // Parse FAQ
  let faqs = [];
  if (p.faq) {
    try { faqs = typeof p.faq === 'string' ? JSON.parse(p.faq) : p.faq; } catch (e) { faqs = []; }
    if (!Array.isArray(faqs)) faqs = [];
  }

  // Article JSON-LD
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': p.schema_type || 'BlogPosting',
    headline: title,
    description: metaDesc,
    image: coverUrl,
    datePublished,
    dateModified,
    author: { '@type': 'Person', name: author, url: `${BASE_URL}/` },
    publisher: { '@type': 'Organization', name: 'Naina Jangra Portfolio', logo: { '@type': 'ImageObject', url: `${BASE_URL}/og-image.svg` } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical }
  };
  if (tags.length) articleSchema.keywords = tags;

  // FAQ JSON-LD
  let faqSchema = null;
  if (faqs.length) {
    faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer }
      }))
    };
  }

  const coverImg = p.cover_url
    ? `<img id="postCover" class="post-cover" src="${attr(p.cover_url)}" alt="${attr(coverAlt)}">`
    : '';

  const tagsHtml = tags.length
    ? `<div class="post-tags" id="postTags">${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>`
    : '';

  const faqHtml = faqs.length
    ? `<section class="faq" id="faqSection"><h3>Frequently Asked Questions</h3><div id="faqList">${faqs.map(f => `<div class="faq-item"><button class="faq-q" aria-expanded="false">${esc(f.question)}</button><div class="faq-a"><div class="faq-a-inner">${esc(f.answer)}</div></div></div>`).join('')}</div></section>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(metaTitle)}</title>
<meta name="description" content="${attr(metaDesc)}">
<meta name="author" content="${attr(author)}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#0c0c0c">
<link rel="canonical" href="${attr(canonical)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${attr(p.og_title || title)}">
<meta property="og:description" content="${attr(p.og_description || metaDesc)}">
<meta property="og:image" content="${attr(p.og_image || coverUrl)}">
<meta property="og:url" content="${attr(canonical)}">
<meta property="og:site_name" content="Naina Jangra Portfolio">
<meta property="article:published_time" content="${attr(datePublished)}">
<meta property="article:modified_time" content="${attr(dateModified)}">
<meta property="article:author" content="${attr(author)}">
<meta property="article:section" content="${attr(p.category || '')}">
<meta name="twitter:card" content="${attr(p.twitter_card || 'summary_large_image')}">
<meta name="twitter:title" content="${attr(p.twitter_title || title)}">
<meta name="twitter:description" content="${attr(p.twitter_description || metaDesc)}">
<meta name="twitter:image" content="${attr(p.twitter_image || p.og_image || coverUrl)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23ff5a2a'/%3E%3Ctext x='32' y='44' font-size='34' font-family='Arial' font-weight='700' text-anchor='middle' fill='white'%3EN%3C/text%3E%3C/svg%3E">
<script type="application/ld+json">${JSON.stringify(articleSchema)}</script>
${faqSchema ? `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>` : ''}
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
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/blog/">Blog</a><span>/</span><span>${esc(title)}</span></nav>
  <article class="post-header">
    ${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}
    <h1>${esc(title)}</h1>
    <div class="post-meta">
      <span>📅 ${esc(new Date(datePublished).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))}</span>
      ${readTime ? `<span>⏱ ${esc(readTime)}</span>` : ''}
      <span>✍️ ${esc(author)}</span>
    </div>
  </article>
  ${coverImg}
  <div class="toc" id="toc" hidden><h4>Table of Contents</h4><ul id="tocList"></ul></div>
  <div class="post-content" id="postContent">${p.content || ''}</div>
  ${tagsHtml}
  <div class="author-box">
    <div class="author-info"><h4>${esc(author)}</h4><p>BCA student &amp; web developer from Kaithal, Haryana. Building websites, AI chatbots &amp; games for local businesses.</p></div>
  </div>
  <div class="share-box">
    <span class="share-label">Share:</span>
    <a class="share-btn" id="shareTwitter" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&amp;url=${encodeURIComponent(canonical)}" target="_blank" rel="noopener" aria-label="Share on Twitter"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 9.724h-3.308l-7.227-8.26-8.502 9.724h-3.308l7.227-8.26L.827 12.25h3.308l7.227 8.26L15.25 2.25h-3.308l-7.227 8.26L3.58 2.25h3.308Z"/></svg></a>
    <a class="share-btn" id="shareLinkedIn" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}" target="_blank" rel="noopener" aria-label="Share on LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>
    <a class="share-btn" id="shareWhatsApp" href="https://wa.me/?text=${encodeURIComponent(title + ' ' + canonical)}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.454.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.472.099-.174.05-.371-.025-.52-.075-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.465 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg></a>
    <a class="share-btn" id="shareCopy" href="#" aria-label="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></a>
  </div>
  ${faqHtml}
  <a class="backlink" href="/blog/">← Back to Blog</a>
</div></section>
</main>
<footer>© 2026 Naina Jangra. Made in Kaithal, Haryana.</footer>
<script>
(function(){
  var content=document.getElementById('postContent');
  var headings=content.querySelectorAll('h2,h3');
  if(headings.length>=2){
    var html='';
    headings.forEach(function(h,i){
      if(!h.id)h.id='h-'+i;
      var cls=h.tagName==='H3'?'toc-h3':'';
      html+='<li class="'+cls+'"><a href="#'+h.id+'">'+h.textContent+'</a></li>';
    });
    document.getElementById('tocList').innerHTML=html;
    document.getElementById('toc').hidden=false;
  }
  document.querySelectorAll('.faq-q').forEach(function(b){
    b.onclick=function(){var item=b.parentElement;var open=item.classList.toggle('open');b.setAttribute('aria-expanded',open)};
  });
  document.getElementById('shareCopy').onclick=function(e){e.preventDefault();navigator.clipboard.writeText(location.href);var t=document.createElement('div');t.textContent='Link copied!';t.style.cssText='position:fixed;bottom:24px;right:24px;z-index:100;background:var(--card);border:1px solid var(--p1);color:var(--p1);padding:12px 20px;border-radius:12px;font:500 .9rem Poppins';document.body.appendChild(t);setTimeout(function(){t.remove()},3000)};
  var th=document.getElementById('theme');function setT(x){document.documentElement.dataset.theme=x;th.textContent=x==='light'?'☀':'☾';try{localStorage.theme=x}catch(e){}}
  th.textContent=document.documentElement.dataset.theme==='light'?'☀':'☾';th.onclick=function(){setT(document.documentElement.dataset.theme==='light'?'dark':'light')};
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
    console.error('blog-post error:', error && error.message, error && error.stack);
    try {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(500).send(errorPage());
    } catch (e) {
      return res.status(500).end();
    }
  }
}