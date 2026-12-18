const CATEGORIES = ["AI", "Digital Marketing", "Vibe Coding", "About Me", "Small Business"];
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const MAX_TOKENS = 6000;
const MODEL_TIMEOUT_MS = 45000;

const GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models";
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_PREFERRED_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile",
  "moonshotai/kimi-k2-instruct",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "qwen/qwen3-32b",
  "llama-3.1-8b-instant"
];
const SAFE_INTERNAL_PATHS = ["/", "/services", "/projects", "/contact", "/about", "/blog", "/privacy"];

let groqModelsCache = null;
const rateBuckets = new Map();

function send(res, status, body, extraHeaders) {
  if (extraHeaders) {
    Object.entries(extraHeaders).forEach(([k, v]) => res.setHeader(k, v));
  }
  return res.status(status).json(body);
}

function getSupabaseEnv() {
  const url = String(process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || "";
  return { url, key };
}

async function fetchWithTimeout(url, options, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || MODEL_TIMEOUT_MS);
  try {
    return await fetch(url, { ...(options || {}), signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(value) {
  let s = String(value == null ? "" : value);
  s = s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ");
  s = s.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
  s = s.replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, " ");
  s = s.replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, " ");
  s = s.replace(/<embed\b[^>]*>/gi, " ");
  s = s.replace(/<!--[\s\S]*?-->/g, " ");
  s = s.replace(/<[^>]*>/g, " ");
  s = s.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'");
  // Decoded entities can reveal tags (for example &lt;script&gt;). Remove tags once more.
  s = s.replace(/<[^>]*>/g, " ");
  return s.replace(/\u0000/g, "").replace(/\r\n?/g, "\n").trim();
}

function normalizeContent(value) {
  let raw = String(value == null ? "" : value);
  // Accept HTML block tags from older prompts, but store readable plain text with Markdown-style headings.
  raw = raw
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*(h[1-6])\b[^>]*>/gi, (m, tag) => "\n" + "#".repeat(Math.min(3, Number(tag[1]) || 2)) + " ")
    .replace(/<\/(?:p|h[1-6]|li|div|section|article)>/gi, "\n");
  return stripHtml(raw)
    .split("\n")
    .map(line => {
      let t = line.trim().replace(/\*\*(.*?)\*\*/g, "$1").replace(/\s+$/g, "");
      const hm = t.match(/^(#{1,6})\s+(.+?)\s*#*$/);
      if (hm) {
        const level = hm[1].length <= 2 ? 2 : 3;
        t = "#".repeat(level) + " " + hm[2].replace(/^#+\s*/, "").trim();
      } else {
        t = t.replace(/^\s*#{1,6}\s*/, "");
      }
      return t;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 30000);
}

function clamp(value, n) {
  return String(value == null ? "" : value).trim().slice(0, n);
}

// Trim at a word boundary without adding characters (safe for <title> limits).
function smartClamp(value, n) {
  const s = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  let cut = s.slice(0, n);
  const sp = cut.lastIndexOf(" ");
  if (sp > Math.floor(n * 0.55)) cut = cut.slice(0, sp);
  return cut.replace(/[\s,;:.\-–—]+$/g, "");
}

function slugify(value) {
  return String(value == null ? "" : value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function wordCount(value) {
  const plain = String(value || "")
    .replace(/^\s*#{1,6}\s+/gm, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, " ");
  return plain.split(/\s+/).filter(Boolean).length;
}

function normalizeKeywords(value) {
  let list = [];
  if (Array.isArray(value)) list = value;
  else list = String(value || "").split(",");
  const seen = new Set();
  return list
    .map(x => clamp(String(x || "").replace(/[#*`]/g, ""), 40))
    .filter(Boolean)
    .filter(x => {
      const k = x.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 8);
}

function normalizeFaqs(value) {
  let list = value;
  if (typeof list === "string") {
    try { list = JSON.parse(list); } catch (e) { list = []; }
  }
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.map(item => {
    if (!item || typeof item !== "object") return null;
    const question = smartClamp(stripHtml(item.question || item.q || ""), 200);
    const answer = smartClamp(stripHtml(item.answer || item.a || ""), 800);
    if (!question || !answer) return null;
    const key = question.toLowerCase();
    if (seen.has(key)) return null;
    seen.add(key);
    return { question, answer };
  }).filter(Boolean).slice(0, 6);
}

function buildCoverAlt(title, rawAlt, imageTags) {
  const given = smartClamp(stripHtml(rawAlt || ""), 140);
  if (given && !/^(featured image|cover image|image|photo)$/i.test(given)) return given;
  const tags = normalizeKeywords(imageTags || []).slice(0, 3).join(", ");
  const base = tags
    ? `Editorial illustration about ${tags} for the guide “${title}”`
    : `${title} — featured cover image`;
  return smartClamp(base, 140);
}

const COVER_MAP = [
  [/about naina|naina jangra|portrait|about me/i, "/assets/images/blog/naina-portrait.webp"],
  [/kaithal|local shop|small business|\bshop\b|business/i, "/assets/images/blog/kaithal-shop.jpg"],
  [/prompt/i, "/assets/images/blog/prompt-engineering.jpg"],
  [/chatbot|chat bot|\bbot\b/i, "/assets/images/blog/chatbot-code.jpg"],
  [/youtube|algorithm|video app/i, "/assets/images/blog/youtube-algorithm.jpg"],
  [/chatgpt|chat gpt|artificial intelligence|\bai\b/i, "/assets/images/blog/chatgpt-ai.jpg"],
  [/\bseo\b|search engine/i, "/assets/images/blog/seo.jpg"],
  [/without coding|no-code|no code/i, "/assets/images/blog/no-code-website.jpg"],
  [/vibe coding|school website/i, "/assets/images/blog/vibe-coding.jpg"],
  [/marketing|social media|analytics|digital/i, "/assets/images/blog/digital-marketing.jpg"],
  [/website|web development|laptop|code/i, "/assets/images/blog/no-code-website.jpg"]
];
const CATEGORY_COVER = {
  "AI": "/assets/images/blog/chatgpt-ai.jpg",
  "Digital Marketing": "/assets/images/blog/digital-marketing.jpg",
  "Vibe Coding": "/assets/images/blog/vibe-coding.jpg",
  "About Me": "/assets/images/blog/naina-portrait.webp",
  "Small Business": "/assets/images/blog/kaithal-shop.jpg"
};

function suggestCover(title, category) {
  const row = COVER_MAP.find(([re]) => re.test(String(title || "")));
  if (row) return row[1];
  return CATEGORY_COVER[category] || "/assets/images/blog/blog-og.jpg";
}

function coverDimensions(url) {
  if (/naina-portrait\.webp(?:$|\?)/i.test(String(url || ""))) return { width: 600, height: 600 };
  if (/^\/assets\/images\/blog\/.+\.(?:jpe?g|png|webp)$/i.test(String(url || ""))) return { width: 1200, height: 630 };
  return null;
}

function buildMetaTitle(title, rawMetaTitle) {
  const given = smartClamp(stripHtml(rawMetaTitle), 60);
  if (given) return given;
  const t = smartClamp(stripHtml(title), 60);
  const suffix = " | Naina Jangra";
  return (t.length + suffix.length <= 60) ? t + suffix : smartClamp(t, 60);
}

const MIN_WORDS = 280;

function normalizeArticle(raw, categoryHint) {
  if (!raw || typeof raw !== "object") throw new Error("AI ne valid article JSON nahi diya.");
  const title = smartClamp(stripHtml(raw.title), 120);
  const content = normalizeContent(raw.content);
  if (!title) throw new Error("AI ne title nahi diya. Dobara try karo.");
  if (!content) throw new Error("AI ne content nahi diya. Dobara try karo.");
  const words = wordCount(content);
  if (words < MIN_WORDS) throw new Error("AI ne bahut chhota article diya (" + words + " words). Kam se kam " + MIN_WORDS + " words chahiye; dobara try karo.");
  const rawCategory = String(raw.category || "").toLowerCase();
  const category = CATEGORIES.find(c => c.toLowerCase() === rawCategory) ||
    (CATEGORIES.includes(categoryHint) ? categoryHint : CATEGORIES[0]);
  const excerpt = smartClamp(stripHtml(raw.excerpt) || stripHtml(content).slice(0, 155), 160);
  const meta = smartClamp(stripHtml(raw.meta_description) || excerpt, 160);
  const keywords = normalizeKeywords(raw.keywords != null ? raw.keywords : raw.tags);
  const readTime = Math.max(1, Math.min(60, Math.ceil(words / 200)));
  const coverUrl = suggestCover(title, category);
  const dims = coverDimensions(coverUrl);
  const coverAlt = buildCoverAlt(title, raw.cover_alt);
  const faqs = normalizeFaqs(raw.faqs != null ? raw.faqs : raw.faq);
  return {
    title,
    slug: slugify(raw.slug || title),
    category,
    excerpt,
    meta_title: buildMetaTitle(title, raw.meta_title),
    meta_description: meta,
    keywords,
    read_time: readTime,
    content,
    cover_url: coverUrl,
    cover_image_url: coverUrl,
    cover_alt: coverAlt,
    cover_image_alt: coverAlt,
    cover_image_width: dims ? dims.width : null,
    cover_image_height: dims ? dims.height : null,
    word_count: words,
    faqs
  };
}

const TITLE_STOPWORDS = new Set(["a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "how", "in", "is", "it", "of", "on", "or", "that", "the", "this", "to", "what", "when", "where", "which", "who", "why", "with", "your", "you"]);

function normalizeKey(value) {
  return String(value == null ? "" : value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function titleTokens(value) {
  return new Set(normalizeKey(value).split(/\s+/).filter(t => t && !TITLE_STOPWORDS.has(t)));
}

function titleSimilarity(a, b) {
  const ka = normalizeKey(a), kb = normalizeKey(b);
  if (!ka || !kb) return 0;
  if (ka === kb) return 1;
  const ta = titleTokens(a), tb = titleTokens(b);
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  return union ? inter / union : 0;
}

function findDuplicateArticle(article, existingRows, options) {
  const opts = options || {};
  const rows = Array.isArray(existingRows) ? existingRows : [];
  const slug = slugify(article && article.slug);
  const titleKey = normalizeKey(article && article.title);
  const metaKey = normalizeKey(article && article.meta_title);
  const excerptKey = normalizeKey(article && article.excerpt);
  const ignoreSlug = slugify(opts.ignoreSlug || "");
  for (const row of rows) {
    const r = typeof row === "string" ? { title: row } : (row || {});
    const rowSlug = slugify(r.slug);
    if (ignoreSlug && rowSlug === ignoreSlug) continue;
    if (slug && rowSlug && slug === rowSlug) return { type: "slug", value: r.slug, title: r.title || "" };
    if (!titleKey) continue;
    if (normalizeKey(r.title) && normalizeKey(r.title) === titleKey) return { type: "title", value: r.title, title: r.title };
    if (normalizeKey(r.meta_title) && normalizeKey(r.meta_title) === metaKey) return { type: "meta_title", value: r.meta_title, title: r.title || "" };
    if (metaKey && normalizeKey(r.title) === metaKey) return { type: "meta_title", value: r.title, title: r.title };
    if (r.title && titleSimilarity(r.title, article.title) >= 0.85) return { type: "similar_title", value: r.title, title: r.title };
    if (excerptKey.length > 25 && r.excerpt && (normalizeKey(r.excerpt) === excerptKey || titleSimilarity(r.excerpt, article.excerpt) >= 0.9)) return { type: "excerpt", value: r.excerpt, title: r.title || "" };
    if (r.content && article && article.content) {
      const aContent = normalizeKey(article.content);
      const rContent = normalizeKey(r.content);
      if (aContent.length > 240 && rContent.length > 240) {
        if (aContent === rContent) return { type: "content", value: r.title || "", title: r.title || "" };
        if (titleSimilarity(aContent.slice(0, 1600), rContent.slice(0, 1600)) >= 0.94) {
          return { type: "content", value: r.title || "", title: r.title || "" };
        }
      }
    }
  }
  return null;
}

function existingRowsFromBody(body, fetched) {
  const rows = [];
  if (Array.isArray(fetched)) for (const r of fetched) if (r && typeof r === "object") rows.push(r);
  for (const t of (Array.isArray(body.existingTitles) ? body.existingTitles : [])) {
    const title = clamp(t, 200);
    if (title) rows.push({ title });
  }
  for (const s of (Array.isArray(body.existingSlugs) ? body.existingSlugs : [])) {
    const slug = slugify(s);
    if (slug) rows.push({ slug });
  }
  for (const m of (Array.isArray(body.existingMetaTitles) ? body.existingMetaTitles : [])) {
    const metaTitle = clamp(m, 80);
    if (metaTitle) rows.push({ meta_title: metaTitle });
  }
  return rows;
}

async function fetchExistingRows(token) {
  const { url, key } = getSupabaseEnv();
  if (!url || !key || !token) return [];
  try {
    const r = await fetchWithTimeout(url + "/rest/v1/blog_posts?select=slug,title,meta_title,excerpt,content&limit=500", {
      headers: { apikey: key, Authorization: "Bearer " + token }
    }, 8000);
    if (!r.ok) return [];
    const data = await r.json().catch(() => []);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

function parseJson(text) {
  let s = String(text || "").trim();
  s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  return JSON.parse(s);
}

function looksGroqModel(model) {
  const m = String(model || "").trim();
  if (!m) return false;
  if (/^groq[/:]/i.test(m)) return true;
  if (/^claude|^anthropic|^gemini/i.test(m)) return false;
  return /(gpt-oss|llama|qwen|kimi|moonshot|mixtral|gemma|groq)/i.test(m);
}

function resolveGroqEnvModel() {
  const fromEnv = String(process.env.GROQ_MODEL || "").trim();
  const fromAi = String(process.env.AI_MODEL || "").trim();
  const pick = fromEnv || (looksGroqModel(fromAi) ? fromAi : "");
  return pick.replace(/^groq[/:]/i, "");
}

function hasAnyProvider() {
  return !!(process.env.GROQ_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY);
}

function pickProvider(model) {
  const m = String(model || "").trim();
  const hasAnthropic = !!process.env.ANTHROPIC_API_KEY;
  const hasGemini = !!process.env.GEMINI_API_KEY;
  const hasGroq = !!process.env.GROQ_API_KEY;
  if (!hasAnthropic && !hasGemini && !hasGroq) {
    throw new Error("AI API key configured nahi hai (GROQ_API_KEY, ANTHROPIC_API_KEY ya GEMINI_API_KEY).");
  }
  if (/^gemini/i.test(m)) {
    if (!hasGemini) throw new Error("AI_MODEL Gemini ka hai, par GEMINI_API_KEY configured nahi hai.");
    return "gemini";
  }
  if (/^claude|anthropic/i.test(m)) {
    if (!hasAnthropic) throw new Error("AI_MODEL Claude ka hai, par ANTHROPIC_API_KEY configured nahi hai.");
    return "anthropic";
  }
  if (looksGroqModel(m)) {
    if (!hasGroq) throw new Error("AI_MODEL Groq ka hai, par GROQ_API_KEY configured nahi hai.");
    return "groq";
  }
  if (m) {
    if (hasAnthropic) return "anthropic";
    if (hasGemini) return "gemini";
    if (hasGroq) return "groq";
  }
  if (hasGroq) return "groq";
  if (hasAnthropic) return "anthropic";
  if (hasGemini) return "gemini";
  throw new Error("AI provider configured nahi hai.");
}

async function discoverGroqModels(key, timeoutMs) {
  if (Array.isArray(groqModelsCache)) return groqModelsCache;
  const r = await fetchWithTimeout(GROQ_MODELS_URL, {
    headers: { Authorization: "Bearer " + key }
  }, timeoutMs || 6500);
  if (!r.ok) throw new Error("Groq models HTTP " + r.status);
  const data = await r.json().catch(() => null);
  const ids = (data && Array.isArray(data.data) ? data.data : [])
    .map(x => x && x.id)
    .filter(Boolean);
  if (ids.length) groqModelsCache = ids;
  return ids;
}

function chooseGroqModels(envModel, available) {
  const out = [];
  const add = model => {
    const m = String(model || "").trim();
    if (m && !out.includes(m)) out.push(m);
  };
  if (envModel) add(envModel);
  const list = Array.isArray(available) ? available : [];
  if (list.length) {
    for (const preferred of GROQ_PREFERRED_MODELS) {
      if (list.includes(preferred)) add(preferred);
    }
    for (const id of list) {
      if (!/(whisper|tts|guard|embed|moderation|playai|allam|vision|audio|realtime|transcrib|speech)/i.test(id)) add(id);
    }
  } else {
    for (const preferred of GROQ_PREFERRED_MODELS) add(preferred);
  }
  return out.slice(0, 6);
}

async function groqModelPlan(timeoutMs) {
  const key = String(process.env.GROQ_API_KEY || "").trim();
  if (!key) throw new Error("GROQ_API_KEY configured nahi hai.");
  let available = [];
  let warning = "";
  try {
    available = await discoverGroqModels(key, timeoutMs || 6500);
  } catch (e) {
    warning = e && e.message ? e.message : "model discovery failed";
  }
  const models = chooseGroqModels(resolveGroqEnvModel(), available);
  if (!models.length) throw new Error("No Groq chat model is available" + (warning ? ": " + warning : ""));
  return { models, available, warning, selected: models[0] };
}

async function callGroqText(system, user, cap, temp) {
  const key = String(process.env.GROQ_API_KEY || "").trim();
  if (!key) throw new Error("GROQ_API_KEY configured nahi hai.");
  const plan = await groqModelPlan(6500);
  let lastModelError = "";
  for (const model of plan.models) {
    let r;
    try {
      r = await fetchWithTimeout(GROQ_CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user }
          ],
          max_tokens: cap,
          temperature: temp,
          response_format: { type: "json_object" }
        })
      }, MODEL_TIMEOUT_MS);
    } catch (e) {
      if (e && e.name === "AbortError") {
        const err = new Error("AI provider ne time liya zyada. Dobara try karo.");
        err.status = 504;
        throw err;
      }
      const err = new Error("AI provider se connection nahi hua.");
      err.status = 502;
      throw err;
    }
    if (!r.ok) {
      let detail = "";
      try { detail = String(await r.text()).replace(/\s+/g, " ").slice(0, 260); } catch (e) { detail = ""; }
      const modelUnavailable = r.status === 404 || /model_not_found|does not exist|do not have access|decommissioned/i.test(detail);
      if (modelUnavailable) {
        lastModelError = model + " unavailable (HTTP " + r.status + ")";
        continue;
      }
      const err = new Error("AI provider error (" + r.status + ")" + (/api key|unauthorized/i.test(detail) ? " — Groq API key check karo." : "."));
      err.status = r.status === 429 ? 429 : 502;
      throw err;
    }
    const data = await r.json().catch(() => null);
    const text = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : "";
    if (!text || !String(text).trim()) {
      const err = new Error("AI ka jawab khali tha. Dobara try karo.");
      err.status = 502;
      throw err;
    }
    return String(text);
  }
  const err = new Error("Groq model unavailable" + (lastModelError ? ": " + lastModelError : "."));
  err.status = 502;
  throw err;
}

async function callModel(system, user, maxTokens, temperature) {
  const model = String(process.env.AI_MODEL || "").trim();
  const provider = pickProvider(model);
  const cap = Math.max(256, Math.min(MAX_TOKENS, Number(maxTokens) || MAX_TOKENS));
  const temp = typeof temperature === "number" ? temperature : 0.7;

  if (provider === "groq") {
    return callGroqText(system, user, cap, temp);
  }
  if (!model) throw new Error("AI_MODEL Vercel environment variable mein set karo.");

  let r;
  try {
    if (provider === "anthropic") {
      r = await fetchWithTimeout("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model,
          max_tokens: cap,
          temperature: temp,
          system,
          messages: [{ role: "user", content: user }]
        })
      }, MODEL_TIMEOUT_MS);
    } else {
      r = await fetchWithTimeout(
        "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(process.env.GEMINI_API_KEY),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: user }] }],
            generationConfig: {
              temperature: temp,
              maxOutputTokens: cap,
              responseMimeType: "application/json"
            }
          })
        },
        MODEL_TIMEOUT_MS
      );
    }
  } catch (e) {
    if (e && e.name === "AbortError") {
      const err = new Error("AI provider ne time liya zyada. Dobara try karo.");
      err.status = 504;
      throw err;
    }
    const err = new Error("AI provider se connection nahi hua.");
    err.status = 502;
    throw err;
  }

  if (!r.ok) {
    const err = new Error("AI provider error (" + r.status + ").");
    err.status = r.status === 429 ? 429 : 502;
    throw err;
  }
  const data = await r.json();
  let text = "";
  if (provider === "anthropic") {
    text = (Array.isArray(data.content) ? data.content : [])
      .filter(x => x && x.type === "text")
      .map(x => x.text || "")
      .join("\n");
  } else {
    const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    text = (Array.isArray(parts) ? parts : []).map(x => x && x.text || "").join("\n");
  }
  if (!text.trim()) {
    const err = new Error("AI ka jawab khali tha. Dobara try karo.");
    err.status = 502;
    throw err;
  }
  return text;
}

async function callModelJson(system, user, maxTokens, temperature) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt = attempt === 0
      ? user
      : user + "\n\nYour previous response was not valid JSON. Return ONLY one valid JSON object, no markdown fences, no commentary.";
    try {
      return parseJson(await callModel(system, prompt, maxTokens, temperature));
    } catch (e) {
      if (e && e.name === "SyntaxError") {
        lastError = new Error("AI ne valid JSON nahi diya. Dobara try karo.");
        lastError.status = 502;
        continue;
      }
      throw e;
    }
  }
  throw lastError || new Error("AI ne valid JSON nahi diya.");
}

function writingSystem() {
  return [
    "You are writing blog articles as Naina Jangra, a BCA student and website developer from Kaithal, Haryana, India.",
    "Voice: first person, simple, friendly, beginner-level language. No corporate jargon.",
    "Structure: a hook introduction; 5-7 main sections with clear '##' headings; at least 2 useful '###' subsections; practical examples (general, realistic, never invented client stories); step-by-step explanations where relevant; a conclusion section titled 'Conclusion' or 'Final Thoughts'; and 3-5 FAQs.",
    "Use at least " + MIN_WORDS + " words of useful, original writing, and aim for the requested length without padding or repeating the same point.",
    "Never invent statistics, client names, quotes, studies, awards, prices, URLs, references, or personal experiences. Never make medical, legal, or financial claims. Do not fabricate sources.",
    "Product facts may be mentioned only in general terms (websites, AI chatbots, digital marketing, SEO, social media, Canva, HTML/CSS/JavaScript, Supabase, AI tools).",
    "Do not copy an existing article. Do not stuff keywords. Use the focus keyword naturally in the title, first paragraph, and at most one heading.",
    "Include 2 relevant internal markdown links inside the content, for example [link text](/services), [my projects](/projects), [more guides](/blog), or an existing post [post title](/blog/existing-slug). Only use URLs provided in the prompt; never invent a URL.",
    "If local angle is enabled, mention Kaithal, Haryana naturally once or twice.",
    "If WhatsApp CTA is enabled, include one helpful CTA with the number 7082014381; do not promise guaranteed results.",
    "Return ONLY one valid JSON object. No markdown fences, no commentary outside JSON.",
    "JSON fields: title (string), slug (lowercase ascii hyphens), category (one of AI, Digital Marketing, Vibe Coding, About Me, Small Business), excerpt (max 160 chars), meta_title (unique SEO title, max 60 chars, include focus keyword naturally), meta_description (unique, max 160 chars, include focus keyword naturally), keywords (array of 3-6 short strings), cover_alt (max 140 chars, descriptive alt text for the featured image), image_query (2-5 words for a relevant free stock photo), read_time (integer minutes), content (plain text), faqs (array of 3-5 objects with question and answer strings).",
    "Content format: put a blank line between paragraphs. Use '## ' on its own line for main section headings and '### ' on its own line for subheadings. Use '- ' for bullet lists when helpful. Never use an H1 or HTML tags.",
    "The content must be original, accurate and useful. If unsure about a fact, explain it generally instead of inventing specifics."
  ].join("\n");
}

function topicsSystem() {
  return [
    "You are a topic strategist for Naina Jangra, a BCA student, website developer and digital creator from Kaithal, Haryana.",
    "Suggest fresh, specific, beginner-friendly blog topics for her audience: local small businesses, students, and beginner creators.",
    "Allowed categories: AI, Digital Marketing, Vibe Coding, About Me, Small Business.",
    "Never repeat an existing title or a near-duplicate of it. Avoid generic listicles unless the angle is specific.",
    "Return ONLY one valid JSON object with a topics array. Each item must be { title, category }. No markdown fences or commentary.",
    "Return 14 items so the client can show 10 after safety filtering."
  ].join("\n");
}

function settingsBlock(body) {
  const lengthMap = { short: "about 500 words", medium: "about 900 words", long: "about 1500 words" };
  return [
    "Topic/keyword: " + clamp(body.topic, 200),
    "Focus keyword: " + (clamp(body.focusKeyword, 90) || "none"),
    "Category: " + (CATEGORIES.includes(body.category) ? body.category : CATEGORIES[0]),
    "Language: " + (body.language === "hinglish" ? "Hinglish (Roman Hindi + English, natural and easy)" : "simple Indian English"),
    "Length: " + (lengthMap[body.length] || lengthMap.medium),
    "Local angle (Kaithal, Haryana): " + (body.localAngle ? "yes, use naturally" : "no"),
    "WhatsApp CTA (7082014381): " + (body.whatsappCta ? "yes, one CTA" : "no"),
    "Include practical examples, step-by-step explanations, a clear conclusion and an FAQ section."
  ].join("\n");
}

function existingLinksBlock(links) {
  const list = (Array.isArray(links) ? links : [])
    .map(x => x && typeof x === "object" ? x : null)
    .filter(x => x && x.slug && x.title)
    .slice(0, 18);
  if (!list.length) {
    return "Existing internal pages you may link to: /services, /projects, /blog, /about, /contact. Do not invent other URLs.";
  }
  return "Existing internal pages and posts you may link to (use exact markdown links):\n" +
    list.map(x => "- [" + clamp(x.title.replace(/[\[\]]/g, ""), 110) + "](/blog/" + slugify(x.slug) + ")").join("\n") +
    "\n- [my web development services](/services)\n- [my projects](/projects)\n- [more guides on the blog](/blog)\nDo not invent any other internal URL.";
}

function ensureInternalLinks(content, existingRows) {
  const rows = (Array.isArray(existingRows) ? existingRows : [])
    .filter(r => r && r.slug && r.title)
    .map(r => ({ slug: slugify(r.slug), title: String(r.title).replace(/[\[\]]/g, "").trim() }))
    .filter(r => r.slug && r.title);
  const linksBySlug = new Map(rows.map(r => [r.slug, r]));
  const allowedPaths = new Set(SAFE_INTERNAL_PATHS);
  let out = String(content || "").replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (match, label, url) => {
    const cleanUrl = String(url || "").trim();
    const pathPart = cleanUrl.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
    const blogMatch = /^\/blog\/([a-z0-9-]+)$/i.exec(pathPart);
    if (blogMatch) {
      const slug = blogMatch[1].toLowerCase();
      return linksBySlug.has(slug) ? "[" + label + "](/blog/" + slug + ")" : label;
    }
    if (allowedPaths.has(pathPart)) return "[" + label + "](" + cleanUrl + ")";
    return label;
  });
  const countLinks = text => (String(text).match(/\]\((\/(?!\/)[^)\s]*)\)/g) || []).length;
  let count = countLinks(out);
  if (count >= 2) return out;
  const additions = [];
  for (const r of rows) {
    if (count + additions.length >= 2) break;
    const linkPath = "/blog/" + r.slug;
    if (out.includes("](" + linkPath + ")") || additions.some(x => x.includes("](" + linkPath + ")"))) continue;
    additions.push("[" + r.title + "](" + linkPath + ")");
  }
  const fallbacks = [
    ["my web development services", "/services"],
    ["my projects", "/projects"],
    ["more guides on the blog", "/blog"]
  ];
  for (const [label, path] of fallbacks) {
    if (count + additions.length >= 2) break;
    if (out.includes("](" + path + ")") || additions.some(x => x.includes("](" + path + ")"))) continue;
    additions.push("[" + label + "](" + path + ")");
  }
  if (!additions.length) return out;
  return out.replace(/\s+$/, "") + "\n\nRelated reading: " + additions.join(" and ") + ".";
}

function cleanImageQuery(raw, body, article) {
  const candidates = [
    raw && (raw.image_query || raw.imageQuery || raw.cover_query || raw.coverQuery),
    body && body.focusKeyword,
    article && Array.isArray(article.keywords) ? article.keywords.slice(0, 2).join(" ") : "",
    article && article.title
  ];
  for (const c of candidates) {
    const q = smartClamp(stripHtml(c || "").replace(/["“”'’]/g, " "), 70);
    if (q.length >= 3) return q;
  }
  return "editorial technology workspace";
}

async function validateRemoteImage(url) {
  const value = String(url || "").trim();
  if (/^\/assets\/images\/blog\/.+\.(?:jpe?g|png|webp)$/i.test(value)) return true;
  if (!/^https:\/\//i.test(value)) return false;
  async function check(method, extra) {
    const r = await fetchWithTimeout(value, { method, redirect: "follow", ...(extra || {}) }, 8000);
    const type = String((r.headers && r.headers.get && r.headers.get("content-type")) || "").toLowerCase();
    return r.ok && type.startsWith("image/");
  }
  try {
    if (await check("HEAD", {})) return true;
  } catch (e) { /* try GET range below */ }
  try {
    return await check("GET", { headers: { Range: "bytes=0-2047" } });
  } catch (e) {
    return false;
  }
}

async function findPixabayCover(article, raw, body) {
  const key = String(process.env.PIXABAY_API_KEY || "").trim();
  if (!key) return null;
  const query = cleanImageQuery(raw, body, article);
  const params = new URLSearchParams({
    key,
    q: query,
    image_type: "photo",
    orientation: "horizontal",
    safesearch: "true",
    per_page: "20",
    min_width: "800",
    order: "popular"
  });
  const r = await fetchWithTimeout("https://pixabay.com/api/?" + params.toString(), {}, 10000);
  if (!r.ok) return null;
  const data = await r.json().catch(() => null);
  const hits = data && Array.isArray(data.hits) ? data.hits : [];
  const queryTokens = new Set(normalizeKey(query).split(/\s+/).filter(Boolean));
  const ranked = hits.map(hit => {
    const width = Number(hit && hit.imageWidth) || 0;
    const height = Number(hit && hit.imageHeight) || 0;
    const url = hit && (hit.largeImageURL || hit.webformatURL);
    if (!url || width < 700 || height <= 0 || width / height < 1.25) return null;
    const tagTokens = new Set(normalizeKey(hit.tags || "").split(/\s+/).filter(Boolean));
    let overlap = 0;
    for (const t of queryTokens) if (tagTokens.has(t)) overlap++;
    const score = overlap * 5 + Math.min(3, width / 1000) + Math.min(1.5, (Number(hit.likes) || 0) / 200);
    return { url, width, height, tags: String(hit.tags || ""), score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 4);
  for (const hit of ranked) {
    let finalUrl = hit.url;
    let width = hit.width;
    let height = hit.height;
    if (!(await validateRemoteImage(finalUrl))) continue;
    try {
      const cloud = require("./_lib/cloudinary.js");
      if (cloud && typeof cloud.isConfigured === "function" && cloud.isConfigured() && typeof cloud.uploadFromUrl === "function") {
        const uploaded = await cloud.uploadFromUrl(finalUrl, {
          folder: "blog-covers",
          public_id: "blog-" + (article.slug || "post") + "-" + Date.now()
        });
        if (uploaded && uploaded.secure_url && await validateRemoteImage(uploaded.secure_url)) {
          finalUrl = uploaded.secure_url;
          if (Number(uploaded.width) > 0) width = Number(uploaded.width);
          if (Number(uploaded.height) > 0) height = Number(uploaded.height);
        }
      }
    } catch (e) {
      console.warn("blog-agent cloudinary upload skipped:", e && e.message);
    }
    return { url: finalUrl, width: Math.round(width || 1200), height: Math.round(height || 675), query, tags: hit.tags };
  }
  return null;
}

async function resolveFeaturedImage(article, raw, body) {
  let chosen = null;
  try {
    chosen = await findPixabayCover(article, raw, body);
  } catch (e) {
    console.warn("blog-agent image search skipped:", e && e.message);
  }
  if (chosen) {
    article.cover_url = chosen.url;
    article.cover_image_url = chosen.url;
    article.cover_image_width = chosen.width || 1200;
    article.cover_image_height = chosen.height || 630;
    if (!raw || !stripHtml(raw.cover_alt)) {
      const tags = chosen.tags ? chosen.tags.split(",").map(t => t.trim()).filter(Boolean).slice(0, 3) : article.keywords;
      article.cover_alt = buildCoverAlt(article.title, "", tags);
    }
    article.cover_image_alt = article.cover_alt;
    return article;
  }
  if (!article.cover_url || !/^(?:\/assets\/images\/blog\/|https?:\/\/)/i.test(article.cover_url)) {
    article.cover_url = suggestCover(article.title, article.category);
  }
  article.cover_image_url = article.cover_url;
  const dims = coverDimensions(article.cover_url);
  if (dims) {
    article.cover_image_width = dims.width;
    article.cover_image_height = dims.height;
  } else if (!article.cover_image_width || !article.cover_image_height) {
    article.cover_image_width = 1200;
    article.cover_image_height = 630;
  }
  article.cover_image_alt = article.cover_alt;
  return article;
}

function forbiddenBlock(existingTitles) {
  const titles = (Array.isArray(existingTitles) ? existingTitles : [])
    .map(t => clamp(t, 200))
    .filter(Boolean)
    .slice(0, 120);
  return titles.length ? "\nExisting titles / slugs (do NOT repeat or closely paraphrase):\n- " + titles.join("\n- ") : "";
}

function topicsPrompt(body) {
  return [
    "Suggest 14 fresh blog topics for Naina.",
    settingsBlock(body),
    "Each topic should be useful to a real reader, not clickbait.",
    "Return JSON: {\"topics\":[{\"title\":\"...\",\"category\":\"...\"}]}",
    forbiddenBlock(body.existingTitles)
  ].join("\n");
}

function generatePrompt(body) {
  return [
    "Write a complete, original, detailed blog article as Naina Jangra.",
    settingsBlock(body),
    "Return JSON with exactly these fields: title, slug, category, excerpt, meta_title, meta_description, keywords, cover_alt, image_query, read_time, content, faqs.",
    "meta_title must be unique and at most 60 characters. meta_description must be unique and at most 160 characters.",
    "Content must be plain text with Markdown headings and links: blank line between paragraphs; '## Heading' for main sections (5-7 sections); '### Heading' for subsections; '- ' for bullet lists; never use H1 or HTML. Include practical examples, step-by-step explanations where useful, a 'Conclusion' or 'Final Thoughts' section, and 3-5 FAQs.",
    "Include 2 relevant internal markdown links using only the URLs listed below. image_query should be 2-5 words describing a relevant featured photo.",
    "Do not put HTML tags or markdown fences in the response.",
    existingLinksBlock(body.existingLinks),
    forbiddenBlock(body.existingTitles)
  ].join("\n");
}

function improvePrompt(body) {
  const article = body.article && typeof body.article === "object" ? body.article : {};
  return [
    "Improve the existing article for Naina Jangra.",
    settingsBlock(body),
    "Improvement instruction: " + clamp(body.instruction, 500),
    "Keep the same topic and facts. Do not invent anything. Keep the focus keyword natural.",
    "Return the complete improved article as JSON with exactly these fields: title, slug, category, excerpt, meta_title, meta_description, keywords, cover_alt, image_query, read_time, content, faqs.",
    "Keep the slug unless the topic changed. meta_title must be unique and at most 60 characters. Use plain text only: blank line between paragraphs; '## Heading' for main sections; '### Heading' for subsections; '- ' for bullets; include practical examples, step-by-step explanations, a conclusion and FAQs; no HTML and no H1.",
    "Include 2 relevant internal markdown links using only the URLs below.",
    existingLinksBlock(body.existingLinks),
    "\nCurrent article JSON:\n" + JSON.stringify({
      title: clamp(article.title, 120),
      slug: clamp(article.slug, 90),
      category: CATEGORIES.includes(article.category) ? article.category : CATEGORIES[0],
      excerpt: clamp(article.excerpt, 160),
      meta_title: clamp(article.meta_title, 60),
      meta_description: clamp(article.meta_description, 160),
      keywords: normalizeKeywords(article.keywords),
      cover_alt: clamp(article.cover_alt, 140),
      image_query: clamp(article.image_query, 70),
      read_time: Number(article.read_time) || 1,
      content: normalizeContent(article.content).slice(0, 30000),
      faqs: normalizeFaqs(article.faqs)
    })
  ].join("\n");
}

function sanitizeTopics(raw, body) {
  const arr = raw && (Array.isArray(raw.topics) ? raw.topics : Array.isArray(raw.ideas) ? raw.ideas : []);
  const existing = new Set((Array.isArray(body.existingTitles) ? body.existingTitles : []).map(t => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()));
  const seen = new Set();
  return arr
    .map(x => typeof x === "string" ? { title: x, category: body.category } : x)
    .filter(x => x && x.title)
    .map(x => {
      const rawCat = String(x.category || "").toLowerCase();
      return {
        title: clamp(stripHtml(x.title), 180),
        category: CATEGORIES.find(c => c.toLowerCase() === rawCat) ||
          (CATEGORIES.includes(body.category) ? body.category : CATEGORIES[0])
      };
    })
    .filter(x => {
      const key = x.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (!key || seen.has(key) || existing.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 10);
}

async function verifyAdmin(req) {
  const header = String(req.headers.authorization || "");
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return { status: 401, error: "Login token missing hai. Admin panel se dobara request bhejo." };
  const token = match[1].trim();
  const { url, key } = getSupabaseEnv();
  if (!url || !key) return { status: 500, error: "Server par SUPABASE_URL ya SUPABASE_ANON_KEY missing hai." };

  let userRes;
  try {
    userRes = await fetchWithTimeout(url + "/auth/v1/user", {
      headers: { apikey: key, Authorization: "Bearer " + token }
    }, 15000);
  } catch (e) {
    return { status: 502, error: "Supabase auth check nahi hua. Thodi der baad try karo." };
  }
  if (userRes.status === 401 || userRes.status === 403) {
    return { status: 401, error: "Token invalid ya expire ho gaya. Dobara sign in karo." };
  }
  if (!userRes.ok) return { status: 502, error: "Supabase auth check failed (" + userRes.status + ")." };
  const user = await userRes.json().catch(() => null);
  if (!user || !user.id) return { status: 401, error: "Login user verify nahi hua." };

  let rpcRes;
  try {
    rpcRes = await fetchWithTimeout(url + "/rest/v1/rpc/is_admin", {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: "Bearer " + token,
        "Content-Type": "application/json"
      },
      body: "{}"
    }, 15000);
  } catch (e) {
    return { status: 502, error: "Admin check nahi hua. Supabase connection check karo." };
  }
  if (rpcRes.status === 401 || rpcRes.status === 403) return { status: 403, error: "Aap admin nahi ho." };
  if (!rpcRes.ok) return { status: 502, error: "Admin check failed (" + rpcRes.status + ")." };
  const isAdmin = await rpcRes.json().catch(() => false);
  if (isAdmin !== true && isAdmin !== "true") return { status: 403, error: "Aap admin nahi ho." };
  return { user, token };
}

function checkRate(userId) {
  const now = Date.now();
  const bucketKey = userId + ":" + Math.floor(now / RATE_WINDOW_MS);
  for (const key of rateBuckets.keys()) {
    if (!key.endsWith(":" + Math.floor(now / RATE_WINDOW_MS))) rateBuckets.delete(key);
  }
  const used = rateBuckets.get(bucketKey) || 0;
  if (used >= RATE_LIMIT) return { limited: true, used, remaining: 0 };
  rateBuckets.set(bucketKey, used + 1);
  return { limited: false, used: used + 1, remaining: RATE_LIMIT - used - 1 };
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Sirf POST request allowed hai." });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  } catch (e) {
    return send(res, 400, { error: "Request body valid JSON nahi hai." });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return send(res, 400, { error: "Request body object hona chahiye." });
  }
  if (JSON.stringify(body).length > 140000) {
    return send(res, 413, { error: "Request bahut badi hai." });
  }

  const action = String(body.action || "");
  if (!["topics", "generate", "improve"].includes(action)) {
    return send(res, 400, { error: "Unknown action. topics, generate ya improve use karo." });
  }

  const auth = await verifyAdmin(req);
  if (auth.status) return send(res, auth.status, { error: auth.error });

  const limit = checkRate(auth.user.id);
  const rateHeaders = {
    "X-RateLimit-Limit": String(RATE_LIMIT),
    "X-RateLimit-Remaining": String(limit.remaining)
  };
  if (limit.limited) {
    return send(res, 429, { error: "20 requests per hour limit ho gayi. Thodi der baad try karo." }, rateHeaders);
  }

  try {
    if (!hasAnyProvider()) {
      return send(res, 500, { error: "AI API key configured nahi hai. GROQ_API_KEY (recommended), ANTHROPIC_API_KEY ya GEMINI_API_KEY set karo." }, rateHeaders);
    }

    if (action === "topics") {
      const existingTitles = (Array.isArray(body.existingTitles) ? body.existingTitles : []).slice(0, 200);
      const safeBody = {
        topic: clamp(body.topic, 200),
        focusKeyword: clamp(body.focusKeyword, 90),
        category: CATEGORIES.includes(body.category) ? body.category : CATEGORIES[0],
        language: body.language === "hinglish" ? "hinglish" : "english",
        length: ["short", "medium", "long"].includes(body.length) ? body.length : "medium",
        localAngle: !!body.localAngle,
        whatsappCta: !!body.whatsappCta,
        existingTitles
      };
      const raw = await callModelJson(topicsSystem(), topicsPrompt(safeBody), 1700, 0.8);
      let topics = sanitizeTopics(raw, safeBody);
      // One corrective attempt if filtering leaves fewer than 10 fresh topics.
      if (topics.length < 10) {
        try {
          const moreBody = {
            ...safeBody,
            existingTitles: safeBody.existingTitles.concat(topics.map(t => t.title))
          };
          const moreRaw = await callModelJson(topicsSystem(), topicsPrompt(moreBody), 1700, 0.8);
          const moreTopics = sanitizeTopics(moreRaw, moreBody);
          const seen = new Set(topics.map(t => t.title.toLowerCase()));
          for (const t of moreTopics) {
            if (topics.length >= 10) break;
            if (!seen.has(t.title.toLowerCase())) {
              seen.add(t.title.toLowerCase());
              topics.push(t);
            }
          }
        } catch (e) {
          console.warn("blog-agent topics retry failed:", e && e.message);
        }
      }
      topics = topics.slice(0, 10);
      if (!topics.length) return send(res, 502, { error: "Naye topics nahi mile. Topic thoda badal kar dobara try karo." }, rateHeaders);
      return send(res, 200, { topics, count: topics.length }, rateHeaders);
    }

    if (action === "generate") {
      const safeBody = {
        topic: clamp(body.topic, 200),
        focusKeyword: clamp(body.focusKeyword, 90),
        category: CATEGORIES.includes(body.category) ? body.category : CATEGORIES[0],
        language: body.language === "hinglish" ? "hinglish" : "english",
        length: ["short", "medium", "long"].includes(body.length) ? body.length : "medium",
        localAngle: !!body.localAngle,
        whatsappCta: !!body.whatsappCta,
        existingTitles: (Array.isArray(body.existingTitles) ? body.existingTitles : []).slice(0, 200)
      };
      if (!safeBody.topic) return send(res, 400, { error: "Topic ya keyword likho." }, rateHeaders);
      const existingRows = existingRowsFromBody(body, await fetchExistingRows(auth.token));
      const rowTitles = existingRows.map(r => r.title || r.meta_title || r.slug).filter(Boolean);
      if (rowTitles.length) safeBody.existingTitles = Array.from(new Set(safeBody.existingTitles.concat(rowTitles))).slice(0, 140);
      safeBody.existingLinks = existingRows.filter(r => r && r.slug && r.title).slice(0, 18);
      const raw = await callModelJson(writingSystem(), generatePrompt(safeBody), MAX_TOKENS, 0.7);
      let article = normalizeArticle(raw, safeBody.category);
      let duplicate = findDuplicateArticle(article, existingRows);
      if (duplicate) {
        const extraForbidden = rowTitles.concat([article.title, article.meta_title, article.slug]).filter(Boolean);
        const retryBody = { ...safeBody, existingTitles: Array.from(new Set(safeBody.existingTitles.concat(extraForbidden))).slice(0, 160) };
        try {
          const rawRetry = await callModelJson(writingSystem(), generatePrompt(retryBody), MAX_TOKENS, 0.7);
          const retryArticle = normalizeArticle(rawRetry, safeBody.category);
          const retryDuplicate = findDuplicateArticle(retryArticle, existingRows);
          if (!retryDuplicate) { article = retryArticle; raw.image_query = rawRetry.image_query; duplicate = null; } else { duplicate = retryDuplicate; }
        } catch (e) {
          console.warn("blog-agent duplicate retry failed:", e && e.message);
        }
      }
      if (duplicate) {
        return send(res, 409, { error: "Is topic se milta-julta article already exists (" + duplicate.type + "). Thoda naya angle ya alag title try karo." }, rateHeaders);
      }
      article.content = ensureInternalLinks(article.content, existingRows);
      article.word_count = wordCount(article.content);
      article.read_time = Math.max(1, Math.min(60, Math.ceil(article.word_count / 200)));
      await resolveFeaturedImage(article, raw, safeBody);
      return send(res, 200, { article, featured_image: article.cover_url }, rateHeaders);
    }

    const safeArticle = body.article && typeof body.article === "object" ? body.article : {};
    const safeBody = {
      topic: clamp(body.topic || safeArticle.title, 200),
      focusKeyword: clamp(body.focusKeyword, 90),
      category: CATEGORIES.includes(body.category) ? body.category : (CATEGORIES.includes(safeArticle.category) ? safeArticle.category : CATEGORIES[0]),
      language: body.language === "hinglish" ? "hinglish" : "english",
      length: ["short", "medium", "long"].includes(body.length) ? body.length : "medium",
      localAngle: !!body.localAngle,
      whatsappCta: !!body.whatsappCta,
      instruction: clamp(body.instruction, 500),
      article: safeArticle
    };
    if (!safeBody.instruction) return send(res, 400, { error: "Improve instruction likho." }, rateHeaders);
    if (!normalizeContent(safeArticle.content)) return send(res, 400, { error: "Improve karne ke liye article content missing hai." }, rateHeaders);
    const existingRows = existingRowsFromBody(body, await fetchExistingRows(auth.token));
    safeBody.existingLinks = existingRows.filter(r => r && r.slug && r.title && slugify(r.slug) !== slugify(safeArticle.slug)).slice(0, 18);
    if (!safeBody.existingLinks.length) safeBody.existingLinks = existingRows.filter(r => r && r.slug && r.title).slice(0, 18);
    const raw = await callModelJson(writingSystem(), improvePrompt(safeBody), MAX_TOKENS, 0.5);
    const article = normalizeArticle(raw, safeBody.category);
    const duplicate = findDuplicateArticle(article, existingRows, { ignoreSlug: safeArticle.slug });
    if (duplicate) {
      return send(res, 409, { error: "Improved article kisi doosre post se duplicate lag raha hai (" + duplicate.type + "). Title/slug badal kar dobara try karo." }, rateHeaders);
    }
    article.content = ensureInternalLinks(article.content, existingRows.filter(r => slugify(r.slug) !== slugify(safeArticle.slug)));
    article.word_count = wordCount(article.content);
    article.read_time = Math.max(1, Math.min(60, Math.ceil(article.word_count / 200)));
    await resolveFeaturedImage(article, raw, safeBody);
    return send(res, 200, { article, featured_image: article.cover_url }, rateHeaders);
  } catch (e) {
    const status = e && e.status && Number.isInteger(e.status) ? e.status : 500;
    const msg = (e && e.message) || "AI request failed. Dobara try karo.";
    console.error("blog-agent error:", status, msg);
    return send(res, status, { error: msg }, rateHeaders);
  }
};

module.exports._internal = {
  normalizeArticle,
  normalizeContent,
  normalizeKeywords,
  normalizeFaqs,
  stripHtml,
  smartClamp,
  buildMetaTitle,
  buildCoverAlt,
  suggestCover,
  coverDimensions,
  findDuplicateArticle,
  titleSimilarity,
  existingRowsFromBody,
  ensureInternalLinks,
  cleanImageQuery,
  validateRemoteImage,
  chooseGroqModels,
  pickProvider,
  hasAnyProvider,
  wordCount,
  MIN_WORDS
};
