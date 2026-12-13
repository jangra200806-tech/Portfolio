/* ============================================================================
   AI BLOG AGENT - Complete 25-field system with system prompt rules
   ============================================================================ */

// Blog categories from your guide
const BLOG_CATEGORIES = [
  "Web Development",
  "AI",
  "Video Editing",
  "Digital Marketing"
];

// Languages
const BLOG_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "hinglish", label: "Hinglish" }
];

const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

// Helper: safely convert any Groq response value to text string
function toText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.map(item => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        return item.text || item.content || item.reasoning || JSON.stringify(item);
      }
      return String(item);
    }).join("\n");
  }
  if (typeof value === "object") {
    return value.text || value.content || value.reasoning || value.reasoning_content || JSON.stringify(value);
  }
  return String(value);
}

// Safe DOM helpers - return fallback if element doesn't exist (for Auto Create mode)
function getVal(id, fallback = "") {
  const el = document.getElementById(id);
  return (el && typeof el.value !== "undefined") ? el.value : fallback;
}
function setVal(id, value) {
  const el = document.getElementById(id);
  if (el && typeof el.value !== "undefined") el.value = value;
}

// Build payload object from state (for Auto Create) or DOM (for wizard)
function buildSavePayload(s, published, isDraft = false) {
  const title = s.title_options?.[s.selected_title_index] || s.topic;
  const finalTitle = (getVal("aiFinalTitle", title) || title).trim();
  const finalSlug = (getVal("aiSlugFinal", s.slug) || s.slug || slugify(title)).trim().toLowerCase();
  
  if (!finalTitle || !s.article) { throw new Error("Title and content required"); }
  if (s.cover_url) {
    const altWords = (s.cover_alt || "").split(/\s+/).filter(Boolean).length;
    if (altWords < 5 || altWords > 15) { throw new Error("Cover Alt Text 5–15 words required"); }
  }
  
  // Calculate reading time from article word count
  const wordCount = (s.article || "").replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));
  
  const canonicalUrl = `https://naina-jangra.vercel.app/blog/${finalSlug}`;
  
  return {
    title: finalTitle,
    focus_keyword: s.focus_keyword || "",
    experience_notes: s.experience_notes || "",
    target_reader: s.target_reader || "",
    language: s.language || "en",
    slug: finalSlug,
    category: s.category || "Web Development",
    tags: s.tags || "",
    excerpt: s.excerpt || "",
    content: s.article || "",
    cover_image_url: s.cover_url || "",
    cover_image_alt: s.cover_alt || "",
    cover_url: s.cover_url || "",
    cover_alt: s.cover_alt || "",
    headings: s.headings_json || aiHeadingsJson(),
    faqs: s.faq || "[]",
    faq: s.faq || "[]",
    internal_links: JSON.stringify(s.internal_links || []),
    facts_to_check: JSON.stringify(s.facts_to_check || []),
    facts_checked: JSON.stringify(s.facts_checked || []),
    facts_checked_ok: s.facts_checked_ok === true,
    reading_time: readingTime,
    read_time: readingTime,
    meta_title: s.meta_title || finalTitle,
    meta_description: s.meta_description || "",
    canonical_url: canonicalUrl,
    hide_from_google: s.hide_from_google || false,
    author_name: s.author || "Naina Jangra",
    author: s.author || "Naina Jangra",
    blogger_publish: s.blogger_publish === true,
    blogger_post_id: s.blogger_post_id || "",
    blogger_status: s.blogger_status || "",
    published_at: published ? (s.published_at || new Date().toISOString()) : null,
    scheduled_at: s.status === "scheduled" ? (s.publish_at || null) : null,
    publish_at: s.status === "scheduled" ? (s.publish_at || null) : null,
    status: published ? "published" : (s.status || "draft"),
    published: published ? true : (s.status === "published"),
    sort: 0,
    updated_at: new Date().toISOString()
  };
}

// Core save function - takes payload object, no DOM access
async function aiSavePost(payload, published = false) {
  // Check slug uniqueness (unless editing same post)
  if (!payload.editingId) {
    const { data } = await sb.from("blog_posts").select("id").eq("slug", payload.slug).maybeSingle();
    if (data) { throw new Error("Slug already exists. Please change it."); }
  }
  
  // Prepare full post object
  const o = { ...payload };
  // Remove editingId from payload as it's not a DB column
  delete o.editingId;
  // Remove undefined/empty
  Object.keys(o).forEach(k => { if (o[k] === undefined || o[k] === "") delete o[k]; });
  
  const btn = (typeof event !== "undefined" && event.target) || document.querySelector("#publishBtn");
  if (btn) { btn.disabled = true; btn.textContent = published ? "Publishing…" : (payload.status === "scheduled" ? "Scheduling…" : "Saving…"); }
  const resultDiv = $("#aiResult");
  if (resultDiv) resultDiv.innerHTML = "";
  
  try {
    // Handle cover file upload if present (only in normal mode)
    let finalCoverUrl = payload.cover_image_url;
    const coverFileEl = document.getElementById("aiCoverFile");
    const coverFile = coverFileEl?.files?.[0];
    if (coverFile) {
      const compressed = await compressImage(coverFile, 1200, 630, 0.8);
      const p = `blog/${Date.now()}-${coverFile.name.replace(/[^\w.-]/g, "_")}`;
      const u = await sb.storage.from("blog-images").upload(p, compressed, { upsert: true });
      if (u.error) throw u.error;
      finalCoverUrl = sb.storage.from("blog-images").getPublicUrl(p).data.publicUrl;
      o.cover_url = finalCoverUrl;
      o.cover_image_url = finalCoverUrl;
    }
    
    let r;
    if (payload.editingId) {
      for (let n = 0; n < 6; n++) {
        r = await sb.from("blog_posts").update(o).eq("id", payload.editingId);
        const c = /'(\w+)' column/.exec(r.error?.message || "");
        if (c && c[1] in o) delete o[c[1]]; else break;
      }
    } else {
      for (let n = 0; n < 6; n++) {
        r = await sb.from("blog_posts").insert(o);
        const c = /'(\w+)' column/.exec(r.error?.message || "");
        if (c && c[1] in o) delete o[c[1]]; else break;
      }
    }
    
    if (r.error) throw r.error;
    
    const isPublished = published || payload.status === "published";
    const isScheduled = payload.status === "scheduled";
    
    // Push to Blogger if requested (draft by default - safe)
    let bloggerResult = null;
    if (payload.blogger_publish === true) {
      try {
        const tags = Array.isArray(payload.tags) ? payload.tags : (String(payload.tags || "").split(",").map(t => t.trim()).filter(Boolean));
        bloggerResult = await publishToBlogger(payload.title, payload.content || "", tags, !isPublished);
        aiState.blogger_post_id = bloggerResult.id || "";
        aiState.blogger_status = bloggerResult.status || (isDraft ? "DRAFT" : "LIVE");
      } catch (blogErr) {
        console.error("Blogger push failed:", blogErr);
        // Don't fail the whole save if Blogger fails - just show warning
        if (resultDiv) {
          resultDiv.innerHTML += `<div class="ai-error" style="margin-top:8px">⚠️ Blogger push failed: ${esc(blogErr.message)}</div>`;
        }
      }
    }
    
    toast(isPublished ? "Published!" : (isScheduled ? "Scheduled!" : "Saved as draft!"));
    if (resultDiv) {
      const bloggerMsg = bloggerResult ? `<div class="ai-success" style="margin-top:8px">📯 Blogger: ${bloggerResult.status === "DRAFT" ? "Draft created" : "Published"} • <a href="${esc(bloggerResult.url || "#")}" target="_blank" rel="noopener">View on Blogger</a></div>` : "";
      resultDiv.innerHTML = `<div class="ai-success">✅ ${isPublished ? "Published" : (isScheduled ? "Scheduled" : "Draft saved")} successfully! <a href="#blog_mgr" onclick="location.hash='#blog_mgr';setTimeout(()=>route(),100)">View in Blog Manager →</a></div>${bloggerMsg}`;
    }
    
    // Reset state
    aiState = { step: 1, topic: "", focus_keyword: "", experience_notes: "", target_reader: "", language: "en", audience: "beginners", tone: "friendly", wordCount: "1500", model: DEFAULT_GROQ_MODEL, outline: "", refinedOutline: "", headings_json: "", article: "", title_options: [], selected_title_index: 0, slug: "", category: "Web Development", read_time: 5, cover_url: "", cover_alt: "", og_image: "", og_title: "", og_description: "", twitter_card: "summary_large_image", twitter_title: "", twitter_description: "", twitter_image: "", meta_title: "", meta_description: "", schema_type: "BlogPosting", tags: "", faq: "", facts_to_check: [], facts_checked: [], internal_links: [], related_posts: "", author_override: "", publish_at: "", published_at: "", status: "draft", hide_from_google: false, seo_score: 0, slug_unique: null, slug_checked_slug: "", facts_checked_ok: false, read_once: false, images_own: false, editingId: null, canonical_url: "", author: "Naina Jangra", blogger_publish: false, blogger_post_id: "", blogger_status: "", blogger_connected: null };
    
    setTimeout(() => { aiState.step = 1; renderAiStep(); }, 1500);
    return { success: true, slug: payload.slug, title: payload.title };
  } catch (e) {
    if (resultDiv) resultDiv.innerHTML = `<div class="ai-error">❌ Error: ${esc(e.message)}</div>`;
    toast("Error: " + e.message);
    throw e;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = published ? "Publish Now" : (payload.status === "scheduled" ? "Schedule" : "Save as Draft"); }
  }
}

