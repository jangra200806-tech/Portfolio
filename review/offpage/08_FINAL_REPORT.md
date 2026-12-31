# Task 8 — Final Off-Page SEO Report

**Prepared for:** Naina Devi (Naina Jangra)  
**Official website:** https://naina-jangra.vercel.app/  
**Report date:** 22 December 2026  
**Overall status:** **Research, audit, drafts and local tracking complete. No external publication, outreach, submission, profile edit, payment, commit or deployment was performed.**

> **Approval-first note:** Everything in this folder is local working material under `review/offpage/`, which is excluded from Vercel uploads by `.vercelignore`. Website code was not modified. The earlier uncommitted Privacy Policy work and its `/privacy-policy` deployment approval remain separate and untouched.

> **Latest update (31 Dec 2026):** This file is retained as the 22 Dec 2026 research record. The current verified status is in `docs/NAINA_JANGRA_SEO_DIGITAL_PR_FINAL_REPORT.md` and `review/offpage/reports/weekly-seo-report-2026-12-31.md`: portfolio deployed, GitHub repository metadata/README/topics/archive completed via API, IndexNow 25 URLs submitted, audit 25 pages / 210 checks passed / 0 failed; GitHub profile fields/social links/pins, LinkedIn and GSC remain manual.

---

## Executive snapshot

| Area | Result |
|---|---|
| Live website SEO audit | **19 public pages checked; 162 passed, 0 failed; 63 same-site links/assets checked, 0 broken** |
| Local GEO/AEO audit | **557 passed, 0 failed, 0 warnings** |
| Backlink opportunities | **25 tracker rows**: owned profiles, verified editorial targets, cautious communities and documented rejections |
| Existing profile audit | GitHub and Blogger audited; LinkedIn/Instagram partially checked with owner action needed; exact URLs for DEV/Medium/Hashnode/Behance/Quora/Reddit still needed |
| Ready original articles | **6 drafts saved, none published** |
| Guest outreach | **10 target websites mapped; 5 personalised drafts prepared, none sent** |
| Tracking spreadsheet | **Valid CSV with exact 12 columns; 0 validation errors / 0 warnings** |
| Safe automation | Read-only live audit, link checker and weekly report generator implemented outside public site files |
| Main high-return finding | **GitHub `Portfolio` repo homepage still points to old `naina-portfolio-blush.vercel.app` instead of the official domain** |

---

## 1. Website SEO audit — completed

**Full report:** `review/offpage/01_WEBSITE_SEO_AUDIT.md`  
**Evidence:** `review/offpage/evidence/live-site-audit.json`

### Key results

- All 19 sitemap URLs returned HTTP 200: 9 static pages and 10 published blog articles.
- All 19 pages have:
  - one `<h1>`
  - unique title between 35–59 characters
  - meta description between 83–155 characters
  - self-referencing canonical URL on `https://naina-jangra.vercel.app/`
  - `og:url` matching canonical
  - indexable robots meta
  - valid JSON-LD (WebSite, Person, ProfilePage, FAQPage, Blog, BlogPosting, etc.)
- `sitemap.xml`, `robots.txt` and `llms.txt` are live and return 200.
- `robots.txt` declares the production sitemap, disallows `/admin` and `/api/`, and allows major AI/search agents.
- Unknown pages return 404 and unauthenticated `/api/auto-post` returns 401.
- All three live project links return 200:
  - https://maa-mansa-devi-glass-works.vercel.app/
  - https://exotic-salon.vercel.app/
  - https://crosswordmaster.ai.studio/
- GitHub, Instagram, Blogger and WhatsApp links return 200. LinkedIn returns 999 to automated requests (anti-bot, not proof of a broken link).
- No temporary/old preview domain appears in live page markup.
- `/privacy-policy` currently returns 404 because the already-prepared Privacy Policy deployment is still awaiting separate approval; live `/privacy` continues to serve the older page. **Not changed in this task.**

### Backlink-target priorities

1. `/` — official identity/home
2. `/projects` — proof and case studies
3. `/about` — entity profile and FAQ
4. `/blog` and selected posts — topical authority
5. `/journey`, `/services` — secondary context pages

---

## 2. Genuine backlink opportunities — research completed, actions pending approval

**Full report:** `review/offpage/02_BACKLINK_OPPORTUNITIES.md`

### Prioritised access already available (existing accounts, free)

