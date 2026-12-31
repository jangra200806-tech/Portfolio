const { POST_STYLE, INDEX_STYLE } = require('./_lib/blog-styles');
const { applyPendingSeoUpgrade } = require('./_lib/blog-seo-upgrade');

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
const SITE_NAME = 'Naina Jangra Portfolio';
const SITE_ALT_NAME = 'Naina Jangra Portfolio';
const AUTHOR_NAME = 'Naina Jangra';
const BLOG_PATH = '/blog';
const DEFAULT_OG_PATH = '/assets/images/og-image-jangra.jpg';
const DEFAULT_OG = BASE_URL + DEFAULT_OG_PATH;
const DEFAULT_OG_ALT = 'Naina Jangra — Web Developer & AI Creator from Kaithal, Haryana';
const ROBOTS_INDEX = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1';
const ROBOTS_NOINDEX = 'noindex,follow';
const LEGACY_CATEGORIES = ['AI', 'Digital Marketing', 'Vibe Coding', 'About Me', 'Small Business', 'Web Development', 'Video Editing'];

// Title-based fallbacks are used only when a post has no cover URL or its remote image fails to load.
const COVERS = [
  [/about naina|naina jangra|portrait|about me/i, '/assets/images/blog/naina-portrait.webp'],
  [/kaithal|local shop|small business|\bshop\b|business/i, '/assets/images/blog/kaithal-shop.jpg'],
  [/prompt/i, '/assets/images/blog/prompt-engineering.jpg'],
  [/chatbot|chat bot|\bbot\b/i, '/assets/images/blog/chatbot-code.jpg'],
  [/youtube|algorithm|video app/i, '/assets/images/blog/youtube-algorithm.jpg'],
  [/chatgpt|chat gpt|artificial intelligence|\bai\b/i, '/assets/images/blog/chatgpt-ai.jpg'],
  [/\bseo\b|search engine/i, '/assets/images/blog/seo.jpg'],
  [/without coding|no-code|no code/i, '/assets/images/blog/no-code-website.jpg'],
  [/vibe coding|school website/i, '/assets/images/blog/vibe-coding.jpg'],
  [/marketing|social media|analytics|digital/i, '/assets/images/blog/digital-marketing.jpg'],
  [/website|web development|laptop|code/i, '/assets/images/blog/no-code-website.jpg'],
];
const CATEGORY_FALLBACK = {
  'AI': '/assets/images/blog/chatgpt-ai.jpg',
  'Digital Marketing': '/assets/images/blog/digital-marketing.jpg',
  'Vibe Coding': '/assets/images/blog/vibe-coding.jpg',
  'About Me': '/assets/images/og-image-jangra.jpg',
  'Small Business': '/assets/images/blog/kaithal-shop.jpg',
  'Web Development': '/assets/images/blog/no-code-website.jpg',
  'Video Editing': '/assets/images/blog/youtube-algorithm.jpg',
};

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attr = s => esc(s);
const stripTags = s => String(s == null ? '' : s)
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&#39;/gi, "'").replace(/&quot;/gi, '"')
  .replace(/\s+/g, ' ').trim();
const clampText = (value, max) => {
  const s = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  let cut = s.slice(0, Math.max(1, max - 1));
  const sp = cut.lastIndexOf(' ');
  if (sp > Math.floor(max * 0.55)) cut = cut.slice(0, sp);
  cut = cut.replace(/[\s,;:.\-–—]+$/g, '');
  return cut + '…';
};
const trunc = (value, max) => clampText(value, max);
const schemaLanguage = value => {
  const raw = String(value == null ? '' : value).trim().toLowerCase().replace(/_/g, '-');
  if (!raw || raw === 'en' || raw === 'english' || raw === 'en-in') return 'en-IN';
  if (raw === 'hi' || raw === 'hindi' || raw === 'hi-in') return 'hi-IN';
  if (raw === 'hinglish' || raw === 'hi-latn' || raw === 'hi-latn-in') return 'hi-Latn';
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(raw) ? raw : 'en-IN';
};
const wordCount = s => {
  const t = stripTags(s);
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
};
const readTimeFor = p => {
  const n = wordCount(p.content || p.excerpt || '');
  return Math.max(1, Math.ceil(n / 200));
};
const validDate = d => { if (!d) return null; const x = new Date(d); return isNaN(x.getTime()) ? null : x; };
const fmtDate = d => { const x = validDate(d); return x ? x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : ''; };
const absUrl = u => {
  if (!u) return '';
  const s = String(u).trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('//')) return 'https:' + s;
  return BASE_URL + (s.startsWith('/') ? s : '/' + s);
};
const absAsset = u => {
  const s = absUrl(u);
  return /^https?:\/\//i.test(s) ? s : '';
};
const imageMimeType = u => {
  const clean = String(u || '').split(/[?#]/)[0];
  if (/\.png$/i.test(clean)) return 'image/png';
  if (/\.webp$/i.test(clean)) return 'image/webp';
  if (/\.jpe?g$/i.test(clean)) return 'image/jpeg';
  return '';
};
const jsonLd = obj => JSON.stringify(obj).replace(/</g, '\\u003c');

const PERSON_ID = `${BASE_URL}/#person`;
const WEBSITE_ID = `${BASE_URL}/#website`;
const BLOG_ID = `${BASE_URL}/blog#blog`;
const PERSON_IMAGE = `${BASE_URL}/assets/images/blog/naina-portrait.webp`;
const PERSON_SCHEMA = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Naina Jangra',
  alternateName: 'Naina Devi',
  url: `${BASE_URL}/`,
  image: PERSON_IMAGE,
  jobTitle: 'Aspiring Web Developer | AI Enthusiast | Digital Creator',
  description: 'Naina Jangra is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India. She is pursuing a BCA at MDU University and learning digital marketing with AI.',
  address: { '@type': 'PostalAddress', addressLocality: 'Kaithal', addressRegion: 'Haryana', addressCountry: 'IN' },
  affiliation: { '@type': 'CollegeOrUniversity', name: 'MDU University' },
  telephone: '+917082014381',
  email: 'nainajangra009@gmail.com',
  knowsAbout: ['Artificial Intelligence', 'Generative AI', 'Prompt Engineering', 'AI Tools', 'Web Development', 'HTML', 'CSS', 'JavaScript', 'Digital Marketing', 'Search Engine Optimization (SEO)', 'AI Image Creation', 'AI Video Creation', 'Website Design', 'UI Design'],
  sameAs: ['https://github.com/jangra200806-tech', 'https://www.linkedin.com/in/nainajangra/', 'https://www.instagram.com/nainajangra', 'https://nainajangra.blogspot.com/']
};
const WEBSITE_SCHEMA = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  url: `${BASE_URL}/`,
  name: SITE_NAME,
  alternateName: SITE_ALT_NAME,
  description: 'Official portfolio and blog of Naina Jangra, an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India.',
  publisher: { '@id': PERSON_ID },
  inLanguage: 'en-IN'
};
const BLOG_SCHEMA = {
  '@type': 'Blog',
  '@id': BLOG_ID,
  url: `${BASE_URL}/blog`,
  name: 'Naina Jangra Blog',
  alternateName: 'Naina Jangra Blog',
  description: 'Practical guides by Naina Jangra on web development, AI tools, SEO, digital marketing and vibe coding.',
  author: { '@id': PERSON_ID },
  publisher: { '@id': PERSON_ID },
  isPartOf: { '@id': WEBSITE_ID },
  inLanguage: 'en-IN'
};

