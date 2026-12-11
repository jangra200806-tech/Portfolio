const CATEGORIES = ["AI", "Digital Marketing", "Vibe Coding", "About Me", "Small Business"];
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const MAX_TOKENS = 5000;
const MODEL_TIMEOUT_MS = 45000;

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
  return stripHtml(value)
    .split("\n")
    .map(line => line.replace(/^\s*#{1,6}\s*/, "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/\s+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 30000);
}

function clamp(value, n) {
  return String(value == null ? "" : value).trim().slice(0, n);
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
  return String(value || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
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

function normalizeArticle(raw, categoryHint) {
  if (!raw || typeof raw !== "object") throw new Error("AI ne valid article JSON nahi diya.");
  const title = clamp(stripHtml(raw.title), 120);
  const content = normalizeContent(raw.content);
  if (!title) throw new Error("AI ne title nahi diya. Dobara try karo.");
  if (!content) throw new Error("AI ne content nahi diya. Dobara try karo.");
  const words = wordCount(content);
  if (words < 80) throw new Error("AI ne bahut chhota article diya. Dobara try karo ya length badhao.");
  const rawCategory = String(raw.category || "").toLowerCase();
  const category = CATEGORIES.find(c => c.toLowerCase() === rawCategory) ||
    (CATEGORIES.includes(categoryHint) ? categoryHint : CATEGORIES[0]);
  const excerpt = clamp(stripHtml(raw.excerpt) || content.slice(0, 155), 160);
  const meta = clamp(stripHtml(raw.meta_description) || excerpt, 160);
  const keywords = normalizeKeywords(raw.keywords);
  const readTime = Math.max(1, Math.min(30, Number(raw.read_time) || Math.ceil(words / 200)));
  return {
    title,
    slug: slugify(raw.slug || title),
    category,
    excerpt,
    meta_description: meta,
    keywords,
    read_time: readTime,
    content
  };
}

function parseJson(text) {
  let s = String(text || "").trim();
  s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  return JSON.parse(s);
}

function pickProvider(model) {
  const hasAnthropic = !!process.env.ANTHROPIC_API_KEY;
  const hasGemini = !!process.env.GEMINI_API_KEY;
  if (!hasAnthropic && !hasGemini) throw new Error("AI API key configured nahi hai (ANTHROPIC_API_KEY ya GEMINI_API_KEY).");
  if (/^gemini/i.test(model)) {
    if (!hasGemini) throw new Error("AI_MODEL Gemini ka hai, par GEMINI_API_KEY configured nahi hai.");
    return "gemini";
  }
  if (hasAnthropic) return "anthropic";
  if (hasGemini) return "gemini";
  throw new Error("AI provider configured nahi hai.");
}

async function callModel(system, user, maxTokens, temperature) {
  const model = String(process.env.AI_MODEL || "").trim();
  if (!model) throw new Error("AI_MODEL Vercel environment variable mein set karo.");
  const provider = pickProvider(model);
  const cap = Math.max(256, Math.min(MAX_TOKENS, Number(maxTokens) || MAX_TOKENS));
  const temp = typeof temperature === "number" ? temperature : 0.7;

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
    "Structure: a hook introduction, 4-6 sections with short standalone headings, practical tips and examples, and a short conclusion.",
    "Never invent statistics, client names, quotes, studies, awards, prices, or personal experiences. Never make medical, legal, or financial claims.",
    "Product facts may be mentioned only in general terms (websites, AI chatbots, digital marketing, SEO, social media, Canva, HTML/CSS/JavaScript, Supabase, AI tools).",
    "Do not copy an existing article. Do not stuff keywords. Use the focus keyword naturally in the title, first paragraph, and at most one heading.",
    "If local angle is enabled, mention Kaithal, Haryana naturally once or twice.",
    "If WhatsApp CTA is enabled, include one helpful CTA with the number 7082014381; do not promise guaranteed results.",
    "Return ONLY one valid JSON object. No markdown fences, no commentary outside JSON.",
    "JSON fields: title (string), slug (lowercase ascii hyphens), category (one of AI, Digital Marketing, Vibe Coding, About Me, Small Business), excerpt (max 160 chars), meta_description (max 160 chars), keywords (array of 3-6 short strings), read_time (integer minutes), content (plain text; separate paragraphs with a blank line; section headings as standalone lines).",
    "The content must be original and useful. Aim for the requested length but never pad with filler."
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
    "WhatsApp CTA (7082014381): " + (body.whatsappCta ? "yes, one CTA" : "no")
  ].join("\n");
}

function forbiddenBlock(existingTitles) {
  const titles = (Array.isArray(existingTitles) ? existingTitles : [])
    .map(t => clamp(t, 200))
    .filter(Boolean)
    .slice(0, 80);
  return titles.length ? "\nExisting titles (do NOT repeat or closely paraphrase):\n- " + titles.join("\n- ") : "";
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
    "Write a complete blog article as Naina Jangra.",
    settingsBlock(body),
    "Return JSON with exactly these fields: title, slug, category, excerpt, meta_description, keywords, read_time, content.",
    "The content field must be plain text. Put a blank line between paragraphs. Put section headings on their own lines.",
    "Do not put HTML tags in the response.",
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
    "Return the complete improved article as JSON with exactly these fields: title, slug, category, excerpt, meta_description, keywords, read_time, content.",
    "Use plain text only. Blank line between paragraphs. Section headings on their own lines.",
    "\nCurrent article JSON:\n" + JSON.stringify({
      title: clamp(article.title, 120),
      slug: clamp(article.slug, 90),
      category: CATEGORIES.includes(article.category) ? article.category : CATEGORIES[0],
      excerpt: clamp(article.excerpt, 160),
      meta_description: clamp(article.meta_description, 160),
      keywords: normalizeKeywords(article.keywords),
      read_time: Number(article.read_time) || 1,
      content: normalizeContent(article.content).slice(0, 30000)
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
    if (!process.env.AI_MODEL) {
      return send(res, 500, { error: "AI_MODEL Vercel environment variable mein set nahi hai." }, rateHeaders);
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
      const raw = await callModelJson(writingSystem(), generatePrompt(safeBody), MAX_TOKENS, 0.7);
      const article = normalizeArticle(raw, safeBody.category);
      return send(res, 200, { article }, rateHeaders);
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
    const raw = await callModelJson(writingSystem(), improvePrompt(safeBody), MAX_TOKENS, 0.5);
    const article = normalizeArticle(raw, safeBody.category);
    return send(res, 200, { article }, rateHeaders);
  } catch (e) {
    const status = e && e.status && Number.isInteger(e.status) ? e.status : 500;
    const msg = (e && e.message) || "AI request failed. Dobara try karo.";
    console.error("blog-agent error:", status, msg);
    return send(res, status, { error: msg }, rateHeaders);
  }
};