- GitHub profile — official website field is already correct; README is strong. Fix stale repo homepage and optionally align display name to **Naina Devi (Naina Jangra)**.
- LinkedIn — verify website field/Featured link manually (automated read blocked).
- Instagram — verify bio link manually; low SEO value, brand/referral only.
- Blogger — live blog and profile bio already show official portfolio URL; keep posts as short attributed summaries and review canonical/duplicate approach.
- DEV Community, Medium, Hashnode, LinkedIn articles and Blogger — use existing accounts for original drafts 01–05 after approval.
- Behance — exact profile URL still needed; add official website and project case study after approval.
- Quora and Reddit — low SEO value; helpful genuine participation only; no link drops, no automation.

### Verified third-party contribution targets (free to pitch/apply)

| Target | Verified route | Fit / note |
|---|---|---|
| **Smashing Magazine** | `https://www.smashingmagazine.com/write-for-us/` → contact form | 200–300 word pitch/outline; original design/dev article; strong fit for Draft 06 outline |
| **A List Apart** | `https://alistapart.com/about/contribute/` → `submit@alistapart.com` | argument-driven essay, 600–2,500 words; high bar; no listicles |
| **InfoQ** | `https://www.infoq.com/write-for-infoq/` + proposal form | senior engineering audience; unpaid author; **eligibility stretch — hold** until stronger production evidence |
| **Hongkiat** | `https://www.hongkiat.com/blog/write-for-us/` → `https://www.hongkiat.com/blog/submit-post/` | original Design/Dev tutorial; screenshots in JPG/zip; bio; no product promo |
| **Linux Handbook** | `https://linuxhandbook.com/write-for-us/` | original CLI/DevOps tutorial with screenshots; no pay; explicitly rejects backlink-service guest posts |
| **CSS Author** | `https://cssauthor.com/write-for-us/` | original >500-word web design/dev article; lower priority until a polished UI/front-end tutorial exists |
| **Envato Tuts+** | `https://tutsplus.com/teach` | paid contributor program; free to apply; high production effort — not a quick backlink |
| **HackerNoon** | `https://hackernoon.com/new` | free open publishing platform; original/adapted article only; verify `rel` |
| **GeeksforGeeks — GfG Connect** | `https://www.geeksforgeeks.org/blogs/contribute/` | community posts/experiences; avoid spam; no guaranteed link value |
| **DEV Community** | `https://dev.to/new` | existing account; Draft 01 ready to publish after approval |

### Verified rejected/excluded

- **DigitalOcean Write for DOnations** — paused for new topics.
- **SitePoint Write for Us** — free submissions phased out; sponsored/paid posts remain (rejected on policy).
- **Social Media Today** — not accepting new contributors.
- **Search Engine Journal, Content Marketing Institute, OpenSource.com, LogRocket, Semrush, Hostinger, Jeffbullas, Hootsuite** — no verified active free submission page (redirects, 404s, stale links or blocked access).
- **freeCodeCamp Contributor Cohorts** — legitimate free 12-week open-source codebase program, but **not a backlink/guest-post opportunity**; noted separately as optional learning.
- No low-value general directories, PBNs, paid links or link farms recommended.

**No Domain Authority number was invented.** DA cells are blank because no reliable DA source was available. No link is claimed as `dofollow`.

---

## 3. Existing profile audit — completed where publicly verifiable

**Full report:** `review/offpage/03_PROFILE_AUDIT.md`

### What was verified

- **GitHub:** website field already official URL (verified via GitHub API); README is substantial and includes portfolio/LinkedIn/projects/education. **Issue:** repository `Portfolio` homepage is stale: `https://naina-portfolio-blush.vercel.app` → should be `https://naina-jangra.vercel.app/`. Optional display-name alignment from “Naina” to “Naina Devi (Naina Jangra)”. Some project repos lack homepage fields (optional).
- **Blogger:** blog live; profile bio text includes official portfolio URL; posts are short attributed summaries of portfolio articles (not full copies). Keep summaries distinct/short; check canonical/duplicate plan before full posts; optional alias `Naina Devi`.
- **LinkedIn:** known profile URL; automated access HTTP 999. Owner must manually confirm website/Featured link.
- **Instagram:** profile live; anonymous view did not expose bio/website link. Owner must manually confirm bio link; low SEO value.
- **DEV Community, Medium, Hashnode, Behance, Quora, Reddit:** exact profile URLs were not found in the site/repo. **Owner must provide them** before those profiles can be audited or added to schema. No URLs were guessed.
- No fake reviews, followers, credentials or invented results found.