const GA_ID = 'G-30218HJZ7N';
const GA_HEAD = `<!-- Google Analytics 4 (GA4) - consent mode v2, no ads -->
<script>
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']});
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
gtag('js',new Date());
var _gaCfg={anonymize_ip:true};if(location.search.indexOf('ga_debug=1')!==-1)_gaCfg.debug_mode=true;
gtag('config','${GA_ID}',_gaCfg);
</script>
<script>
(function(){
  var loaded=false;
  function loadGtag(){
    if(loaded)return;loaded=true;
    var s=document.createElement('script');
    s.async=true;
    s.src='https://www.googletagmanager.com/gtag/js?id=${GA_ID}';
    document.head.appendChild(s);
  }
  if(document.readyState==='complete'){setTimeout(loadGtag,1800);}
  else{window.addEventListener('load',function(){setTimeout(loadGtag,1800);},{once:true});}
  ['pointerdown','keydown','touchstart'].forEach(function(ev){window.addEventListener(ev,loadGtag,{once:true,passive:true});});
})();
</script>
<script defer src="/assets/js/analytics-events.js"></script>`;

const FAVICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='18' fill='%238b7cf6'/%3E%3Ctext x='32' y='43' font-size='32' font-family='Arial' font-weight='700' text-anchor='middle' fill='white'%3EN%3C/text%3E%3C/svg%3E`;
const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">`;
const THEME_SCRIPT = `<script>try{var t=localStorage.theme||"light";document.documentElement.dataset.theme=t}catch(e){}</script>`;
const SITE_NAV = `<a class="skip" href="#main">Skip to content</a>
<nav class="site-nav" aria-label="Primary"><div class="wrap"><a href="/" class="logo">NAINA<i>.</i></a>
<div class="links" id="lk"><a href="/">Home</a><a href="/about">About</a><a href="/services">What I do</a><a href="/skills">Skills</a><a href="/journey">Journey</a><a href="/projects">Projects</a><a href="/blog">Blog</a><a href="/contact">Contact</a></div>
<a class="cta" href="https://wa.me/917082014381" target="_blank" rel="noopener">Let’s talk</a><button id="mb" type="button" aria-label="Menu" aria-controls="lk" aria-expanded="false">☰</button></div></nav>`;
const SITE_FOOTER = `<footer><div class="fl2"><a href="/about">About</a><a href="/services">Services</a><a href="/skills">Skills</a><a href="/projects">Projects</a><a href="/journey">Journey</a><a href="/blog">Blog</a><a href="/contact">Contact</a><a href="/privacy">Privacy Policy</a><a href="/privacy-policy">Blog Agent Privacy</a></div><div class="fl2 fprof"><a href="https://github.com/jangra200806-tech" target="_blank" rel="me noopener">GitHub</a><a href="https://www.linkedin.com/in/nainajangra/" target="_blank" rel="me noopener">LinkedIn</a><a href="https://nainajangra.blogspot.com/" target="_blank" rel="me noopener">Blogger</a><a href="https://www.instagram.com/nainajangra" target="_blank" rel="me noopener">Instagram</a></div>© 2026 Naina Jangra. Aspiring Web Developer, AI Enthusiast &amp; Digital Creator · Kaithal, Haryana, India.</footer>`;
const NAV_SCRIPT = `<script>(function(){var mb=document.getElementById('mb'),lk=document.getElementById('lk');if(mb&&lk){mb.onclick=function(){var open=lk.classList.toggle('open');mb.setAttribute('aria-expanded',String(open));mb.setAttribute('aria-label',open?'Close menu':'Open menu')};lk.querySelectorAll('a').forEach(function(a){a.onclick=function(){lk.classList.remove('open');mb.setAttribute('aria-expanded','false')}})}})();</script>`;

