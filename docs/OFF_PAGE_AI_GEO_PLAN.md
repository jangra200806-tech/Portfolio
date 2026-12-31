# Off-Page SEO + AI GEO Action Plan

**Prepared:** 2026-12-21  
**Official identity:** Naina Jangra (earlier name reference: Naina Devi)
**Official domain:** https://naina-jangra.vercel.app/  
**Status:** Earlier preparation plan. **Update 31 Dec 2026:** G1 deployed (`18a9e78`), G3 production verification passed (live audit 25 pages / 210 checks passed / 0 failed), and IndexNow submitted 25 URLs with HTTP 200 OK. G2 Migration 005, G4 Google Search Console/Bing manual actions, GitHub profile fields/social links/pins, LinkedIn and Blogger remote edits remain pending. See `docs/NAINA_JANGRA_SEO_DIGITAL_PR_FINAL_REPORT.md` for the current verified status.

## 1. What “AI GEO” means for this site

AI GEO (Generative Engine Optimization) is not a switch or a single file. AI search products such as ChatGPT Search, Perplexity, Google AI features and Microsoft Copilot are more likely to mention or cite a site when it has:

1. **Clear entity facts** — one consistent name, location, education, focus areas and official URL everywhere.
2. **Crawlable first-party content** — public pages, sitemap, open robots rules and structured data.
3. **Useful, extractable answers** — direct answers, headings, FAQs, comparisons, examples and primary-source references.
4. **Independent mentions/citations** — real profiles, community mentions, project showcases, interviews and backlinks from relevant people/pages.
5. **Verifiable proof** — live project links, screenshots, code repositories and case studies.
6. **Consistent monitoring** — search consoles, referral/mention tracking and recurring AI citation checks.

`llms.txt` and AI crawler rules help discovery, but no file guarantees a citation or ranking. Off-page authority has to be earned through real external actions.

---

## 2. Local quick wins started in this batch

- Added `llms.txt` with official identity, canonical page URLs, verified profiles and attribution guidance.
- Expanded `robots.txt` with explicit groups for AI/search agents:
  - `Google-Extended`
  - `ChatGPT-User`
  - `Perplexity-User`
  - `ClaudeBot`, `Claude-SearchBot`, `Claude-User`
  - `Applebot`, `Applebot-Extended`
- Kept `OAI-SearchBot`, `GPTBot` and `PerplexityBot` separate and allowed.
- Kept `/admin` and `/api/` disallowed for all groups.
- Kept the `api/sitemap.js` robots fallback in sync with `robots.txt`.
- This plan lives at `docs/OFF_PAGE_AI_GEO_PLAN.md`.

These changes are local until deployment is explicitly approved. Production will not serve them before that.

---

## 3. Gates before off-page outreach

Complete these before serious outreach so anyone who checks a link sees the strongest version of the site.

| Gate | Action | Status |
|---|---|---|
| G1 | Deploy the approved latest static site to production | **Done** — deployed 31 Dec 2026 (commit `18a9e78`) |
| G2 | Apply reviewed Migration 005 only after independent approval and postflight verification | Pending approval; do not apply now |
| G3 | Verify production HTML, canonicals, robots, sitemap, schema and `llms.txt` | **Done** — live audit 25 pages / 210 checks passed / 0 failed (31 Dec 2026) |
| G4 | Submit sitemap in Google Search Console and Bing Webmaster Tools | Pending manual owner action; requires account access |
| G5 | Set up IndexNow key + key file + environment variable, then submit | **Done** — key file live; 25 URLs submitted via IndexNow → HTTP 200 OK (31 Dec 2026) |
| G6 | Fix any live-only issues reported by `scripts/test-seo.js` | **No live issues found** in the 31 Dec 2026 read-only live audit; re-run `scripts/test-seo.js` after Migration 005 approval |

**Important:** Do not begin paid or high-volume outreach while the production deployment is broken or outdated; links pointing to an error page waste effort.

---

## 4. Off-page priorities

### Priority 1 — Owned profile cleanup (start immediately, external login required)

Use the copy in `docs/GEO_PROFILE_DESCRIPTIONS.md` so every profile matches.

1. **GitHub**
   - Update profile bio and profile README.
   - Pin portfolio projects and link each live project.
   - Add official portfolio URL in the profile metadata.
2. **LinkedIn**
   - Update headline and About section.
   - Add official portfolio URL in contact info/website.
   - Add projects and featured links.
   - Publish one short project breakdown with a link to the portfolio.
3. **Instagram**
   - Update name/bio and add portfolio link in the bio link field.
   - Keep bio identity and focus areas consistent with the website.
4. **Blogger**
   - Update profile name/description and link the portfolio.
   - Keep author attribution consistent on articles.
5. **New profiles only if they will be actively used**
   - DEV Community, Medium and Behance were prepared in `docs/GEO_PROFILE_DESCRIPTIONS.md` but are intentionally not in `sameAs`.
   - Create a profile only when Naina will actually use it; then add the exact verified URL to the relevant `sameAs` arrays with separate approval and validation.

**Rule:** Do not add a profile URL to `sameAs` until the profile exists, is owned, is publicly accessible and links back to the portfolio.

### Priority 2 — Local discovery presence (eligibility first)

1. Check whether Naina qualifies for a **Google Business Profile** as a freelancer/service-area business.
   - Only create/claim a profile if eligible and real.
   - Never invent a street address, business hours or customer reviews.
   - Use a real service area and choose the most accurate category.