### Profile fixes ranked

| Priority | Platform | Action |
|---|---|---|
| P0 | GitHub `Portfolio` repo | Replace old preview URL in homepage field with official domain (approval required) |
| P1 | LinkedIn / Instagram | Manually verify website/featured/bio link points to official portfolio |
| P1 | GitHub | Optionally align display name to `Naina Devi (Naina Jangra)` |
| P1 | Blogger | Optionally add alias; review duplicate/canonical plan for full articles |
| P1 | Missing profiles | Supply exact URLs for DEV, Medium, Hashnode, Behance, Quora, Reddit |
| P2 | Behance / GitHub project repos | Add official link and project showcase where appropriate |

---

## 4. Ready-to-publish articles — 6 drafts saved, none published

All drafts are original, include contextual portfolio links, author bio, SEO title and meta description. Each is saved locally under `review/offpage/articles/`. **Publishing requires explicit approval.** Do not publish identical articles across multiple platforms; use a canonical plan or distinct adaptations.

| # | Draft file | Topic | Primary platform | Status | Title used |
|---|---|---|---|---|---|
| 01 | `articles/01-building-portfolio-with-vercel.md` | How I Built My Personal Portfolio Website Using Vercel | DEV Community | Draft Ready | How I Built My Portfolio Website With Vercel |
| 02 | `articles/02-digital-marketing-with-ai-journey.md` | My Digital Marketing with AI Journey | Medium | Draft Ready | My Digital Marketing With AI Journey as a Student |
| 03 | `articles/03-ai-tools-for-seo.md` | How I Use AI Tools for SEO | Hashnode | Draft Ready | How I Use AI Tools for SEO Without Publishing Guesswork |
| 04 | `articles/04-personal-branding-strategy.md` | My Personal Branding Strategy | LinkedIn | Draft Ready | My Personal Branding Strategy as a Student Developer |
| 05 | `articles/05-practical-seo-for-beginners.md` | Practical SEO Strategies for Beginners | Blogger | Draft Ready | Practical SEO Strategies for Beginners: A Simple Guide |
| 06 | `articles/06-website-development-seo-case-study.md` | My Website Development and SEO Case Study | Guest-pitch sample / portfolio blog | Draft Ready | Building a Portfolio with SEO Built In: A Case Study |

**Draft QA completed:**
- All SEO titles are 44–55 characters.
- All meta descriptions are 141–151 characters.
- All internal links point to live pages in the current sitemap.
- No invented traffic, rankings, clients, awards or credentials.
- Each includes a professional bio and contextual links; no keyword stuffing.
- Blogger draft includes a specific canonical/duplicate caution because that blog already mirrors short excerpts.

---

## 5. Guest-post outreach — 5 personalised drafts prepared, none sent

**Full report and drafts:** `review/offpage/05_GUEST_POST_OUTREACH.md`

- 10 relevant websites mapped with verified submission routes.
- 5 personalised outreach drafts prepared:
  1. **Smashing Magazine** — pitch/outline for a static-portfolio SEO case study.
  2. **A List Apart** — argument-driven essay pitch about small-site fundamentals.
  3. **InfoQ** — practitioner case study proposal; **on hold** because the technical depth/production evidence is a stretch for the audience. Do not misrepresent experience.
  4. **Hongkiat** — original tutorial submission with screenshot/bio requirements addressed.
  5. **Linux Handbook** — terminal-based pre-deployment audit tutorial; test commands/screenshots on Linux before sending and frame as genuine knowledge sharing, not backlink placement.
- **No email, form or pitch was sent.**
- CSS Author, Envato Tuts+, HackerNoon and GfG Connect remain research pending; only pursue with a genuinely useful article and after approval.

---

## 6. Backlink tracking spreadsheet — created and validated

**File:** `review/offpage/backlink-tracking.csv`

Exact columns:
`Website Name, Website URL, Submission URL, Backlink Target Page, Anchor Text, Link Type, Domain Authority (only if reliably available), Submission Date, Publication Status, Live Backlink URL, Verification Status, Notes`