function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch (e) { return []; }
  }
  return [];
}
function parseTags(p) {
  if (!p.tags) return [];
  let arr;
  if (Array.isArray(p.tags)) arr = p.tags;
  else {
    const raw = String(p.tags).trim();
    if (!raw) return [];
    if (raw.charAt(0) === '[') arr = parseJsonArray(raw);
    else arr = raw.split(',');
  }
  const seen = new Set();
  return arr.map(t => String(t).trim()).filter(t => {
    const k = t.toLowerCase();
    if (!t || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 12);
}
function getFaqs(p) {
  const arr = parseJsonArray(p.faqs != null ? p.faqs : p.faq);
  return arr.map(x => {
    if (!x || typeof x !== 'object') return null;
    const q = String(x.question || x.q || '').trim();
    const a = String(x.answer || x.a || '').trim();
    return q && a ? { q, a } : null;
  }).filter(Boolean).slice(0, 10);
}
function getReferences(p) {
  const arr = parseJsonArray(p.external_references != null ? p.external_references : p.references);
  return arr.map(x => {
    if (typeof x === 'string') return /^https?:\/\//i.test(x) ? { url: x, title: x, publisher: '' } : null;
    if (!x || typeof x !== 'object') return null;
    const url = String(x.url || x.href || '').trim();
    if (!/^https?:\/\//i.test(url)) return null;
    return {
      url,
      title: String(x.title || x.name || x.label || url).trim(),
      publisher: String(x.publisher || x.source || '').trim()
    };
  }).filter(Boolean).slice(0, 12);
}

function coverFor(p) {
  const raw = p.cover_image_url || p.cover_url || p.cover_image || (COVERS.find(([re]) => re.test(p.title || '')) || [])[1] || DEFAULT_OG_PATH;
  return absUrl(raw) || DEFAULT_OG;
}
function fallbackCoverFor(p) {
  const themed = (COVERS.find(([re]) => re.test(String(p.title || ''))) || [])[1];
  return absUrl(themed || CATEGORY_FALLBACK[p.category] || DEFAULT_OG_PATH) || DEFAULT_OG;
}
function coverAltFor(p) {
  const alt = String(p.cover_image_alt || p.cover_alt || '').trim();
  if (alt) return clampText(alt, 160);
  const title = String(p.title || 'Article').trim();
  return `${title} — featured image`;
}
function localCoverDims(url) {
  if (!url) return null;
  if (/\/assets\/images\/blog\/naina-portrait\.webp(?:$|\?)/.test(url)) return { w: 600, h: 600 };
  if (/\/assets\/images\/blog\/[^/?#]+\.(?:jpe?g|png|webp)(?:$|\?)/i.test(url)) return { w: 1200, h: 630 };
  return null;
}
// Existing production covers uploaded before dimension fields were saved.
// Keeping their real intrinsic sizes makes og:image:width/height and schema image dimensions truthful.
const LEGACY_COVER_DIMS = new Map([
  ['1797066905367-what-is-prompt-engineering.webp', { w: 1200, h: 628 }],
  ['1797066888478-images__13_.jpg', { w: 596, h: 335 }],
  ['1797067044823-1796196620361-SEO_Infographic_Icon_Network.png', { w: 1774, h: 887 }],
  ['1797067382187-images__15_.jpg', { w: 738, h: 414 }],
  ['1797067270977-how-the-youtube-algorithm-works.png', { w: 1184, h: 666 }],
  ['1797067450466-images__16_.jpg', { w: 738, h: 387 }],
  ['1797067515389-images__17_.jpg', { w: 547, h: 365 }],
  ['1797084146797-images__18_.jpg', { w: 678, h: 452 }],
  ['1797084239391-WhatsApp_Image_2026-12-12_at_7.33.38_PM.jpeg', { w: 1086, h: 1448 }],
  ['1797084348918-images.png', { w: 605, h: 330 }],
]);
function coverDimsFor(p, coverUrl) {
  const w = Number(p.cover_image_width), h = Number(p.cover_image_height);
  if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) return { w: Math.round(w), h: Math.round(h) };
  const cleanUrl = String(coverUrl || coverFor(p)).split(/[?#]/)[0];
  const fileName = (() => {
    try { return decodeURIComponent(cleanUrl.split('/').pop() || ''); } catch (e) { return cleanUrl.split('/').pop() || ''; }
  })();
  const legacy = LEGACY_COVER_DIMS.get(fileName);
  if (legacy) return { ...legacy };
  const local = localCoverDims(cleanUrl);
  if (local) return local;
  // Remote stock/Supabase covers are expected to be landscape OG images. Keeping explicit
  // dimensions avoids layout shift and satisfies social/structured-data requirements.
  return { w: 1200, h: 630 };
}

function baseMetaTitle(p) {
  const title = String(p.title || 'Untitled').trim();
  const given = String(p.meta_title || '').trim();
  if (given) return clampText(given, 60);
  let candidate = title.length <= 44 ? `${title} | ${AUTHOR_NAME}` : title;
  if (candidate.length > 60) candidate = clampText(candidate, 60);
  return candidate;
}
function buildMetaTitleMap(posts) {
  const used = new Set(), map = new Map();
  for (const p of posts) {
    let candidate = baseMetaTitle(p);
    const keyOf = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
    if (used.has(keyOf(candidate))) {
      const stem = candidate.replace(/…$/, '').trim();
      const category = String(p.category || '').trim();
      let alt = clampText(category ? `${stem} (${category})` : stem, 60);
      let n = 2;
      while (used.has(keyOf(alt))) { alt = clampText(`${stem} ${n}`, 60); n++; }
      candidate = alt;
    }
    used.add(keyOf(candidate));
    map.set(p.slug || p.id || String(map.size), candidate);
  }
  return map;
}
function deriveDescription(p) {
  const raw = String(p.meta_description || '').trim() || String(p.excerpt || '').trim() || stripTags(p.content || '') || String(p.title || '');
  return clampText(raw, 160);
}
function buildDescriptionMap(posts) {
  const used = new Set(), map = new Map();
  for (const p of posts) {
    let candidate = deriveDescription(p);
    const keyOf = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
    if (used.has(keyOf(candidate))) {
      const stem = candidate.replace(/…$/, '').trim();
      const category = String(p.category || '').trim();
      let alt = clampText(category ? `${stem} (${category})` : stem, 160);
      let n = 2;
      while (used.has(keyOf(alt))) { alt = clampText(`${stem} (${n})`, 160); n++; }
      candidate = alt;
    }
    used.add(keyOf(candidate));
    map.set(p.slug || p.id || String(map.size), candidate);
  }
  return map;
}

function isPublicPost(p) {
  return !!p && p.published !== false && (!p.status || p.status === 'published');
}
function isHiddenPost(p) {
  return p.hide_from_google === true || p.hide_from_google === 'true' || p.noindex === true || p.noindex === 'true';
}
function sortPosts(a, b) {
  const sa = a.sort == null ? 0 : Number(a.sort), sb = b.sort == null ? 0 : Number(b.sort);
  if (sa !== sb) return sa - sb;
  const ta = validDate(a.created_at), tb = validDate(b.created_at);
  return (ta ? ta.getTime() : 0) - (tb ? tb.getTime() : 0);
}
function resolveDates(p) {
  const published = validDate(p.published_at) || validDate(p.created_at) || validDate(p.updated_at) || new Date();
  const modifiedCandidate = validDate(p.updated_at) || validDate(p.modified_at) || published;
  const modified = modifiedCandidate.getTime() < published.getTime() ? published : modifiedCandidate;
  return { published, modified, publishedIso: published.toISOString(), modifiedIso: modified.toISOString() };
}
function canonicalFor(p) {
  const fallback = `${BASE_URL}/blog/${encodeURIComponent(String(p.slug || '').replace(/^\/+|\/+$/g, ''))}`;
  const raw = String(p.canonical_url || '').trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw), base = new URL(BASE_URL);
      if (u.origin === base.origin) return u.href.replace(/\/+$/, '');
    } catch (e) {}
  }
  return fallback;
}
function coverFallbackUrlFor(p) {
  const fallback = fallbackCoverFor(p);
  const src = coverFor(p);
  return fallback === src ? absUrl(DEFAULT_OG_PATH) : fallback;
}

function inlineMarkdown(text) {
  let h = esc(text);
  h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  h = h.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g, (m, label, url) => `<a href="${attr(url)}">${label}</a>`);
  return h;
}
function plainTextToHtml(raw) {
  const lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let para = [], list = [], listTag = '';
  const flushPara = () => { if (para.length) { out.push(`<p>${para.join(' ')}</p>`); para = []; } };
  const flushList = () => { if (list.length) { out.push(`<${listTag}>${list.map(x => `<li>${x}</li>`).join('')}</${listTag}>`); list = []; listTag = ''; } };
  for (const line of lines) {
    const t = line.trim();
    if (!t) { flushPara(); flushList(); continue; }
    const heading = t.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      flushPara(); flushList();
      const tag = heading[1].length <= 2 ? 'h2' : 'h3';
      out.push(`<${tag}>${esc(heading[2])}</${tag}>`);
      continue;
    }
    const ul = t.match(/^[-*•]\s+(.+)$/);
    const ol = t.match(/^\d+[.)]\s+(.+)$/);
    if (ul || ol) {
      flushPara();
      const tag = ul ? 'ul' : 'ol';
      if (listTag && listTag !== tag) flushList();
      listTag = tag;
      list.push(inlineMarkdown((ul || ol)[1]));
      continue;
    }
    flushList();
    para.push(inlineMarkdown(t));
  }
  flushPara(); flushList();
  return out.join('');
}
function sanitizeContentHtml(raw) {
  let html = String(raw || '').replace(/\r\n?/g, '\n');
  html = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|link|meta|base)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|link|meta|base)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]{2,}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi, ' $1="#"')
    .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, '<h2>$1</h2>')
    .replace(/<h([4-6])\b([^>]*)>/gi, '<h3$2>')
    .replace(/<\/h[4-6]>/gi, '</h3>')
    .replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"')
    .replace(/<a\b([^>]*href\s*=\s*["']https?:\/\/[^>]*)>/gi, (m, attrs) => {
      if (/\btarget\s*=/i.test(attrs)) return m;
      return `<a${attrs}${/\brel\s*=/i.test(attrs) ? ' target="_blank"' : ' target="_blank" rel="noopener noreferrer"'}>`;
    });
  return html.trim();
}
function contentHtmlFor(p) {
  const raw = String(p.content || '').trim();
  const looksLikeHtml = /<(?:p|h[1-6]|ul|ol|div|figure|blockquote|article|section|table)\b[^>]*>/i.test(raw);
  let content = looksLikeHtml ? sanitizeContentHtml(raw) : plainTextToHtml(raw);
  if (!content) content = `<p>${esc(p.excerpt || p.title || '')}</p>`;
  const isAboutNaina = /about-naina|naina-jangra|about-me/i.test(String(p.slug || ''));
  const aboutBox = isAboutNaina ? `<div class="about-naina" style="margin:28px 0;padding:24px;border:1px solid var(--line);border-radius:18px;background:var(--card)"><img src="/assets/images/blog/naina-portrait.webp" alt="Naina Jangra, aspiring web developer from Kaithal, Haryana" loading="lazy" width="440" height="440" style="width:100%;max-width:440px;height:auto;border-radius:16px;display:block;margin:0 auto 20px"><h2>About Naina Jangra</h2><p>I'm <strong>Naina Jangra</strong>, also known as <strong>Naina Jangra</strong> — a BCA student at MDU University and a web developer from Kaithal, Haryana. I build responsive websites, AI chatbots and games for local shops, salons and schools.</p><p>I'm also trained in AI-powered digital marketing and love turning ideas into real products that people can actually use.</p></div>` : '';
  return aboutBox + content;
}