// AI Models (Groq - free/cheap)
const AI_MODELS = [
  { id: "openai/gpt-oss-120b", name: "GPT-OSS 120B (Groq) - Best Quality" },
  { id: "openai/gpt-oss-20b", name: "GPT-OSS 20B (Groq) - Ultra Fast" },
  { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B (Groq) - Balanced" },
  { id: "gemma2-9b-it", name: "Gemma 2 9B (Groq) - Lightweight" }
];

// Scoped styles for the AI Blog Agent dashboard.
(function injectAiStyles(){
  if(document.getElementById('aiBlogStyles'))return;
  const st=document.createElement('style');
  st.id='aiBlogStyles';
  st.textContent=`
  .ai-blog{display:grid;gap:16px;padding-bottom:28px}
  .ai-blog .ai-progress{display:flex;align-items:center;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 16px}
  .ai-blog .ai-progress .bar{flex:1;height:8px;border-radius:99px;background:var(--soft);overflow:hidden}
  .ai-blog .ai-progress .bar>div{height:100%;background:var(--grad);border-radius:99px;transition:width .3s}
  .ai-blog .ai-progress span{font-size:.78rem;color:var(--mut);font-weight:600;white-space:nowrap}
  .ai-blog .ai-step{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px;box-shadow:0 10px 30px rgba(120,90,60,.08)}
  .ai-blog .ai-step h4{display:flex;align-items:center;gap:10px;margin:0 0 14px;font-size:1.05rem;color:var(--tx)}
  .ai-blog .ai-step h4 .num,.ai-blog .ai-progress .num{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:.78rem;font-weight:800;background:var(--grad);color:#fff;flex:none}
  .ai-blog .ai-step label{display:block;margin:12px 0 6px;font-size:.82rem;font-weight:600;color:var(--mut)}
  .ai-blog .ai-step input[type=text],.ai-blog .ai-step input[type=url],.ai-blog .ai-step input[type=datetime-local],.ai-blog .ai-step select,.ai-blog .ai-step textarea{width:100%;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--tx);font:500 .92rem Poppins,sans-serif}
  .ai-blog .ai-step textarea{min-height:92px;resize:vertical;line-height:1.6}
  .ai-blog .ai-step input:focus,.ai-blog .ai-step select:focus,.ai-blog .ai-step textarea:focus{outline:none;border-color:var(--t1);box-shadow:0 0 0 3px #D94F8018}
  .ai-blog .ai-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
  .ai-blog .ai-card{border:1px solid var(--line);background:var(--bg);border-radius:14px;padding:14px}
  .ai-blog .ai-card h5{margin:0 0 8px;font-size:.86rem;color:var(--tx)}
  .ai-blog .ai-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
  .ai-blog .ai-actions .btn{flex:0 1 auto}
  .ai-blog .hint{font-size:.74rem;color:var(--mut);font-weight:400;margin-top:4px}
  .ai-blog .req{color:var(--bad)}
  .ai-blog .char-count{float:right;font-size:.72rem;color:var(--mut);font-weight:600}
  .ai-blog .ai-tokens{font-size:.76rem;color:var(--mut);margin-top:8px}
  .ai-blog .ai-fact{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:start;padding:8px 0;border-bottom:1px dashed var(--line)}
  .ai-blog .ai-fact:last-child{border-bottom:0}
  .ai-blog .ai-fact input[type=text]{padding:7px 9px;font-size:.84rem}
  .ai-blog .ai-fact .btn.del{padding:6px 10px;font-size:.74rem;border-radius:10px}
  .ai-blog .seo-checklist{background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:16px}
  .ai-blog .seo-checklist h5{margin:0 0 12px;font-size:1rem}
  .ai-blog .checklist{display:grid;gap:6px}
  .ai-blog .check-item{display:flex;gap:8px;align-items:flex-start;font-size:.82rem;padding:4px 0;border:0;background:none;text-align:left;width:100%;cursor:pointer;font:inherit;color:inherit}
  .ai-blog .check-item:hover{background:var(--soft);border-radius:8px}
  .ai-blog .check-icon{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:.7rem;flex:none;font-weight:800}
  .ai-blog .check-item.pass .check-icon{background:#D8F5E3;color:#15803D}
  .ai-blog .check-item.fail .check-icon{background:#FEE2E2;color:#B91C1C}
  .ai-blog .tag-suggestions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .ai-blog .tag-suggestion{padding:4px 10px;border-radius:20px;border:1px solid var(--line);background:var(--bg);color:var(--mut);font-size:.72rem;cursor:pointer}
  .ai-blog .publish-summary{background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:16px;margin-bottom:14px}
  .ai-blog .publish-summary p{margin:4px 0;font-size:.86rem}
  .ai-blog .ai-success,.ai-blog .ai-error{margin-top:12px;padding:12px 14px;border-radius:12px;font-size:.86rem}
  .ai-blog .ai-success{background:#D8F5E3;color:#15803D}
  .ai-blog .ai-error{background:#FEE2E2;color:#B91C1C}
  .ai-blog .ai-loading{display:inline-block;width:14px;height:14px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:aiSpin .7s linear infinite;vertical-align:-2px;margin-right:6px}
  .ai-blog .ai-drop{border:1px dashed var(--line);border-radius:14px;padding:16px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;background:var(--bg);transition:border-color .2s,background .2s}
  .ai-blog .ai-drop.drag{border-color:var(--t1);background:var(--soft)}
  .ai-blog .ai-progress-line{margin-top:8px}
  .ai-blog .ai-progress-bar{height:8px;border-radius:99px;background:var(--soft);overflow:hidden}
  .ai-blog .ai-progress-bar>div{height:100%;background:var(--grad);border-radius:99px;transition:width .25s}
  .ai-blog .ai-preview{margin-top:10px;display:grid;gap:8px}
  .ai-blog .ai-preview img{max-width:100%;max-height:300px;object-fit:contain;border-radius:12px;border:1px solid var(--line);background:var(--bg)}
  .ai-blog .ai-placeholder{padding:18px;border:1px dashed var(--line);border-radius:12px;color:var(--mut);font-size:.82rem;text-align:center;background:var(--bg)}
  .ai-blog .ai-error:empty{display:none}
  @keyframes aiSpin{to{transform:rotate(360deg)}}
  @media(max-width:640px){.ai-blog .ai-step{padding:16px}.ai-blog .ai-grid{grid-template-columns:1fr}.ai-blog .ai-actions .btn{width:100%}.ai-blog .ai-fact{grid-template-columns:24px 1fr}.ai-blog .ai-fact .btn.del{grid-column:2}.ai-blog .ai-drop{flex-direction:column;align-items:stretch}}
  `;
  document.head.appendChild(st);
})();

// 8-step workflow
const AI_STEPS = [
  { n: 1, t: "Topic & Keywords", desc: "Enter topic, focus keyword, experience notes, target reader, language" },
  { n: 2, t: "Generate Outline", desc: "AI creates structured outline with H2/H3 headings" },
  { n: 3, t: "Refine Outline", desc: "Edit and approve outline before writing" },
  { n: 4, t: "Write Article", desc: "AI writes full article with your experience notes integrated" },
  { n: 5, t: "SEO Fields", desc: "AI fills title (3 options), slug, meta, excerpt, tags, alt text, FAQs" },
  { n: 6, t: "Media & Links", desc: "Cover image, OG/Twitter cards, internal links from published blogs" },
  { n: 7, t: "Review & Checklist", desc: "SEO score, facts verification, publish checklist" },
  { n: 8, t: "Publish / Schedule", desc: "Save as draft, publish now, or schedule for later" }
];

// System prompt with ALL rules from your guide
const AI_SYSTEM_PROMPT = `You are an AI blog writer for Naina Jangra, a BCA student and web developer from Kaithal, Haryana.

CRITICAL RULES - NEVER VIOLATE:
1. NO FAKE FACTS: Never invent numbers, studies, quotes, prices, dates. Every factual claim MUST go in "facts_to_check" list.
2. USE EXPERIENCE NOTES: Integrate the user's "experience_notes" at least 2 times in the article. Never invent experience.
3. INDIAN CONTEXT: Use metres, kg, rupees (₹). Write for Indian audience.
4. READER-FIRST: Write for the "target_reader", not about the writer. No "the tools you develop" style.
5. FOCUS KEYWORD PLACEMENT: Title, slug, first 2-3 lines, ONE H2 heading, meta description. Don't over-repeat.
6. LENGTH RULES: Title 40-65 chars. Meta title ≤60. Meta desc 140-160. Excerpt ≤200. Article 800-1500 words.
7. STRUCTURE: One H1 (title). 5-8 H2s. H3 only where needed. H2→H3 order. Focus keyword in ONE H2.
8. INTERNAL LINKS: ONLY from user's published blogs (provided in context). If <2 published blogs, return empty array.
9. LANGUAGE: One language only (English/Hindi/Hinglish). No mixing.
10. OUTPUT: Always valid JSON matching the exact schema provided. No markdown fences.
11. NO CLICKBAIT: Honest, clear titles. No false promises.
12. FAQ: 3-5 real questions. Add FAQPage JSON-LD schema.
13. ALT TEXT: Every image needs 5-15 word descriptive alt text (no keyword stuffing).
14. SLUG: 3-6 words, lowercase, hyphens only, focus keyword included, no stop words (a, the, of, to, in).
15. SAVE AS DRAFT: Never publish. User decides when to publish.`;

let aiState = {
  step: 1,
  // Step 1: User inputs
  topic: "",
  focus_keyword: "",
  experience_notes: "",
  target_reader: "",
  language: "en",
  audience: "beginners",
  tone: "friendly",
  wordCount: "1500",
  model: DEFAULT_GROQ_MODEL,
  
  // Step 2-3: Outline
  outline: "",
  refinedOutline: "",
  headings_json: "",
  
  // Step 4: Article
  article: "",
  
  // Step 5: SEO Fields (AI fills, user edits)
  title_options: [],
  selected_title_index: 0,
  slug: "",
  meta_title: "",
  meta_description: "",
  excerpt: "",
  tags: "",
  faq: "",
  
  // Step 6: Media & Links
  cover_url: "",
  cover_alt: "",
  og_image: "",
  og_title: "",
  og_description: "",
  twitter_card: "summary_large_image",
  twitter_title: "",
  twitter_description: "",
  twitter_image: "",
  internal_links: [],
  
  // Step 7: Review
  facts_to_check: [],
  facts_checked: [],
  facts_checked_ok: false,
  seo_score: 0,
  slug_unique: null,
  slug_checked_slug: "",
  read_time: 5,
  category: "Web Development",
  
  // Step 8: Publish
  status: "draft",
  publish_at: "",
  published_at: "",
  hide_from_google: false,
  canonical_url: "",
  author: "Naina Jangra",
  schema_type: "BlogPosting",
  related_posts: "",
  editingId: null,
  blogger_publish: false,
  blogger_post_id: "",
  blogger_status: "",
  blogger_connected: null
};

async function aiBlog() {
  window.__sb = sb;
  $("#view").innerHTML = `<div class="ai-blog" id="aiBlog"></div>`;
  renderAiStep();
}

// ============================================================
// AUTO CREATE FULL POST (One-click from topic only)
// ============================================================
async function aiAutoCreateFullPost() {
  const topic = prompt("Enter Blog Topic for Auto Create:", "");
  if (!topic || !topic.trim()) return;
  
  console.log("[AI Auto] Auto Create started for topic:", topic);
  
  // Load experience notes from settings
  let experienceNotes = "";
  try {
    const { data: settings, error } = await sb.from("site_settings").select("ai_experience_notes").eq("id", 1).maybeSingle();
    if (error) {
      console.error("[AI Auto] site_settings query error:", error);
      throw error;
    }
    experienceNotes = settings?.ai_experience_notes || "";
    console.log("[AI Auto] Loaded experience notes:", experienceNotes ? "present" : "empty");
  } catch (e) {
    console.error("[AI Auto] Failed to load experience notes:", e);
    // Don't throw here - let it continue but we'll check later
  }
  
  // Validate experience notes - required for Auto Create
  if (!experienceNotes || !experienceNotes.trim()) {
    toast("Experience notes khaali hain, admin settings me pehle daalo");
    console.error("[AI Auto] Experience notes empty - aborting");
    return;
  }
  
  // Show loading UI
  const c = $("#aiBlog");
  if (c) {
    c.innerHTML = `
      <div class="ai-step" style="text-align:center;padding:40px">
        <div class="ai-loading" style="margin:0 auto 16px;width:40px;height:40px;border-width:3px"></div>
        <h3>Auto Create in Progress...</h3>
        <p id="autoCreateStatus" style="color:var(--mut);margin-top:8px">Starting...</p>
        <div class="ai-progress" style="margin-top:16px">
          <div class="bar"><div id="autoCreateProgress" style="width:0%"></div></div>
          <span id="autoCreateStepText">Initializing...</span>
        </div>
      </div>
    `;
  }
  
  function updateAutoCreateUI(step, total, message) {
    const pct = ((step - 1) / (total - 1)) * 100;
    const progressEl = $("#autoCreateProgress");
    const statusEl = $("#autoCreateStatus");
    const stepTextEl = $("#autoCreateStepText");
    if (progressEl) progressEl.style.width = pct + "%";
    if (statusEl) statusEl.textContent = message;
    if (stepTextEl) stepTextEl.textContent = `Step ${step} of ${total}`;
    console.log(`[AI Agent] Auto Create step ${step}/${total}:`, message);
  }
  
  // Helper: delay between steps
  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
  
  // Helper: call Groq with auto-retry for 429 and empty content
  async function autoCallGroq(prompt, maxTokens, responseFormat, stepName) {
    const isReasoningModel = (aiState.model || "").includes("gpt-oss");
    
    for (let attempt = 1; attempt <= 2; attempt++) {
      const { data: { session } } = await sb.auth.getSession();
      const res = await fetch("/api/groq", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + ((session && session.access_token) || "")
        },
        body: JSON.stringify({ 
          prompt, 
          model: aiState.model, 
          maxTokens, 
          temperature: 0.7, 
          responseFormat, 
          reasoningEffort: isReasoningModel ? "low" : undefined 
        })
      });
      const data = await res.json().catch(() => ({}));
      
      if (res.status === 429) {
        const retryMatch = (data.error || "").match(/try again in (\d+(?:\.\d+)?)s/i);
        const waitSec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) + 1 : 15;
        updateAutoCreateUI(1, 1, `Rate limited, waiting ${waitSec}s...`);
        await delay(waitSec * 1000);
        continue;
      }
      
      if (!res.ok) throw new Error(data.error || `AI API error (${res.status})`);
      
      // Use toText helper to safely convert any response format to string
      let content = toText(data.content);
      if (!content) content = toText(data.reasoning);
      if (!content) content = toText(data.reasoning_content);
      
      // Strip markdown code fences if present
      if (typeof content === "string") {
        content = content.replace(/^```(json|html)?\n?/, '').replace(/\n?```$/, '').trim();
      }
      
      console.log(`[Auto Create] ${stepName}: content_type=${typeof content}, content_length=${content?.length||0}, finish_reason=${data.finish_reason||'unknown'}`);
      
      if (!content || content.trim() === "") {
        if (data.finish_reason === 'length' && attempt === 1) {
          // retry with more tokens
          const increasedTokens = Math.min(maxTokens + 2000, 8000);
          updateAutoCreateUI(1, 1, `${stepName}: tokens exhausted, retrying with ${increasedTokens}...`);
          maxTokens = increasedTokens;
          continue;
        }
        if (attempt === 1) {
          updateAutoCreateUI(1, 1, `${stepName}: empty, retrying...`);
          continue;
        }
        throw new Error(`${stepName}: khaali aaya, dobara try karo`);
      }
      
      return content;
    }
    throw new Error(`${stepName}: failed after retries`);
  }
  
    try {
    console.log("[AI Auto] Step 1: Extract Meta - start");
    // ========== STEP 1: Extract metadata from topic ==========
    updateAutoCreateUI(1, 7, "Extracting category, keyword, target reader from topic...");
    await delay(1000);
    
    const metaPrompt = `Analyze this blog topic and extract metadata. Return JSON only.

Topic: "${topic}"

Return JSON:
{
  "focus_keyword": "2-5 word focus keyword for SEO",
  "category": "One of: Web Development, AI, Video Editing, Digital Marketing",
  "target_reader": "One specific audience line, e.g. 'Beginners learning React'",
  "language": "en"
}`;
    
    const metaResult = await autoCallGroq(metaPrompt, 500, { type: "json_object" }, "Extract Meta");
    let meta;
    try { meta = JSON.parse(metaResult.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()); }
    catch (e) { throw new Error("Failed to parse metadata: " + e.message); }
    
    // Apply defaults
    aiState.topic = topic.trim();
    aiState.focus_keyword = meta.focus_keyword || topic.split(' ').slice(0, 4).join(' ');
    aiState.category = meta.category || "Web Development";
    aiState.target_reader = meta.target_reader || "Beginners learning about " + topic;
    aiState.language = meta.language || "en";
    aiState.audience = "beginners";
    aiState.tone = "friendly";
    aiState.wordCount = "800";
    aiState.model = DEFAULT_GROQ_MODEL;
    aiState.experience_notes = experienceNotes;
    aiState.facts_checked_ok = false;
    aiState.hide_from_google = false;
    
    console.log("[AI Auto] Step 2: Generate Outline - start");
    // ========== STEP 2: Generate Outline ==========
    updateAutoCreateUI(2, 7, "Generating outline...");
    await delay(3000);
    
    const publishedBlogs = await getPublishedBlogsForLinks();
    const outlinePrompt = `You are an AI blog writer for Naina Jangra. Create a blog post OUTLINE only.

USER INPUTS:
- Topic: "${aiState.topic}"
- Focus Keyword: "${aiState.focus_keyword}"
- Experience Notes (use 2+): ${aiState.experience_notes}
- Target Reader: "${aiState.target_reader}"
- Language: ${aiState.language}
- Target Length: ~${aiState.wordCount} words
- Published Blogs for Internal Links: ${JSON.stringify(publishedBlogs).slice(0, 300)}

RETURN JSON ONLY with this exact schema:
{
  "title_options": ["Option 1 (40-65 chars, has focus keyword)", "Option 2", "Option 3"],
  "slug": "focus-keyword-short-slug",
  "outline_md": "## H1 Title\\n\\n## Introduction\\n- Hook\\n- Keyword in first lines\\n\\n## H2 Section 1\\n### H3 Sub-point\\n\\n## H2 Section 2 (contains focus keyword)\\n### H3 Sub-point\\n\\n## H2 Section 3\\n\\n## Conclusion\\n- Key takeaways\\n- CTA",
  "suggested_tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "suggested_faqs": [{"question": "Real question?", "answer": "2-4 line answer"}],
  "internal_link_suggestions": [{"slug": "existing-slug", "anchor": "anchor text", "reason": "why relevant"}],
  "facts_to_check": ["Fact 1 with number/date/name", "Fact 2"]
}`;
    
    const outlineResult = await autoCallGroq(outlinePrompt, 1200, { type: "json_object" }, "Outline");
    let outlineParsed;
    try { 
      outlineParsed = JSON.parse(outlineResult.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()); 
    } catch (e) { throw new Error("Outline parse failed: " + e.message); }
    
    aiState.title_options = outlineParsed.title_options || [];
    aiState.selected_title_index = 0;
    aiState.slug = outlineParsed.slug || "";
    aiState.outline = outlineParsed.outline_md || "";
    if (!aiState.outline || aiState.outline.trim() === "") throw new Error("Outline khaali aaya");
    aiState.refinedOutline = outlineParsed.outline_md || "";
    aiState.headings_json = "";
    aiState.tags = (outlineParsed.suggested_tags || []).join(", ");
    aiState.faq = JSON.stringify(outlineParsed.suggested_faqs || []);
    aiState.facts_to_check = outlineParsed.facts_to_check || [];
    aiState.facts_checked = outlineParsed.facts_to_check?.map(() => false) || [];
    aiState.facts_checked_ok = false;
    
    console.log("[AI Auto] Step 3: Refine Outline - start");
    // ========== STEP 3: Refine Outline (auto-approve) ==========
    updateAutoCreateUI(3, 7, "Refining outline...");
    await delay(2000);
    
    console.log("[AI Auto] Step 4: Write Article - start");
    // ========== STEP 4: Write Article ==========
    updateAutoCreateUI(4, 7, "Writing article...");
    await delay(3000);
    
    const articlePrompt = `You are an AI blog writer for Naina Jangra. Write the COMPLETE BLOG ARTICLE in HTML format.

USER INPUTS:
- Topic: "${aiState.topic}"
- Focus Keyword: "${aiState.focus_keyword}"
- Experience Notes (use 2+): ${aiState.experience_notes}
- Target Reader: "${aiState.target_reader}"
- Language: ${aiState.language}
- Target Length: ~${aiState.wordCount} words
- Approved Outline: ${aiState.refinedOutline.slice(0, 600)}
- Selected Title: ${aiState.title_options[aiState.selected_title_index] || aiState.topic}

REQUIREMENTS:
- Output ONLY HTML (h2, h3, p, ul, ol, strong, em, blockquote, img with alt)
- NO H1 (title is separate)
- Focus keyword in first 2-3 lines AND in ONE H2
- Experience notes integrated at least 2 times naturally
- Indian context (₹, metres, kg)
- 800-1500 words target
- Proper heading hierarchy H2→H3
- Reader-first language

Return ONLY the HTML content.`;
    
    const maxTokens = Math.max(4000, parseInt(aiState.wordCount) * 4 || 4000);
    const articleResult = await autoCallGroq(articlePrompt, maxTokens, { type: 'text' }, "Article");
    
    aiState.article = articleResult;
    updateTokenCount();
    
    console.log("[AI Auto] Step 5: Generate SEO Fields - start");
    // ========== STEP 5: Generate SEO Fields ==========
    updateAutoCreateUI(5, 7, "Generating SEO fields...");
    await delay(3000);
    
    const seoPrompt = `You are an AI blog writer for Naina Jangra. Generate ALL SEO fields for this article.

CONTEXT:
- Title: ${aiState.title_options[aiState.selected_title_index] || aiState.topic}
- Article: ${(aiState.article || "").slice(0, 1500)}
- Focus Keyword: ${aiState.focus_keyword}
- Category: ${aiState.category}
- Experience Notes: ${aiState.experience_notes}
- Published Blogs: ${JSON.stringify(publishedBlogs).slice(0, 300)}

RETURN JSON with exact schema:
{
  "meta_title": "Title | Naina Jangra (≤60 chars, keyword early)",
  "meta_description": "140-160 chars, compelling, has keyword",
  "excerpt": "≤200 chars, 1-2 lines for blog cards",
  "tags": "tag1, tag2, tag3, tag4, tag5",
  "cover_alt": "5-15 word descriptive alt text",
  "faq": [{"question":"Real Q?","answer":"2-4 line A"}],
  "og_title": "≤70 chars",
  "og_description": "150-160 chars",
  "twitter_title": "≤70 chars",
  "twitter_description": "150-160 chars",
  "internal_links": [{"slug":"existing","anchor":"text","reason":"why"}]
}`;
    
    const seoResult = await autoCallGroq(seoPrompt, 1500, { type: "json_object" }, "SEO Fields");
    let seoParsed;
    try { seoParsed = JSON.parse(seoResult.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()); }
    catch (e) { throw new Error("SEO parse failed: " + e.message); }
    
    aiState.meta_title = seoParsed.meta_title || "";
    aiState.meta_description = seoParsed.meta_description || "";
    aiState.excerpt = seoParsed.excerpt || "";
    aiState.tags = seoParsed.tags || "";
    aiState.cover_alt = seoParsed.cover_alt || "";
    aiState.faq = JSON.stringify(seoParsed.faq || []);
    aiState.og_title = seoParsed.og_title || "";
    aiState.og_description = seoParsed.og_description || "";
    aiState.twitter_title = seoParsed.twitter_title || "";
    aiState.twitter_description = seoParsed.twitter_description || "";
    aiState.internal_links = JSON.stringify(seoParsed.internal_links || []);
    
    console.log("[AI Auto] Step 6: Media - start");
    // ========== STEP 6: Media (optional cover image) ==========
    updateAutoCreateUI(6, 7, "Preparing media (optional)...");
    await delay(2000);
    // Cover image is optional - user can add later
    if (!aiState.cover_url) aiState.cover_url = "";
    if (!aiState.cover_alt) aiState.cover_alt = "";
    if (!aiState.og_image) aiState.og_image = aiState.cover_url;
    if (!aiState.og_title) aiState.og_title = aiState.title_options[aiState.selected_title_index] || aiState.topic;
    if (!aiState.og_description) aiState.og_description = aiState.meta_description;
    if (!aiState.twitter_card) aiState.twitter_card = "summary_large_image";
    if (!aiState.twitter_title) aiState.twitter_title = aiState.og_title;
    if (!aiState.twitter_description) aiState.twitter_description = aiState.og_description;
    if (!aiState.twitter_image) aiState.twitter_image = aiState.og_image;
    
    console.log("[AI Auto] Step 7: Review - start");
    // ========== STEP 7: Review (auto-skip, keep draft) ==========
    updateAutoCreateUI(7, 7, "Final review & saving as draft...");
    await delay(2000);
    
    // Ensure draft status and facts_checked_ok = false
    aiState.status = "draft";
    aiState.facts_checked_ok = false;
    aiState.read_once = false;
    aiState.images_own = false;
    aiState.read_time = Math.max(1, Math.ceil((aiState.article || "").replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length / 200));
    
    console.log("[AI Auto] Step 8: Checking slug uniqueness...");
    // ========== STEP 8: Check slug uniqueness & Save Draft ==========
    updateAutoCreateUI(7, 7, "Checking slug uniqueness...");
    
    // Check if the AI-generated slug already exists
    const slugCheck = await ensureUniqueSlug(aiState.slug || slugify(aiState.topic));
    aiState.slug = slugCheck.slug;
    const slugWasChanged = slugCheck.wasChanged;
    
    // Check if topic-generated slug matches an old post (duplicate content warning)
    let duplicateWarning = false;
    if (slugWasChanged) {
      const { data: oldPost } = await sb.from("blog_posts").select("title, created_at").eq("slug", slugCheck.slug.replace(/-\d+$/, '')).maybeSingle();
      if (oldPost) {
        duplicateWarning = true;
        console.warn("[AI Auto] Topic slug matches existing post:", oldPost.title, oldPost.created_at);
      }
    }
    
    aiState.canonical_url = `https://naina-jangra.vercel.app/blog/${aiState.slug}`;
    
    console.log("[AI Auto] Step 8: Save Draft - start, final slug:", aiState.slug, "changed:", slugWasChanged);
    updateAutoCreateUI(7, 7, "Saving as draft...");
    
    // Build payload from aiState and save
    const payload = buildSavePayload(aiState, false, true);
    payload.editingId = aiState.editingId || null;
    
    let saveResult;
    try {
      saveResult = await aiSavePost(payload, false);
    } catch (saveError) {
      console.error("[AI Auto] Save failed - exact error:", saveError.message);
      console.error("[AI Auto] Save failed - full error:", saveError);
      throw saveError;
    }
    
    // Show success and preview
    const c = $("#aiBlog");
    if (c) {
      c.innerHTML = `
        <div class="ai-step" style="text-align:center;padding:40px">
          <div style="font-size:48px;margin-bottom:16px">🎉</div>
          <h3>Auto Create Complete!</h3>
          <p style="color:var(--mut);margin:16px 0"><strong>${esc(saveResult.title)}</strong> saved as draft successfully.</p>
          <p style="color:var(--mut);font-size:.9rem;margin:8px 0">URL: <a href="${esc(saveResult.slug ? 'https://naina-jangra.vercel.app/blog/' + saveResult.slug : '#')}" target="_blank" style="color:var(--t1)">${esc(saveResult.slug ? 'https://naina-jangra.vercel.app/blog/' + saveResult.slug : '#')}</a></p>
          ${slugWasChanged ? `<p style="color:var(--t1);font-size:.85rem;margin:8px 0">⚠️ Slug was changed to avoid conflict: <code>${esc(saveResult.slug)}</code></p>` : ''}
          ${duplicateWarning ? `<p style="color:var(--bad);font-size:.85rem;margin:8px 0">⚠️ Ye topic purani post jaisa lag raha hai, duplicate content se bacho.</p>` : ''}
          <div class="ai-actions" style="justify-content:center;margin-top:24px">
            <button class="btn" onclick="aiPreviewBlog()">👁 Preview Blog</button>
            <button class="btn sec" onclick="aiBlog()">← Back to AI Blog Agent</button>
            <button class="btn sec" onclick="location.hash='#blog_mgr';setTimeout(()=>route(),100)">Open in Blog Manager</button>
          </div>
        </div>
      `;
    }
    
    toast("Auto Create complete! Post saved as draft.");
    
  } catch (e) {
    console.error("[AI Auto] Failed:", e);
    console.error("[AI Auto] Full error object:", JSON.stringify(e, Object.getOwnPropertyNames(e), 2));
    const c = $("#aiBlog");
    if (c) {
      c.innerHTML = `
        <div class="ai-step" style="text-align:center;padding:40px">
          <div style="font-size:48px;margin-bottom:16px">❌</div>
          <h3>Auto Create Failed</h3>
          <p style="color:var(--bad);margin:16px 0">${esc(e.message)}</p>
          <p style="color:var(--mut);font-size:.85rem">Check console for details (F12)</p>
          <div class="ai-actions" style="justify-content:center;margin-top:24px">
            <button class="btn sec" onclick="aiBlog()">← Back to AI Blog Agent</button>
          </div>
        </div>
      `;
    }
    toast("Auto Create failed: " + e.message);
  }
}