- **25 rows**
- **0 CSV/header validation errors**
- **0 warnings**
- Status counts:
  - Research Pending: **7**
  - Draft Ready: **5**
  - Approval Required: **5**
  - Submitted: **0**
  - Published: **5** (existing profiles/pages audited; one has a stale link needing correction)
  - Verified: **0** (no row marked as a fully verified new/awarded backlink; GitHub API confirms website field and Blogger bio shows URL, but goal is not to overstate followed link verification)
  - Rejected: **3**
- Domain Authority left blank throughout because no reliable source was available.
- Statuses are maintained manually; scripts never change the CSV.

### First live link check result

- 5 unique populated Live Backlink URLs checked: **4 reachable, 1 manual verification needed (LinkedIn HTTP 999), 0 broken/errors**.
- **Caution:** A 200 response is not proof of a followed backlink. The GitHub repo page is reachable but its homepage field is stale. Instagram/Blogger pages are reachable but `rel` and exact profile link behaviour were not assumed.
- Evidence: `review/offpage/evidence/backlink-check.json`

---

## 7. Automation and weekly reporting — implemented safely

**Report:** `review/offpage/07_AUTOMATION_AND_WEEKLY_REPORT.md`  
**Generated first report:** `review/offpage/reports/weekly-seo-report-2026-12-22.md`

### Tools added (inside ignored `review/offpage/tools/`, not public website code)

1. `live-site-audit.js`
   - Read-only live SEO audit of public pages, sitemap, robots, llms, metadata, canonical, JSON-LD, same-site links and protected API/404 behaviour.
   - Writes `evidence/live-site-audit.json`.

2. `backlink-tracker.js`
   - Validates the tracking CSV.
   - Optionally checks populated Live Backlink URLs with plain GET requests.
   - Generates a weekly markdown report from evidence.
   - Does **not** edit the CSV or take outbound actions.

### Intentionally not automated

- No form submissions, article publishing, emails or follow-ups
- No profile edits, account creation or logins
- No CAPTCHA bypass, bots or mass comments/submissions
- No paid links, fake engagement or link exchanges
- No automatic status changes, website edits, commits or deployments

### Weekly command

```powershell
node review/offpage/tools/live-site-audit.js
node review/offpage/tools/backlink-tracker.js --check --report
```

---

## 8. Completed tasks vs. pending tasks

### Completed (this task)

- [x] Read-only live SEO audit of all 19 public URLs; saved evidence and audit report.
- [x] Local GEO/AEO audit re-run: 557 passed.
- [x] Verified opportunity research: owned profiles, editorial targets, community platforms and excluded/closed programs.
- [x] Profile audit for GitHub and Blogger; partial/owner verification notes for LinkedIn/Instagram; list of missing exact profile URLs.
- [x] Six original article drafts with SEO metadata, author bios and valid contextual portfolio links.
- [x] Ten contribution targets mapped and five personalised outreach drafts prepared.
- [x] Required 12-column tracking CSV created, populated and validated.
- [x] Read-only audit/link-check/report automation added under `review/offpage/tools/`.
- [x] First weekly SEO/backlink report generated.
- [x] Final report created.
- [x] Preserved website code, Supabase/database/admin panel, Blogger automation, privacy changes and sensitive untracked files untouched.
- [x] No commits, staging, pushes, deployments, emails, submissions, posts or profile edits made.

### Pending — requires owner input or explicit approval

- [ ] **Approval to fix GitHub stale repo homepage** (`naina-portfolio-blush` → official domain) and optionally align GitHub display name.
- [ ] **Owner manual verification:** LinkedIn website/Featured link and Instagram bio link; confirm exact displayed identity and links.
- [ ] **Provide exact profile URLs** for DEV Community, Medium, Hashnode, Behance, Quora and Reddit (not found in repo/site).
- [ ] **Approval to publish** any of Drafts 01–06; decide canonical/cross-posting plan (especially Blogger).
- [ ] **Approval to send** any of the five outreach drafts; InfoQ on hold; test Linux Handbook commands/screenshots first.
- [ ] **Manual Google Search Console / Bing Webmaster Tools** verification, sitemap submission and URL inspection (account access required; not done).
- [ ] **After actions occur:** populate Submission Date, Published status, Live Backlink URL, Verification Status; manually verify live links and `rel`; update CSV.
- [ ] **Separate prior approval gates untouched:** Privacy Policy `/privacy-policy` deployment remains pending; Blogger OAuth/Vercel env issue and Migration 005 remain as previously gated. No related files were edited, staged or committed.