function renderReferences(p) {
  const refs = getReferences(p);
  if (!refs.length) return '';
  return `<section class="post-refs" aria-labelledby="referencesHeading"><h2 id="referencesHeading">References</h2><ul>${refs.map(r => `<li><a href="${attr(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a>${r.publisher ? ` — ${esc(r.publisher)}` : ''}</li>`).join('')}</ul></section>`;
}
function renderFaqs(p) {
  const faqs = getFaqs(p);
  if (!faqs.length) return '';
  return `<section class="faq" aria-labelledby="faqHeading"><h2 id="faqHeading">Frequently Asked Questions</h2>${faqs.map(f => `<div class="faq-item"><button class="faq-q" type="button" aria-expanded="false">${esc(f.q)}</button><div class="faq-a"><div class="faq-a-inner">${esc(f.a).replace(/\n/g, '<br>')}</div></div></div>`).join('')}</section>`;
}
function renderTags(p) {
  const tags = parseTags(p);
  if (!tags.length) return '';
  return `<div class="post-tags" aria-label="Article topics">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>`;
}

const SHARE_ICONS = {
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.454.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.472.099-.174.05-.371-.025-.52-.075-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.465 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 9.724h-3.308l-7.227-8.26-8.502 9.724h-3.308l7.227-8.26L.827 12.25h3.308l7.227 8.26L15.25 2.25h-3.308l-7.227 8.26L3.58 2.25h3.308Z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
};
function renderShare(title, canonical) {
  const wa = encodeURIComponent(`${title} ${canonical}`);
  const xText = encodeURIComponent(title);
  const xUrl = encodeURIComponent(canonical);
  return `<div class="share-box"><span class="share-label">Share:</span>
  <a class="share-btn" href="https://wa.me/?text=${wa}" target="_blank" rel="noopener" aria-label="Share on WhatsApp">${SHARE_ICONS.whatsapp}</a>
  <a class="share-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}" target="_blank" rel="noopener" aria-label="Share on LinkedIn">${SHARE_ICONS.linkedin}</a>
  <a class="share-btn" href="https://twitter.com/intent/tweet?text=${xText}&amp;url=${xUrl}" target="_blank" rel="noopener" aria-label="Share on X">${SHARE_ICONS.x}</a>
  <a class="share-btn" id="shareCopy" href="#" aria-label="Copy link">${SHARE_ICONS.copy}</a>
</div>`;
}

const AUTHOR_BOX = `<div class="author-box"><img class="author-avatar" src="/assets/images/blog/naina-portrait.webp" alt="Naina Jangra, aspiring web developer and AI enthusiast" loading="lazy" width="72" height="72"><div class="author-info"><h4>Naina Jangra</h4><p>Naina Jangra is a BCA student at MDU University &amp; web developer from Kaithal, Haryana. She builds responsive websites, AI chatbots &amp; games for local shops, salons and schools.</p><div class="author-links"><a href="/about">About Naina</a><a href="/projects">Projects</a><a href="https://www.linkedin.com/in/nainajangra/" target="_blank" rel="me noopener">LinkedIn</a><a href="https://github.com/jangra200806-tech" target="_blank" rel="me noopener">GitHub</a><a href="https://nainajangra.blogspot.com/" target="_blank" rel="me noopener">Blogger</a><a href="https://www.instagram.com/nainajangra" target="_blank" rel="me noopener">Instagram</a></div></div></div>`;
const CTA_BOX = `<div class="cta-box"><b>Website chahiye?</b><a href="https://wa.me/917082014381" target="_blank" rel="noopener">WhatsApp pe baat karo</a></div>`;
const BACK_LINK = `<a class="backlink" href="/blog">← Back to Blog</a>`;

function renderHead(o) {
  const title = o.title;
  const description = o.description;
  const image = absAsset(o.image) || DEFAULT_OG;
  const imageAlt = o.imageAlt || DEFAULT_OG_ALT;
  const imageWidth = Number(o.imageWidth) || (image === DEFAULT_OG ? 1200 : 0);
  const imageHeight = Number(o.imageHeight) || (image === DEFAULT_OG ? 630 : 0);
  const imageType = o.imageType || imageMimeType(image);
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${attr(description)}">`,
    o.author ? `<meta name="author" content="${attr(o.author)}">` : '',
    `<meta name="robots" content="${attr(o.robots || ROBOTS_INDEX)}">`,
    o.canonical ? `<link rel="canonical" href="${attr(o.canonical)}">` : '',
    `<meta property="og:locale" content="en_IN">`,
    `<meta property="og:type" content="${attr(o.ogType || 'website')}">`,
    `<meta property="og:title" content="${attr(o.ogTitle || title)}">`,
    `<meta property="og:description" content="${attr(o.ogDescription || description)}">`,
    o.ogUrl ? `<meta property="og:url" content="${attr(o.ogUrl)}">` : '',
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:image" content="${attr(image)}">`,
    imageWidth && imageHeight ? `<meta property="og:image:width" content="${Number(imageWidth)}">` : '',
    imageWidth && imageHeight ? `<meta property="og:image:height" content="${Number(imageHeight)}">` : '',
    imageType ? `<meta property="og:image:type" content="${attr(imageType)}">` : '',
    `<meta property="og:image:alt" content="${attr(imageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${attr(o.twitterTitle || o.ogTitle || title)}">`,
    `<meta name="twitter:description" content="${attr(o.twitterDescription || o.ogDescription || description)}">`,
    `<meta name="twitter:image" content="${attr(image)}">`,
    `<meta name="twitter:image:alt" content="${attr(imageAlt)}">`,
  ];
  if (o.article) {
    const a = o.article;
    tags.push(
      `<meta property="article:published_time" content="${attr(a.publishedIso)}">`,
      `<meta property="article:modified_time" content="${attr(a.modifiedIso)}">`,
      `<meta property="article:author" content="${attr(a.author)}">`,
      a.section ? `<meta property="article:section" content="${attr(a.section)}">` : ''
    );
    for (const t of (a.tags || [])) tags.push(`<meta property="article:tag" content="${attr(t)}">`);
  }
  if (o.schema) tags.push(`<script type="application/ld+json">${jsonLd(o.schema)}</script>`);
  return tags.filter(Boolean).join('\n');
}