function renderAiStep() {
  console.log("[AI Agent] renderAiStep called, step:", aiState.step);
  const c = $("#aiBlog");
  if (!c) return;
  const progress = ((aiState.step - 1) / 7) * 100;
  
  c.innerHTML = `
    <div class="ai-progress">
      <div class="bar"><div style="width:${progress}%"></div></div>
      <span>Step ${aiState.step} of 8</span>
    </div>
    ${AI_STEPS.map((s, i) => `
      <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:8px;${i === aiState.step - 1 ? 'background:var(--soft);border:1px solid var(--t1)' : ''}">
        <span class="num" style="${i === aiState.step - 1 ? 'background:var(--grad);color:#fff;' : 'background:var(--line);color:var(--mut);'}">${s.n}</span>
        <div><strong>${s.t}</strong><br><small style="color:var(--mut)">${s.desc}</small></div>
      </div>
    `).join("")}
    <div id="aiStepContent"></div>
  `;
  renderAiStepContent();
}

function renderAiStepContent() {
  console.log("[AI Agent] renderAiStepContent called, step:", aiState.step);
  const c = $("#aiStepContent");
  if (!c) return;

  if (aiState.step === 1) {
    renderStep1_UserInputs(c);
  } else if (aiState.step === 2) {
    renderStep2_Outline(c);
  } else if (aiState.step === 3) {
    renderStep3_RefineOutline(c);
  } else if (aiState.step === 4) {
    renderStep4_WriteArticle(c);
  } else if (aiState.step === 5) {
    renderStep5_SEOFields(c);
  } else if (aiState.step === 6) {
    renderStep6_MediaLinks(c);
  } else if (aiState.step === 7) {
    renderStep7_ReviewChecklist(c);
  } else if (aiState.step === 8) {
    renderStep8_Publish(c);
  }
}

// ============================================================
// STEP 1: User Inputs (Fields A - User fills)
// ============================================================
function renderStep1_UserInputs(c) {
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">1</span>Topic & Keywords <span class="badge">Required</span></h4>
      
      <label>Blog Topic / Title Idea
        <input type="text" id="aiTopic" placeholder="e.g. How to build a portfolio website with AI" value="${esc(aiState.topic)}">
      </label>
      
      <label>Focus Keyword <span class="req">*</span> <span class="hint">2-5 words, unique per blog. Example: "build portfolio website"</span>
        <input type="text" id="aiFocusKeyword" placeholder="build portfolio website" value="${esc(aiState.focus_keyword)}" required>
        <div class="hint">Will check for duplicates when you proceed</div>
      </label>
      
      <label>My Experience Notes <span class="req">*</span> <span class="hint">3-5 bullet points from YOUR real experience (required)</span>
        <textarea id="aiExperienceNotes" rows="5" placeholder="- Built 3 portfolio sites for local businesses&#10;- Used AI tools to cut dev time by 50%&#10;- Clients got 2x enquiries after launch" required>${esc(aiState.experience_notes)}</textarea>
        <div class="hint">Min 3 points. These will be woven into the article at least 2 times.</div>
      </label>
      
      <label>Target Reader <span class="req">*</span> <span class="hint">One specific line. Not "everyone".</span>
        <input type="text" id="aiTargetReader" placeholder="Beginners who know basic HTML and want their first portfolio" value="${esc(aiState.target_reader)}" required>
      </label>
      
      <div class="row">
        <div>
          <label>Language <span class="req">*</span>
            <select id="aiLanguage" required>
              ${BLOG_LANGUAGES.map(l => `<option value="${l.value}" ${aiState.language === l.value ? 'selected' : ''}>${l.label}</option>`).join("")}
            </select>
          </label>
        </div>
        <div>
          <label>Category <span class="req">*</span>
            <select id="aiCategoryStep1" required>
              ${BLOG_CATEGORIES.map(c => `<option value="${c}" ${aiState.category === c ? 'selected' : ''}>${c}</option>`).join("")}
            </select>
          </label>
        </div>
      </div>

      <div class="row">
        <div>
          <label>Tone
            <select id="aiTone">
              <option value="friendly" ${aiState.tone === "friendly" ? "selected" : ""}>Friendly & Conversational</option>
              <option value="professional" ${aiState.tone === "professional" ? "selected" : ""}>Professional & Authoritative</option>
              <option value="tutorial" ${aiState.tone === "tutorial" ? "selected" : ""}>Step-by-step Tutorial</option>
              <option value="casual" ${aiState.tone === "casual" ? "selected" : ""}>Casual & Personal</option>
            </select>
          </label>
        </div>
        <div>
          <label>Target Audience
            <select id="aiAudience">
              <option value="beginners" ${aiState.audience === "beginners" ? "selected" : ""}>Beginners</option>
              <option value="intermediate" ${aiState.audience === "intermediate" ? "selected" : ""}>Intermediate</option>
              <option value="business" ${aiState.audience === "business" ? "selected" : ""}>Small Business Owners</option>
              <option value="developers" ${aiState.audience === "developers" ? "selected" : ""}>Developers</option>
            </select>
          </label>
        </div>
      </div>

      <div class="row">
        <div>
          <label>Word Count Target
            <select id="aiWordCount">
              <option value="800" ${aiState.wordCount === "800" ? "selected" : ""}>~800 words (Quick read)</option>
              <option value="1500" ${aiState.wordCount === "1500" ? "selected" : ""}>~1500 words (Standard)</option>
              <option value="2500" ${aiState.wordCount === "2500" ? "selected" : ""}>~2500 words (Comprehensive)</option>
              <option value="3500" ${aiState.wordCount === "3500" ? "selected" : ""}>~3500 words (Deep dive)</option>
            </select>
          </label>
        </div>
        <div>
          <label>AI Model
            <select id="aiModel">
              ${AI_MODELS.map(m => `<option value="${m.id}" ${aiState.model === m.id ? "selected" : ""}>${m.name}</option>`).join("")}
            </select>
          </label>
        </div>
      </div>

      <div class="ai-actions">
        <button class="btn" onclick="aiValidateStep1()">Generate Outline →</button>
        <button class="btn" style="background:var(--grad);color:#fff" onclick="aiAutoCreateFullPost()">🤖 Auto Create Full Post</button>
        <button class="btn sec" onclick="aiCheckMyBlog()">✅ Check My Blog</button>
        <button class="btn sec" onclick="aiLoadExisting()">Load Existing Post</button>
      </div>
    </div>
  `;
}

async function aiValidateStep1() {
  const topic = $("#aiTopic").value.trim();
  const focus_keyword = $("#aiFocusKeyword").value.trim();
  const experience_notes = $("#aiExperienceNotes").value.trim();
  const target_reader = $("#aiTargetReader").value.trim();
  
  if (!topic) { toast("Please enter a topic"); return; }
  if (!focus_keyword) { toast("Focus keyword is required"); return; }
  if (!experience_notes) { toast("Experience notes are required (min 3 points)"); return; }
  if (experience_notes.split("\n").filter(l => l.trim().length > 0).length < 3) { 
    toast("Please provide at least 3 experience points (one per line)"); 
    return; 
  }
  if (!target_reader) { toast("Target reader is required"); return; }
  
  // Check for duplicate focus keyword
  const { data, error } = await sb.from("blog_posts")
    .select("id, title")
    .eq("focus_keyword", focus_keyword)
    .neq("status", "draft"); // Check published/scheduled
  
  if (data && data.length > 0) {
    if (!confirm(`⚠️ Focus keyword "${focus_keyword}" already used in: ${data.map(d => d.title).join(", ")}. Continue anyway?`)) {
      return;
    }
  }
  
  aiState.topic = topic;
  aiState.focus_keyword = focus_keyword;
  aiState.experience_notes = experience_notes;
  aiState.target_reader = target_reader;
  aiState.language = $("#aiLanguage").value;
  aiState.category = $("#aiCategoryStep1").value;
  aiState.tone = $("#aiTone").value;
  aiState.audience = $("#aiAudience").value;
  aiState.wordCount = $("#aiWordCount").value;
  aiState.model = $("#aiModel").value;
  
  await aiGenerateOutline();
}

// ============================================================
// STEP 2: Generate Outline
// ============================================================
function renderStep2_Outline(c) {
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">2</span>Generate Outline</h4>
      <label>Generated Outline<textarea id="aiOutline" readonly>${esc(aiState.outline)}</textarea></label>
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=1;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiRegenerateOutline()">🔄 Regenerate Outline</button>
        <button class="btn" onclick="aiState.step=3;renderAiStep()">Approve Outline →</button>
      </div>
    </div>
  `;
}

