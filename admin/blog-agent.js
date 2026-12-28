/* AI Blog Agent - separate module for the current mint admin panel */
(function () {
  "use strict";

  const CATEGORIES = ["AI", "Digital Marketing", "Vibe Coding", "About Me", "Small Business"];
  const LENGTHS = { short: "~500 words", medium: "~900 words", long: "~1500 words" };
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
  function fallbackCoverFor(title, category) {
    const row = COVER_MAP.find(([re]) => re.test(String(title || "")));
    if (row) return row[1];
    return CATEGORY_COVER[category] || "/assets/images/blog/blog-og.jpg";
  }
  function faqsToText(faqs) {
    if (!Array.isArray(faqs)) return "";
    return faqs.map(x => x && (x.question || x.q) && (x.answer || x.a)
      ? "Q: " + String(x.question || x.q).trim() + "\nA: " + String(x.answer || x.a).trim()
      : "").filter(Boolean).join("\n\n");
  }
  function faqsFromText(text) {
    const out = [];
    const blocks = String(text || "").split(/\n\s*\n/);
    for (const block of blocks) {
      const qm = /(?:^|\n)\s*Q\s*:\s*([\s\S]*?)(?:\n\s*A\s*:|$)/i.exec(block);
      const am = /(?:^|\n)\s*A\s*:\s*([\s\S]*)$/i.exec(block);
      const question = qm ? qm[1].replace(/\s+/g, " ").trim() : "";
      const answer = am ? am[1].replace(/\s+/g, " ").trim() : "";
      if (question && answer) out.push({ question: clamp(question, 200), answer: clamp(answer, 800) });
    }
    return out.slice(0, 6);
  }
  function imageLoads(src, timeoutMs) {
    return new Promise(resolve => {
      const url = String(src || "").trim();
      if (!url) return resolve(false);
      let settled = false;
      const finish = ok => { if (!settled) { settled = true; resolve(ok); } };
      const timer = setTimeout(() => finish(false), timeoutMs || 9000);
      try {
        const im = new Image();
        im.onload = () => { clearTimeout(timer); finish(true); };
        im.onerror = () => { clearTimeout(timer); finish(false); };
        im.src = url;
      } catch (e) { clearTimeout(timer); finish(false); }
    });
  }
  const state = {
    fab: null,
    modal: null,
    busy: false,
    coverFile: null,
    coverSuggested: "",
    coverWidth: null,
    coverHeight: null,
    coverPreviewUrl: "",
    existingPosts: [],
    existingTitles: [],
    existingSlugs: [],
    existingMetaTitles: [],
    topics: [],
    lastSlug: "",
    resultVisible: false
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const val = id => {
    const el = document.getElementById(id);
    return el ? String(el.value || "") : "";
  };
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v == null ? "" : String(v);
  };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
  const normTitle = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const slugify = s => String(s || "")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
  const clamp = (s, n) => String(s == null ? "" : s).trim().slice(0, n);
  const smartClamp = (s, n) => {
    const text = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (text.length <= n) return text;
    let cut = text.slice(0, n);
    const sp = cut.lastIndexOf(" ");
    if (sp > Math.floor(n * 0.55)) cut = cut.slice(0, sp);
    return cut.replace(/[\s,;:.\-–—]+$/g, "");
  };
  const wordCount = s => String(s || "").replace(/^\s*#{1,6}\s+/gm, " ").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  const TITLE_STOPWORDS = new Set(["a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "how", "in", "is", "it", "of", "on", "or", "that", "the", "this", "to", "what", "when", "where", "which", "who", "why", "with", "your", "you"]);
  function titleTokens(value) {
    return new Set(normTitle(value).split(/\s+/).filter(t => t && !TITLE_STOPWORDS.has(t)));
  }
  function titleSimilarity(a, b) {
    const ka = normTitle(a), kb = normTitle(b);
    if (!ka || !kb) return 0;
    if (ka === kb) return 1;
    const ta = titleTokens(a), tb = titleTokens(b);
    if (!ta.size || !tb.size) return 0;
    let inter = 0;
    for (const t of ta) if (tb.has(t)) inter++;
    const union = ta.size + tb.size - inter;
    return union ? inter / union : 0;
  }

  function getDb() {
    try {
      if (typeof sb !== "undefined" && sb) return sb;
    } catch (e) {}
    if (window.sb) return window.sb;
    throw new Error("Supabase client nahi mila. Admin page reload karo.");
  }

  function appToast(msg) {
    try {
      if (typeof toast === "function") {
        toast(msg);
        return;
      }
    } catch (e) {}
    showStatus(msg, "ok");
  }

  function showStatus(msg, type) {
    const box = $("#aibStatus");
    if (!box) return;
    const kind = type === "ok" ? "is-ok" : type === "err" ? "is-err" : "";
    box.className = "aib-status show" + (kind ? " " + kind : "");
    box.innerHTML = (state.busy ? '<span class="aib-spinner" aria-hidden="true"></span>' : "") +
      "<span>" + esc(msg) + "</span>";
  }

  function hideStatus() {
    const box = $("#aibStatus");
    if (box) {
      box.className = "aib-status";
      box.textContent = "";
    }
  }

  function setBusy(busy, msg) {
    state.busy = !!busy;
    [
      "#aibSuggest", "#aibGenerate", "#aibImprove", "#aibRegenerate",
      "#aibDraft", "#aibPublish"
    ].forEach(sel => {
      const b = $(sel);
      if (b) b.disabled = !!busy;
    });
    if (busy) showStatus(msg || "Kaam chal raha hai...", "");
    else if (msg) showStatus(msg, "ok");
  }

  function loggedIn() {
    return !document.body.classList.contains("noauth");
  }

  async function getAccessToken() {
    const db = getDb();
    const { data, error } = await db.auth.getSession();
    if (error) throw new Error("Session check failed: " + error.message);
    const session = data && data.session;
    if (!session || !session.access_token) {
      throw new Error("Session expire ho gaya. Admin panel dobara sign in karo.");
    }
    return session.access_token;
  }

  async function callApi(payload) {
    const token = await getAccessToken();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 62000);
    let res;
    try {
      res = await fetch("/api/blog-agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error("AI ne time liya zyada. Dobara try karo.");
      throw new Error("AI server se connection nahi hua. Internet check karo.");
    } finally {
      clearTimeout(timer);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) throw new Error("Session expire ho gaya. Dobara sign in karo.");
      if (res.status === 403) throw new Error("Aap admin nahi ho, isliye AI agent use nahi kar sakte.");
      if (res.status === 429) throw new Error(data.error || "Bahut zyada requests. Thodi der baad try karo.");
      throw new Error(data.error || ("AI request failed (" + res.status + ")"));
    }
    return data;
  }

  function createFab() {
    if (document.getElementById("aiBlogAgentFab")) {
      state.fab = document.getElementById("aiBlogAgentFab");
      return;
    }
    const b = document.createElement("button");
    b.id = "aiBlogAgentFab";
    b.type = "button";
    b.setAttribute("aria-label", "Open AI Blog Agent");
    b.innerHTML = '<span class="aib-robot" aria-hidden="true">🤖</span><span>AI Blog Agent</span>';
    b.addEventListener("click", openModal);
    document.body.appendChild(b);
    state.fab = b;
  }

  function createModal() {
    if (document.getElementById("aiAgentModal")) {
      state.modal = document.getElementById("aiAgentModal");
      return;
    }
    const host = document.createElement("div");
    host.innerHTML = `
<div id="aiAgentModal" class="modal ai-agent-modal" hidden>
  <div class="mbox ai-agent-mbox" role="dialog" aria-modal="true" aria-labelledby="aibModalTitle">
    <div class="aib-head">
      <div class="aib-head-icon" aria-hidden="true">🤖</div>
      <div>
        <h2 id="aibModalTitle">AI Blog Agent</h2>
        <p>Topic do, article banao, edit karo aur blog par publish karo.</p>
      </div>
      <button type="button" class="aib-close" id="aibClose" aria-label="Close">✕</button>
    </div>
    <div class="aib-body">
      <p class="aib-intro">Naina ke style mein simple, useful article. AI fake stats, fake clients ya quotes nahi banayega. Publish se pehle fields edit kar sakte ho.</p>

      <div class="aib-grid">
        <label class="aib-span-2">Topic / keyword
          <input id="aibTopic" maxlength="200" placeholder="e.g. How small shops can use WhatsApp for more sales">
        </label>
        <label>Focus keyword (SEO, optional)
          <input id="aibFocus" maxlength="90" placeholder="e.g. WhatsApp for small business">
        </label>
        <label>Category
          <select id="aibCategory">${CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
        </label>
        <label>Language
          <select id="aibLanguage">
            <option value="english">English (simple Indian English)</option>
            <option value="hinglish">Hinglish</option>
          </select>
        </label>
        <label>Length
          <select id="aibLength">
            <option value="short">Short ${esc(LENGTHS.short)}</option>
            <option value="medium" selected>Medium ${esc(LENGTHS.medium)}</option>
            <option value="long">Long ${esc(LENGTHS.long)}</option>
          </select>
        </label>
      </div>

      <div class="aib-checks">
        <label><input type="checkbox" id="aibLocal"> Add local angle: Kaithal, Haryana</label>
        <label><input type="checkbox" id="aibWhatsapp"> Add CTA to WhatsApp 7082014381</label>
      </div>

      <div class="aib-actions">
        <button type="button" class="btn sec" id="aibSuggest">✨ Suggest 10 topics</button>
        <button type="button" class="btn" id="aibGenerate">Generate article</button>
      </div>

      <div id="aibTopics" class="aib-topics" hidden></div>
      <div id="aibStatus" class="aib-status" role="status" aria-live="polite"></div>

      <div id="aibResult" class="aib-result" hidden>
        <div class="aib-result-head">
          <h3>Generated article</h3>
          <small>Sab fields editable hain. Save se pehle duplicate title/slug check hoga.</small>
        </div>
        <div class="aib-grid">
          <label class="aib-span-2">Title
            <input id="aibTitle" maxlength="120">
          </label>
          <label>Slug
            <input id="aibSlug" maxlength="90" placeholder="auto-from-title">
          </label>
          <label>Category
            <select id="aibCategoryResult">${CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
          </label>
          <label>Meta title (SEO, max 60; unique)
            <input id="aibMetaTitle" maxlength="60">
          </label>
          <label>Excerpt (max 160)
            <textarea id="aibExcerpt" maxlength="160" style="min-height:74px"></textarea>
          </label>
          <label>Meta description (max 160; unique)
            <textarea id="aibMeta" maxlength="160" style="min-height:74px"></textarea>
          </label>
          <label>Read time (minutes)
            <input id="aibRead" type="number" min="1" max="60" step="1">
          </label>
          <label>Keywords (comma separated)
            <input id="aibKeywords" maxlength="300" placeholder="AI, SEO, small business">
          </label>
          <label>Cover alt text (max 140)
            <input id="aibCoverAlt" maxlength="140" placeholder="Describe the featured image">
          </label>
          <label class="aib-span-2">Content (blank line = new paragraph; ## = section heading; ### = subheading)
            <textarea id="aibContent"></textarea>
          </label>
          <label class="aib-span-2">FAQs (optional — Q: question, next line A: answer; blank line between FAQs)
            <textarea id="aibFaqs" placeholder="Q: How does this work?&#10;A: A simple explanation for readers." style="min-height:96px"></textarea>
          </label>
        </div>

        <div class="aib-cover-row">
          <label>Cover image (optional — an appropriate image is preselected)
            <input type="file" id="aibCover" accept="image/png,image/jpeg,image/webp,image/gif">
          </label>
          <div id="aibCoverPreview" class="aib-cover-preview">No image</div>
        </div>

        <div class="aib-improve">
          <label>Improve instruction
            <input id="aibInstruction" maxlength="500" placeholder="e.g. make it shorter / add a real example / simplify the intro">
          </label>
          <button type="button" class="btn sec" id="aibImprove">Improve</button>
        </div>

        <label class="aib-review" for="aibReview">
          <input type="checkbox" id="aibReview">
          <span><b>Human review required before publishing.</b> I checked the title, meta title/description, facts, links, image and alt text.</span>
        </label>

        <div class="aib-savebar">
          <button type="button" class="btn sec" id="aibRegenerate">Regenerate</button>
          <button type="button" class="btn sec" id="aibDraft">Save as draft</button>
          <button type="button" class="btn" id="aibPublish">Publish</button>
        </div>
        <div id="aibLive" class="aib-live"></div>
      </div>
    </div>
  </div>
</div>`;
    document.body.appendChild(host.firstElementChild);
    state.modal = document.getElementById("aiAgentModal");

    $("#aibClose").addEventListener("click", closeModal);
    state.modal.addEventListener("click", e => {
      if (e.target === state.modal) closeModal();
    });
    $("#aibSuggest").addEventListener("click", suggestTopics);
    $("#aibGenerate").addEventListener("click", generateArticle);
    $("#aibRegenerate").addEventListener("click", generateArticle);
    $("#aibImprove").addEventListener("click", improveArticle);
    $("#aibDraft").addEventListener("click", () => saveArticle(false));
    $("#aibPublish").addEventListener("click", () => saveArticle(true));
    $("#aibCover").addEventListener("change", onCoverChange);
    const altInput = $("#aibCoverAlt");
    if (altInput) altInput.addEventListener("input", () => {
      const im = $("#aibCoverPreview img");
      if (im) im.alt = altInput.value || "Cover preview";
    });
  }

  function syncFab() {
    if (!state.fab) state.fab = document.getElementById("aiBlogAgentFab");
    if (!state.fab) return;
    const show = loggedIn();
    state.fab.classList.toggle("show", show);
    if (!show && state.modal && !state.modal.hidden) closeModal();
  }

  function openModal() {
    if (!loggedIn()) return;
    if (!state.modal) createModal();
    state.modal.hidden = false;
    hideStatus();
    const topic = $("#aibTopic");
    if (topic) setTimeout(() => topic.focus(), 80);
  }

  function closeModal() {
    if (!state.modal) return;
    state.modal.hidden = true;
  }

  function readSettings() {
    return {
      topic: val("aibTopic").trim(),
      focusKeyword: val("aibFocus").trim(),
      category: val("aibCategory") || CATEGORIES[0],
      language: val("aibLanguage") || "english",
      length: val("aibLength") || "medium",
      localAngle: !!($("#aibLocal") && $("#aibLocal").checked),
      whatsappCta: !!($("#aibWhatsapp") && $("#aibWhatsapp").checked)
    };
  }

  async function loadExistingTitles() {
    try {
      const db = getDb();
      const { data, error } = await db.from("blog_posts").select("id,title,slug,meta_title,excerpt,content").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      state.existingPosts = Array.isArray(data) ? data : [];
      state.existingTitles = state.existingPosts.map(x => x && x.title).filter(Boolean);
      state.existingSlugs = state.existingPosts.map(x => x && x.slug).filter(Boolean);
      state.existingMetaTitles = state.existingPosts.map(x => x && x.meta_title).filter(Boolean);
    } catch (e) {
      console.warn("AI blog agent: existing posts load nahi hue", e && e.message);
      state.existingPosts = [];
      state.existingTitles = [];
      state.existingSlugs = [];
      state.existingMetaTitles = [];
    }
    return state.existingTitles;
  }

  function existingPayload() {
    return {
      existingTitles: state.existingTitles,
      existingSlugs: state.existingSlugs,
      existingMetaTitles: state.existingMetaTitles
    };
  }

  function renderTopics(topics) {
    const box = $("#aibTopics");
    if (!box) return;
    state.topics = topics;
    if (!topics.length) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.hidden = false;
    box.innerHTML = topics.map((t, i) => `
      <button type="button" class="aib-topic" data-topic-index="${i}">
        <span><b>${esc(t.title)}</b><small>${esc(t.category || "")}</small></span>
        <span>Use →</span>
      </button>`).join("");
    box.querySelectorAll("[data-topic-index]").forEach(btn => {
      btn.addEventListener("click", () => {
        const t = topics[Number(btn.dataset.topicIndex)];
        if (!t) return;
        setVal("aibTopic", t.title);
        if (CATEGORIES.includes(t.category)) setVal("aibCategory", t.category);
        const target = $("#aibGenerate");
        if (target) target.focus();
        showStatus("Topic select ho gaya. Ab Generate article dabao.", "ok");
      });
    });
  }

  async function suggestTopics() {
    if (state.busy) return;
    const settings = readSettings();
    setBusy(true, "Existing titles check ho rahe hain...");
    try {
      await loadExistingTitles();
      showStatus("10 fresh topic ideas ban rahe hain...", "");
      const data = await callApi({
        action: "topics",
        ...settings,
        ...existingPayload()
      });
      const existing = new Set(state.existingTitles.map(normTitle));
      const seen = new Set();
      const topics = (Array.isArray(data.topics) ? data.topics : [])
        .map(t => typeof t === "string" ? { title: t, category: settings.category } : t)
        .filter(t => t && t.title)
        .map(t => ({ title: clamp(t.title, 180), category: CATEGORIES.includes(t.category) ? t.category : settings.category }))
        .filter(t => {
          const k = normTitle(t.title);
          if (!k || existing.has(k) || seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .slice(0, 10);
      renderTopics(topics);
      if (topics.length) {
        const extra = topics.length < 10 ? " (" + topics.length + " mile; dobara suggest karo)" : "";
        setBusy(false, topics.length + " topics ready" + extra + ". Kisi topic par click karo.");
      } else {
        setBusy(false, "Naye topics nahi mile. Topic thoda badal kar dobara try karo.");
      }
    } catch (e) {
      setBusy(false, "");
      showStatus(e.message || "Topics nahi ban paaye. Dobara try karo.", "err");
    }
  }

  function revokeCoverPreview() {
    if (state.coverPreviewUrl) {
      try { URL.revokeObjectURL(state.coverPreviewUrl); } catch (e) {}
      state.coverPreviewUrl = "";
    }
  }

  function renderSuggestedCover() {
    const box = $("#aibCoverPreview");
    revokeCoverPreview();
    state.coverWidth = null;
    state.coverHeight = null;
    if (!box) return;
    const url = state.coverSuggested;
    if (!url) {
      box.textContent = "No image";
      return;
    }
    box.innerHTML = '<img src="' + esc(url) + '" alt="' + esc(val("aibCoverAlt") || "Cover preview") + '">';
    const previewImg = box.querySelector("img");
    if (previewImg) previewImg.onerror = function () {
      if (state.coverFile) return;
      const fb = fallbackCoverFor(val("aibTitle"), val("aibCategoryResult"));
      if (fb && state.coverSuggested !== fb) {
        state.coverSuggested = fb;
        renderSuggestedCover();
      }
    };
    try {
      const probe = new Image();
      probe.onload = function () {
        if (!state.coverFile && state.coverSuggested === url) {
          state.coverWidth = probe.naturalWidth;
          state.coverHeight = probe.naturalHeight;
        }
      };
      probe.src = url;
    } catch (e) {}
  }

  function applyArticle(a) {
    if (!a || typeof a !== "object") throw new Error("AI ne article nahi diya. Dobara try karo.");
    if (!a.title && !a.content) throw new Error("AI ka jawab khali tha. Dobara try karo.");
    const category = CATEGORIES.includes(a.category) ? a.category : (val("aibCategory") || CATEGORIES[0]);
    const keywords = Array.isArray(a.keywords) ? a.keywords.join(", ") : String(a.keywords || "");
    const words = wordCount(a.content || "");
    const title = clamp(a.title || "", 120);
    const metaTitle = smartClamp(a.meta_title || (title.length + 14 <= 60 ? title + " | Naina Jangra" : title), 60);
    setVal("aibTitle", title);
    setVal("aibSlug", slugify(a.slug || a.title || ""));
    setVal("aibCategoryResult", category);
    setVal("aibExcerpt", smartClamp(a.excerpt || "", 160));
    setVal("aibMetaTitle", metaTitle);
    setVal("aibMeta", smartClamp(a.meta_description || a.excerpt || "", 160));
    setVal("aibRead", Math.max(1, Math.min(60, Number(a.read_time) || Math.max(1, Math.ceil(words / 200)))));
    setVal("aibKeywords", clamp(keywords, 300));
    setVal("aibCoverAlt", smartClamp(a.cover_alt || ((title || "Article") + " — featured image"), 140));
    setVal("aibContent", String(a.content || "").trim());
    setVal("aibFaqs", faqsToText(a.faqs));
    state.coverSuggested = /^(\/|https?:\/\/)/i.test(String(a.cover_url || "")) ? String(a.cover_url) : fallbackCoverFor(title, category);
    state.coverFile = null;
    const coverInput = $("#aibCover");
    if (coverInput) coverInput.value = "";
    const review = $("#aibReview");
    if (review) review.checked = false;
    $("#aibResult").hidden = false;
    state.resultVisible = true;
    $("#aibLive").className = "aib-live";
    $("#aibLive").textContent = "";
    renderSuggestedCover();
    const result = $("#aibResult");
    if (result) setTimeout(() => result.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  async function generateArticle() {
    if (state.busy) return;
    const settings = readSettings();
    if (!settings.topic) {
      showStatus("Pehle topic ya keyword likho (ya Suggest 10 topics use karo).", "err");
      $("#aibTopic").focus();
      return;
    }
    setBusy(true, "Article likha ja raha hai...");
    try {
      await loadExistingTitles();
      const data = await callApi({
        action: "generate",
        ...settings,
        ...existingPayload()
      });
      applyArticle(data.article);
      setBusy(false, "Article ready. Fields edit karke Save as draft ya Publish dabao.");
    } catch (e) {
      setBusy(false, "");
      showStatus(e.message || "Article generate nahi hua. Typed text safe hai, dobara try karo.", "err");
    }
  }

  function articleFromForm() {
    const title = val("aibTitle").trim();
    const content = val("aibContent").trim();
    const slug = slugify(val("aibSlug") || title);
    const keywords = val("aibKeywords").split(",").map(x => x.trim()).filter(Boolean);
    const words = wordCount(content);
    const metaTitle = smartClamp(val("aibMetaTitle") || (title.length + 14 <= 60 ? title + " | Naina Jangra" : title), 60);
    const metaDescription = smartClamp(val("aibMeta") || val("aibExcerpt") || content.replace(/^\s*#{1,6}\s+/gm, ""), 160);
    const excerpt = smartClamp(val("aibExcerpt") || content.replace(/^\s*#{1,6}\s+/gm, ""), 160);
    const coverAlt = smartClamp(val("aibCoverAlt") || ((title || "Article") + " — featured image"), 140);
    return {
      title: clamp(title, 120),
      slug,
      category: val("aibCategoryResult") || val("aibCategory") || CATEGORIES[0],
      excerpt,
      meta_title: metaTitle,
      meta_description: metaDescription,
      keywords,
      cover_alt: coverAlt,
      read_time: Math.max(1, Math.min(60, Number(val("aibRead")) || Math.max(1, Math.ceil(words / 200)))),
      content,
      faqs: faqsFromText(val("aibFaqs")),
      image_query: ""
    };
  }

  async function improveArticle() {
    if (state.busy) return;
    if (!state.resultVisible) {
      showStatus("Pehle article generate karo, phir Improve dabao.", "err");
      return;
    }
    const instruction = val("aibInstruction").trim();
    if (!instruction) {
      showStatus("Improve ke liye instruction likho, e.g. 'make it shorter'.", "err");
      $("#aibInstruction").focus();
      return;
    }
    const article = articleFromForm();
    if (!article.content) {
      showStatus("Content khali hai. Pehle article generate karo.", "err");
      return;
    }
    setBusy(true, "Article improve ho raha hai...");
    try {
      const data = await callApi({
        action: "improve",
        instruction,
        article,
        ...readSettings()
      });
      applyArticle(data.article);
      setBusy(false, "Improve ho gaya. Dobara check karke save karo.");
    } catch (e) {
      setBusy(false, "");
      showStatus(e.message || "Improve nahi hua. Existing article safe hai.", "err");
    }
  }

  async function findDuplicate(article) {
    const db = getDb();
    const { data, error } = await db.from("blog_posts").select("id,title,slug,meta_title,excerpt,content").limit(500);
    if (error) throw new Error("Duplicate check failed: " + error.message);
    const rows = Array.isArray(data) ? data : [];
    state.existingPosts = rows;
    state.existingTitles = rows.map(x => x && x.title).filter(Boolean);
    state.existingSlugs = rows.map(x => x && x.slug).filter(Boolean);
    state.existingMetaTitles = rows.map(x => x && x.meta_title).filter(Boolean);
    const slug = slugify(article.slug);
    const titleKey = normTitle(article.title);
    const metaKey = normTitle(article.meta_title);
    const excerptKey = normTitle(article.excerpt);
    const contentKey = normTitle(article.content).slice(0, 1800);
    for (const row of rows) {
      if (slug && slugify(row.slug) === slug) return "Yeh slug pehle se use ho raha hai: /blog/" + row.slug;
    }
    for (const row of rows) {
      if (titleKey && normTitle(row.title) === titleKey) return "Yeh title pehle se hai: " + row.title;
      if (metaKey && normTitle(row.meta_title) === metaKey) return "Yeh meta title pehle se use ho raha hai: " + row.meta_title;
      if (metaKey && normTitle(row.title) === metaKey) return "Yeh meta title doosre post ke title se milta hai: " + row.title;
      if (article.title && row.title && titleSimilarity(row.title, article.title) >= 0.85) return "Yeh title pehle se maujood article se bahut milta-julta hai: " + row.title;
    }
    if (excerptKey.length > 25) {
      for (const row of rows) {
        if (!row.excerpt) continue;
        if (normTitle(row.excerpt) === excerptKey) return "Yeh excerpt/summary pehle se doosre post mein hai: " + row.title;
        if (titleSimilarity(row.excerpt, article.excerpt) >= 0.9) return "Content summary doosre post se bahut milta-julta hai: " + row.title;
      }
    }
    if (contentKey.length > 180) {
      for (const row of rows) {
        if (!row.content) continue;
        const rowKey = normTitle(row.content).slice(0, 1800);
        if (rowKey.length > 180 && (rowKey === contentKey || titleSimilarity(rowKey, contentKey) >= 0.94)) {
          return "Yeh content pehle se doosre post mein hai: " + (row.title || row.slug);
        }
      }
    }
    return "";
  }

  function onCoverChange() {
    const input = $("#aibCover");
    const file = input && input.files && input.files[0];
    const box = $("#aibCoverPreview");
    revokeCoverPreview();
    state.coverWidth = null;
    state.coverHeight = null;
    if (!file) {
      state.coverFile = null;
      renderSuggestedCover();
      return;
    }
    if (!/^image\//i.test(file.type)) {
      state.coverFile = null;
      if (box) box.innerHTML = "Image only";
      showStatus("Cover ke liye image file select karo.", "err");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      state.coverFile = null;
      if (box) box.innerHTML = "Max 5MB";
      showStatus("Cover image 5MB se choti honi chahiye.", "err");
      return;
    }
    state.coverFile = file;
    state.coverPreviewUrl = URL.createObjectURL(file);
    if (box) box.innerHTML = '<img src="' + esc(state.coverPreviewUrl) + '" alt="' + esc(val("aibCoverAlt") || "Cover preview") + '">';
    try {
      const probe = new Image();
      probe.onload = function () {
        if (state.coverFile === file) {
          state.coverWidth = probe.naturalWidth;
          state.coverHeight = probe.naturalHeight;
        }
      };
      probe.src = state.coverPreviewUrl;
    } catch (e) {}
  }

  function measureImage(src) {
    return new Promise(resolve => {
      let settled = false;
      const finish = value => { if (!settled) { settled = true; resolve(value); } };
      const timer = setTimeout(() => finish(null), 8000);
      try {
        const im = new Image();
        im.onload = () => { clearTimeout(timer); finish({ width: im.naturalWidth, height: im.naturalHeight }); };
        im.onerror = () => { clearTimeout(timer); finish(null); };
        im.src = src;
      } catch (e) { clearTimeout(timer); finish(null); }
    });
  }

  async function uploadCover() {
    const file = state.coverFile;
    if (!file) return "";
    if (file.size > 5 * 1024 * 1024) throw new Error("Cover image 5MB se choti honi chahiye.");
    const db = getDb();
    const safeName = file.name.replace(/[^\w.-]/g, "_").slice(-80) || "cover.jpg";
    const path = "blog/" + Date.now() + "-" + safeName;
    const { error } = await db.storage.from("media").upload(path, file, { upsert: true, contentType: file.type || "image/jpeg" });
    if (error) throw new Error("Cover upload nahi hua: " + error.message);
    return db.storage.from("media").getPublicUrl(path).data.publicUrl;
  }

  async function saveArticle(published) {
    if (state.busy) return;
    const article = articleFromForm();
    if (!article.title) {
      showStatus("Title khali hai.", "err");
      $("#aibTitle").focus();
      return;
    }
    if (!article.content) {
      showStatus("Content khali hai.", "err");
      $("#aibContent").focus();
      return;
    }
    article.slug = slugify(article.slug || article.title);
    setVal("aibSlug", article.slug);
    if (!article.slug) {
      showStatus("Slug nahi ban raha. Title badal kar try karo.", "err");
      return;
    }
    if (published) {
      const reviewBox = $("#aibReview");
      if (!reviewBox || !reviewBox.checked) {
        showStatus("Publish se pehle human review checkbox tick karo: facts, links, image aur SEO fields check karo.", "err");
        if (reviewBox) { reviewBox.focus(); try { reviewBox.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {} }
        return;
      }
      const words = wordCount(article.content);
      if (words < 280) {
        showStatus("Publish ke liye article kam se kam 280 words ka hona chahiye (abhi " + words + " words). Pehle content complete karo.", "err");
        const contentBox = $("#aibContent");
        if (contentBox) contentBox.focus();
        return;
      }
    }
    setBusy(true, published ? "Post publish ho rahi hai..." : "Draft save ho raha hai...");
    try {
      const dup = await findDuplicate(article);
      if (dup) throw new Error(dup + " — title, slug ya meta title badal kar dobara save karo.");
      const coverUrl = await uploadCover();
      let finalCover = coverUrl || state.coverSuggested || "";
      let usedFallback = false;
      if (finalCover && !/^\/assets\/images\/blog\/.+\.(?:jpe?g|png|webp)$/i.test(finalCover)) {
        const ok = await imageLoads(finalCover, 9000);
        if (!ok) {
          finalCover = fallbackCoverFor(article.title, article.category);
          usedFallback = true;
        }
      }
      if (!finalCover) {
        finalCover = fallbackCoverFor(article.title, article.category);
        usedFallback = true;
      }
      let dims = null;
      if (coverUrl && !usedFallback) {
        dims = (state.coverWidth && state.coverHeight)
          ? { width: state.coverWidth, height: state.coverHeight }
          : await measureImage(state.coverPreviewUrl || coverUrl);
      } else if (!usedFallback && state.coverWidth && state.coverHeight) {
        dims = { width: state.coverWidth, height: state.coverHeight };
      } else {
        dims = await measureImage(finalCover);
      }
      if ((!dims || !dims.width || !dims.height) && /naina-portrait\.webp$/i.test(finalCover)) {
        dims = { width: 600, height: 600 };
      } else if (!dims || !dims.width || !dims.height) {
        dims = { width: 1200, height: 630 };
      }
      if (usedFallback) state.coverSuggested = finalCover;
      const db = getDb();
      const settings = readSettings();
      const row = {
        title: article.title,
        slug: article.slug,
        category: article.category,
        excerpt: article.excerpt,
        content: article.content,
        cover_url: finalCover,
        cover_image_url: finalCover,
        cover_alt: article.cover_alt,
        cover_image_alt: article.cover_alt,
        read_time: article.read_time,
        reading_time: article.read_time,
        published: !!published,
        status: published ? "published" : "draft",
        meta_title: article.meta_title,
        meta_description: article.meta_description,
        tags: article.keywords.join(", "),
        author_name: "Naina Jangra",
        language: settings.language === "hinglish" ? "hi-Latn" : "en-IN"
      };
      if (Array.isArray(article.faqs) && article.faqs.length) row.faqs = article.faqs;
      if (dims && dims.width && dims.height) {
        row.cover_image_width = dims.width;
        row.cover_image_height = dims.height;
      }
      if (settings.focusKeyword) row.focus_keyword = clamp(settings.focusKeyword, 90);
      if (published) row.published_at = new Date().toISOString();
      let lastError = null;
      for (let attempt = 0; attempt < 16; attempt++) {
        const { error } = await db.from("blog_posts").insert(row);
        if (!error) { lastError = null; break; }
        lastError = error;
        const msg = error.message || "";
        const missing = /Could not find the '([^']+)' column/i.exec(msg) ||
          /column "([^"]+)" of relation/i.exec(msg) ||
          /column "([^"]+)" does not exist/i.exec(msg) ||
          /'([^']+)' column/i.exec(msg);
        if (missing && Object.prototype.hasOwnProperty.call(row, missing[1])) {
          delete row[missing[1]];
          continue;
        }
        break;
      }
      if (lastError) {
        if (/duplicate|unique/i.test(lastError.message || "")) {
          throw new Error("Yeh slug pehle se database mein hai. Slug badal kar try karo.");
        }
        throw new Error("Save nahi hua: " + lastError.message);
      }
      state.lastSlug = article.slug;
      setBusy(false, "");
      state.coverFile = null;
      state.coverSuggested = "";
      state.coverWidth = null;
      state.coverHeight = null;
      revokeCoverPreview();
      const coverInput = $("#aibCover");
      if (coverInput) coverInput.value = "";
      const reviewBox = $("#aibReview");
      if (reviewBox) reviewBox.checked = false;
      closeModal();
      appToast(published ? "Post publish ho gayi ✅" : "Draft save ho gaya ✅");
      showLiveLink(article.slug, published);
      try {
        if (location.hash !== "#blog") location.hash = "#blog";
        if (typeof route === "function") setTimeout(route, 60);
      } catch (e) {}
    } catch (e) {
      setBusy(false, "");
      showStatus(e.message || "Save nahi hua. Tumhara text safe hai.", "err");
    }
  }

  function showLiveLink(slug, published) {
    const old = document.getElementById("aibFixedLink");
    if (old) old.remove();
    const box = document.createElement("div");
    box.id = "aibFixedLink";
    box.className = "aib-fixed-link";
    const href = "/blog/" + encodeURIComponent(slug);
    box.innerHTML = published
      ? '✅ Post live: <a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(href) + '</a><button type="button" aria-label="Close">✕</button>'
      : '✅ Draft saved: <b>' + esc(slug) + '</b> (publish hone ke baad live hoga)<button type="button" aria-label="Close">✕</button>';
    box.querySelector("button").addEventListener("click", () => box.remove());
    document.body.appendChild(box);
    setTimeout(() => { if (box.isConnected) box.remove(); }, published ? 15000 : 8000);
  }

  function init() {
    try {
      createFab();
      createModal();
      syncFab();
      const observer = new MutationObserver(syncFab);
      observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      window.addEventListener("keydown", e => {
        if (e.key === "Escape" && state.modal && !state.modal.hidden) closeModal();
      });
    } catch (e) {
      console.error("AI Blog Agent init failed:", e);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