function listShell({ title, description, head, body, scripts }) {
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${head}
${GA_HEAD}
<meta name="theme-color" content="#f9f8ff">
<link rel="icon" href="${FAVICON}">
<link rel="manifest" href="/manifest.json">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/assets/images/icons/apple-touch-icon.png">
${THEME_SCRIPT}
${FONT_LINKS}
<style>${INDEX_STYLE}</style></head><body>
${SITE_NAV}
<main id="main"><section class="sec"><div class="wrap">${body}</div></section></main>
${SITE_FOOTER}
${NAV_SCRIPT}
${scripts || ''}
</body></html>`;
}

function articleBodyScript() {
  return `<script>
(function(){
  var content=document.getElementById('postContent');
  var toc=document.getElementById('toc'),tocList=document.getElementById('tocList');
  if(content&&toc&&tocList){
    var hs=content.querySelectorAll('h2,h3'),h='';
    if(hs.length){
      hs.forEach(function(x,i){if(!x.id)x.id='h-'+(i+1);var cls=x.tagName==='H3'?'toc-h3':'';h+='<li class="'+cls+'"><a href="#'+x.id+'">'+x.textContent+'</a></li>'});
    }else{
      h+='<li><a href="#postContent">Overview</a></li>';
      if(document.getElementById('faqHeading'))h+='<li><a href="#faqHeading">Frequently Asked Questions</a></li>';
      if(document.getElementById('referencesHeading'))h+='<li><a href="#referencesHeading">References</a></li>';
      if(document.getElementById('relatedHeading'))h+='<li><a href="#relatedHeading">Related Articles</a></li>';
    }
    tocList.innerHTML=h;
    toc.hidden=false;
    var links=[].slice.call(tocList.querySelectorAll('a'));
    if('IntersectionObserver' in window&&links.length>1){
      var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a});
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;links.forEach(function(a){a.classList.remove('active')});var a=map[e.target.id];if(a)a.classList.add('active')})},{rootMargin:'-15% 0px -70% 0px'});
      content.querySelectorAll('h2,h3').forEach(function(x){if(x.id)io.observe(x)});
    }
  }
  document.querySelectorAll('.faq-q').forEach(function(b){b.onclick=function(){var it=b.closest('.faq-item')||b.parentElement;var o=it.classList.toggle('open');b.setAttribute('aria-expanded',String(o))}});
  var cp=document.getElementById('shareCopy');
  if(cp)cp.onclick=function(e){
    e.preventDefault();
    function done(){
      var old=document.querySelector('.copy-toast');if(old)old.remove();
      var t=document.createElement('div');t.className='copy-toast';t.setAttribute('role','status');t.textContent='Link copied!';document.body.appendChild(t);setTimeout(function(){if(t.isConnected)t.remove()},2600);
    }
    function fallback(){try{var ta=document.createElement('textarea');ta.value=location.href;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();done()}catch(err){}}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(location.href).then(done,fallback)}else fallback();
  };
})();
</script>`;
}

function postShell({ head, body }) {
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${head}
${GA_HEAD}
<meta name="theme-color" content="#f9f8ff">
<link rel="icon" href="${FAVICON}">
<link rel="manifest" href="/manifest.json">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/assets/images/icons/apple-touch-icon.png">
${THEME_SCRIPT}
${FONT_LINKS}
<style>${POST_STYLE}</style></head><body>
${SITE_NAV}
<main id="main"><section class="sec"><div class="wrap">${body}</div></section></main>
${SITE_FOOTER}
${NAV_SCRIPT}
${articleBodyScript()}
</body></html>`;
}

function errorPage() {
  const title = 'Temporarily unavailable | Naina Jangra';
  const description = 'The blog is temporarily unavailable. Please try again in a minute.';
  const head = renderHead({ title, description, robots: 'noindex,follow' });
  return listShell({
    title, description, head,
    body: `<div style="text-align:center;padding:80px 0"><h1 style="margin-bottom:12px">Page temporarily unavailable</h1><p class="lead" style="margin:0 auto 20px">Please try again in a minute.</p><a class="fl" href="/">← Back to Home</a></div>`
  });
}
function notFoundPage() {
  const title = 'Post not found | Naina Jangra';
  const description = 'This article could not be found. Browse the blog for published guides.';
  const head = renderHead({ title, description, robots: 'noindex,follow' });
  return listShell({
    title, description, head,
    body: `<div class="notfound"><h1>Post not found</h1><p>This post may have been moved or is not published yet.</p><a class="backlink" href="/blog">← Back to Blog</a></div>`
  });
}

function mapPathSegment(s) { return encodeURIComponent(String(s || '').replace(/^\/+|\/+$/g, '')); }
function buildBlogQuery({ category, q, page }) {
  const urlParams = new URLSearchParams();
  if (category && category !== 'All') urlParams.set('category', category);
  if (q) urlParams.set('q', q);
  if (page && Number(page) > 1) urlParams.set('page', String(page));
  const s = urlParams.toString().replace(/\+/g, '%20');
  return s ? `?${s}` : '';
}
function blogHref(opts) { return BLOG_PATH + buildBlogQuery(opts); }

function matchesSearch(p, q) {
  const tokens = String(q || '').toLowerCase().replace(/[^\p{L}\p{N}\s-]+/gu, ' ').split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const hay = [p.title, p.excerpt, stripTags(p.content || ''), p.category, parseTags(p).join(' '), p.meta_description, p.focus_keyword]
    .map(x => String(x || '').toLowerCase()).join(' ');
  return tokens.every(t => hay.includes(t));
}