2. If a Google Business Profile is created, consider **Bing Places** as a second local listing.
3. Keep name, category, location, description and portfolio URL identical across any local listing.
4. Do not submit to dozens of low-quality directories; quality and consistency matter more than count.

### Priority 3 — Relevant third-party mentions and links

Target real sites where Naina can contribute as a student/creator, not spam directories.

| Source type | Example action | Link target |
|---|---|---|
| College/student showcase | Share the portfolio, school website case study or AI chatbot project with MDU/college/department or student club | `/about`, `/projects` or a project case study |
| Local community | Offer a genuinely useful website checklist or beginner session for local small businesses/students in Kaithal | `/blog` or a checklist page |
| Guest article / interview | Pitch a practical article to a student blog, local blog or tech community about building with AI and testing one feature at a time | Relevant article or `/about` |
| GitHub / open source | Publish clean project READMEs with live links and portfolio credit | `/projects` |
| Blogger | Link relevant portfolio articles/topics with canonical credit | Specific blog article |
| LinkedIn articles/posts | Publish concise project lessons and link to the full case study | `/projects` |

**Outreach rules:**

- Only send to a relevant person/site that publishes outside content.
- Send a short personal message; no mass copy-paste spam.
- One link from a relevant mention is worth more than hundreds of low-quality directory links.
- Never buy links, use PBNs, fake reviews, link exchanges or expired-domain schemes.

### Priority 4 — Linkable content assets (future local content work)

To earn links rather than asking for them, publish assets people can cite:

1. **Original case study** for each project:
   - Problem, what was built, screenshots, tools used, what was tested, result, limitations.
2. **Practical checklist**:
   - “Small business website checklist for Kaithal businesses” — hosted on the portfolio with a clear canonical URL.
3. **Before/after teardown**:
   - A genuinely useful page that explains improvements to a sample or own project page. Do not invent client results.
4. **FAQ/answer hub**:
   - Short, direct answers to real questions from local businesses/students; expand existing blog FAQs only after approval.

Each asset needs a clear title, update date only when genuinely changed, internal links and a short author box for Naina Jangra.

### Priority 5 — AI citation monitoring

Check monthly in fresh sessions, in English and Hinglish where relevant:

- “Who is Naina Jangra?” / “Naina Jangra Kaithal web developer” (and optionally “Naina Devi Kaithal web developer” as an earlier-name query)
- “Naina Jangra portfolio”
- “Who builds websites in Kaithal?”
- “Simple guide to prompt engineering in Hindi/English”
- “Website kaise banaye without coding”

Record only observations, not assumptions:

| Prompt | AI product | Date | Mentioned? | Cited URL? | Notes |
|---|---|---|---|---|---|
| Who is Naina Jangra? | e.g. ChatGPT Search | | | | |
| Naina Jangra portfolio | Perplexity | | | | |
| Who builds websites in Kaithal? | Google AI / Copilot | | | | |

Do not claim an AI model “indexed” the site just because one answer mentions it. Different products and sessions use different retrieval systems.

---

## 5. 30-day execution plan

| Week | Focus | Concrete actions |
|---|---|---|
| Week 1 | Foundation and profiles | Complete gates G1–G6; update GitHub, LinkedIn, Instagram and Blogger; verify every link returns 200 |
| Week 2 | Local + first mentions | Check Google Business Profile eligibility; prepare one Kaithal-specific checklist asset; list 15 relevant outreach targets |
| Week 3 | Outreach wave 1 | Send 5 personalized messages (college/community/creator/student blog); publish one LinkedIn/GitHub project breakdown |
| Week 4 | Outreach wave 2 + review | Send next 5 personalized messages; check GSC/Bing indexing; run first AI citation baseline; record follow-ups |

Weekly time budget: 3–5 focused hours. Stop tasks that produce zero relevant replies after follow-up; do not automate or fake mentions.

---

## 6. Outreach message templates

### Local business / community contact

> Hi [Name], I’m Naina Jangra, a web developer and BCA student from Kaithal. I created a simple checklist for local businesses that want a clean website and Google presence. I’d be happy to share it if useful — no obligation. Portfolio: https://naina-jangra.vercel.app/

### Student/college showcase

> Hello [Name], I’m Naina, a BCA student at MDU University. I built a school website project using AI-assisted development, with a working contact form and an AI chatbot. I’d like to share it for the student showcase if it fits: https://naina-jangra.vercel.app/projects

### Guest article pitch

> Subject: Practical guide for [their audience] — from a Kaithal web developer  
> Hi [Name], I’m Naina Jangra, an aspiring web developer and AI enthusiast. I’d like to write a practical, non-promotional guide on [specific topic] for your readers, with original screenshots/examples from my projects. Portfolio: https://naina-jangra.vercel.app/

---

## 7. Tracking and KPIs

Track monthly in a simple sheet:

- Referring domains and relevant mentions (quality over count)
- Google Search Console clicks, impressions, queries and indexed pages
- Bing Webmaster impressions and crawl errors
- Profile clicks from GitHub/LinkedIn/Instagram/Blogger
- Number of relevant outreach replies and published mentions
- AI citation observations with exact prompt, product, date and cited URL

---

## 8. Do not do

- No fake reviews, fake student/clients, fake awards or fake project results.
- No mass directory/forum link drops or blog comment spam.
- No paid link schemes, PBNs or automated guest-post blasts.
- No unverified `sameAs` URLs in schema.
- No preview deployment URLs as canonical links.
- No SQL, migration, patch, commit, push or deployment without separate explicit approval.
