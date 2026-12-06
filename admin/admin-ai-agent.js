/* ============================================================================
   AI BLOG AGENT - Complete 25-field system with system prompt rules
   ============================================================================ */

// Blog categories from your guide
const BLOG_CATEGORIES = [
  "Artificial Intelligence",
  "Web Development",
  "Digital Marketing",
  "Social Media",
  "Personal Branding",
  "Content Creation"
];

// Languages
const BLOG_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "hinglish", label: "Hinglish" }
];

// AI Models (Groq - free/cheap)
const AI_MODELS = [
  { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B (Groq) - Best Quality" },
  { id: "llama-3.1-8b-instant", name: "Llama 3.1 8B (Groq) - Ultra Fast" },
  { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B (Groq) - Balanced" },
  { id: "gemma2-9b-it", name: "Gemma 2 9B (Groq) - Lightweight" }
];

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
  model: "llama-3.3-70b-versatile",
  
  // Step 2-3: Outline
  outline: "",
  refinedOutline: "",
  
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
  seo_score: 0,
  read_time: 5,
  category: "Web Development",
  
  // Step 8: Publish
  status: "draft",
  publish_at: "",
  hide_from_google: false,
  canonical_url: "",
  author: "Naina Jangra",
  schema_type: "BlogPosting",
  related_posts: "",
  editingId: null
};

async function aiBlog() {
  $("#view").innerHTML = `<div class="ai-blog" id="aiBlog"></div>`;
  renderAiStep();
}

function renderAiStep() {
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
          <label>Tone
            <select id="aiTone">
              <option value="friendly" ${aiState.tone === "friendly" ? "selected" : ""}>Friendly & Conversational</option>
              <option value="professional" ${aiState.tone === "professional" ? "selected" : ""}>Professional & Authoritative</option>
              <option value="tutorial" ${aiState.tone === "tutorial" ? "selected" : ""}>Step-by-step Tutorial</option>
              <option value="casual" ${aiState.tone === "casual" ? "selected" : ""}>Casual & Personal</option>
            </select>
          </label>
        </div>
      </div>
      
      <div class="row">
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
      </div>
      
      <div class="row">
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
  const btn = event.target; btn.disabled = true; btn.textContent = "Generating…";
  
  try {
    const publishedBlogs = await getPublishedBlogsForLinks();
    
    const prompt = `${AI_SYSTEM_PROMPT}

TASK: Create a detailed blog post OUTLINE only.

USER INPUTS:
- Topic: "${aiState.topic}"
- Focus Keyword: "${aiState.focus_keyword}"
- Experience Notes: ${aiState.experience_notes}
- Target Reader: "${aiState.target_reader}"
- Language: ${aiState.language}
- Audience: ${aiState.audience}
- Tone: ${aiState.tone}
- Target Length: ~${aiState.wordCount} words
- Published Blogs for Internal Links: ${JSON.stringify(publishedBlogs)}

RETURN JSON ONLY with this exact schema:
{
  "title_options": ["Option 1 (40-65 chars, has focus keyword)", "Option 2", "Option 3"],
  "slug": "focus-keyword-short-slug",
  "outline_md": "## H1 Title\\n\\n### Introduction\\n- Hook\\n- Keyword in first lines\\n\\n## H2 Section 1\\n### H3 Sub-point\\n\\n## H2 Section 2 (contains focus keyword)\\n### H3 Sub-point\\n\\n## H2 Section 3\\n\\n## Conclusion\\n- Key takeaways\\n- CTA",
  "suggested_tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "suggested_faqs": [{"question": "Real question?", "answer": "2-4 line answer"}],
  "internal_link_suggestions": [{"slug": "existing-slug", "anchor": "anchor text", "reason": "why relevant"}],
  "facts_to_check": ["Fact 1 with number/date/name", "Fact 2"]
}`;
    
    const result = await callGroq(prompt, aiState.model, 3000, { type: "json_object" });
    
    // Parse result
    let parsed;
    if (typeof result === "string") {
      try { parsed = JSON.parse(result.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()); }
      catch (e) { throw new Error("Invalid JSON from AI"); }
    } else {
      parsed = result;
    }
    
    aiState.title_options = parsed.title_options || [];
    aiState.selected_title_index = 0;
    aiState.slug = parsed.slug || "";
    aiState.outline = parsed.outline_md || "";
    aiState.refinedOutline = parsed.outline_md || "";
    aiState.tags = (parsed.suggested_tags || []).join(", ");
    aiState.faq = JSON.stringify(parsed.suggested_faqs || []);
    aiState.facts_to_check = parsed.facts_to_check || [];
    aiState.facts_checked = parsed.facts_to_check?.map(() => false) || [];
    
    renderAiStep();
    toast("Outline generated! Review and approve.");
  } catch (e) {
    toast("Error: " + e.message);
  } finally {
    btn.disabled = false; btn.textContent = "Generate Outline →";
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
      <label>Generated Article (HTML)<textarea id="aiArticle" readonly>${esc(aiState.article)}</textarea></label>
      <div class="ai-tokens" id="aiTokens"></div>
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=3;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiRegenerateArticle()">🔄 Regenerate Article</button>
        <button class="btn" onclick="aiState.step=5;renderAiStep()">Generate SEO Fields →</button>
      </div>
    </div>
  `;
  updateTokenCount();
}

async function aiGenerateArticle() {
  const btn = event.target; btn.disabled = true; btn.textContent = "Writing…";
  
  try {
    const prompt = `${AI_SYSTEM_PROMPT}

TASK: Write the COMPLETE BLOG ARTICLE in HTML format.

USER INPUTS:
- Topic: "${aiState.topic}"
- Focus Keyword: "${aiState.focus_keyword}"
- Experience Notes: ${aiState.experience_notes}
- Target Reader: "${aiState.target_reader}"
- Language: ${aiState.language}
- Audience: ${aiState.audience}
- Tone: ${aiState.tone}
- Target Length: ~${aiState.wordCount} words
- Approved Outline: ${aiState.refinedOutline}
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
    
    const result = await callGroq(prompt, aiState.model, 6000);
    aiState.article = result;
    aiState.step = 5;
    renderAiStep();
    updateTokenCount();
    toast("Article written!");
  } catch (e) {
    toast("Error: " + e.message);
  } finally {
    btn.disabled = false; btn.textContent = "Write Article →";
  }
}

async function aiRegenerateArticle() {
  await aiGenerateArticle();
}

function updateTokenCount() {
  const words = (aiState.article || "").replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length;
  const estTokens = Math.round(words * 1.3);
  aiState.read_time = Math.max(1, Math.round(words / 200));
  const el = $("#aiTokens");
  if (el) el.innerHTML = `~${words} words • ~${estTokens} tokens • ${aiState.read_time} min read`;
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
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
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
  const btn = event.target; btn.disabled = true; btn.textContent = "Generating…";
  
  try {
    const publishedBlogs = await getPublishedBlogsForLinks();
    
    const prompt = `${AI_SYSTEM_PROMPT}

TASK: Generate ALL SEO fields for this article.

CONTEXT:
- Title: ${aiState.title_options[aiState.selected_title_index] || aiState.topic}
- Article: ${(aiState.article || "").slice(0, 3000)}
- Focus Keyword: ${aiState.focus_keyword}
- Category: ${aiState.category}
- Experience Notes: ${aiState.experience_notes}
- Published Blogs: ${JSON.stringify(publishedBlogs)}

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
    
    const result = await callGroq(prompt, aiState.model, 3000, { type: "json_object" });
    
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
    btn.disabled = false; btn.textContent = "🔄 Auto-generate All SEO Fields";
  }
}

// Individual regenerate functions
async function aiRegenerateTitles() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄 Regenerating…";
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate 3 title options (40-65 chars each, focus keyword "${aiState.focus_keyword}" included). Return JSON: {"titles":["opt1","opt2","opt3"]}`;
    const result = await callGroq(prompt, aiState.model, 1000, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.title_options = parsed.titles || [];
    aiState.selected_title_index = 0;
    renderAiStep();
    toast("Titles regenerated!");
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate Titles"; }
}

async function aiRegenerateSlug() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄…";
  try {
    const title = aiState.title_options[aiState.selected_title_index] || aiState.topic;
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate slug for: "${title}" with focus keyword "${aiState.focus_keyword}". 3-6 words, lowercase, hyphens, no stop words. Return JSON: {"slug":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.slug = parsed.slug || "";
    renderAiStep();
    toast("Slug regenerated!");
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate"; }
}

async function aiRegenerateMetaTitle() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄…";
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate meta title (≤60 chars, keyword early) for: "${aiState.title_options[aiState.selected_title_index] || aiState.topic}". Return JSON: {"meta_title":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.meta_title = parsed.meta_title || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate"; }
}

async function aiRegenerateMetaDesc() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄…";
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate meta description (140-160 chars, has keyword "${aiState.focus_keyword}") for article about "${aiState.topic}". Return JSON: {"meta_description":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.meta_description = parsed.meta_description || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate"; }
}

async function aiRegenerateExcerpt() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄…";
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate excerpt (≤200 chars, 1-2 lines) for: "${aiState.topic}". Return JSON: {"excerpt":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.excerpt = parsed.excerpt || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate"; }
}

async function aiRegenerateTags() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄…";
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate 5-6 tags (1-3 words, lowercase) for: "${aiState.topic}". Return JSON: {"tags":"tag1, tag2, tag3, tag4, tag5"}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.tags = parsed.tags || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate"; }
}

async function aiRegenerateAltText() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄…";
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate alt text (5-15 words, descriptive, no keyword stuffing) for cover image of: "${aiState.topic}". Return JSON: {"alt":"..."}`;
    const result = await callGroq(prompt, aiState.model, 500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.cover_alt = parsed.alt || "";
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate"; }
}

async function aiRegenerateFAQ() {
  const btn = event.target; btn.disabled = true; btn.textContent = "🔄…";
  try {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nGenerate 3-5 FAQs for: "${aiState.topic}". Real questions people ask. Return JSON: {"faq":[{"question":"Q?","answer":"A."}]}`;
    const result = await callGroq(prompt, aiState.model, 1000, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.faq = JSON.stringify(parsed.faq || []);
    renderAiStep();
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Regenerate"; }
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
  aiState.step = 6;
  renderAiStep();
}

// ============================================================
// STEP 6: Media & Links
// ============================================================
function renderStep6_MediaLinks(c) {
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">6</span>Media & Links</h4>
      
      <fieldset style="border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:16px">
        <legend>Cover Image</legend>
        <label>Upload Image
          <input type="file" id="aiCoverFile" accept="image/*" onchange="handleCoverUpload(this)">
        </label>
        <label>Or Paste Image URL
          <input type="text" id="aiCoverUrl" value="${esc(aiState.cover_url)}" placeholder="https://..." oninput="previewCoverImage()">
        </label>
        <div class="hint">Upload recommended (1200x630, <300KB). WhatsApp/LinkedIn preview works better with uploaded images.</div>
        <div id="coverPreview" style="margin-top:12px;max-height:300px"></div>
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
  const btn = event.target; btn.disabled = true; btn.textContent = "Finding…";
  try {
    const publishedBlogs = await getPublishedBlogsForLinks();
    if (publishedBlogs.length < 2) {
      toast("Need at least 2 published blogs for internal links");
      return;
    }
    
    const prompt = `${AI_SYSTEM_PROMPT}\n\nSuggest 2-3 internal links from these published blogs: ${JSON.stringify(publishedBlogs)} for article: "${aiState.topic}". Return JSON: {"internal_links":[{"slug":"...","anchor":"...","reason":"..."}]}`;
    const result = await callGroq(prompt, aiState.model, 1500, { type: "json_object" });
    let parsed = typeof result === "string" ? JSON.parse(result) : result;
    aiState.internal_links = parsed.internal_links || [];
    renderAiStep();
    toast("Internal links suggested!");
  } catch (e) { toast("Error: " + e.message); }
  finally { btn.disabled = false; btn.textContent = "🔄 Auto-suggest Internal Links"; }
}

async function aiSaveStep6AndContinue() {
  aiState.cover_url = $("#aiCoverUrl").value.trim();
  aiState.og_image = $("#aiOGImage").value.trim() || aiState.cover_url;
  aiState.og_title = $("#aiOGTitle").value.trim();
  aiState.og_description = $("#aiOGDesc").value.trim();
  aiState.twitter_card = $("#aiTwitterCard").value;
  aiState.twitter_title = $("#aiTwitterTitle").value.trim();
  aiState.twitter_description = $("#aiTwitterDesc").value.trim();
  aiState.twitter_image = $("#aiTwitterImage").value.trim() || aiState.og_image;
  aiState.step = 7;
  renderAiStep();
}

function handleCoverUpload(input) {
  const file = input.files[0];
  if (!file) return;
  
  // Client-side compression (will implement in Part 5)
  compressImage(file, 1200, 630, 0.8).then(compressed => {
    uploadToStorage(compressed, "blog").then(url => {
      aiState.cover_url = url;
      $("#aiCoverUrl").value = url;
      previewCoverImage();
      toast("Cover image uploaded!");
    });
  });
}

function previewCoverImage() {
  const url = $("#aiCoverUrl").value.trim();
  const preview = $("#coverPreview");
  if (preview) {
    preview.innerHTML = url ? `<img src="${esc(url)}" alt="Cover preview" style="max-width:100%;border-radius:8px;border:1px solid var(--line)">` : "";
  }
}

// ============================================================
// STEP 7: Review & Checklist (SEO Score + Publish Checklist)
// ============================================================
function renderStep7_ReviewChecklist(c) {
  calcSeoScore();
  
  const checks = [
    { id: "kw_title", label: "Focus keyword in title", check: () => (aiState.title_options[aiState.selected_title_index] || aiState.topic).toLowerCase().includes(aiState.focus_keyword.toLowerCase()) },
    { id: "kw_slug", label: "Focus keyword in slug", check: () => aiState.slug.toLowerCase().includes(aiState.focus_keyword.toLowerCase().replace(/\s+/g, '-')) },
    { id: "kw_first", label: "Focus keyword in first 2-3 lines", check: () => (aiState.article || "").slice(0, 300).toLowerCase().includes(aiState.focus_keyword.toLowerCase()) },
    { id: "kw_h2", label: "Focus keyword in ONE H2", check: () => (aiState.article || "").match(/<h2[^>]*>.*?${aiState.focus_keyword}.*?<\/h2>/i) },
    { id: "kw_meta", label: "Focus keyword in meta description", check: () => aiState.meta_description.toLowerCase().includes(aiState.focus_keyword.toLowerCase()) },
    { id: "meta_title_len", label: "Meta title ≤60 chars", check: () => aiState.meta_title.length <= 60 && aiState.meta_title.length > 0 },
    { id: "meta_desc_len", label: "Meta description 140-160 chars", check: () => aiState.meta_description.length >= 140 && aiState.meta_description.length <= 160 },
    { id: "slug_format", label: "Slug: 3-6 words, lowercase, hyphens only", check: () => /^[a-z0-9-]+$/.test(aiState.slug) && aiState.slug.split('-').length >= 3 && aiState.slug.split('-').length <= 6 },
    { id: "word_count", label: "Article 800-1500 words", check: () => { const wc = (aiState.article || "").replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length; return wc >= 800 && wc <= 1500; } },
    { id: "h1_only", label: "Only ONE H1 (title), rest H2/H3", check: () => !(aiState.article || "").includes("<h1") },
    { id: "heading_order", label: "Headings H2→H3 order (no H4+)", check: () => !(aiState.article || "").match(/<h[4-6]/i) },
    { id: "cover_img", label: "Cover image added", check: () => aiState.cover_url.length > 0 },
    { id: "alt_texts", label: "All images have alt text", check: () => { const imgs = (aiState.article || "").match(/<img[^>]+>/g) || []; return imgs.every(img => img.includes('alt=')); } },
    { id: "internal_links", label: "2-3 internal links added", check: () => (aiState.internal_links || []).filter(l => l.slug).length >= 2 },
    { id: "faq_count", label: "3-5 FAQs added", check: () => { try { return (JSON.parse(aiState.faq || "[]").length >= 3); } catch { return false; } } },
    { id: "experience", label: "Experience notes in content (2+ times)", check: () => { const exp = aiState.experience_notes.split("\n").map(l => l.trim().replace(/^[-•]\s*/, "")).filter(Boolean); return exp.some(e => (aiState.article || "").toLowerCase().includes(e.toLowerCase().slice(0, 30))); } },
    { id: "facts_ticked", label: "All facts_to_check items ticked", check: () => aiState.facts_to_check.length === 0 || aiState.facts_checked.filter(Boolean).length === aiState.facts_to_check.length },
    { id: "facts_checked_box", label: '"Facts Checked" checkbox ticked', check: () => aiState.facts_checked_box === true },
    { id: "read_once", label: "Manual: I read the full blog once", check: () => aiState.read_once === true },
    { id: "images_own", label: "Manual: Images are mine or from free sites", check: () => aiState.images_own === true },
  ];
  
  const passed = checks.filter(c => c.check()).length;
  const total = checks.length;
  aiState.seo_score = Math.round((passed / total) * 100);
  
  c.innerHTML = `
    <div class="ai-step">
      <h4><span class="num">7</span>Review & Checklist</h4>
      
      <div class="seo-checklist">
        <h5>SEO Score: <span id="aiSeoScore" style="color:${aiState.seo_score >= 80 ? 'var(--ok)' : aiState.seo_score >= 50 ? 'var(--p2)' : 'var(--p1)'}">${aiState.seo_score}</span>/100 (${passed}/${total})</h5>
        <div class="checklist" id="aiChecklist">
          ${checks.map(chk => {
            const pass = chk.check();
            return `<div class="check-item ${pass ? 'pass' : 'fail'}">
              <span class="check-icon">${pass ? '✓' : '✗'}</span>
              <span>${chk.label}</span>
            </div>`;
          }).join("")}
        </div>
      </div>
      
      <fieldset style="border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:16px">
        <legend>Publish Controls</legend>
        
        <div class="row">
          <div><label>Status<select id="aiStatus"><option value="draft" ${aiState.status === "draft" ? "selected" : ""}>Draft</option><option value="published" ${aiState.status === "published" ? "selected" : ""}>Published</option><option value="scheduled" ${aiState.status === "scheduled" ? "selected" : ""}>Scheduled</option></select></label></div>
          <div><label>Schedule Date<input type="datetime-local" id="aiPublishAt" value="${aiState.publish_at || ""}"></label></div>
        </div>
        
        <label class="cb">
          <input type="checkbox" id="factsCheckedBox" ${aiState.facts_checked_box ? "checked" : ""} onchange="aiState.facts_checked_box=this.checked; updatePublishLock()">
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
        <button class="btn" id="publishBtn" style="background:var(--t2)" onclick="aiPublish()">Publish Now</button>
        <button class="btn" id="scheduleBtn" onclick="aiSchedule()">Schedule</button>
      </div>
      <div id="aiResult"></div>
    </div>
  `;
  
  // Add updatePublishLock function
  window.updatePublishLock = () => {
    const allAutoChecks = checks.slice(0, -2).every(c => c.check());
    const allManualChecks = checks.slice(-2).every(c => c.check());
    const factsCheck = aiState.facts_checked_box;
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
        <p><strong>SEO Score:</strong> ${aiState.seo_score}/100</p>
        <p><strong>Focus Keyword:</strong> ${esc(aiState.focus_keyword)}</p>
        <p><strong>Slug:</strong> ${esc(aiState.slug)} ${aiState.editingId ? '<span class="badge" style="background:var(--p2);color:#000">LOCKED</span>' : ''}</p>
      </div>
      <div class="ai-actions">
        <button class="btn sec" onclick="aiState.step=7;renderAiStep()">← Back</button>
        <button class="btn" onclick="aiSaveDraft()">Save as Draft</button>
        <button class="btn" style="background:var(--t2)" onclick="aiPublish()">Publish Now</button>
        <button class="btn" onclick="aiSchedule()">Schedule for Later</button>
      </div>
      <div id="aiResult"></div>
    </div>
  `;
}

// ============================================================
// SAVE / PUBLISH / SCHEDULE
// ============================================================
async function aiSaveDraft() {
  await aiSavePost(false);
}

async function aiPublish() {
  aiState.status = "published";
  await aiSavePost(true);
}

async function aiSchedule() {
  aiState.status = "scheduled";
  aiState.publish_at = $("#aiPublishAt").value;
  if (!aiState.publish_at) { toast("Please select schedule date/time"); return; }
  await aiSavePost(false);
}

async function aiSavePost(published) {
  const title = aiState.title_options[aiState.selected_title_index] || aiState.topic;
  const finalTitle = $("#aiFinalTitle").value.trim() || title;
  const finalSlug = $("#aiSlugFinal").value.trim() || aiState.slug;
  
  if (!finalTitle || !aiState.article) { toast("Title and content required"); return; }
  
  // Check slug uniqueness (unless editing same post)
  if (!aiState.editingId) {
    const { data } = await sb.from("blog_posts").select("id").eq("slug", finalSlug).maybeSingle();
    if (data) { toast("Slug already exists. Please change it."); return; }
  }
  
  // Prepare full post object with ALL 25 fields
  const o = {
    title: finalTitle,
    focus_keyword: aiState.focus_keyword,
    experience_notes: aiState.experience_notes,
    target_reader: aiState.target_reader,
    language: aiState.language,
    slug: finalSlug,
    category: aiState.category,
    tags: aiState.tags,
    excerpt: aiState.excerpt,
    content: aiState.article,
    cover_url: aiState.cover_url,
    cover_alt: aiState.cover_alt,
    read_time: aiState.read_time,
    meta_title: aiState.meta_title || finalTitle,
    meta_description: aiState.meta_description,
    canonical_url: `https://naina-jangra.vercel.app/blog/${finalSlug}`,
    og_image: aiState.og_image || aiState.cover_url,
    og_title: aiState.og_title || finalTitle,
    og_description: aiState.og_description,
    twitter_card: aiState.twitter_card,
    twitter_title: aiState.twitter_title || finalTitle,
    twitter_description: aiState.twitter_description,
    twitter_image: aiState.twitter_image || aiState.og_image || aiState.cover_url,
    schema_type: aiState.schema_type,
    faq: aiState.faq,
    facts_to_check: JSON.stringify(aiState.facts_to_check),
    facts_checked: JSON.stringify(aiState.facts_checked),
    hide_from_google: aiState.hide_from_google || false,
    internal_links: JSON.stringify(aiState.internal_links),
    author: aiState.author,
    publish_at: aiState.publish_at || null,
    status: aiState.status,
    published: published ? true : aiState.status === "published",
    sort: 0,
    updated_at: new Date().toISOString()
  };
  
  // Remove undefined/empty
  Object.keys(o).forEach(k => { if (o[k] === undefined || o[k] === "") delete o[k]; });
  
  const btn = event.target; btn.disabled = true; btn.textContent = published ? "Publishing…" : (aiState.status === "scheduled" ? "Scheduling…" : "Saving…");
  const resultDiv = $("#aiResult"); resultDiv.innerHTML = "";
  
  try {
    // Handle cover file upload if present
    let finalCoverUrl = aiState.cover_url;
    const coverFile = $("#aiCoverFile")?.files[0];
    if (coverFile) {
      const compressed = await compressImage(coverFile, 1200, 630, 0.8);
      const p = `blog/${Date.now()}-${coverFile.name.replace(/[^\w.-]/g, "_")}`;
      const u = await sb.storage.from("blog-images").upload(p, compressed, { upsert: true });
      if (u.error) throw u.error;
      finalCoverUrl = sb.storage.from("blog-images").getPublicUrl(p).data.publicUrl;
      o.cover_url = finalCoverUrl;
    }
    
    let r;
    if (aiState.editingId) {
      for (let n = 0; n < 6; n++) {
        r = await sb.from("blog_posts").update(o).eq("id", aiState.editingId);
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
    
    toast(published ? "Published!" : (aiState.status === "scheduled" ? "Scheduled!" : "Saved as draft!"));
    resultDiv.innerHTML = `<div class="ai-success">✅ ${published ? "Published" : (aiState.status === "scheduled" ? "Scheduled" : "Draft saved")} successfully! <a href="#blog_mgr" onclick="location.hash='#blog_mgr';setTimeout(()=>route(),100)">View in Blog Manager →</a></div>`;
    
    // Reset state
    aiState = { step: 1, topic: "", focus_keyword: "", experience_notes: "", target_reader: "", language: "en", audience: "beginners", tone: "friendly", wordCount: "1500", model: "llama-3.3-70b-versatile", outline: "", refinedOutline: "", article: "", title_options: [], selected_title_index: 0, slug: "", category: "Web Development", read_time: 5, cover_url: "", cover_alt: "", og_image: "", og_title: "", og_description: "", twitter_card: "summary_large_image", twitter_title: "", twitter_description: "", twitter_image: "", meta_title: "", meta_description: "", schema_type: "BlogPosting", tags: "", faq: "", facts_to_check: [], facts_checked: [], internal_links: [], related_posts: "", author_override: "", publish_at: "", status: "draft", hide_from_google: false, seo_score: 0, facts_checked_box: false, read_once: false, images_own: false, editingId: null, canonical_url: "", author: "Naina Jangra" };
    
    setTimeout(() => { aiState.step = 1; renderAiStep(); }, 1500);
  } catch (e) {
    resultDiv.innerHTML = `<div class="ai-error">❌ Error: ${esc(e.message)}</div>`;
    toast("Error: " + e.message);
  } finally {
    btn.disabled = false; btn.textContent = published ? "Publish Now" : (aiState.status === "scheduled" ? "Schedule" : "Save as Draft");
  }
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

function calcSeoScore() {
  // This is now calculated in renderStep7
}

// Image compression (client-side)
async function compressImage(file, maxW, maxH, quality) {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let { width, height } = img;
      if (width > maxW || height > maxH) {
        const ratio = Math.min(maxW / width, maxH / height);
        width *= ratio; height *= ratio;
      }
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(resolve, "image/webp", quality);
    };
  });
}

async function uploadToStorage(file, folder) {
  const p = `${folder}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}.webp`;
  const u = await sb.storage.from("blog-images").upload(p, file, { upsert: true, contentType: "image/webp" });
  if (u.error) throw u.error;
  return sb.storage.from("blog-images").getPublicUrl(p).data.publicUrl;
}

// ============================================================
// AI API CALL (Groq via Vercel function)
// ============================================================
async function callGroq(prompt, model, maxTokens, responseFormat) {
  const { data: { session } } = await sb.auth.getSession();
  const res = await fetch("/api/groq", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + ((session && session.access_token) || "")
    },
    body: JSON.stringify({ prompt, model, maxTokens, temperature: 0.7, responseFormat })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "AI API error (" + res.status + ")");
  if (data.content == null) throw new Error("AI API returned empty response");
  return data.content;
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
          <div class="t"><b>${esc(p.title)}</b><small>${esc(p.category||"")} • ${p.published?"Published":"Draft"} • ${p.read_time||5} min</small></div>
          <button class="btn sec">Edit</button>
        </div>`).join("")}
      </div>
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
    model: "llama-3.3-70b-versatile",
    outline: "",
    refinedOutline: "",
    article: data.content || "",
    title_options: [data.title],
    selected_title_index: 0,
    slug: data.slug || "",
    category: data.category || "Web Development",
    read_time: data.read_time || 5,
    cover_url: data.cover_url || "",
    cover_alt: data.cover_alt || "",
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
    faq: data.faq || "",
    facts_to_check: facts_to_check,
    facts_checked: facts_checked.map(Boolean),
    internal_links: internal_links,
    related_posts: data.related_posts || "",
    author_override: data.author_override || "",
    publish_at: data.publish_at || "",
    status: data.status || (data.published ? "published" : "draft"),
    hide_from_google: data.hide_from_google || false,
    seo_score: 0,
    facts_checked_box: false,
    read_once: false,
    images_own: false,
    editingId: data.id,
    canonical_url: data.canonical_url || "",
    author: data.author || "Naina Jangra"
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
  const words = text.split(' ').filter(Boolean).length;
  const hasH1 = /<h1/i.test(content);
  const hasH4 = /<h[4-6]/i.test(content);
  const h2Count = (content.match(/<h2/gi) || []).length;
  const imgs = content.match(/<img[^>]*>/gi) || [];
  const imgsNoAlt = imgs.filter(i => !/alt=/i.test(i));
  const checks = [
    ['800–1500 words', words >= 800 && words <= 1500],
    ['Sirf ek H1 (content mein H1 nahi)', !hasH1],
    ['Headings H2/H3 only (no H4+)', !hasH4],
    ['5–8 H2 headings', h2Count >= 5 && h2Count <= 8],
    ['Sab images ka alt text', imgsNoAlt.length === 0],
    ['Clickbait nahi (no "2 din mein pro")', !/2 din|in 2 days|become a pro|guaranteed/i.test(content)]
  ];
  const passed = checks.filter(c => c[1]).length;
  $("#view").innerHTML = `<div class="card"><h3>Check My Blog — ${passed}/${checks.length} passed</h3><div class="checklist">${checks.map(c => `<div class="check-item ${c[1] ? 'pass' : 'fail'}"><span class="check-icon">${c[1] ? '✓' : '✗'}</span><span>${esc(c[0])}</span></div>`).join('')}</div></div>`;
  toast("Check complete (content badla nahi gaya)");
}

// Export for admin/index.html wrapper
window.AIBlogAgent = { init: aiBlog, check: aiCheckMyBlog };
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
      else{alert('AI Blog Agent module not loaded');}
    };
    document.body.appendChild(b);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