function postPage(p, allPosts) {
  const title = String(p.title || 'Untitled').trim();
  const slug = String(p.slug || '');
  const ordered = (allPosts && allPosts.length ? allPosts : [p]).slice();
  const currentFirst = [p, ...ordered.filter(x => x.slug !== slug)];
  const metaTitles = buildMetaTitleMap(currentFirst);
  const descriptions = buildDescriptionMap(currentFirst);
  const metaTitle = metaTitles.get(slug) || baseMetaTitle(p);
  const metaDesc = descriptions.get(slug) || deriveDescription(p);
  const hidden = isHiddenPost(p);
  const robots = hidden ? ROBOTS_NOINDEX : ROBOTS_INDEX;
  const canonical = canonicalFor(p);
  const dates = resolveDates(p);
  const author = String(p.author_name || p.author || AUTHOR_NAME).trim() || AUTHOR_NAME;
  const category = String(p.category || '').trim();
  const tags = parseTags(p);
  const readTime = readTimeFor(p);
  const words = wordCount(p.content || p.excerpt || '');
  const language = schemaLanguage(p.language);
  const cover = coverFor(p);
  const fallbackCover = coverFallbackUrlFor(p);
  const alt = coverAltFor(p);
  const dims = coverDimsFor(p, cover);
  const imageAttrs = dims ? ` width="${dims.w}" height="${dims.h}"` : '';
  const contentHtml = contentHtmlFor(p);
  const faqs = getFaqs(p);
  const faqsHtml = renderFaqs(p);
  const refsHtml = renderReferences(p);
  const tagsHtml = renderTags(p);

  const imgSchema = { '@type': 'ImageObject', url: cover, caption: alt };
  if (dims) { imgSchema.width = dims.w; imgSchema.height = dims.h; }
  const authorSchema = author.toLowerCase() === AUTHOR_NAME.toLowerCase() || author.toLowerCase() === 'naina devi'
    ? { '@id': PERSON_ID }
    : { '@type': 'Person', name: author, url: `${BASE_URL}/` };
  const articleSchema = {
    '@type': 'BlogPosting',
    '@id': `${canonical}#article`,
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: clampText(title, 110),
    name: title,
    description: metaDesc,
    image: [imgSchema],
    datePublished: dates.publishedIso,
    dateModified: dates.modifiedIso,
    author: authorSchema,
    publisher: { '@id': PERSON_ID },
    copyrightHolder: { '@id': PERSON_ID },
    isPartOf: { '@id': BLOG_ID },
    inLanguage: language,
    ...(category ? { articleSection: category } : {}),
    ...(tags.length ? { keywords: tags } : {}),
    wordCount: words,
    timeRequired: `PT${readTime}M`,
    isAccessibleForFree: true
  };
  const faqSchema = faqs.length ? {
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    url: `${canonical}#faq`,
    inLanguage: language,
    mainEntity: faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  } : null;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      WEBSITE_SCHEMA,
      PERSON_SCHEMA,
      BLOG_SCHEMA,
      articleSchema,
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: title, item: canonical }
        ]
      },
      ...(faqSchema ? [faqSchema] : [])
    ]
  };
  const head = renderHead({
    title: metaTitle,
    description: metaDesc,
    author,
    robots,
    canonical,
    ogType: 'article',
    ogTitle: p.og_title || metaTitle,
    ogDescription: p.og_description || metaDesc,
    ogUrl: canonical,
    image: p.og_image ? absAsset(p.og_image) || cover : cover,
    imageWidth: dims ? dims.w : null,
    imageHeight: dims ? dims.h : null,
    imageAlt: alt,
    twitterTitle: p.twitter_title || p.og_title || metaTitle,
    twitterDescription: p.twitter_description || p.og_description || metaDesc,
    article: { publishedIso: dates.publishedIso, modifiedIso: dates.modifiedIso, author, section: category, tags },
    schema
  });

  const mainIndex = ordered.findIndex(x => x.slug === slug);
  let newer = null, older = null;
  if (mainIndex >= 0) { newer = ordered[mainIndex + 1] || null; older = ordered[mainIndex - 1] || null; }
  const pagerHtml = (newer || older) ? `<div class="pager" role="navigation" aria-label="More articles">${newer ? `<a class="pl" href="/blog/${attr(mapPathSegment(newer.slug))}"><small>← Newer</small><b>${esc(newer.title)}</b></a>` : '<span></span>'}${older ? `<a class="pr" href="/blog/${attr(mapPathSegment(older.slug))}"><small>Older →</small><b>${esc(older.title)}</b></a>` : ''}</div>` : '';
  const related = ordered.filter(x => x.slug !== slug && x.category === p.category && isPublicPost(x) && !isHiddenPost(x)).slice(0, 3);
  if (!related.length) related.push(...ordered.filter(x => x.slug !== slug && isPublicPost(x) && !isHiddenPost(x)).slice(0, 2));
  const relatedHtml = related.length ? `<section class="related" aria-labelledby="relatedHeading"><h3 id="relatedHeading">Related Articles</h3><div class="related-grid">${related.map(r => {
    const rCover = coverFor(r), rFallback = coverFallbackUrlFor(r), rAlt = coverAltFor(r);
    return `<a class="related-card" href="/blog/${attr(mapPathSegment(r.slug))}"><div class="rc-th"><img src="${attr(rCover)}" alt="${attr(rAlt)}" loading="lazy" decoding="async" width="400" height="225" onerror="this.onerror=null;this.src='${attr(rFallback)}'"></div><div class="rc-in"><div class="rc-cat">${esc(r.category || 'Blog')}</div><h4>${esc(r.title)}</h4><div class="rc-meta">${esc(fmtDate(resolveDates(r).published))} · ${readTimeFor(r)} min read</div></div></a>`;
  }).join('')}</div></section>` : '';

  const updatedShown = fmtDate(dates.modified) && dates.modified.getTime() !== dates.published.getTime();
  const body = `<div class="breadcrumb" role="navigation" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/blog">Blog</a><span>/</span><span>${esc(title)}</span></div>
<header class="post-header">
  ${category ? `<span class="cat">${esc(category)}</span>` : ''}
  <h1>${esc(title)}</h1>
  <div class="post-meta"><span>Published ${esc(fmtDate(dates.published))}</span><span>${readTime} min read</span><span>By ${esc(author)}</span>${updatedShown ? `<span>Updated ${esc(fmtDate(dates.modified))}</span>` : ''}</div>
</header>
<img class="post-cover" src="${attr(cover)}" alt="${attr(alt)}" loading="eager" fetchpriority="high" decoding="async"${imageAttrs} onerror="this.onerror=null;this.src='${attr(fallbackCover)}'">
<div class="article-layout">
  <article class="article-main">
    <div class="post-content" id="postContent">${contentHtml}</div>
    ${faqsHtml}
    ${refsHtml}
    ${tagsHtml}
    ${renderShare(title, canonical)}
    ${AUTHOR_BOX}
    ${relatedHtml}
    ${pagerHtml}
    ${CTA_BOX}
    ${BACK_LINK}
  </article>
  <aside class="article-aside">
    <div class="toc" id="toc" hidden><h4>Table of Contents</h4><ul id="tocList"></ul></div>
    <div class="aside-note"><b>Written by ${esc(author)}</b><span>Practical, beginner-friendly guides from Kaithal, Haryana.</span></div>
  </aside>
</div>`;
  return postShell({ head, body });
}