async function aiGenerateOutline() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "Generating…"; }
  
  try {
    const publishedBlogs = await getPublishedBlogsForLinks();
    
    const prompt = `You are an AI blog writer for Naina Jangra. Create a blog post OUTLINE only.

USER INPUTS:
- Topic: "${aiState.topic}"
- Focus Keyword: "${aiState.focus_keyword}"
- Experience Notes (use 2+): ${aiState.experience_notes}
- Target Reader: "${aiState.target_reader}"
- Language: ${aiState.language}
- Target Length: ~${aiState.wordCount} words
- Published Blogs for Internal Links: ${JSON.stringify(publishedBlogs).slice(0, 300)}

RETURN JSON ONLY with this exact schema:
{
  "title_options": ["Option 1 (40-65 chars, has focus keyword)", "Option 2", "Option 3"],
  "slug": "focus-keyword-short-slug",
  "outline_md": "## H1 Title\\n\\n## Introduction\\n- Hook\\n- Keyword in first lines\\n\\n## H2 Section 1\\n### H3 Sub-point\\n\\n## H2 Section 2 (contains focus keyword)\\n### H3 Sub-point\\n\\n## H2 Section 3\\n\\n## Conclusion\\n- Key takeaways\\n- CTA",
  "suggested_tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "suggested_faqs": [{"question": "Real question?", "answer": "2-4 line answer"}],
  "internal_link_suggestions": [{"slug": "existing-slug", "anchor": "anchor text", "reason": "why relevant"}],
  "facts_to_check": ["Fact 1 with number/date/name", "Fact 2"]
}`;
    
    const result = await callGroq(prompt, aiState.model, 1200, { type: "json_object" });
    
    // Parse result with robust handling for gpt-oss response format
    let parsed;
    if (typeof result === "string") {
      try { 
        // Try to extract JSON from the response
        const cleaned = result.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
        parsed = JSON.parse(cleaned); 
      } catch (e) { 
        // Try to find JSON object in the response
        const jsonMatch = result.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try { parsed = JSON.parse(jsonMatch[0]); } 
          catch (e2) { throw new Error("Invalid JSON from AI: " + e2.message); }
        } else {
          throw new Error("Invalid JSON from AI: " + e.message);
        }
      }
    } else if (result && typeof result === "object") {
      parsed = result;
    } else {
      throw new Error("Unexpected AI response format");
    }
    
    aiState.title_options = parsed.title_options || [];
    aiState.selected_title_index = 0;
    aiState.slug = parsed.slug || "";
    aiState.outline = parsed.outline_md || "";
    
    // Check for empty outline
    if (!aiState.outline || aiState.outline.trim() === "") {
      throw new Error("Outline khaali aaya, dobara try karo");
    }
    
    aiState.refinedOutline = parsed.outline_md || "";
    aiState.headings_json = "";
    aiState.tags = (parsed.suggested_tags || []).join(", ");
    aiState.faq = JSON.stringify(parsed.suggested_faqs || []);
    aiState.facts_to_check = parsed.facts_to_check || [];
    aiState.facts_checked = parsed.facts_to_check?.map(() => false) || [];
    aiState.facts_checked_ok = false;

    const h2Count = (aiState.outline.match(/^## /gm) || []).length;
    const keywordInH2 = new RegExp(`^## .*${aiState.focus_keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*$`, 'im').test(aiState.outline);
    const warnings = [];
    if (h2Count < 5 || h2Count > 9) warnings.push(`H2 count is ${h2Count}; aim for 5-8 main sections plus the title.`);
    if (!keywordInH2) warnings.push("Focus keyword is not in any H2 heading.");
    if (!aiState.title_options || aiState.title_options.length < 3) warnings.push("AI returned fewer than 3 title options.");

    console.log("[AI Agent] step:", aiState.step, "outline length:", aiState.outline?.length);
    aiState.step = 2;
    renderAiStep();
    console.log("[AI Agent] after render step:", aiState.step);
    toast(warnings.length ? "Outline generated. Review warnings: " + warnings[0] : "Outline generated! Review and approve.");
    if (warnings.length) setTimeout(() => toast(warnings.join(" ")), 1200);
  } catch (e) {
    toast("Error: " + e.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Generate Outline →"; }
  }
}

async function aiRegenerateOutline() {
  await aiGenerateOutline();
}

// ============================================================
// STEP 3: Refine Outline
// ============================================================
function renderStep3_RefineOutline(c) {
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">3</span>Refine Outline <span class="hint">Edit the outline, then proceed to write article</span></h4>
      <label>Edit Outline (Markdown)<textarea id="aiRefinedOutline" placeholder="Modify the outline as needed...">${esc(aiState.refinedOutline || aiState.outline)}</textarea></label>
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=2;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiState.refinedOutline=\$('#aiRefinedOutline').value; aiState.step=4; renderAiStep()">Write Article →</button>
      </div>
    </div>
  `;
}

// ============================================================
// STEP 4: Write Article
// ============================================================
function renderStep4_WriteArticle(c) {
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">4</span>Write Article</h4>
      <label>Generated Article (HTML — editable)<textarea id="aiArticle" oninput="aiState.article=this.value; updateTokenCount()">${esc(aiState.article)}</textarea></label>
      <div class="ai-tokens" id="aiTokens"></div>
      ${aiArticleWarnings().length ? `<div class="ai-error"><b>Checks to review:</b> ${esc(aiArticleWarnings().join(" "))}</div>` : ""}

      <div class="ai-card" style="margin-top:14px">
        <h5>Blog Content Images <span class="hint">Upload or link images, then insert between paragraphs. Alt text is required.</span></h5>
        <div class="ai-drop" id="contentDrop" ondragover="aiDragOver(event)" ondragleave="aiDragLeave(event)" ondrop="aiDropContent(event)">
          <input type="file" id="aiContentFile" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="aiUploadContentImage(this)">
          <button type="button" class="btn sec" onclick="document.getElementById('aiContentFile').click()">📤 Upload Content Image</button>
          <span class="hint">JPG, PNG, WEBP · under 300KB · or drag & drop</span>
        </div>
        <div class="ai-grid">
          <div class="ai-card">
            <label>Image URL
              <input type="url" id="aiContentUrl" placeholder="https://..." oninput="aiPreviewContentImage()">
            </label>
            <label>Alt Text <span class="req">*</span>
              <input type="text" id="aiContentAlt" placeholder="Describe the image in 5–15 words">
            </label>
            <label>Caption (optional)
              <input type="text" id="aiContentCaption" placeholder="Short caption">
            </label>
            <div class="ai-actions">
              <button type="button" class="btn sec" onclick="aiInsertContentImageFromUrl()">➕ Insert Image</button>
            </div>
          </div>
          <div class="ai-card">
            <div class="ai-preview" id="aiContentPreview"></div>
            <div class="ai-progress-line" id="aiContentProgress"></div>
          </div>
        </div>
      </div>

      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=3;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiRegenerateArticle()">🔄 Regenerate Article</button>
        <button class="btn" onclick="aiState.step=5;renderAiStep()">Generate SEO Fields →</button>
      </div>
    </div>
  `;
  updateTokenCount();
  aiPreviewContentImage();
}

async function aiGenerateArticle() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "Writing…"; }
  
  // Helper to call Groq with article-specific settings
  async function generateArticleCall(prompt, maxTokens, attempt = 1) {
    const isReasoningModel = (aiState.model || "").includes("gpt-oss");
    const res = await fetch("/api/groq", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + ((session && session.access_token) || "")
      },
      body: JSON.stringify({ prompt, model: aiState.model, maxTokens, temperature: 0.7, responseFormat: { type: 'text' }, reasoningEffort: isReasoningModel ? "low" : undefined })
    });
    const data = await res.json().catch(() => ({}));
    
    if (res.status === 429) {
      const retryMatch = (data.error || "").match(/try again in (\d+(?:\.\d+)?)s/i);
      const waitSec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) + 1 : 15;
      if (attempt === 1) {
        const btn2 = (typeof event !== "undefined" && event.target) || document.querySelector("button[disabled]");
        if (btn2) btn2.textContent = "Retrying...";
        await new Promise(r => setTimeout(r, waitSec * 1000));
        return generateArticleCall(prompt, maxTokens, 2);
      }
      throw new Error("Groq limit lag gayi hai, 1 minute baad dobara try karo.");
    }
    
    if (!res.ok) throw new Error(data.error || "AI API error (" + res.status + ")");
    
    // Use toText helper to safely convert any response format to string
    let content = toText(data.content);
    if (!content) content = toText(data.reasoning);
    if (!content) content = toText(data.reasoning_content);
    
    // Strip markdown code fences if present
    if (typeof content === "string") {
      content = content.replace(/^```html\n?/, '').replace(/\n?```$/, '').trim();
    }
    
    console.log(`[Article Gen] content_type: ${typeof content}, content_length: ${content?.length || 0}, is_array: ${Array.isArray(content)}, finish_reason: ${data.finish_reason || 'unknown'}`);
    
    if (!content || content.trim() === "") {
      // If tokens exhausted, retry with more tokens once
      if (data.finish_reason === 'length' && attempt === 1) {
        const increasedTokens = Math.min(maxTokens + 2000, 8000);
        console.log(`[Article Gen] Tokens exhausted, retrying with ${increasedTokens} tokens`);
        return generateArticleCall(prompt, increasedTokens, 2);
      }
      throw new Error("Article khaali aaya, dobara try karo");
    }
    
    return content;
  }
  
  // For very long articles, split into 2 parts if needed
  async function generateFullArticle(prompt, maxTokens) {
    // Try single call first with higher token limit
    try {
      return await generateArticleCall(prompt, maxTokens);
    } catch (e) {
      // If still failing, try splitting into 2 parts
      if (maxTokens >= 4000) {
        console.log("[Article Gen] Splitting article into 2 parts");
        const part1Prompt = prompt + "\n\nIMPORTANT: Write ONLY the first half of the article (intro + first 3-4 sections). End with a clear transition sentence.";
        const part2Prompt = prompt + "\n\nIMPORTANT: Write ONLY the second half of the article (remaining sections + conclusion). Start directly with the next heading.";
        
        const part1 = await generateArticleCall(part1Prompt, Math.floor(maxTokens / 2));
        const part2 = await generateArticleCall(part2Prompt, Math.floor(maxTokens / 2));
        
        if (part1 && part2) {
          return part1 + "\n\n" + part2;
        }
      }
      throw e;
    }
  }
  
  try {
    const prompt = `You are an AI blog writer for Naina Jangra. Write the COMPLETE BLOG ARTICLE in HTML format.

USER INPUTS:
- Topic: "${aiState.topic}"
- Focus Keyword: "${aiState.focus_keyword}"
- Experience Notes (use 2+): ${aiState.experience_notes}
- Target Reader: "${aiState.target_reader}"
- Language: ${aiState.language}
- Target Length: ~${aiState.wordCount} words
- Approved Outline: ${aiState.refinedOutline.slice(0, 600)}
- Selected Title: ${aiState.title_options[aiState.selected_title_index] || aiState.topic}

REQUIREMENTS:
- Output ONLY HTML (h2, h3, p, ul, ol, strong, em, blockquote, img with alt)
- NO H1 (title is separate)
- Focus keyword in first 2-3 lines AND in ONE H2
- Experience notes integrated at least 2 times naturally
- Indian context (₹, metres, kg)
- 800-1500 words target
- Proper heading hierarchy H2→H3
- Reader-first language

Return ONLY the HTML content.`;
    
    // Use higher token limit for articles (at least 4000, up to 6000)
    const maxTokens = Math.max(4000, parseInt(aiState.wordCount) * 4 || 4000);
    
    const result = await generateFullArticle(prompt, maxTokens);
    
    // Check for empty article
    if (!result || result.trim() === "") {
      throw new Error("Article khaali aaya, dobara try karo");
    }
    
    aiState.article = result;
    console.log("[AI Agent] step:", aiState.step, "-> 5");
    aiState.step = 5;
    renderAiStep();
    console.log("[AI Agent] after render step:", aiState.step);
    updateTokenCount();
    const warnings = aiArticleWarnings();
    toast(warnings.length ? "Article written with warnings: " + warnings[0] : "Article written!");
    if (warnings.length) setTimeout(() => toast(warnings.join(" ")), 1200);
  } catch (e) {
    toast("Error: " + e.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Write Article →"; }
  }
}

async function aiRegenerateArticle() {
  await aiGenerateArticle();
}

function updateTokenCount() {
  const words = (aiState.article || "").replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length;
  const estTokens = Math.round(words * 1.3);
  aiState.read_time = Math.max(1, Math.ceil(words / 200));
  const el = $("#aiTokens");
  if (el) el.innerHTML = `~${words} words • ~${estTokens} tokens • ${aiState.read_time} min read`;
}

function aiArticleWarnings() {
  const html = aiState.article || "";
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const words = text.split(/\s+/).filter(Boolean).length;
  const h2 = (html.match(/<h2[\s>]/gi) || []).length;
  const h3 = (html.match(/<h3[\s>]/gi) || []).length;
  const hasH1 = /<h1[\s>]/i.test(html);
  const hasH4 = /<h[4-6][\s>]/i.test(html);
  const kw = (aiState.focus_keyword || "").toLowerCase();
  const intro = text.slice(0, 320).toLowerCase();
  const keywordIntro = kw && intro.includes(kw);
  const keywordH2 = kw && new RegExp(`<h2[^>]*>[\\s\\S]*?${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?<\\/h2>`, 'i').test(html);
  const exp = (aiState.experience_notes || "").split("\n").map(l => l.trim().replace(/^[-•]\s*/, "")).filter(Boolean);
  const expHits = exp.filter(e => text.toLowerCase().includes(e.toLowerCase().slice(0, 30))).length;
  const warnings = [];
  if (words < 800 || words > 1500) warnings.push(`Article is ${words} words; target 800-1500.`);
  if (hasH1) warnings.push("Content contains an H1; only the title should be H1.");
  if (hasH4) warnings.push("Content contains H4+; use H2 then H3 only.");
  if (h2 < 5 || h2 > 8) warnings.push(`Article has ${h2} H2 headings; target 5-8.`);
  if (!keywordIntro) warnings.push("Focus keyword is not in the first 2-3 lines.");
  if (!keywordH2) warnings.push("Focus keyword is not in an H2 heading.");
  if (expHits < 2) warnings.push(`Experience notes appear ${expHits} time(s); include at least 2.`);
  if (h3 === 0) warnings.push("No H3 sub-headings found; add them where needed.");
  return warnings;
}

