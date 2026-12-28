/**
 * Shared, dependency-free helpers for the daily Blogger automation.
 * Everything here is deterministic and safe to unit test without network.
 */

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'before', 'but', 'by', 'can', 'do',
  'does', 'for', 'from', 'how', 'i', 'in', 'into', 'is', 'it', 'its', 'of', 'on',
  'or', 'our', 'should', 'so', 'that', 'the', 'their', 'this', 'to', 'what',
  'when', 'where', 'which', 'who', 'why', 'will', 'with', 'without', 'you',
  'your',
]);

const CATEGORY_FALLBACKS = {
  'SEO & Digital Marketing': {
    cover: '/assets/images/blog/seo.jpg',
    inline: '/assets/images/blog/digital-marketing.jpg',
    coverAlt: 'Illustration about search engine optimization and digital marketing',
    inlineAlt: 'Illustration about planning a digital marketing strategy',
  },
  'AI & AI Tools': {
    cover: '/assets/images/blog/chatgpt-ai.jpg',
    inline: '/assets/images/blog/prompt-engineering.jpg',
    coverAlt: 'Illustration about artificial intelligence tools and content creation',
    inlineAlt: 'Illustration about writing clear AI prompts',
  },
  'Web Development': {
    cover: '/assets/images/blog/no-code-website.jpg',
    inline: '/assets/images/blog/vibe-coding.jpg',
    coverAlt: 'Illustration about building and improving websites',
    inlineAlt: 'Illustration about planning a web development project',
  },
  'Personal Branding': {
    cover: '/assets/images/blog/blog-og.jpg',
    inline: '/assets/images/blog/naina-portrait-2026.webp',
    coverAlt: 'Illustration about building a personal brand online',
    inlineAlt: 'Portrait of Naina Jangra, website builder and digital creator',
  },
  'Social Media Marketing': {
    cover: '/assets/images/blog/digital-marketing.jpg',
    inline: '/assets/images/blog/kaithal-shop.jpg',
    coverAlt: 'Illustration about social media marketing and planning posts',
    inlineAlt: 'Illustration about helping local businesses grow online',
  },
  'Content Creation': {
    cover: '/assets/images/blog/blog-og.jpg',
    inline: '/assets/images/blog/digital-marketing.jpg',
    coverAlt: 'Illustration about creating useful content for readers',
    inlineAlt: 'Illustration about planning and organizing content ideas',
  },
  'Blogging & Online Growth': {
    cover: '/assets/images/blog/seo.jpg',
    inline: '/assets/images/blog/digital-marketing.jpg',
    coverAlt: 'Illustration about growing a blog with useful content',
    inlineAlt: 'Illustration about blog planning and online growth',
  },
};

const DEFAULT_LABELS = {
  'SEO & Digital Marketing': ['SEO', 'Digital Marketing', 'Search Engine Optimization'],
  'AI & AI Tools': ['AI', 'AI Tools', 'Productivity'],
  'Web Development': ['Web Development', 'Website Tips', 'Beginners'],
  'Personal Branding': ['Personal Branding', 'Portfolio', 'Career'],
  'Social Media Marketing': ['Social Media', 'Social Media Marketing', 'Content Planning'],
  'Content Creation': ['Content Creation', 'Content Writing', 'Creator Tips'],
  'Blogging & Online Growth': ['Blogging', 'Blog SEO', 'Online Growth'],
};