function listPage({ req, posts, status = 200 }) {
  const rows = posts.filter(isPublicPost).filter(p => !isHiddenPost(p)).sort(sortPosts);
  const total = rows.length;
  const presentCats = [...new Set(rows.map(p => p.category).filter(Boolean))];
  const catCount = presentCats.length;
  let category = String((req.query && req.query.category) || 'All').trim() || 'All';
  if (/^all$/i.test(category)) category = 'All';
  else { const match = presentCats.find(c => c.toLowerCase() === category.toLowerCase()); if (match) category = match; }
  const q = String((req.query && req.query.q) || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const hasSearch = q.length > 0;
  const rawPage = req.query && req.query.page != null ? String(req.query.page) : '';
  let pageNum = parseInt(rawPage || '1', 10);
  if (!Number.isFinite(pageNum) || pageNum < 1) pageNum = 1;

  const gridBase = rows.filter(p => (category === 'All' || p.category === category) && (!hasSearch || matchesSearch(p, q)));
  const totalPages = Math.max(1, Math.ceil(gridBase.length / PER_PAGE));
  const outOfRange = pageNum > totalPages;
  const empty = gridBase.length === 0;
  const noindex = hasSearch || empty || outOfRange;
  const canonical = `${BASE_URL}/blog` + buildBlogQuery({
    category: category === 'All' || hasSearch ? '' : category,
    page: hasSearch ? 1 : pageNum
  });
  const robots = noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX;

  const titleMap = buildMetaTitleMap(rows);
  const descMap = buildDescriptionMap(rows);
  const pageRows = outOfRange ? [] : gridBase.slice((pageNum - 1) * PER_PAGE, pageNum * PER_PAGE);

  const pageSuffix = pageNum > 1 ? ` – Page ${pageNum}` : '';
  let docTitle;
  if (hasSearch) docTitle = clampText(`Search: ${q} | Naina Jangra Blog`, 60);
  else if (category !== 'All') docTitle = clampText(`${category} Articles${pageSuffix} | Naina Jangra Blog`, 60);
  else docTitle = pageNum > 1 ? clampText(`Blog${pageSuffix} | Naina Jangra`, 60) : 'Blog | Naina Jangra - Digital Marketer & Web Developer';
  let metaDesc;
  if (hasSearch) metaDesc = clampText(`Search results for “${q}” across Naina Jangra's blog articles on web development, AI, SEO, digital marketing and vibe coding.`, 160);
  else if (category !== 'All') metaDesc = clampText(`Browse ${category} articles by Naina Jangra: practical guides and simple explainers from Kaithal, Haryana${pageNum > 1 ? ` — page ${pageNum}` : ''}.`, 160);
  else metaDesc = clampText(`Practical guides from Naina Jangra on web development, AI tools, SEO, digital marketing and vibe coding, written from Kaithal, Haryana${pageNum > 1 ? ` — page ${pageNum}` : ''}.`, 160);
  const pageUrl = `${BASE_URL}/blog` + buildBlogQuery({ category: category === 'All' ? '' : category, q, page: pageNum });

  const authorNameFor = p => String(p.author_name || p.author || AUTHOR_NAME).trim() || AUTHOR_NAME;
  const cards = pageRows.map(p => {
    const cat = p.category || 'Blog';
    const dt = resolveDates(p);
    const cover = coverFor(p), fallback = coverFallbackUrlFor(p), alt = coverAltFor(p);
    const read = readTimeFor(p);
    const author = authorNameFor(p);
    const excerpt = clampText(String(p.excerpt || '').trim() || stripTags(p.content || ''), 200);
    return `<a class="post" href="/blog/${attr(mapPathSegment(p.slug))}">
        <div class="th"><img src="${attr(cover)}" alt="${attr(alt)}" loading="lazy" decoding="async" width="600" height="338" onerror="this.onerror=null;this.src='${attr(fallback)}'"></div>
        <div class="in">
          <div class="meta-row"><span class="cat-badge">${esc(cat)}</span><span class="sep">·</span><span>${esc(fmtDate(dt.published))}</span><span class="sep">·</span><span>${read} min read</span><span class="sep">·</span><span class="byline">${esc(author)}</span></div>
          <h3>${esc(p.title || 'Untitled')}</h3>
          <p>${esc(excerpt)}</p>
          <div class="ft"><span>Read more</span><b>→</b></div>
        </div>
      </a>`;
  }).join('');

  const clearSearchHref = blogHref({ category: category === 'All' ? '' : category, page: 1 });
  let emptyMsg;
  if (total === 0 && !hasSearch && category === 'All') emptyMsg = `<p class="empty">Jaldi aa raha hai — naye blogs jald hi yahan dikhenge.</p>`;
  else if (outOfRange) emptyMsg = `<p class="empty">This page does not exist. <a href="/blog" style="color:#8b5cf6;font-weight:600">Back to all articles</a></p>`;
  else if (hasSearch) emptyMsg = `<p class="empty">No articles found for “${esc(q)}”${category !== 'All' ? ` in ${esc(category)}` : ''}. <a href="${attr(clearSearchHref)}" style="color:#8b5cf6;font-weight:600">Clear search</a></p>`;
  else if (category !== 'All') emptyMsg = `<p class="empty">No articles found in “${esc(category)}”. <a href="/blog" style="color:#8b5cf6;font-weight:600">View all articles</a></p>`;
  else emptyMsg = `<p class="empty">No published articles yet.</p>`;

  const searchNote = hasSearch && !empty ? `<p class="search-note">${gridBase.length} result${gridBase.length === 1 ? '' : 's'} for “${esc(q)}”${category !== 'All' ? ` in ${esc(category)}` : ''} · <a href="${attr(clearSearchHref)}">Clear search</a></p>` : '';

  const pageHref = n => blogHref({ category, q, page: n });
  const pagination = totalPages > 1 && !outOfRange ? `<div class="pagination" role="navigation" aria-label="Blog pagination">${Array.from({ length: totalPages }, (_, i) => i + 1).map(n => `<a class="page-btn${n === pageNum ? ' on' : ''}" href="${attr(pageHref(n))}"${n === pageNum ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div>` : '';

  const filterCats = ['All', ...new Set([...LEGACY_CATEGORIES.filter(c => presentCats.includes(c)), ...presentCats])];
  const filterLinks = filterCats.map(c => {
    const href = blogHref({ category: c, q, page: 1 });
    const active = (c === 'All' && category === 'All') || c === category;
    return `<a class="fl${active ? ' on' : ''}" href="${attr(href)}"${active ? ' aria-current="true"' : ''}>${esc(c)}</a>`;
  }).join('');

  const globalOffset = (pageNum - 1) * PER_PAGE;
  const itemList = pageRows.map((p, i) => {
    const url = `${BASE_URL}/blog/${encodeURIComponent(p.slug)}`;
    const dt = resolveDates(p);
    const cover = coverFor(p), dims = coverDimsFor(p, cover);
    const img = { '@type': 'ImageObject', url: cover, caption: coverAltFor(p) };
    if (dims) { img.width = dims.w; img.height = dims.h; }
    const pTags = parseTags(p);
    return {
      '@type': 'ListItem',
      position: globalOffset + i + 1,
      item: {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        headline: clampText(String(p.title || 'Untitled'), 110),
        name: p.title || 'Untitled',
        description: descMap.get(p.slug) || deriveDescription(p),
        image: [img],
        datePublished: dt.publishedIso,
        dateModified: dt.modifiedIso,
        author: { '@id': PERSON_ID },
        publisher: { '@id': PERSON_ID },
        articleSection: p.category || 'Blog',
        ...(pTags.length ? { keywords: pTags } : {}),
        wordCount: wordCount(p.content || p.excerpt || ''),
        timeRequired: `PT${readTimeFor(p)}M`
      }
    };
  });
  const crumbs = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
    { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE_URL}/blog` }
  ];
  if (category !== 'All') crumbs.push({ '@type': 'ListItem', position: 3, name: category, item: `${BASE_URL}/blog` + buildBlogQuery({ category }) });
  if (pageNum > 1 && !hasSearch) crumbs.push({ '@type': 'ListItem', position: crumbs.length + 1, name: `Page ${pageNum}`, item: canonical });

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      WEBSITE_SCHEMA,
      PERSON_SCHEMA,
      BLOG_SCHEMA,
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: docTitle,
        description: metaDesc,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': PERSON_ID },
        mainEntity: { '@id': `${canonical}#itemlist` },
        ...(pageRows.length ? { primaryImageOfPage: { '@type': 'ImageObject', url: DEFAULT_OG, width: 1200, height: 630 } } : {}),
        breadcrumb: { '@id': `${canonical}#breadcrumb` },
        inLanguage: 'en-IN'
      },
      {
        '@type': 'ItemList',
        '@id': `${canonical}#itemlist`,
        name: docTitle,
        numberOfItems: itemList.length,
        itemListOrder: 'https://schema.org/ItemListOrderAscending',
        itemListElement: itemList
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        itemListElement: crumbs
      }
    ]
  };
  const head = renderHead({
    title: docTitle,
    description: metaDesc,
    robots,
    canonical,
    ogType: 'website',
    ogTitle: docTitle,
    ogDescription: metaDesc,
    ogUrl: canonical,
    image: DEFAULT_OG_PATH,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: DEFAULT_OG_ALT,
    twitterTitle: docTitle,
    twitterDescription: metaDesc,
    schema
  });

  const hiddenCategoryField = category !== 'All' ? `<input type="hidden" name="category" value="${attr(category)}">` : '';
  const searchForm = `<form class="blog-search" method="get" action="/blog" role="search">
  ${hiddenCategoryField}
  <label for="blogSearch" class="sr">Search blog articles</label>
  <input id="blogSearch" name="q" type="search" value="${attr(q)}" placeholder="Search articles by title or topic…" autocomplete="off">
  <button type="submit">Search</button>
</form>`;
  const avgRead = total ? Math.max(1, Math.round(rows.reduce((sum, p) => sum + readTimeFor(p), 0) / total)) : 0;
  const topicCount = new Set(rows.flatMap(p => parseTags(p).map(t => t.toLowerCase()))).size;
  const newest = rows.slice().sort((a, b) => resolveDates(b).published.getTime() - resolveDates(a).published.getTime())[0] || null;
  const showSpotlight = pageNum === 1 && !hasSearch && category === 'All' && pageRows.length > 0;
  let spotlightHtml = '';
  if (showSpotlight) {
    const lp = newest || pageRows[0];
    const lCover = coverFor(lp), lFallback = coverFallbackUrlFor(lp), lAlt = coverAltFor(lp);
    const lDates = resolveDates(lp);
    const lExcerpt = clampText(String(lp.excerpt || '').trim() || stripTags(lp.content || ''), 190);
    const latestCard = `<a class="latest" href="/blog/${attr(mapPathSegment(lp.slug))}">
      <div class="latest-th"><span class="latest-badge">Latest guide</span><img src="${attr(lCover)}" alt="${attr(lAlt)}" loading="eager" fetchpriority="high" decoding="async" width="600" height="360" onerror="this.onerror=null;this.src='${attr(lFallback)}'"></div>
      <div class="latest-in">
        <div class="latest-meta"><span class="cat-badge">${esc(lp.category || 'Blog')}</span><span>${esc(fmtDate(lDates.published))}</span><span>·</span><span>${readTimeFor(lp)} min read</span><span>·</span><span class="byline">${esc(authorNameFor(lp))}</span></div>
        <h2>${esc(lp.title || 'Untitled')}</h2>
        <p>${esc(lExcerpt)}</p>
        <span class="read">Read the guide <b>→</b></span>
      </div>
    </a>`;
    const scorePost = p => {
      const words = wordCount(p.content || p.excerpt || '');
      return words * 0.02 + readTimeFor(p) * 3 + parseTags(p).length * 2 + getFaqs(p).length * 4 + getReferences(p).length * 2;
    };
    const popularRows = rows.filter(p => p.slug !== lp.slug).sort((a, b) => scorePost(b) - scorePost(a)).slice(0, 4);
    const popularList = popularRows.length ? popularRows.map((p, i) => `<a class="pop-card" href="/blog/${attr(mapPathSegment(p.slug))}">
        <span class="num">${String(i + 1).padStart(2, '0')}</span>
        <span><b>${esc(p.title || 'Untitled')}</b><small>${esc(p.category || 'Blog')} · ${readTimeFor(p)} min read</small></span>
      </a>`).join('') : '<p class="popular-empty">More reader favourites will appear here as new guides are published.</p>';
    spotlightHtml = `<div class="spotlight">${latestCard}<aside class="popular" aria-label="Popular posts"><div class="popular-head"><h2>Popular Posts</h2><span>Most useful</span></div><div class="popular-list">${popularList}</div></aside></div>`;
  }
  const heroH1 = hasSearch
    ? `Search results <span>for “${esc(q)}”</span>`
    : category !== 'All'
      ? `${esc(category)} <span>Articles</span>`
      : `Ideas, guides &amp; <span>honest lessons</span>`;
  const heroLead = hasSearch
    ? `Articles from Naina Jangra's blog that match “${esc(q)}”. Use the filters below to narrow the list further.`
    : category !== 'All'
      ? `Practical ${esc(category)} guides by Naina Jangra — clear steps, real examples and beginner-friendly explanations.`
      : `Websites, AI, SEO and digital marketing made simple — practical guides from Kaithal, Haryana for students, creators and small businesses.`;
  const sectionTitle = hasSearch ? 'Search results' : category !== 'All' ? `${esc(category)} articles` : 'Latest articles';
  const sectionSub = hasSearch
    ? `${gridBase.length} match${gridBase.length === 1 ? '' : 'es'} found`
    : category !== 'All'
      ? `${gridBase.length} guide${gridBase.length === 1 ? '' : 's'} in this category`
      : `Fresh guides on AI, marketing and building for the web`;
  const body = `<header class="hero">
  <div class="hero-grid">
    <div class="hero-copy">
      <div class="eye">From My Journey</div>
      <h1>${heroH1}</h1>
      <p class="lead">${heroLead}</p>
      <div class="hero-search-label">Search the blog</div>
      ${searchForm}
      <div class="hero-stats" aria-label="Blog statistics">
        <div class="hero-stat"><b>${total}</b><span>published guides</span></div>
        <div class="hero-stat"><b>${catCount}</b><span>topics covered</span></div>
        <div class="hero-stat"><b>${avgRead ? `${avgRead} min` : '—'}</b><span>average read</span></div>
        <div class="hero-stat"><b>${topicCount}</b><span>key tags</span></div>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <span class="hero-chip c1">AI guides</span>
      <span class="hero-chip c2">SEO &amp; marketing</span>
      <span class="hero-chip c3">Vibe coding</span>
      <div class="hero-art-card">
        <small>Naina's notebook</small>
        <h3>Simple ideas for building online.</h3>
        <p>Clear steps, honest lessons and tools that actually help.</p>
        <div class="hero-art-lines"><i></i><i></i><i></i></div>
      </div>
    </div>
  </div>
</header>
<div class="filters-card">
  <div class="filter-links filters">${filterLinks}</div>
  <a class="agent-link" href="/admin" rel="nofollow">AI Blog Agent</a>
</div>
${searchNote}
${spotlightHtml}
<div class="section-head">
  <div><h2>${sectionTitle}</h2><p>${sectionSub}</p></div>
</div>
<div class="bgrid">${cards || emptyMsg}</div>
${pagination}`;

  const html = listShell({ title: docTitle, description: metaDesc, head, body });
  return { html, status: outOfRange ? 404 : status, noindex, robots };
}