// ============================================================
// STEP 5: SEO Fields (AI fills, user edits, regenerate buttons)
// ============================================================
function renderStep5_SEOFields(c) {
  const title = aiState.title_options[aiState.selected_title_index] || aiState.topic;
  
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">5</span>SEO Fields <span class="hint">AI-generated, fully editable. Each has Regenerate button.</span></h4>
      
      <label>Title (H1) <span class="char-count" id="titleCount">${esc(title).length}</span>/65
        <div id="aiTitleOptions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          ${aiState.title_options.map((opt, i) => `
            <label style="flex:1;min-width:200px;cursor:pointer;border:1px solid ${i === aiState.selected_title_index ? 'var(--t1)' : 'var(--line)'};border-radius:8px;padding:8px;background:${i === aiState.selected_title_index ? 'var(--soft)' : 'var(--bg)'};">
              <input type="radio" name="titleOpt" ${i === aiState.selected_title_index ? 'checked' : ''} onchange="aiState.selected_title_index=${i}; renderAiStep()"> ${esc(opt)} <span class="char-count">(${opt.length}/65)</span>
            </label>
          `).join("")}
        </div>
        <button type="button" class="btn sec" style="margin-top:8px" onclick="aiRegenerateTitles()">🔄 Regenerate Titles</button>
      </label>
      
      <label>Slug <span class="char-count" id="slugCount">${esc(aiState.slug).length}</span> chars
        <div style="display:flex;gap:8px">
          <input type="text" id="aiSlug" value="${esc(aiState.slug)}" placeholder="auto-generated" style="flex:1">
          <button type="button" class="btn sec" onclick="aiRegenerateSlug()">🔄 Regenerate</button>
          <button type="button" class="btn sec" onclick="aiState.slug=slugify(aiState.title_options[aiState.selected_title_index]||aiState.topic); renderAiStep()">Auto from Title</button>
        </div>
        <div class="hint">3-6 words, lowercase, hyphens only, focus keyword included</div>
      </label>
      
      <label>Meta Title <span class="char-count" id="metaTitleCount">${esc(aiState.meta_title).length}</span>/60
        <input type="text" id="aiMetaTitle" value="${esc(aiState.meta_title)}" placeholder="Defaults to title | Author" oninput="updateCharCount('metaTitleCount', this.value)">
        <button type="button" class="btn sec" style="margin-top:4px" onclick="aiRegenerateMetaTitle()">🔄 Regenerate</button>
      </label>
      
      <label>Meta Description <span class="char-count" id="metaDescCount">${esc(aiState.meta_description).length}</span>/160
        <textarea id="aiMetaDesc" rows="2" placeholder="140-160 chars, include focus keyword" oninput="updateCharCount('metaDescCount', this.value)">${esc(aiState.meta_description)}</textarea>
        <button type="button" class="btn sec" style="margin-top:4px" onclick="aiRegenerateMetaDesc()">🔄 Regenerate</button>
      </label>
      
      <label>Excerpt (Blog Card Summary) <span class="char-count" id="excerptCount">${esc(aiState.excerpt).length}</span>/200
        <textarea id="aiExcerpt" rows="2" placeholder="1-2 lines for blog list cards" oninput="updateCharCount('excerptCount', this.value)">${esc(aiState.excerpt)}</textarea>
        <button type="button" class="btn sec" style="margin-top:4px" onclick="aiRegenerateExcerpt()">🔄 Regenerate</button>
      </label>
      
      <label>Category
        <select id="aiCategory">
          ${BLOG_CATEGORIES.map(c => `<option value="${c}" ${aiState.category === c ? "selected" : ""}>${c}</option>`).join("")}
        </select>
      </label>
      
      <label>Tags (3-6, comma-separated) <span class="hint">Small letters, 1-3 words each</span>
        <input type="text" id="aiTags" value="${esc(aiState.tags)}" placeholder="web development, portfolio, ai tools, beginner guide">
        <button type="button" class="btn sec" style="margin-top:4px" onclick="aiRegenerateTags()">🔄 Regenerate</button>
        <div class="tag-suggestions" id="tagSuggestions"></div>
      </label>
      
      <label>Cover Image Alt Text <span class="char-count" id="altCount">${esc(aiState.cover_alt).length}</span> (5-15 words)
        <input type="text" id="aiCoverAlt" value="${esc(aiState.cover_alt)}" placeholder="Laptop showing dark-theme portfolio homepage" oninput="updateCharCount('altCount', this.value)">
        <button type="button" class="btn sec" style="margin-top:4px" onclick="aiRegenerateAltText()">🔄 Regenerate</button>
      </label>
      
      <label>FAQ (JSON Array - 3-5 questions)
        <textarea id="aiFAQ" rows="5" placeholder='[{"question":"How long does it take?","answer":"2-3 weeks for beginners."}]'>${esc(aiState.faq)}</textarea>
        <button type="button" class="btn sec" style="margin-top:4px" onclick="aiRegenerateFAQ()">🔄 Regenerate</button>
        <div class="hint">Will also generate FAQPage JSON-LD schema</div>
      </label>
      
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=4;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiGenerateAllSEO()">🔄 Auto-generate All SEO Fields</button>
        <button class="btn" onclick="aiSaveStep5AndContinue()">Media & Links →</button>
      </div>
    </div>
  `;
  
  // Update char counts
  setTimeout(() => {
    updateCharCount('titleCount', aiState.title_options[aiState.selected_title_index] || aiState.topic);
    updateCharCount('slugCount', aiState.slug);
    updateCharCount('metaTitleCount', aiState.meta_title);
    updateCharCount('metaDescCount', aiState.meta_description);
    updateCharCount('excerptCount', aiState.excerpt);
    updateCharCount('altCount', aiState.cover_alt);
    loadTagSuggestions();
  }, 0);
}

function updateCharCount(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = (value || "").length;
}

async function aiGenerateAllSEO() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "Generating…"; }
  
  try {
    const publishedBlogs = await getPublishedBlogsForLinks();
    
    const prompt = `You are an AI blog writer for Naina Jangra. Generate ALL SEO fields for this article.

CONTEXT:
- Title: ${aiState.title_options[aiState.selected_title_index] || aiState.topic}
- Article: ${(aiState.article || "").slice(0, 1500)}
- Focus Keyword: ${aiState.focus_keyword}
- Category: ${aiState.category}
- Experience Notes: ${aiState.experience_notes}
- Published Blogs: ${JSON.stringify(publishedBlogs).slice(0, 300)}

RETURN JSON with exact schema:
{
  "meta_title": "Title | Naina Jangra (≤60 chars, keyword early)",
  "meta_description": "140-160 chars, compelling, has keyword",
  "excerpt": "≤200 chars, 1-2 lines for blog cards",
  "tags": "tag1, tag2, tag3, tag4, tag5",
  "cover_alt": "5-15 word descriptive alt text",
  "faq": [{"question":"Real Q?","answer":"2-4 line A"}],
  "og_title": "≤70 chars",
  "og_description": "150-160 chars",
  "twitter_title": "≤70 chars",
  "twitter_description": "150-160 chars",
  "internal_links": [{"slug":"existing","anchor":"text","reason":"why"}]
}`;
    
    const result = await callGroq(prompt, aiState.model, 2000, { type: "json_object" });
    
    let parsed;
    if (typeof result === "string") {
      try { parsed = JSON.parse(result.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()); }
      catch (e) { throw new Error("Invalid JSON"); }
    } else { parsed = result; }
    
    aiState.meta_title = parsed.meta_title || "";
    aiState.meta_description = parsed.meta_description || "";
    aiState.excerpt = parsed.excerpt || "";
    aiState.tags = parsed.tags || "";
    aiState.cover_alt = parsed.cover_alt || "";
    aiState.faq = JSON.stringify(parsed.faq || []);
    aiState.og_title = parsed.og_title || "";
    aiState.og_description = parsed.og_description || "";
    aiState.twitter_title = parsed.twitter_title || "";
    aiState.twitter_description = parsed.twitter_description || "";
    aiState.internal_links = parsed.internal_links || [];
    
    renderAiStep();
    toast("All SEO fields generated!");
  } catch (e) {
    toast("Error: " + e.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "🔄 Auto-generate All SEO Fields"; }
  }
}

// Individual regenerate functions
async function aiRegenerateTitles() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄 Regenerating…"; }
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate 3 title options (40-65 chars each, focus keyword "${aiState.focus_keyword}" included). Return JSON: {"titles":["opt1","opt2","opt3"]}`;
    const result = await callGroq(prompt, aiState.model, 1000, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.title_options = parsed.titles || [];
    aiState.selected_title_index = 0;
    renderAiStep();
    toast("Titles regenerated!");
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate Titles"; } }
}

async function aiRegenerateSlug() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄…"; }
  try {
    const title = aiState.title_options[aiState.selected_title_index] || aiState.topic;
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate slug for: "${title}" with focus keyword "${aiState.focus_keyword}". 3-6 words, lowercase, hyphens, no stop words. Return JSON: {"slug":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.slug = parsed.slug || "";
    renderAiStep();
    toast("Slug regenerated!");
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate"; } }
}

async function aiRegenerateMetaTitle() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄…"; }
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate meta title (≤60 chars, keyword early) for: "${aiState.title_options[aiState.selected_title_index] || aiState.topic}". Return JSON: {"meta_title":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.meta_title = parsed.meta_title || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate"; } }
}

async function aiRegenerateMetaDesc() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄…"; }
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate meta description (140-160 chars, has keyword "${aiState.focus_keyword}") for article about "${aiState.topic}". Return JSON: {"meta_description":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.meta_description = parsed.meta_description || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate"; } }
}

async function aiRegenerateExcerpt() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄…"; }
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate excerpt (≤200 chars, 1-2 lines) for: "${aiState.topic}". Return JSON: {"excerpt":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.excerpt = parsed.excerpt || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate"; } }
}

async function aiRegenerateTags() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄…"; }
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate 5-6 tags (1-3 words, lowercase) for: "${aiState.topic}". Return JSON: {"tags":"tag1, tag2, tag3, tag4, tag5"}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.tags = parsed.tags || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate"; } }
}

async function aiRegenerateAltText() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄…"; }
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate alt text (5-15 words, descriptive, no keyword stuffing) for cover image of: "${aiState.topic}". Return JSON: {"alt":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.cover_alt = parsed.alt || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate"; } }
}

async function aiRegenerateFAQ() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "🔄…"; }
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate 3-5 FAQs for: "${aiState.topic}". Real questions people ask. Return JSON: {"faq":[{"question":"Q?","answer":"A."}]}`;
    const result = await callGroq(prompt, aiState.model, 1000, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.faq = JSON.stringify(parsed.faq || []);
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Regenerate"; } }
}

async function aiSaveStep5AndContinue() {
  // Save form values
  aiState.meta_title = $("#aiMetaTitle").value.trim();
  aiState.meta_description = $("#aiMetaDesc").value.trim();
  aiState.excerpt = $("#aiExcerpt").value.trim();
  aiState.tags = $("#aiTags").value.trim();
  aiState.cover_alt = $("#aiCoverAlt").value.trim();
  aiState.faq = $("#aiFAQ").value.trim();
  aiState.category = $("#aiCategory").value;
  aiState.slug = $("#aiSlug").value.trim();
  console.log("[AI Agent] step:", aiState.step, "-> 6");
  aiState.step = 6;
  renderAiStep();
  console.log("[AI Agent] after render step:", aiState.step);
}