---

## 9. Next 30-day recommendations

### Week 1 — Fix highest-return consistency issues

1. Approve and fix the **GitHub `Portfolio` repo homepage** to `https://naina-jangra.vercel.app/`.
2. Optionally update GitHub display name to **Naina Devi (Naina Jangra)**; keep README intact.
3. Manually check LinkedIn website/Featured link and Instagram bio link while logged in.
4. Send the exact profile URLs for DEV, Medium, Hashnode, Behance, Quora and Reddit so they can be audited; do not add unverified URLs to schema.
5. Re-run the live audit and tracker; confirm no broken or stale official links.

### Week 2 — Publish 2–3 strong original articles on existing accounts

6. Publish **Draft 01 on DEV** (primary platform) with portfolio link in the author bio; verify the rendered link and record status.
7. Publish **Draft 03 on Hashnode** (or Draft 02 on Medium) as a separate original article; do not cross-post the same text without canonical planning.
8. Optionally publish **Draft 04 on LinkedIn** or **Draft 02 on Medium** later in the week.
9. Avoid publishing full Draft 05 on Blogger until deciding whether it is unique to Blogger or the portfolio — current Blogger practice uses short attributed summaries to avoid duplicate content.
10. Update CSV from Draft Ready → Published with date/live URL, then manually verify the target link.

### Week 3 — One or two high-fit editorial pitches + better measurement

11. Send **1–2 approved pitches only**: Smashing and/or A List Apart are best fit based on verified guidelines; Hongkiat only if screenshots/tutorial are genuinely ready.
12. Keep **InfoQ on hold** unless you can add stronger production metrics, monitoring and recovery details. Never inflate experience.
13. Log in to Google Search Console and Bing Webmaster Tools if not already verified: submit `sitemap.xml`, inspect key pages (`/`, `/about`, `/projects`, best blog posts) and note indexing issues.
14. Check profile referral traffic through available native insights; do not rely on vanity numbers.

### Week 4 — Improve, review, consolidate

15. Update one existing portfolio page or article with better internal links or clearer answers; keep it accurate.
16. Publish one remaining approved draft only if quality and time allow (e.g., Draft 06 as original case study on portfolio or Draft 02 on Medium).
17. Run the weekly audit + tracker (`--check --report`); manually review blocked/anti-bot links and update verification statuses.
18. Review the month:
    - Are all official profile links correct?
    - Which pages are indexed?
    - What queries/impressions appear in Search Console?
    - Which content gets replies or genuine referrals?
    - Which pitches were accepted, rejected or pending?
19. **Do not:** buy backlinks, pay for sponsored placements, mass-submit to directories, automate posts/comments/submissions, fake engagement or duplicate content across platforms.

---

## 10. File index

| File | Purpose |
|---|---|
| `review/offpage/01_WEBSITE_SEO_AUDIT.md` | Full website SEO audit |
| `review/offpage/02_BACKLINK_OPPORTUNITIES.md` | Verified opportunity research and exclusions |
| `review/offpage/03_PROFILE_AUDIT.md` | Existing profile audit + missing URL list |
| `review/offpage/articles/01…` to `06…` | Six original article drafts |
| `review/offpage/05_GUEST_POST_OUTREACH.md` | 10 targets + 5 personalised outreach drafts |
| `review/offpage/backlink-tracking.csv` | Required tracking spreadsheet |
| `review/offpage/07_AUTOMATION_AND_WEEKLY_REPORT.md` | Automation scope, commands, weekly workflow |
| `review/offpage/evidence/live-site-audit.json` | Live audit raw evidence |
| `review/offpage/evidence/backlink-check.json` | Live link check raw evidence |
| `review/offpage/reports/weekly-seo-report-2026-12-22.md` | First generated weekly report |
| `review/offpage/tools/live-site-audit.js` | Read-only live SEO audit tool |
| `review/offpage/tools/backlink-tracker.js` | CSV validator / link checker / report tool |
| `review/offpage/08_FINAL_REPORT.md` | This final report |

**Final sign-off:** All work above is local, white-hat, read-only or draft-only. Nothing was sent, submitted, published, paid for, staged, committed, pushed or deployed. Awaiting Naina's explicit approval for the pending actions.