function normalizeText(value) {
  return String(value == null ? '' : value)
    .toLowerCase()
    .replace(/[\u2018\u2019\u201c\u201d]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stemWord(word) {
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

function titleTokens(value) {
  return normalizeText(value)
    .split(/\s+/)
    .filter(t => t && t.length > 1 && !STOPWORDS.has(t))
    .map(stemWord);
}

function tokenSet(value) {
  return new Set(titleTokens(value));
}

function jaccard(a, b) {
  const left = new Set(a);
  const right = new Set(b);
  if (!left.size || !right.size) return 0;
  let common = 0;
  for (const token of left) if (right.has(token)) common += 1;
  return common / (left.size + right.size - common);
}

function areTitlesSimilar(a, b, threshold = 0.6) {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const left = titleTokens(a);
  const right = titleTokens(b);
  if (!left.length || !right.length) return false;

  const score = jaccard(left, right);
  if (score >= threshold) return true;

  const setLeft = new Set(left);
  const setRight = new Set(right);
  let common = 0;
  for (const token of setLeft) if (setRight.has(token)) common += 1;
  const smaller = Math.min(setLeft.size, setRight.size);
  return smaller >= 3 && common >= 2 && common / smaller >= 0.85;
}

function containsKeyword(title, keyword) {
  const titleSet = new Set(titleTokens(title));
  const keywordTokens = titleTokens(keyword);
  if (!keywordTokens.length) return false;
  return keywordTokens.every(token => titleSet.has(token));
}

function slugify(value, maxLength = 80) {
  const slug = normalizeText(value).replace(/\s+/g, '-').slice(0, maxLength).replace(/^-+|-+$/g, '');
  return slug || 'blog-post';
}

function dateKeyIST(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Monday-based calendar week key in Asia/Kolkata. Used to enforce the
 * four-published-posts-per-week ceiling independently of the cron schedule.
 */
function weekKeyIST(date = new Date()) {
  const dayKey = dateKeyIST(date);
  const [year, month, day] = dayKey.split('-').map(Number);
  if (!year || !month || !day) return '';
  const utc = new Date(Date.UTC(year, month - 1, day));
  const daysSinceMonday = (utc.getUTCDay() + 6) % 7;
  utc.setUTCDate(utc.getUTCDate() - daysSinceMonday);
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
}

function isoNow() {
  return new Date().toISOString();
}

function singleLine(value, maxLength = 500) {
  return String(value == null ? '' : value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

const HEADLINE_MINOR = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into',
  'nor', 'of', 'on', 'onto', 'or', 'over', 'per', 'the', 'to', 'up', 'via',
  'with', 'yet',
]);

const HEADLINE_SPECIAL = {
  ai: 'AI', api: 'API', apis: 'APIs', seo: 'SEO', sem: 'SEM', smm: 'SMM',
  html: 'HTML', css: 'CSS', js: 'JS', json: 'JSON', xml: 'XML', rss: 'RSS',
  faq: 'FAQ', faqs: 'FAQs', cta: 'CTA', ctas: 'CTAs', ppc: 'PPC', ctr: 'CTR',
  roi: 'ROI', kpi: 'KPI', kpis: 'KPIs', cms: 'CMS', crm: 'CRM', ui: 'UI',
  ux: 'UX', gpt: 'GPT', llm: 'LLM', llms: 'LLMs', b2b: 'B2B', b2c: 'B2C',
  saas: 'SaaS', ga4: 'GA4', url: 'URL', urls: 'URLs', http: 'HTTP',
  https: 'HTTPS', i: 'I', javascript: 'JavaScript', typescript: 'TypeScript',
  wordpress: 'WordPress', openai: 'OpenAI', chatgpt: 'ChatGPT', youtube: 'YouTube',
  linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook',
  whatsapp: 'WhatsApp', google: 'Google', blogger: 'Blogger', canva: 'Canva',
  zapier: 'Zapier', notion: 'Notion', mailchimp: 'Mailchimp', semrush: 'Semrush',
  ahrefs: 'Ahrefs', perplexity: 'Perplexity', gemini: 'Gemini', claude: 'Claude',
  github: 'GitHub', elementor: 'Elementor', shopify: 'Shopify',
  woocommerce: 'WooCommerce', pixabay: 'Pixabay', cloudinary: 'Cloudinary',
  supabase: 'Supabase', vercel: 'Vercel',
};

function headlineWord(piece) {
  const lower = piece.toLowerCase();
  if (HEADLINE_SPECIAL[lower]) return HEADLINE_SPECIAL[lower];
  if (/[A-Z]/.test(piece.slice(1))) return piece;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function normalizeHeadline(value) {
  const text = singleLine(value || '', 130);
  if (!text) return '';
  const words = text.split(/\s+/);
  let forceNext = true;
  return words.map((word, index) => {
    const match = /^([("'“‘]*)(.*?)([)"'”’.,:;!?]*)$/.exec(word);
    if (!match) return word;
    const [, lead, core, trail] = match;
    if (!core) {
      forceNext = trail.includes(':');
      return word;
    }
    const isLast = index === words.length - 1;
    const hyphenated = /[-\/]/.test(core);
    const isMinor = !forceNext && !isLast && !hyphenated && HEADLINE_MINOR.has(core.toLowerCase());
    const processed = isMinor
      ? core.toLowerCase()
      : core.split(/([-\/])/).map(part => (part === '-' || part === '/' ? part : headlineWord(part))).join('');
    forceNext = trail.includes(':');
    return `${lead}${processed}${trail}`;
  }).join(' ');
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function htmlToText(html) {
  return decodeEntities(
    String(html || '')
      .replace(/<\s*br\s*\/?>/gi, ' ')
      .replace(/<\/(p|h[1-6]|li|blockquote|figcaption|div)>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ').trim();
}

function wordCount(html) {
  const text = htmlToText(html);
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/\s+/g, ' ').trim();
}

/**
 * Allow only a small, Blogger-safe subset of HTML. All attributes are dropped
 * from model output, dangerous blocks are removed and links are converted to
 * plain text so an unverified URL can never be published.
 */
function sanitizeArticleHtml(raw) {
  let html = String(raw || '');
  html = html.replace(/<\s*(script|style|iframe|object|embed|svg|form|input|button|textarea|select|link|meta|noscript|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  html = html.replace(/<\s*(script|style|iframe|object|embed|svg|form|input|button|textarea|select|link|meta|noscript|template)\b[^>]*\/?\s*>/gi, '');
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  const allowed = new Set([
    'h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i',
    'blockquote', 'br', 'hr', 'code', 'pre', 'table', 'thead', 'tbody',
    'tr', 'th', 'td', 'figure', 'figcaption',
  ]);

  html = html.replace(/<\s*(\/?)\s*([a-z0-9]+)([^>]*)>/gi, (_match, slash, tagRaw) => {
    const tag = String(tagRaw || '').toLowerCase();
    if (!allowed.has(tag)) return '';
    if (slash) return `</${tag}>`;
    if (tag === 'br' || tag === 'hr') return `<${tag}>`;
    return `<${tag}>`;
  });

  // Blogger-friendly spacing: no empty paragraphs, no huge blank runs.
  html = html.replace(/<p>\s*(?:&nbsp;)?\s*<\/p>/gi, '');
  html = html.replace(/\n{3,}/g, '\n\n').trim();
  return html;
}

function parseJsonObject(raw) {
  let text = String(raw || '').trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(text);
  } catch (_) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(text.slice(start, end + 1));
    }
    throw new Error('AI response was not valid JSON');
  }
}

function normalizeLabels(rawLabels, category, max = 5) {
  const result = [];
  const seen = new Set();
  const push = value => {
    const label = singleLine(value, 40).replace(/^#/, '').trim();
    if (!label) return;
    const key = label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(label);
  };

  if (category) push(category);
  let labels = rawLabels;
  if (typeof labels === 'string') labels = labels.split(',');
  if (Array.isArray(labels)) {
    for (const label of labels) {
      if (result.length >= max) break;
      push(label);
    }
  }
  for (const fallback of (DEFAULT_LABELS[category] || ['Blogging', 'Online Growth'])) {
    if (result.length >= 3 || result.length >= max) break;
    push(fallback);
  }
  return result.slice(0, max);
}

function unverifiedClaimPatterns() {
  return [
    /\b\d+(?:\.\d+)?\s?%/,
    /\b(?:according to (?:a |the )?(?:study|survey|report)|studies show|research shows|a study found|a survey found|statistics show)\b/i,
    /\b(?:USD|INR|Rs\.?)\s?\d/,
    /\b\d{1,3}(?:,\d{2,3})+\+?\s+(?:users|people|businesses|blogs|websites|customers)\b/i,
  ];
}

/**
 * Replace unsupported numeric claims with non-numeric wording before quality
 * checks. This keeps the published article free of fabricated metrics while
 * preserving the sentence's general meaning.
 */
function softenUnverifiedClaims(html) {
  return String(html || '')
    .replace(/\b100(?:\.0+)?\s?%\s+of\b/gi, 'all of')
    .replace(/\b100(?:\.0+)?\s?%/gi, 'fully')
    .replace(/\b\d+(?:\.\d+)?\s?%\s+of\b/gi, 'many')
    .replace(/\b\d+(?:\.\d+)?\s?%/gi, 'many')
    .replace(/\b(?:USD|INR|Rs\.?)\s?\d[\d,.]*(?:\s?(?:lakh|crore|k|million|billion))?/gi, 'a modest amount')
    .replace(/\b\d{1,3}(?:,\d{2,3})+\+?\s+(users|people|businesses|blogs|websites|customers)\b/gi, 'many $1')
    .replace(/\b(?:according to (?:a |the )?(?:study|survey|report)|studies show|research shows|a study found|a survey found|statistics show)\b[,:]?\s*/gi, '');
}

function trimMetaText(value) {
  let text = singleLine(value, 400);
  if (text.length <= 165) return text;
  const window = text.slice(0, 165);
  const sentenceMatch = window.match(/^([\s\S]{110,164}[.!?])(?:\s|$)/);
  if (sentenceMatch) return sentenceMatch[1].trim();
  let cut = text.slice(0, 160);
  const breakAt = cut.lastIndexOf(' ');
  if (breakAt >= 110) cut = cut.slice(0, breakAt);
  cut = cut.replace(/[\s,;:.\-]+$/, '');
  if (!/[.!?]$/.test(cut)) {
    if (cut.length <= 163) cut += '.';
    else cut = cut.slice(0, 162).replace(/[\s,;:.\-]+$/, '') + '.';
  }
  return cut;
}

function normalizeMetaDescription(raw, fallback, keyword) {
  const source = singleLine(raw || '', 400);
  if (source.length >= 110 && source.length <= 165) return source;
  let candidate = trimMetaText(source);
  if (candidate.length >= 110) return candidate;
  const extra = singleLine(fallback || '', 400);
  const joined = `${candidate}${candidate && extra ? ' ' : ''}${extra}`.trim();
  if (joined.length >= 110) {
    candidate = trimMetaText(joined);
    if (candidate.length >= 110) return candidate;
  }
  const kw = singleLine(keyword || '', 80);
  const template = `Learn practical steps for ${kw || 'this topic'}, with clear examples, simple checklists and helpful tips for beginners and growing creators.`;
  return trimMetaText(`${candidate}${candidate ? ' ' : ''}${template}`.trim());
}

function firstMatch(text, regexes) {
  for (const re of regexes) {
    const m = re.exec(text);
    if (m) return m[0];
  }
  return '';
}

function validateArticle(input, topic) {
  const errors = [];
  const warnings = [];
  const raw = input && typeof input === 'object' ? input : {};

  const title = normalizeHeadline(raw.title);
  if (title.length < 20 || title.length > 115) {
    errors.push('title should be 20-115 characters');
  }

  const category = String(topic && topic.category || '').trim();
  const focusKeyword = singleLine(topic && topic.keyword || raw.focus_keyword, 80).toLowerCase();
  if (!focusKeyword) errors.push('focus keyword is missing');
  if (focusKeyword && title && !containsKeyword(title, focusKeyword)) {
    errors.push(`title must naturally include the focus keyword "${focusKeyword}"`);
  }

  let metaTitle = singleLine(normalizeHeadline(raw.meta_title || title), 80);
  if (!metaTitle) metaTitle = title.slice(0, 60);
  if (metaTitle.length > 65) errors.push('meta_title must be 65 characters or fewer');

  const metaDescription = normalizeMetaDescription(
    raw.meta_description || raw.description || '',
    raw.excerpt || raw.meta_title || title,
    focusKeyword
  );
  if (metaDescription.length < 110 || metaDescription.length > 165) {
    errors.push(`meta_description must be 110-165 characters (got ${metaDescription.length})`);
  }

  const excerpt = singleLine(raw.excerpt || metaDescription, 220) || metaDescription;
  const rawHtml = raw.content_html || raw.htmlContent || raw.content || '';
  const html = softenUnverifiedClaims(sanitizeArticleHtml(rawHtml));
  const cleanText = htmlToText(html);
  const words = wordCount(html);

  if (words < 900) errors.push(`article must be at least 900 words (got ${words})`);
  if (words > 2600) errors.push(`article is too long (max 2600 words, got ${words})`);

  const h2s = Array.from(html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)).map(m => htmlToText(m[1]));
  const h3s = Array.from(html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/gi)).map(m => htmlToText(m[1]));
  if (h2s.length < 5) errors.push(`article needs at least 5 H2 sections (got ${h2s.length})`);
  if (h3s.length < 2) errors.push(`article needs at least 2 H3 subsections (got ${h3s.length})`);

  const firstH2 = html.search(/<h2\b/i);
  const introText = htmlToText(firstH2 >= 0 ? html.slice(0, firstH2) : html);
  const introWords = introText ? introText.split(/\s+/).filter(Boolean).length : 0;
  if (introWords < 40) errors.push('article needs a useful introduction before the first H2');

  const keywordTokens = titleTokens(focusKeyword);
  if (keywordTokens.length && words) {
    const firstHundred = cleanText.split(/\s+/).slice(0, 140).join(' ');
    const inIntro = containsKeyword(firstHundred, focusKeyword);
    if (!inIntro) warnings.push('focus keyword not found in the opening section');
    const inHeading = h2s.some(h => containsKeyword(h, focusKeyword));
    if (!inHeading) warnings.push('focus keyword not found in any H2');
  }

  const claim = firstMatch(cleanText, unverifiedClaimPatterns());
  if (claim) errors.push(`unverified statistic or claim removed: "${claim}"`);

  const labels = normalizeLabels(raw.labels || raw.label, category, 5);
  if (labels.length < 3) errors.push('at least 3 Blogger labels are required');

  const coverAlt = singleLine(raw.cover_alt || `Illustration for ${title}`, 180)
    || `Illustration for ${title}`;
  const inlineAlt = singleLine(raw.inline_alt || `Supporting illustration about ${focusKeyword}`, 180)
    || `Supporting illustration about ${focusKeyword}`;
  const fallbackCoverQuery = String(topic && topic.keyword || title).slice(0, 80);
  const fallbackInlineQuery = category ? `${category} workspace` : 'content planning workspace';
  const coverImageQuery = singleLine(raw.cover_image_query || raw.imageKeyword || fallbackCoverQuery, 80) || fallbackCoverQuery;
  const inlineImageQuery = singleLine(raw.inline_image_query || fallbackInlineQuery, 80) || fallbackInlineQuery;

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    article: {
      title,
      slug: slugify(title, 80),
      meta_title: metaTitle,
      meta_description: metaDescription,
      excerpt,
      focus_keyword: focusKeyword,
      category,
      labels,
      content_html: html,
      cover_image_query: coverImageQuery,
      inline_image_query: inlineImageQuery,
      cover_alt: coverAlt,
      inline_alt: inlineAlt,
      word_count: words,
      h2_count: h2s.length,
      h3_count: h3s.length,
    },
  };
}

/**
 * Pick up to `max` relevant existing Blogger posts for natural internal links.
 * Links come only from the Blogger API response, must be http(s), and must
 * share at least two meaningful tokens with the new article's title, focus
 * keyword or labels. If nothing relevant exists, no links are added.
 */
function selectRelatedPosts(article, livePosts, max = 2) {
  const safeMax = Math.max(0, Math.min(3, Number(max) || 0));
  if (!safeMax) return [];
  const articleTitle = String(article && article.title || '');
  const labels = Array.isArray(article && article.labels) ? article.labels : [];
  const sourceTokens = new Set([
    ...titleTokens(articleTitle),
    ...titleTokens(article && article.focus_keyword),
    ...labels.flatMap(label => titleTokens(label)),
  ]);
  if (!sourceTokens.size) return [];

  const candidates = [];
  for (const post of (Array.isArray(livePosts) ? livePosts : [])) {
    if (!post || !post.title || !post.url) continue;
    let parsed;
    try {
      parsed = new URL(post.url);
    } catch (_) {
      continue;
    }
    if (!/^https?:$/.test(parsed.protocol)) continue;
    if (articleTitle && areTitlesSimilar(post.title, articleTitle, 0.7)) continue;
    const postTokens = new Set([
      ...titleTokens(post.title),
      ...(Array.isArray(post.labels) ? post.labels : []).flatMap(label => titleTokens(label)),
    ]);
    const matched = Array.from(sourceTokens).filter(token => postTokens.has(token));
    if (matched.length < 2) continue;
    candidates.push({
      id: post.id || '',
      title: singleLine(post.title, 160),
      url: parsed.href,
      score: matched.length,
      matched,
    });
  }

  candidates.sort((a, b) => (b.score - a.score) || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
  return candidates.slice(0, safeMax).map(item => ({
    id: item.id,
    title: item.title,
    url: item.url,
  }));
}

function buildRelatedLinksHtml(relatedLinks) {
  const items = (Array.isArray(relatedLinks) ? relatedLinks : [])
    .filter(item => item && item.title && item.url)
    .slice(0, 3)
    .map(item => `<li><a href="${escapeAttr(item.url)}">${escapeHtml(item.title)}</a></li>`);
  if (!items.length) return '';
  return `<h2>Related reading on this blog</h2>\n<ul>\n${items.join('\n')}\n</ul>`;
}

function buildFinalHtml(article, coverImage, inlineImage, relatedLinks = []) {
  const coverAlt = escapeAttr((coverImage && coverImage.alt) || article.cover_alt || article.title);
  const coverUrl = escapeAttr(coverImage && coverImage.url || '');
  const coverWidth = Number(coverImage && coverImage.width) || 1200;
  const coverHeight = Number(coverImage && coverImage.height) || 675;

  let cover = '';
  if (coverUrl) {
    cover = `<figure style="margin:0 0 24px;">` +
      `<img src="${coverUrl}" alt="${coverAlt}" width="${coverWidth}" height="${coverHeight}" ` +
      `style="width:100%;height:auto;display:block;border-radius:12px;" ` +
      `fetchpriority="high" decoding="async" />` +
      `</figure>\n`;
  }

  let inline = '';
  const inlineUrl = escapeAttr(inlineImage && inlineImage.url || '');
  if (inlineUrl) {
    const inlineAlt = escapeAttr((inlineImage && inlineImage.alt) || article.inline_alt || article.title);
    const inlineWidth = Number(inlineImage && inlineImage.width) || 1200;
    const inlineHeight = Number(inlineImage && inlineImage.height) || 675;
    inline = `<figure style="margin:24px 0;">` +
      `<img src="${inlineUrl}" alt="${inlineAlt}" width="${inlineWidth}" height="${inlineHeight}" ` +
      `loading="lazy" decoding="async" style="width:100%;height:auto;display:block;border-radius:12px;" />` +
      (inlineImage && inlineImage.caption ? `<figcaption>${escapeHtml(inlineImage.caption)}</figcaption>` : '') +
      `</figure>\n`;
  }

  let body = String(article.content_html || '');
  if (inline) {
    // Place the supporting image before the second H2; if a short article has
    // fewer sections, place it after the first section or at the end.
    const h2Matches = Array.from(body.matchAll(/<h2\b/gi));
    if (h2Matches.length >= 2) {
      const index = h2Matches[1].index;
      body = body.slice(0, index) + inline + body.slice(index);
    } else if (h2Matches.length === 1) {
      const nextP = body.indexOf('</p>', h2Matches[0].index);
      if (nextP >= 0) {
        const index = nextP + 4;
        body = body.slice(0, index) + '\n' + inline + body.slice(index);
      } else {
        body += '\n' + inline;
      }
    } else {
      body += '\n' + inline;
    }
  }

  const related = buildRelatedLinksHtml(relatedLinks);
  if (related) {
    // Keep the conclusion/CTA as the final section by placing related reading
    // just before the last H2.
    const h2Matches = Array.from(body.matchAll(/<h2\b/gi));
    if (h2Matches.length >= 2) {
      const index = h2Matches[h2Matches.length - 1].index;
      body = body.slice(0, index) + related + '\n' + body.slice(index);
    } else {
      body += '\n' + related;
    }
  }

  return cover + body.trim();
}

function redactSecrets(value) {
  let text = String(value == null ? '' : value);
  text = text.replace(/([?&](?:api_key|key|token|access_token|secret)=)[^&\s]+/gi, '$1[redacted]');
  text = text.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]');
  for (const [name, secret] of Object.entries(process.env)) {
    if (!secret || secret.length < 8) continue;
    const upper = name.toUpperCase();
    const isSecret = /(KEY|SECRET|TOKEN|PASSWORD|CLOUDINARY_URL)/.test(upper);
    if (isSecret) text = text.split(secret).join('[redacted]');
  }
  return text;
}

function describeError(error) {
  const message = redactSecrets(error && error.message ? error.message : String(error || 'Unknown error'));
  const name = error && error.name ? error.name : 'Error';
  const kind = error && error.kind ? error.kind : undefined;
  return { name, message, ...(kind ? { kind } : {}) };
}

module.exports = {
  CATEGORY_FALLBACKS,
  DEFAULT_LABELS,
  normalizeText,
  titleTokens,
  tokenSet,
  jaccard,
  areTitlesSimilar,
  containsKeyword,
  slugify,
  dateKeyIST,
  weekKeyIST,
  isoNow,
  singleLine,
  htmlToText,
  wordCount,
  escapeHtml,
  escapeAttr,
  sanitizeArticleHtml,
  normalizeHeadline,
  parseJsonObject,
  normalizeLabels,
  unverifiedClaimPatterns,
  softenUnverifiedClaims,
  normalizeMetaDescription,
  firstMatch,
  validateArticle,
  selectRelatedPosts,
  buildRelatedLinksHtml,
  buildFinalHtml,
  redactSecrets,
  describeError,
};