// ============================================================
// STEP 6: Media & Links
// ============================================================
function renderStep6_MediaLinks(c) {
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">6</span>Media & Links</h4>
      
      <fieldset class="ai-card" style="margin-bottom:16px">
        <legend>Cover Image</legend>
        <div class="ai-drop" id="coverDrop" ondragover="aiDragOver(event)" ondragleave="aiDragLeave(event)" ondrop="aiDropCover(event)">
          <input type="file" id="aiCoverFile" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="handleCoverUpload(this)">
          <button type="button" class="btn sec" onclick="document.getElementById('aiCoverFile').click()">📤 Upload from Computer</button>
          <span class="hint">JPG, PNG, WEBP · 1200×630 · under 300KB · or drag & drop</span>
        </div>
        <div class="ai-actions">
          <button type="button" class="btn sec" onclick="aiValidateCoverUrl()">🔗 Validate URL</button>
          <button type="button" class="btn sec" onclick="document.getElementById('aiCoverFile').click()">🔄 Replace</button>
          <button type="button" class="btn sec" onclick="aiRemoveCover()">🗑 Remove Cover</button>
        </div>
        <label>Or Paste Image URL
          <input type="url" id="aiCoverUrl" value="${esc(aiState.cover_url)}" placeholder="https://..." oninput="previewCoverImage()">
        </label>
        <label>Cover Alt Text <span class="req">*</span> <span class="hint">5–15 words, descriptive, no keyword stuffing</span>
          <input type="text" id="aiCoverAlt6" value="${esc(aiState.cover_alt)}" placeholder="Laptop showing portfolio website code on screen" oninput="aiState.cover_alt=this.value">
        </label>
        <div class="ai-progress-line" id="coverProgress"></div>
        <div class="ai-error" id="coverError" style="display:none"></div>
        <div id="coverPreview" class="ai-preview"></div>
        <div class="hint">Upload recommended. WhatsApp/LinkedIn preview works better with uploaded images. External links are not downloaded or stored.</div>
        <button type="button" class="btn sec" onclick="aiFetchOpenverseImage()" style="margin-top:8px">🖼 Auto-fetch Image from Openverse (Free CC Images)</button>
        <div id="aiOpenverseStatus" style="margin-top:6px;font-size:.8rem;color:var(--mut)"></div>
      </fieldset>
      
      <fieldset style="border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:16px">
        <legend>Open Graph (Facebook/LinkedIn)</legend>
        <label>OG Image <input type="text" id="aiOGImage" value="${esc(aiState.og_image)}" placeholder="Defaults to cover image"></label>
        <label>OG Title <input type="text" id="aiOGTitle" value="${esc(aiState.og_title)}" placeholder="Defaults to title"></label>
        <label>OG Description <textarea id="aiOGDesc" rows="2" placeholder="Defaults to meta description">${esc(aiState.og_description)}</textarea></label>
      </fieldset>
      
      <fieldset style="border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:16px">
        <legend>Twitter Card</legend>
        <div class="row">
          <div><label>Card Type<select id="aiTwitterCard"><option value="summary_large_image" ${aiState.twitter_card === "summary_large_image" ? "selected" : ""}>Summary Large Image</option><option value="summary" ${aiState.twitter_card === "summary" ? "selected" : ""}>Summary</option></select></label></div>
        </div>
        <label>Twitter Title <input type="text" id="aiTwitterTitle" value="${esc(aiState.twitter_title)}" placeholder="Defaults to title"></label>
        <label>Twitter Description <textarea id="aiTwitterDesc" rows="2" placeholder="Defaults to meta description">${esc(aiState.twitter_description)}</textarea></label>
        <label>Twitter Image <input type="text" id="aiTwitterImage" value="${esc(aiState.twitter_image)}" placeholder="Defaults to OG image"></label>
      </fieldset>
      
      <fieldset style="border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:16px">
        <legend>Internal Links (from your published blogs only)</legend>
        <div id="internalLinksList">${renderInternalLinks()}</div>
        <button type="button" class="btn sec" onclick="aiRegenerateInternalLinks()">🔄 Auto-suggest Internal Links</button>
      </fieldset>
      
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=5;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiSaveStep6AndContinue()">Review & Checklist →</button>
      </div>
    </div>
  `;
}

function renderInternalLinks() {
  if (!aiState.internal_links || !aiState.internal_links.length) {
    return '<div class="hint">No internal links yet. Click "Auto-suggest" to find relevant published blogs.</div>';
  }
  return aiState.internal_links.map((link, i) => `
    <div style="display:flex;gap:8px;align-items:center;padding:8px;background:var(--bg);border-radius:8px;margin-bottom:8px">
      <input type="checkbox" checked disabled>
      <input type="text" value="${esc(link.slug)}" placeholder="slug" style="width:150px" readonly>
      <input type="text" value="${esc(link.anchor)}" placeholder="anchor text" style="flex:1">
      <small style="color:var(--mut)">${esc(link.reason)}</small>
    </div>
  `).join("");
}

async function aiRegenerateInternalLinks() {
  const btn = (typeof event !== "undefined" && event.target) || null; if (btn) { btn.disabled = true; btn.textContent = "Finding…"; }
  try {
    const publishedBlogs = await getPublishedBlogsForLinks();
    if (publishedBlogs.length < 2) {
      toast("Need at least 2 published blogs for internal links");
      return;
    }
    
    const prompt = `You are an AI blog writer for Naina Jangra. Suggest 2-3 internal links from these published blogs: ${JSON.stringify(publishedBlogs).slice(0, 300)} for article: "${aiState.topic}". Return JSON: {"internal_links":[{"slug":"...","anchor":"...","reason":"..."}]}`;
    const result = await callGroq(prompt, aiState.model, 800, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.internal_links = parsed.internal_links || [];
    renderAiStep();
    toast("Internal links suggested!");
  } catch (e) { toast("Error: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "🔄 Auto-suggest Internal Links"; } }
}

async function aiFetchOpenverseImage() {
  const statusEl = document.getElementById("aiOpenverseStatus");
  const coverUrlInput = document.getElementById("aiCoverUrl");
  const coverAltInput = document.getElementById("aiCoverAlt6");
  if (!aiState.topic) {
    toast("Pehle topic likho (Step 1)");
    return;
  }
  if (statusEl) statusEl.textContent = "Openverse se image khoja ja raha hai…";
  try {
    const query = encodeURIComponent(aiState.topic + " " + aiState.focus_keyword);
    const res = await fetch(`/api/openverse?q=${query}&page_size=10&license_type=all`, {
      headers: { "Accept": "application/json" },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error("Openverse API error (" + res.status + ")");
    const data = await res.json();
    const results = data.results || [];
    if (!results.length) {
      toast("Koi suitable image nahi mili Openverse par");
      if (statusEl) statusEl.textContent = "Koi image nahi mili";
      return;
    }
    // Pick the first landscape image with width >= 1000
    let chosen = null;
    for (const img of results) {
      if (img.width >= 1000 && img.height >= 600) { chosen = img; break; }
    }
    if (!chosen) chosen = results[0];
    const imageUrl = chosen.url || chosen.thumbnail;
    const creator = chosen.creator || "Unknown";
    const license = chosen.license || "CC";
    const foreignUrl = chosen.foreign_landing_url || imageUrl;
    coverUrlInput.value = imageUrl;
    aiState.cover_url = imageUrl;
    aiState.og_image = imageUrl;
    // Auto alt text: 5-15 words descriptive
    const altWords = [creator, aiState.topic, license, "image"];
    aiState.cover_alt = altWords.filter(Boolean).join(" ").slice(0, 80);
    coverAltInput.value = aiState.cover_alt;
    previewCoverImage();
    toast("Openverse image set: " + (chosen.title || "image"));
    if (statusEl) statusEl.textContent = "✅ Image set from Openverse (" + license + ")";
  } catch (e) {
    toast("Openverse fetch failed: " + (e && e.message ? e.message : String(e)));
    if (statusEl) statusEl.textContent = "❌ Fetch failed";
  }
}

async function aiSaveStep6AndContinue() {
  aiState.cover_url = $("#aiCoverUrl").value.trim();
  aiState.cover_alt = $("#aiCoverAlt6").value.trim();
  if (aiState.cover_url && !/^https:\/\//i.test(aiState.cover_url)) {
    toast("Cover image link https:// se shuru hona chahiye");
    return;
  }
  if (aiState.cover_url) {
    const altWords = aiState.cover_alt.split(/\s+/).filter(Boolean).length;
    if (altWords < 5 || altWords > 15) {
      toast("Cover Alt Text 5–15 words ka hona chahiye");
      return;
    }
  }
  aiState.og_image = $("#aiOGImage").value.trim() || aiState.cover_url;
  aiState.og_title = $("#aiOGTitle").value.trim();
  aiState.og_description = $("#aiOGDesc").value.trim();
  aiState.twitter_card = $("#aiTwitterCard").value;
  aiState.twitter_title = $("#aiTwitterTitle").value.trim();
  aiState.twitter_description = $("#aiTwitterDesc").value.trim();
  aiState.twitter_image = $("#aiTwitterImage").value.trim() || aiState.og_image;
  console.log("[AI Agent] step:", aiState.step, "-> 7");
  aiState.step = 7;
  renderAiStep();
  console.log("[AI Agent] after render step:", aiState.step);
}

function aiDragOver(e) { e.preventDefault(); e.currentTarget.classList.add('drag'); }
function aiDragLeave(e) { e.currentTarget.classList.remove('drag'); }
function aiDropCover(e) {
  e.preventDefault(); e.currentTarget.classList.remove('drag');
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) handleCoverUpload({ files: [file], value: '' });
}
function aiDropContent(e) {
  e.preventDefault(); e.currentTarget.classList.remove('drag');
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) aiUploadContentImage({ files: [file], value: '' });
}

function aiProgress(id, pct, text) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = `<div class="ai-progress-bar"><div style="width:${pct}%"></div></div><span class="hint">${esc(text || '')}</span>`;
}

function aiCoverError(msg) {
  const el = document.getElementById('coverError');
  if (!el) return;
  el.style.display = msg ? 'block' : 'none';
  el.textContent = msg || '';
}

async function handleCoverUpload(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
    aiCoverError('Sirf JPG, PNG ya WEBP allowed hain');
    input.value = '';
    return;
  }
  aiCoverError('');
  aiProgress('coverProgress', 20, 'Compressing…');
  try {
    const compressed = await compressImage(file, 1200, 630, 0.8);
    aiProgress('coverProgress', 65, 'Uploading…');
    const url = await uploadToStorage(compressed, 'blog');
    aiState.cover_url = url;
    const el = document.getElementById('aiCoverUrl');
    if (el) el.value = url;
    aiProgress('coverProgress', 100, 'Uploaded');
    previewCoverImage();
    toast('Cover image uploaded!');
    setTimeout(() => aiProgress('coverProgress', 0, ''), 1200);
  } catch (err) {
    aiCoverError(err && err.message ? err.message : String(err));
    aiProgress('coverProgress', 0, '');
    toast('Image upload failed: ' + (err && err.message ? err.message : err));
  }
}

async function aiValidateCoverUrl() {
  const url = (document.getElementById('aiCoverUrl') || {}).value || '';
  if (!url.trim()) { aiCoverError('Pehle image URL paste karo'); return; }
  aiCoverError('');
  aiProgress('coverProgress', 30, 'Validating URL…');
  try {
    await validateImageUrl(url.trim());
    aiState.cover_url = url.trim();
    aiProgress('coverProgress', 100, 'Valid image URL');
    previewCoverImage();
    toast('Image URL valid hai');
    setTimeout(() => aiProgress('coverProgress', 0, ''), 1200);
  } catch (err) {
    aiCoverError(err && err.message ? err.message : String(err));
    aiProgress('coverProgress', 0, '');
  }
}

function aiRemoveCover() {
  aiState.cover_url = '';
  const url = document.getElementById('aiCoverUrl');
  if (url) url.value = '';
  const file = document.getElementById('aiCoverFile');
  if (file) file.value = '';
  aiCoverError('');
  previewCoverImage();
  toast('Cover removed');
}

function previewCoverImage() {
  const url = document.getElementById('aiCoverUrl') ? document.getElementById('aiCoverUrl').value.trim() : aiState.cover_url;
  if (!url) { aiState.cover_url = ''; }
  const preview = document.getElementById('coverPreview');
  if (!preview) return;
  preview.innerHTML = url
    ? `<img src="${esc(url)}" alt="Cover preview" onerror="this.style.display='none';this.insertAdjacentHTML('afterend','<div class=\'hint\'>Image could not be loaded. Check the URL.</div>')">`
    : `<div class="ai-placeholder">No cover image selected</div>`;
}

function aiPreviewContentImage() {
  const url = (document.getElementById('aiContentUrl') || {}).value || '';
  const preview = document.getElementById('aiContentPreview');
  if (!preview) return;
  preview.innerHTML = url
    ? `<img src="${esc(url)}" alt="Content image preview" onerror="this.style.display='none';this.insertAdjacentHTML('afterend','<div class=\'hint\'>Image could not be loaded. Check the URL.</div>')">`
    : `<div class="ai-placeholder">No content image selected</div>`;
}

async function aiUploadContentImage(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const alt = (document.getElementById('aiContentAlt') || {}).value || '';
  const caption = (document.getElementById('aiContentCaption') || {}).value || '';
  if (!alt.trim()) { toast('Content image ke liye Alt Text required hai'); input.value = ''; return; }
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) { toast('Sirf JPG, PNG ya WEBP allowed hain'); input.value = ''; return; }
  aiProgress('aiContentProgress', 20, 'Compressing…');
  try {
    const compressed = await compressImage(file, 1200, 630, 0.8);
    aiProgress('aiContentProgress', 65, 'Uploading…');
    const url = await uploadToStorage(compressed, 'blog');
    aiProgress('aiContentProgress', 100, 'Uploaded');
    aiInsertContentImage(url, alt.trim(), caption.trim());
    toast('Content image inserted');
    setTimeout(() => aiProgress('aiContentProgress', 0, ''), 1200);
  } catch (err) {
    aiProgress('aiContentProgress', 0, '');
    toast('Content image upload failed: ' + (err && err.message ? err.message : err));
  }
}

async function aiInsertContentImageFromUrl() {
  const url = (document.getElementById('aiContentUrl') || {}).value || '';
  const alt = (document.getElementById('aiContentAlt') || {}).value || '';
  const caption = (document.getElementById('aiContentCaption') || {}).value || '';
  if (!/^https:\/\//i.test(url.trim())) { toast('Image URL https:// se shuru hona chahiye'); return; }
  if (!alt.trim()) { toast('Alt Text required hai'); return; }
  aiProgress('aiContentProgress', 30, 'Validating URL…');
  try {
    await validateImageUrl(url.trim());
    aiProgress('aiContentProgress', 100, 'Valid image URL');
    aiInsertContentImage(url.trim(), alt.trim(), caption.trim());
    toast('Content image inserted');
    setTimeout(() => aiProgress('aiContentProgress', 0, ''), 1200);
  } catch (err) {
    aiProgress('aiContentProgress', 0, '');
    toast(err && err.message ? err.message : String(err));
  }
}

function aiInsertContentImage(url, alt, caption) {
  const ta = document.getElementById('aiArticle');
  const snippet = `<figure class="content-figure"><img src="${esc(url)}" alt="${esc(alt)}" loading="lazy">${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
  if (!ta) { aiState.article = (aiState.article || '') + snippet; renderAiStep(); return; }
  const start = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
  const end = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length;
  ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
  aiState.article = ta.value;
  updateTokenCount();
  ta.focus();
  ta.selectionStart = ta.selectionEnd = start + snippet.length;
}

// ============================================================
// STEP 7: Review & Checklist (SEO Score + Publish Checklist)
// ============================================================
function renderFactsChecklist() {
  if (!aiState.facts_to_check || !aiState.facts_to_check.length) {
    return '<div class="hint">No facts extracted yet. Add any number, date, name, price or measurement that must be verified.</div>';
  }
  return aiState.facts_to_check.map((fact, i) => `
    <div class="ai-fact">
      <input type="checkbox" ${aiState.facts_checked[i] ? 'checked' : ''} onchange="aiToggleFact(${i}, this.checked)">
      <input type="text" value="${esc(fact)}" oninput="aiUpdateFact(${i}, this.value); this.closest('.ai-fact').querySelector('input[type=checkbox]').checked=false" placeholder="Fact to verify">
      <button type="button" class="btn del" onclick="aiRemoveFact(${i})">Remove</button>
    </div>
  `).join("");
}

function aiToggleFact(i, checked) {
  aiState.facts_checked[i] = checked;
  aiState.facts_checked_ok = false;
  renderAiStep();
}

function aiUpdateFact(i, value) {
  aiState.facts_to_check[i] = value;
  aiState.facts_checked[i] = false;
  aiState.facts_checked_ok = false;
  if (window.updatePublishLock) window.updatePublishLock();
}

function aiRemoveFact(i) {
  aiState.facts_to_check.splice(i, 1);
  aiState.facts_checked.splice(i, 1);
  aiState.facts_checked_ok = false;
  renderAiStep();
}

function aiAddFact() {
  aiState.facts_to_check.push("");
  aiState.facts_checked.push(false);
  aiState.facts_checked_ok = false;
  renderAiStep();
  setTimeout(() => {
    const inputs = document.querySelectorAll('#aiFactsList input[type=text]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }, 0);
}

async function aiCheckSlugUnique() {
  const slug = (aiState.slug || "").trim();
  if (!slug) {
    aiState.slug_unique = false;
    return;
  }
  try {
    const { data } = await sb.from("blog_posts").select("id").eq("slug", slug).maybeSingle();
    const unique = !data || data.id === aiState.editingId;
    if (unique !== aiState.slug_unique) {
      aiState.slug_unique = unique;
      renderAiStep();
    }
  } catch (e) {
    aiState.slug_unique = null;
  }
}

function aiGotoField(target) {
  const stepMap = {
    aiTitleOptions: 5,
    aiSlug: 5,
    aiMetaTitle: 5,
    aiMetaDesc: 5,
    aiFAQ: 5,
    aiArticle: 4,
    aiCoverUrl: 6,
    aiCoverAlt6: 6,
    aiContentAlt: 4,
    internalLinksList: 6,
    aiExperienceNotes: 1,
    aiFactsList: 7,
    factsCheckedBox: 7,
    readOnceBox: 7,
    imagesOwnBox: 7,
    aiStatus: 7
  };
  aiState.step = stepMap[target] || 7;
  renderAiStep();
  setTimeout(() => {
    const el = document.getElementById(target);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    if (typeof el.focus === "function") el.focus();
  }, 60);
}

function renderStep7_ReviewChecklist(c) {
  calcSeoScore();
  
  const checks = [
    { id: "kw_title", label: "Focus keyword in title", target: "aiTitleOptions", check: () => (aiState.title_options[aiState.selected_title_index] || aiState.topic).toLowerCase().includes(aiState.focus_keyword.toLowerCase()) },
    { id: "kw_slug", label: "Focus keyword in slug", target: "aiSlug", check: () => aiState.slug.toLowerCase().includes(aiState.focus_keyword.toLowerCase().replace(/\s+/g, '-')) },
    { id: "kw_first", label: "Focus keyword in first 2-3 lines", target: "aiArticle", check: () => (aiState.article || "").slice(0, 300).toLowerCase().includes(aiState.focus_keyword.toLowerCase()) },
    { id: "kw_h2", label: "Focus keyword in ONE H2", target: "aiArticle", check: () => (aiState.article || "").match(/<h2[^>]*>.*?${aiState.focus_keyword}.*?<\/h2>/i) },
    { id: "kw_meta", label: "Focus keyword in meta description", target: "aiMetaDesc", check: () => aiState.meta_description.toLowerCase().includes(aiState.focus_keyword.toLowerCase()) },
    { id: "meta_title_len", label: "Meta title ≤60 chars", target: "aiMetaTitle", check: () => aiState.meta_title.length <= 60 && aiState.meta_title.length > 0 },
    { id: "meta_desc_len", label: "Meta description 140-160 chars", target: "aiMetaDesc", check: () => aiState.meta_description.length >= 140 && aiState.meta_description.length <= 160 },
    { id: "slug_format", label: "Slug: 3-6 words, lowercase, hyphens only", target: "aiSlug", check: () => /^[a-z0-9-]+$/.test(aiState.slug) && aiState.slug.split('-').length >= 3 && aiState.slug.split('-').length <= 6 },
    { id: "slug_unique", label: "Slug is unique", target: "aiSlug", check: () => aiState.slug_unique === true },
    { id: "word_count", label: "Article 800-1500 words", target: "aiArticle", check: () => { const wc = (aiState.article || "").replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length; return wc >= 800 && wc <= 1500; } },
    { id: "h1_only", label: "Only ONE H1 (title), rest H2/H3", target: "aiArticle", check: () => !(aiState.article || "").includes("<h1") },
    { id: "heading_order", label: "Headings H2→H3 order (no H4+)", target: "aiArticle", check: () => !(aiState.article || "").match(/<h[4-6]/i) },
    { id: "cover_img", label: "Cover image added", target: "aiCoverUrl", check: () => aiState.cover_url.length > 0 },
    { id: "cover_alt", label: "Cover Alt Text 5-15 words", target: "aiCoverAlt6", check: () => { const n = (aiState.cover_alt || "").split(/\s+/).filter(Boolean).length; return n >= 5 && n <= 15; } },
    { id: "alt_texts", label: "All images have alt text", target: "aiArticle", check: () => { const imgs = (aiState.article || "").match(/<img[^>]+>/g) || []; return imgs.every(img => /alt=["'][^"']{5,}["']/i.test(img)); } },
    { id: "internal_links", label: "2-3 valid internal links", target: "internalLinksList", check: () => (aiState.internal_links || []).filter(l => l.slug).length >= 2 && (aiState.internal_links || []).filter(l => l.slug).length <= 3 },
    { id: "faq_count", label: "3-5 FAQs added", target: "aiFAQ", check: () => { try { return (JSON.parse(aiState.faq || "[]").length >= 3); } catch { return false; } } },
    { id: "experience", label: "Experience notes in content (2+ places)", target: "aiExperienceNotes", check: () => { const exp = aiState.experience_notes.split("\n").map(l => l.trim().replace(/^[-•]\s*/, "")).filter(Boolean); const text = (aiState.article || "").toLowerCase(); return exp.filter(e => text.includes(e.toLowerCase().slice(0, 30))).length >= 2; } },
    { id: "facts_ticked", label: "All facts_to_check items ticked", target: "aiFactsList", check: () => aiState.facts_to_check.length === 0 || aiState.facts_checked.filter(Boolean).length === aiState.facts_to_check.length },
    { id: "facts_checked_ok", label: '"Facts Checked" checkbox ticked', target: "factsCheckedBox", check: () => aiState.facts_checked_ok === true },
    { id: "read_once", label: "Manual: I read the full blog once", target: "readOnceBox", check: () => aiState.read_once === true },
    { id: "images_own", label: "Manual: Images are mine or from free sites", target: "imagesOwnBox", check: () => aiState.images_own === true },
  ];

  if (aiState.slug_checked_slug !== aiState.slug || aiState.slug_unique === null) {
    aiState.slug_checked_slug = aiState.slug;
    aiState.slug_unique = null;
    setTimeout(aiCheckSlugUnique, 0);
  }
  
  const passed = checks.filter(c => c.check()).length;
  const total = checks.length;
  aiState.seo_score = Math.round((passed / total) * 100);
  
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">7</span>Review & Checklist</h4>
      
      <div class="seo-checklist">
        <h5>SEO Score: <span id="aiSeoScore" style="color:${aiState.seo_score >= 80 ? 'var(--ok)' : aiState.seo_score >= 50 ? 'var(--p2)' : 'var(--p1)'}">${aiState.seo_score}%</span> (${passed}/${total})</h5>
        <div class="checklist" id="aiChecklist">
          ${checks.map(chk => {
            const pass = chk.check();
            return `<button type="button" class="check-item ${pass ? 'pass' : 'fail'}" onclick="aiGotoField('${chk.target || ''}')" title="${pass ? 'Completed' : 'Click to fix'}">
              <span class="check-icon">${pass ? '✓' : '!'}</span>
              <span>${chk.label}</span>
            </button>`;
          }).join("")}
        </div>
      </div>

      <div class="ai-card" style="margin-top:14px">
        <h5>Facts to Check <span class="hint">Every number, date, name, measurement and factual claim. Tick each item only after checking it.</span></h5>
        <div id="aiFactsList">${renderFactsChecklist()}</div>
        <div class="ai-actions">
          <button type="button" class="btn sec" onclick="aiAddFact()">+ Add fact</button>
          <button type="button" class="btn sec" onclick="aiCheckMyBlog()">✅ Check My Blog</button>
        </div>
      </div>

      <fieldset style="border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:16px">
        <legend>Publish Controls</legend>
        
        <div class="row">
          <div><label>Status<select id="aiStatus"><option value="draft" ${aiState.status === "draft" ? "selected" : ""}>Draft</option><option value="published" ${aiState.status === "published" ? "selected" : ""}>Published</option><option value="scheduled" ${aiState.status === "scheduled" ? "selected" : ""}>Scheduled</option></select></label></div>
          <div><label>Schedule Date<input type="datetime-local" id="aiPublishAt" value="${aiState.publish_at || ""}"></label></div>
        </div>
        
        <label class="cb">
          <input type="checkbox" id="factsCheckedBox" ${aiState.facts_checked_ok ? "checked" : ""} onchange="aiState.facts_checked_ok=this.checked; updatePublishLock()">
          <span>✅ I have verified ALL facts (Facts Checked)</span>
        </label>
        
        <label class="cb">
          <input type="checkbox" id="readOnceBox" ${aiState.read_once ? "checked" : ""} onchange="aiState.read_once=this.checked; updatePublishLock()">
          <span>📖 I have read the full blog once</span>
        </label>
        
        <label class="cb">
          <input type="checkbox" id="imagesOwnBox" ${aiState.images_own ? "checked" : ""} onchange="aiState.images_own=this.checked; updatePublishLock()">
          <span>🖼️ Images are mine or from free sites (Unsplash/Pexels/Pixabay)</span>
        </label>
        
        <label class="cb">
          <input type="checkbox" id="hideGoogleBox" ${aiState.hide_from_google ? "checked" : ""} onchange="aiState.hide_from_google=this.checked">
          <span>🚫 Hide from Google (noindex, remove from sitemap)</span>
        </label>
      </fieldset>
      
      <label>Final Title <input type="text" id="aiFinalTitle" value="${esc(aiState.title_options[aiState.selected_title_index] || aiState.topic)}"></label>
      <label>Slug (LOCKED after publish) <input type="text" id="aiSlugFinal" value="${esc(aiState.slug)}" ${aiState.editingId ? 'readonly style="background:var(--bg)"' : ''}></label>
      
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=6;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiSaveDraft()">Save as Draft</button>
        <button class="btn sec" onclick="aiPreviewBlog()">👁 Preview Blog</button>
        <button class="btn" id="publishBtn" style="background:var(--t2)" onclick="aiPublish()">Publish Now</button>
        <button class="btn" id="scheduleBtn" onclick="aiSchedule()">Schedule</button>
        <button class="btn sec" onclick="aiUnpublish()">Unpublish</button>
        <button class="btn sec" onclick="aiLoadExisting()">Edit Existing</button>
      </div>
      <div id="aiResult"></div>
    </div>
  `;
  
  // Add updatePublishLock function
  window.updatePublishLock = () => {
    const allAutoChecks = checks.slice(0, -2).every(c => c.check());
    const allManualChecks = checks.slice(-2).every(c => c.check());
    const factsCheck = aiState.facts_checked_ok;
    const canPublish = allAutoChecks && allManualChecks && factsCheck;
    
    const pubBtn = $("#publishBtn");
    const schedBtn = $("#scheduleBtn");
    if (pubBtn) { pubBtn.disabled = !canPublish; pubBtn.style.opacity = canPublish ? "1" : "0.5"; }
    if (schedBtn) { schedBtn.disabled = !canPublish; schedBtn.style.opacity = canPublish ? "1" : "0.5"; }
  };
  
  setTimeout(window.updatePublishLock, 0);
}

// ============================================================
// STEP 8: Publish / Schedule
// ============================================================
function renderStep8_Publish(c) {
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">8</span>Publish / Schedule</h4>
      <div class="publish-summary">
        <h5>Ready to Publish</h5>
        <p><strong>Title:</strong> ${esc(aiState.title_options[aiState.selected_title_index] || aiState.topic)}</p>
        <p><strong>Category:</strong> ${esc(aiState.category)}</p>
        <p><strong>Status:</strong> ${esc(aiState.status)}</p>
        <p><strong>SEO Score:</strong> ${aiState.seo_score}%</p>
        <p><strong>Focus Keyword:</strong> ${esc(aiState.focus_keyword)}</p>
        <p><strong>Slug:</strong> ${esc(aiState.slug)} ${aiState.editingId ? '<span class="badge" style="background:var(--p2);color:#000">LOCKED</span>' : ''}</p>
      </div>
      <label>Schedule Date <input type="datetime-local" id="aiPublishAt" value="${esc(aiState.publish_at || "")}"></label>
      <label class="cb" style="display:flex;gap:8px;align-items:center;margin-top:10px">
        <input type="checkbox" id="aiBloggerPublish" ${aiState.blogger_publish ? "checked" : ""} onchange="aiState.blogger_publish=this.checked">
        <span>📯 Also create/push to Blogger (draft by default)</span>
      </label>
      <div id="aiBloggerStatus" style="margin-top:8px;font-size:.8rem;color:var(--mut)"></div>
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=7;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiSaveDraft()">Save as Draft</button>
        <button class="btn sec" onclick="aiPreviewBlog()">👁 Preview Blog</button>
        <button class="btn" style="background:var(--t2)" onclick="aiPublish()">Publish Now</button>
        <button class="btn" onclick="aiSchedule()">Schedule for Later</button>
        <button class="btn sec" onclick="aiUnpublish()">Unpublish</button>
        <button class="btn sec" onclick="aiLoadExisting()">Edit Existing</button>
      </div>
      <div id="aiResult"></div>
    </div>
  `;
}

// ============================================================
// SAVE / PUBLISH / SCHEDULE
// ============================================================
async function aiSaveDraft() {
  aiState.status = "draft";
  aiState.publish_at = "";
  const bloggerCb = document.getElementById("aiBloggerPublish");
  if (bloggerCb) aiState.blogger_publish = bloggerCb.checked;
  const payload = buildSavePayload(aiState, false, true);
  payload.editingId = aiState.editingId || null;
  await aiSavePost(payload, false);
}

function aiPreviewBlog() {
  const title = aiState.title_options[aiState.selected_title_index] || aiState.topic || "Blog preview";
  const cover = aiState.cover_url
    ? `<img src="${esc(aiState.cover_url)}" alt="${esc(aiState.cover_alt || title)}" style="width:100%;max-height:420px;object-fit:cover;border-radius:16px;margin-bottom:24px">`
    : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
  <style>body{font-family:system-ui,sans-serif;max-width:820px;margin:40px auto;padding:0 18px;line-height:1.7;color:#201d25}h1{font-size:2rem;line-height:1.2}.meta{color:#666;font-size:.9rem;margin-bottom:20px}.content img{max-width:100%;height:auto;border-radius:12px}.content h2{margin-top:28px}.content h3{margin-top:20px}@media(max-width:640px){body{margin:24px auto}}</style></head>
  <body><h1>${esc(title)}</h1><div class="meta">${esc(aiState.author || "Naina Jangra")} · ${aiState.read_time || 5} min read · Preview only</div>${cover}<div class="content">${aiState.article || "<p>No content yet.</p>"}</div></body></html>`;
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function aiUnpublish() {
  if (!aiState.editingId) { toast("Pehle blog save karo, phir unpublish karo"); return; }
  if (!confirm("Unpublish this blog? It will become a private draft.")) return;
  aiState.status = "draft";
  aiState.publish_at = "";
  const payload = buildSavePayload(aiState, false, true);
  payload.editingId = aiState.editingId;
  await aiSavePost(payload, false);
}

async function aiPublish() {
  if (!aiCanPublish()) { toast("Pehle saare facts tick karo aur Facts Checked box tick karo"); return; }
  aiState.status = "published";
  const bloggerCb = document.getElementById("aiBloggerPublish");
  if (bloggerCb) aiState.blogger_publish = bloggerCb.checked;
  console.log("[AI Agent] step:", aiState.step, "-> 8");
  aiState.step = 8;
  renderAiStep();
  console.log("[AI Agent] after render step:", aiState.step);
  const payload = buildSavePayload(aiState, true, false);
  payload.editingId = aiState.editingId || null;
  await aiSavePost(payload, true);
}

async function aiSchedule() {
  if (!aiCanPublish()) { toast("Pehle saare facts tick karo aur Facts Checked box tick karo"); return; }
  const el = $("#aiPublishAt");
  aiState.publish_at = el ? el.value : aiState.publish_at;
  if (!aiState.publish_at) { toast("Please select schedule date/time"); return; }
  const bloggerCb = document.getElementById("aiBloggerPublish");
  if (bloggerCb) aiState.blogger_publish = bloggerCb.checked;
  aiState.status = "scheduled";
  console.log("[AI Agent] step:", aiState.step, "-> 8");
  aiState.step = 8;
  renderAiStep();
  console.log("[AI Agent] after render step:", aiState.step);
  const payload = buildSavePayload(aiState, false, false);
  payload.editingId = aiState.editingId || null;
  await aiSavePost(payload, false);
}

function aiCanPublish() {
  const factsTicked = !aiState.facts_to_check.length || aiState.facts_checked.filter(Boolean).length === aiState.facts_to_check.length;
  const imgs = (aiState.article || "").match(/<img[^>]+>/g) || [];
  const altOk = imgs.every(img => /alt=["'][^"']{5,}["']/i.test(img));
  const coverAltWords = (aiState.cover_alt || "").split(/\s+/).filter(Boolean).length;
  const coverAltOk = !aiState.cover_url || (coverAltWords >= 5 && coverAltWords <= 15);
  return aiState.facts_checked_ok === true && factsTicked && aiState.read_once === true && aiState.images_own === true && altOk && coverAltOk;
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================
async function getPublishedBlogsForLinks() {
  const { data } = await sb.from("blog_posts")
    .select("slug, title, category")
    .eq("published", true)
    .eq("status", "published")
    .order("created_at", { ascending: false });
  return (data || []).map(p => ({ slug: p.slug, title: p.title, category: p.category }));
}

async function loadTagSuggestions() {
  const { data } = await sb.from("blog_posts").select("tags").not("tags", "is", null);
  const allTags = new Set();
  (data || []).forEach(p => {
    if (p.tags) p.tags.split(",").forEach(t => allTags.add(t.trim().toLowerCase()));
  });
  const container = $("#tagSuggestions");
  if (container && allTags.size > 0) {
    container.innerHTML = "Suggestions: " + Array.from(allTags).slice(0, 15).map(t => `<span class="tag-suggestion" onclick="addTag('${t}')">${t}</span>`).join(" ");
  }
}

function addTag(tag) {
  const input = $("#aiTags");
  const current = input.value.split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
  if (!current.includes(tag.toLowerCase())) {
    current.push(tag);
    input.value = current.join(", ");
    aiState.tags = input.value;
  }
}

function slugify(t) {
  return (t || "post").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").replace(/-+/g, "-");
}

// Check slug uniqueness and generate unique slug with -2, -3 suffix
async function ensureUniqueSlug(baseSlug) {
  let slug = baseSlug;
  for (let i = 1; i <= 10; i++) {
    const { data, error } = await sb.from("blog_posts").select("id").eq("slug", slug).maybeSingle();
    if (error) {
      console.error("[AI Auto] Slug check error:", error);
      throw error;
    }
    if (!data) {
      return { slug, wasChanged: i > 1 };
    }
    slug = `${baseSlug}-${i + 1}`;
  }
  throw new Error("Could not generate unique slug after 10 tries");
}

function aiHeadingsJson() {
  const md = aiState.refinedOutline || aiState.outline || "";
  return JSON.stringify(
    md.split("\n")
      .filter(l => /^#{2,3}\s+/.test(l.trim()))
      .map(l => ({
        level: l.trim().startsWith("### ") ? 3 : 2,
        text: l.trim().replace(/^#{2,3}\s+/, "")
      }))
  );
}

function calcSeoScore() {
  // This is now calculated in renderStep7
}

// Image compression/upload delegated to admin/image-upload.js.
// The helper validates JPG/PNG/WEBP, resizes to 1200x630, enforces <300KB,
// uploads to the existing blog-images bucket, and returns a URL only.
async function compressImage(file, maxW, maxH, quality) {
  if (!window.ImageUpload) throw new Error("Image helper not loaded");
  return window.ImageUpload.compressImage(file, maxW || 1200, maxH || 630, quality || 0.8);
}

async function uploadToStorage(blob, folder) {
  if (!window.ImageUpload) throw new Error("Image helper not loaded");
  return window.ImageUpload.uploadToStorage(blob, folder || "blog");
}

async function validateImageUrl(url) {
  if (!window.ImageUpload) throw new Error("Image helper not loaded");
  return window.ImageUpload.validateImageUrl(url);
}

// ============================================================
// BLOGGER INTEGRATION (draft-first, safe default)
// ============================================================

async function apiPostBlogger(action, body) {
  const { data: { session } } = await sb.auth.getSession();
  const res = await fetch("/api/blogger-api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + ((session && session.access_token) || "")
    },
    body: JSON.stringify({ action, ...body })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || ("Blogger API error (" + res.status + ")"));
  }
  return data;
}

async function checkBloggerConfigured() {
  try {
    const r = await apiPostBlogger("status");
    return r && r.configured === true;
  } catch (e) {
    return false;
  }
}

async function publishToBlogger(title, contentHtml, labels, isDraft) {
  const action = isDraft ? "create_draft" : "publish";
  const result = await apiPostBlogger(action, {
    title: title,
    content: contentHtml,
    labels: labels || [],
    publish_date: null
  });
  return result.post || result;
}

async function getBloggerDrafts() {
  const r = await apiPostBlogger("drafts");
  return r && r.drafts ? r.drafts : [];
}

async function getBloggerLivePosts() {
  const r = await apiPostBlogger("list");
  return r && r.posts ? r.posts : [];
}

// ============================================================
// AI API CALL (Groq via Vercel function)
// ============================================================
async function callGroq(prompt, model, maxTokens, responseFormat) {
  const { data: { session } } = await sb.auth.getSession();
  
  async function doFetch(attempt = 1) {
    const isReasoningModel = (model || "").includes("gpt-oss");
    const res = await fetch("/api/groq", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + ((session && session.access_token) || "")
      },
      body: JSON.stringify({ prompt, model, maxTokens, temperature: 0.7, responseFormat, reasoningEffort: isReasoningModel ? "low" : undefined })
    });
    const data = await res.json().catch(() => ({}));
    
    // Handle 429 rate limit with one auto-retry
    if (res.status === 429) {
      const retryMatch = (data.error || "").match(/try again in (\d+(?:\.\d+)?)s/i);
      const waitSec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) + 1 : 15;
      if (attempt === 1) {
        const btn = (typeof event !== "undefined" && event.target) || document.querySelector("button[disabled]");
        if (btn) btn.textContent = "Retrying...";
        await new Promise(r => setTimeout(r, waitSec * 1000));
        return doFetch(2);
      }
      throw new Error("Groq limit lag gayi hai, 1 minute baad dobara try karo.");
    }
    
    if (!res.ok) throw new Error(data.error || "AI API error (" + res.status + ")");
    
    // Use toText helper to safely convert any response format to string
    let content = toText(data.content);
    if (!content) content = toText(data.reasoning);
    if (!content) content = toText(data.reasoning_content);
    if (content == null) throw new Error("AI API returned empty response");
    
    // Strip markdown code fences if present
    if (typeof content === "string") {
      content = content.replace(/^```(json|html)?\n?/, '').replace(/\n?```$/, '').trim();
    }
    
    return content;
  }
  
  return doFetch();
}

function generateDemoResponse(prompt, responseFormat) {
  if (prompt.includes("OUTLINE") || prompt.includes("outline")) {
    return JSON.stringify({
      title_options: [
        `${aiState.topic}: Complete Guide for ${aiState.target_reader}`,
        `How to ${aiState.topic.toLowerCase()}: Step-by-Step Tutorial`,
        `${aiState.focus_keyword} - My Experience & Tips`
      ],
      slug: slugify(aiState.focus_keyword),
      outline_md: `## ${aiState.topic}\n\n### Introduction\n- Hook: Why this matters for ${aiState.target_reader}\n- Focus keyword: ${aiState.focus_keyword} in first lines\n- My experience preview\n\n## H2: Getting Started with ${aiState.focus_keyword}\n### Prerequisites\n### Tools needed\n\n## H2: ${aiState.focus_keyword} - Core Concepts\n### Key concept 1\n### Key concept 2\n\n## H2: Step-by-Step Implementation\n### Step 1\n### Step 2\n### Step 3\n\n## H2: ${aiState.focus_keyword} Best Practices\n### Common mistakes\n### My experience tip\n\n## Conclusion\n- Key takeaways\n- CTA`,
      suggested_tags: [aiState.focus_keyword.replace(/\s+/g, '-'), "guide", "tutorial", "beginner", "web-development"],
      suggested_faqs: [
        { question: `What is ${aiState.focus_keyword}?`, answer: `${aiState.focus_keyword} is a technique for...` },
        { question: "How long does it take to learn?", answer: "With consistent practice, basics in a few weeks." },
        { question: "Do I need coding experience?", answer: "No, this guide is for beginners." }
      ],
      internal_link_suggestions: [],
      facts_to_check: ["Number of projects built", "Percentage improvement claimed", "Specific tool versions mentioned"]
    });
  } else if (prompt.includes("SEO") || prompt.includes("meta")) {
    return JSON.stringify({
      meta_title: `${aiState.topic} | Naina Jangra`,
      meta_description: `Learn ${aiState.topic.toLowerCase()} with this step-by-step guide from Kaithal-based developer. Practical tips for ${aiState.target_reader}.`,
      excerpt: `Complete guide to ${aiState.topic.toLowerCase()} with examples from my experience as a web developer.`,
      tags: `${aiState.focus_keyword.replace(/\s+/g, '-')}, guide, tutorial, beginner, web development`,
      cover_alt: `Laptop screen showing ${aiState.topic.toLowerCase()} tutorial`,
      faq: [
        { question: `What is ${aiState.focus_keyword}?`, answer: `${aiState.focus_keyword} is a technique for...` },
        { question: "How long does it take?", answer: "A few weeks with practice." },
        { question: "Coding experience needed?", answer: "No, beginner-friendly guide." }
      ],
      og_title: `${aiState.topic} - Complete Guide`,
      og_description: `Master ${aiState.topic.toLowerCase()} with practical examples.`,
      twitter_title: `${aiState.topic} - Complete Guide`,
      twitter_description: `Learn ${aiState.topic.toLowerCase()} from a Kaithal-based developer.`,
      internal_links: []
    });
  } else {
    return `<h2>Introduction</h2>
<p>Hey there! I'm Naina, a BCA student and web developer from Kaithal, Haryana. Today I want to share my experience with <strong>${aiState.topic}</strong> - something I've been exploring deeply while building real projects for local businesses.</p>

<h2>Why This Matters for ${aiState.target_reader}</h2>
<p>As someone who builds websites for shops, salons, and schools in Kaithal, I've seen firsthand how ${aiState.topic.toLowerCase()} can transform a business. Whether you're a ${aiState.audience} or just curious, this guide will give you practical steps you can apply today.</p>

<h2>Getting Started with ${aiState.focus_keyword}</h2>
<h3>What You'll Need</h3>
<ul>
<li>A clear goal for your project</li>
<li>Basic understanding of web concepts</li>
<li>Willingness to experiment and learn</li>
</ul>

<h3>My Experience Note</h3>
<p>${aiState.experience_notes.split("\n")[0]?.replace(/^[-•]\s*/, "") || "I've used this approach in multiple client projects."}</p>

<h2>Core Concepts</h2>
<h3>Understanding the Fundamentals</h3>
<p>Before diving in, it's important to understand...</p>

<h2>Step-by-Step Implementation</h2>
<h3>Step 1: Foundation</h3>
<p>Start by...</p>

<h3>Step 2: Building</h3>
<p>Now we build...</p>

<h3>Step 3: Testing & Refining</h3>
<p>Test your work...</p>

<h2>Best Practices</h2>
<ul>
<li><strong>Keep it simple:</strong> Don't overcomplicate things</li>
<li><strong>Test early:</strong> Catch issues before they grow</li>
<li><strong>Document:</strong> Your future self will thank you</li>
</ul>

<h2>Conclusion</h2>
<p>There you have it! ${aiState.topic} doesn't have to be complicated. With these steps, you can start building today.</p>

<p>If you need help with your project, <a href="#contact">reach out to me</a> - I'd love to help you build something amazing!</p>`;
  }
}

// ============================================================
// LOAD EXISTING POST FOR EDITING
// ============================================================
async function aiLoadExisting() {
  const { data, error } = await sb.from("blog_posts").select("*").order("created_at", { ascending: false }).limit(20);
  if (error) { toast("Error: " + error.message); return; }
  if (!data.length) { toast("No existing posts"); return; }
  
  $("#view").innerHTML = `
    <div class="card">
      <h3>Load Existing Post for Editing</h3>
      <div style="max-height:400px;overflow:auto">
        ${data.map(p => `<div class="row" style="cursor:pointer" onclick="aiEditPost('${p.id}')">
          <div class="t"><b>${esc(p.title)}</b><small>${esc(p.category||"")} • ${esc(p.status || (p.published ? "published" : "draft"))} • ${p.read_time||5} min</small></div>
          <button class="btn sec">Edit</button>
        </div>`).join("")}
      </div>
      <div class="ai-actions"><button class="btn sec" onclick="aiBlog()">← Back to AI Blog Agent</button></div>
    </div>
  `;
}

async function aiEditPost(id) {
  const { data, error } = await sb.from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (error || !data) { toast("Error loading post"); return; }
  
  // Parse JSON fields
  let facts_to_check = [], facts_checked = [], internal_links = [];
  try { facts_to_check = JSON.parse(data.facts_to_check || "[]"); } catch {}
  try { facts_checked = JSON.parse(data.facts_checked || "[]"); } catch {}
  try { internal_links = JSON.parse(data.internal_links || "[]"); } catch {}
  
  aiState = {
    step: 7, // Jump to review step for editing
    topic: data.title,
    focus_keyword: data.focus_keyword || "",
    experience_notes: data.experience_notes || "",
    target_reader: data.target_reader || "",
    language: data.language || "en",
    audience: "beginners",
    tone: "friendly",
    wordCount: "1500",
  model: DEFAULT_GROQ_MODEL,
    outline: "",
    refinedOutline: "",
    headings_json: typeof data.headings === "string" ? data.headings : JSON.stringify(data.headings || []),
    article: data.content || "",
    title_options: [data.title],
    selected_title_index: 0,
    slug: data.slug || "",
    category: data.category || "Web Development",
    read_time: data.reading_time || data.read_time || 5,
    cover_url: data.cover_image_url || data.cover_url || "",
    cover_alt: data.cover_image_alt || data.cover_alt || "",
    og_image: data.og_image || "",
    og_title: data.og_title || "",
    og_description: data.og_description || "",
    twitter_card: data.twitter_card || "summary_large_image",
    twitter_title: data.twitter_title || "",
    twitter_description: data.twitter_description || "",
    twitter_image: data.twitter_image || "",
    meta_title: data.meta_title || "",
    meta_description: data.meta_description || "",
    schema_type: data.schema_type || "BlogPosting",
    tags: data.tags || "",
    faq: typeof (data.faqs || data.faq) === "string" ? (data.faqs || data.faq) : JSON.stringify(data.faqs || data.faq || []),
    facts_to_check: facts_to_check,
    facts_checked: facts_checked.map(Boolean),
    internal_links: internal_links,
    related_posts: data.related_posts || "",
    author_override: data.author_override || "",
    publish_at: data.scheduled_at || data.publish_at || "",
    published_at: data.published_at || "",
    status: data.status || (data.published ? "published" : "draft"),
    hide_from_google: data.hide_from_google || false,
    seo_score: 0,
    slug_unique: null,
    slug_checked_slug: "",
    facts_checked_ok: data.facts_checked_ok === true,
    read_once: false,
    images_own: false,
    editingId: data.id,
    canonical_url: data.canonical_url || "",
    author: data.author_name || data.author || "Naina Jangra"
  };
  
  renderAiStep();
  toast("Loaded post for editing");
}

// ============================================================
// CHECK MY BLOG (for manually written content)
// ============================================================
async function aiCheckMyBlog() {
  const content = prompt("Apna blog content paste karo (HTML ya plain text):");
  if (!content || !content.trim()) { toast("Content paste karo"); return; }
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text.split(/\s+/).filter(Boolean).length;
  const hasH1 = /<h1[\s>]/i.test(content);
  const hasH4 = /<h[4-6][\s>]/i.test(content);
  const h2Count = (content.match(/<h2[\s>]/gi) || []).length;
  const h3Count = (content.match(/<h3[\s>]/gi) || []).length;
  const imgs = content.match(/<img[^>]*>/gi) || [];
  const imgsNoAlt = imgs.filter(i => !/alt=/i.test(i));
  const kw = (aiState.focus_keyword || "").toLowerCase();
  const title = (aiState.title_options?.[aiState.selected_title_index] || aiState.topic || "").toLowerCase();
  const slug = (aiState.slug || "").toLowerCase();
  const metaD = (aiState.meta_description || "").toLowerCase();
  const intro = text.slice(0, 320).toLowerCase();
  const keywordH2 = kw && new RegExp(`<h2[^>]*>[\\s\\S]*?${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?<\\/h2>`, 'i').test(content);
  const exp = (aiState.experience_notes || "").split("\n").map(l => l.trim().replace(/^[-•]\s*/, "")).filter(Boolean);
  const expHits = exp.filter(e => text.toLowerCase().includes(e.toLowerCase().slice(0, 30))).length;
  let faqs = [];
  try { faqs = JSON.parse(aiState.faq || "[]"); } catch (e) {}
  const checks = [
    ['Focus keyword in title', !!kw && title.includes(kw)],
    ['Focus keyword in slug', !!kw && slug.includes(kw.replace(/\s+/g, '-'))],
    ['Focus keyword in meta description', !!kw && metaD.includes(kw)],
    ['Focus keyword in first 2-3 lines', !!kw && intro.includes(kw)],
    ['Focus keyword in ONE H2', !!keywordH2],
    ['Meta title ≤60 chars', (aiState.meta_title || "").length > 0 && (aiState.meta_title || "").length <= 60],
    ['Meta description 140-160 chars', (aiState.meta_description || "").length >= 140 && (aiState.meta_description || "").length <= 160],
    ['Excerpt ≤200 chars', (aiState.excerpt || "").length > 0 && (aiState.excerpt || "").length <= 200],
    ['Slug 3-6 words, lowercase, hyphens', /^[a-z0-9-]+$/.test(slug) && slug.split('-').length >= 3 && slug.split('-').length <= 6],
    ['800-1500 words', words >= 800 && words <= 1500],
    ['Only one H1 (content has no H1)', !hasH1],
    ['Headings H2/H3 only (no H4+)', !hasH4],
    ['5-8 H2 headings', h2Count >= 5 && h2Count <= 8],
    ['H3 sub-headings present', h3Count > 0],
    ['Cover image added', !!aiState.cover_url],
    ['Every image has alt text', imgsNoAlt.length === 0],
    ['2-3 internal links', (aiState.internal_links || []).filter(l => l.slug).length >= 2 && (aiState.internal_links || []).filter(l => l.slug).length <= 3],
    ['3-5 FAQs', faqs.length >= 3 && faqs.length <= 5],
    ['Experience notes in 2+ places', expHits >= 2],
    ['No clickbait / false promises', !/2 din|in 2 days|become a pro|guaranteed/i.test(content)],
    ['Facts list present', (aiState.facts_to_check || []).length > 0]
  ];
  const passed = checks.filter(c => c[1]).length;
  const missing = checks.filter(c => !c[1]).map(c => c[0]);
  $("#view").innerHTML = `<div class="card"><h3>Check My Blog — ${passed}/${checks.length} passed</h3><div class="checklist">${checks.map(c => `<div class="check-item ${c[1] ? 'pass' : 'fail'}"><span class="check-icon">${c[1] ? '✓' : '✗'}</span><span>${esc(c[0])}</span></div>`).join('')}</div>${missing.length ? `<div class="ai-error" style="margin-top:12px"><b>Missing:</b> ${esc(missing.join(", "))}</div>` : ""}<div class="ai-actions"><button class="btn sec" onclick="aiBlog()">← Back to AI Blog Agent</button></div></div>`;
  toast("Check complete (content badla nahi gaya)");
}

// Export for admin/index.html wrapper
try {
  window.AIBlogAgent = { init: aiBlog, check: aiCheckMyBlog };
  window.__aiAgentLoaded = true;
} catch (e) {
  window.AIBlogAgent = null;
  window.__aiAgentError = e.message;
  console.error("AI Blog Agent export failed:", e);
}
/* Standalone mount: adds a floating button so the main admin panel is never modified. */
(function(){
  function mount(){
    if(document.getElementById('aiAgentFab'))return;
    var b=document.createElement('button');
    b.id='aiAgentFab';b.type='button';
    b.textContent='\u{1F916} AI Blog Agent';
    b.style.cssText='position:fixed;right:18px;bottom:18px;z-index:9999;padding:12px 16px;border:none;border-radius:14px;background:linear-gradient(90deg,#D94F80,#E88EAD);color:#fff;font:700 .9rem Poppins,sans-serif;cursor:pointer;box-shadow:0 8px 24px #D94F8055';
    b.onclick=function(){
      if(window.AIBlogAgent&&window.AIBlogAgent.init){window.AIBlogAgent.init();}
      else if(window.__aiAgentError){alert('AI Blog Agent load error: '+window.__aiAgentError);}
      else{alert('AI Blog Agent module not loaded. Reload admin panel.');}
    };
    document.body.appendChild(b);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