async function rest(query) {
  const { url, key } = getSb(false);
  const r = await fetch(`${url}/rest/v1/blog_posts?${query}`, {
    headers: { apikey: key, Authorization: 'Bearer ' + key },
    signal: AbortSignal.timeout(12000)
  });
  const data = await r.json();
  if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (data && data.message ? data.message : JSON.stringify(data)));
  return Array.isArray(data) ? data.map(applyPendingSeoUpgrade) : data;
}

async function handler(req, res) {
  const query = req.query || {};
  if (query.slug) {
    try {
      const slug = String(query.slug || '').toLowerCase().replace(/\.html$/, '').replace(/\/+$/, '').trim();
      if (!slug) {
        res.status(400).setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(errorPage());
      }
      const rows = await rest(`select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`);
      if (!Array.isArray(rows) || !rows.length || !rows[0] || !isPublicPost(rows[0])) {
        res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        return res.send(notFoundPage());
      }
      const p = rows[0];
      let others = [];
      try { others = await rest(`select=*&published=eq.true&order=sort.asc,created_at.asc`); } catch (e) { console.error('blog related query error:', e && e.message); }
      const ordered = (Array.isArray(others) ? others : []).filter(isPublicPost).filter(x => x.slug === p.slug || !isHiddenPost(x)).sort(sortPosts);
      if (!ordered.some(x => x.slug === p.slug)) ordered.push(p);
      const hidden = isHiddenPost(p);
      res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
      if (hidden) res.setHeader('X-Robots-Tag', 'noindex, follow');
      return res.send(postPage(p, ordered));
    } catch (e) {
      console.error('blog single post error:', e && e.message);
      res.status(500).setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(errorPage());
    }
  }

  try {
    const rawRows = await rest(`select=*&published=eq.true&order=sort.asc,created_at.asc`);
    const result = listPage({ req, posts: Array.isArray(rawRows) ? rawRows : [] });
    res.status(result.status).setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', result.noindex ? 'no-store' : 's-maxage=60, stale-while-revalidate=300');
    if (result.noindex) res.setHeader('X-Robots-Tag', 'noindex, follow');
    return res.send(result.html);
  } catch (e) {
    console.error('blog list error:', e && e.message);
    res.status(500).setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(errorPage());
  }
}

module.exports = handler;
module.exports._internal = {
  baseMetaTitle, buildMetaTitleMap, deriveDescription, buildDescriptionMap, clampText, wordCount, readTimeFor,
  plainTextToHtml, sanitizeContentHtml, getFaqs, getReferences, parseTags, coverFor, fallbackCoverFor, schemaLanguage,
  coverAltFor, coverDimsFor, canonicalFor, isHiddenPost, isPublicPost, sortPosts, matchesSearch, resolveDates,
  listPage, postPage, blogHref
};
