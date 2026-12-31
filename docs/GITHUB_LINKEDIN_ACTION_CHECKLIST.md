# GitHub, LinkedIn & GSC Manual Action Checklist — Naina Jangra

**Prepared:** 31 December 2026  
**Status (updated 31 December 2026):** Portfolio changes are committed (`18a9e78`), pushed to `seo/github-portfolio-phase1-2` and `main`, and deployed to production. GitHub repository README, descriptions, topics, broken-homepage cleanup and duplicate-repository archive were applied through the GitHub API and verified (README commit `a247de5`). **Remaining manual items:** GitHub profile name/bio/location and social links (the available GitHub API credential had no profile-write/user scope; social links have no REST write endpoint), pin six repositories (no GitHub API for profile pins), LinkedIn profile/Featured edits and logged-out verification, and Google Search Console sitemap/indexing actions.  
**Scope:** GitHub profile + repository metadata, LinkedIn manual profile edits, and Google Search Console steps after the portfolio deploy.  
**Not in scope here:** Blogger edits, paid directories, fake profiles, spam links, username changes, repository deletion.

**Official links**

- Portfolio: https://naina-jangra.vercel.app/
- GitHub: https://github.com/jangra200806-tech
- LinkedIn: https://www.linkedin.com/in/nainajangra/
- Blogger: https://nainajangra.blogspot.com/

---

## 1. GitHub profile fields

> **Status: NOT APPLIED — manual only.** The available GitHub credential returned HTTP 404 for `PATCH /user` (profile writes require profile/user permission), so the fields below still need to be saved in **GitHub → Settings → Profile**.

Open https://github.com/settings/profile while logged in as `jangra200806-tech`.

| Field | Action | Exact value |
|---|---|---|
| Public name | Replace `Naina` | `Naina Jangra` |
| Bio | Replace current bio | Use the exact 103-character bio block below |
| Company | Leave blank unless verified | — |
| Location | Set | `Kaithal, Haryana, India` |
| Website | Keep | `https://naina-jangra.vercel.app/` |
| Social links — LinkedIn | Replace the old `linkedin.com/in/naina-jangra-b66a87440` link | `https://www.linkedin.com/in/nainajangra/` |
| Social links — Blogger | Keep | `https://nainajangra.blogspot.com/` |
| Social links — DEV | Remove (approved) | `https://dev.to/nainajangra2008` should not remain |
| X / Twitter | Leave blank | No verified official account |
| Profile photo | Optional | Use the same portrait as the portfolio; do not use a mismatched logo |

**Bio (copy this exact line — 103 characters):**

```text
Aspiring Web Developer | AI Enthusiast | Digital Creator | BCA Student at MDU | Kaithal, Haryana, India
```

- Do **not** change the username `jangra200806-tech`.
- Click **Update profile** after editing.

---

## 2. GitHub profile README

> **Status: README, repository description and topics APPLIED via GitHub API on 31 Dec 2026 (README commit `a247de5`) and verified against the draft below.** The manual steps remain for reference and optional independent verification.

The profile README is shown from the repository whose name matches the username: `jangra200806-tech`.

1. Open https://github.com/jangra200806-tech/jangra200806-tech
2. Edit `README.md`.
3. Replace the **entire** file with the draft below. This removes `Hi, I'm Naina`, the unsupported `50+ AI tools` claim and the `publishes ... every day` claim. It shows the verified four-days-per-week Blog Agent schedule instead.
4. Commit to the default branch once you approve the text.

```markdown
# Naina Jangra

### Aspiring Web Developer | AI Enthusiast | Digital Creator

Kaithal, Haryana, India · BCA at MDU University · Open to Freelance Work & Internships

[Portfolio](https://naina-jangra.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/nainajangra/) · [Blogger](https://nainajangra.blogspot.com/) · [Email](mailto:nainajangra009@gmail.com)

---

I am **Naina Jangra**, a BCA student at MDU University from Kaithal, Haryana. I am learning Digital Marketing with AI and enjoy building responsive websites, AI-assisted tools and interactive learning projects.

I share practical beginner-friendly articles about web development, AI tools, digital marketing, SEO and GEO through my portfolio blog and Blogger.

> Code. Learn. Build. Repeat.

## About Me

- Pursuing a Bachelor of Computer Applications (BCA) at **MDU University**
- Training in **Digital Marketing with AI** at Zed-King Institute, Kaithal
- Interested in **Artificial Intelligence, Generative AI, Prompt Engineering, Web Development, Digital Marketing and SEO/GEO**
- Building with **HTML, CSS, JavaScript, TypeScript, React, Vite, Tailwind CSS, Node.js basics, Vercel and AI APIs**
- Sharing what I learn through my [portfolio blog](https://naina-jangra.vercel.app/blog) and [Blogger](https://nainajangra.blogspot.com/)

## What I Build

- Responsive websites for local businesses and institutions
- AI-assisted productivity and practice tools
- Interactive quiz games and learning experiences
- Beginner-friendly content about AI, web development, digital marketing and search visibility

## Featured Projects

### DailyMate AI
A private AI workspace with AI chat, a writing assistant, daily planner, study helper and text summarizer.
Built with React, TypeScript, Vite, Tailwind CSS, Vercel serverless functions and the Google Gemini API.

[Live App](https://dailymate-ai-lilac.vercel.app) · [Source Code](https://github.com/jangra200806-tech/dailymate-ai)

### Band Buddy AI
A mobile-friendly IELTS and PTE practice tool with writing checks, speaking practice, mock tests and a study planner.
Built with HTML, CSS, JavaScript, Vercel serverless functions and the Groq API.

[Live App](https://band-buddy-ai.vercel.app) · [Source Code](https://github.com/jangra200806-tech/Band-Buddy-Ai)

### Exotic Hair & Beauty Unisex Salon Website
A responsive website for a local salon in Kaithal with services, gallery, booking form, maps and interactive client-side features.
Built with HTML, CSS, JavaScript, Vercel and a Brevo contact form.

[Live Website](https://exotic-salon.vercel.app) · [Source Code](https://github.com/jangra200806-tech/exotic-salon-website)

### Maa Mansa Devi Glass Works Website
A business website for Maa Mansa Devi Glass Works, Kaithal, with product, project, service and enquiry pages.
Built with HTML, CSS, JavaScript and a Node.js/Express backend with serverless enquiry and assistant endpoints.

[Live Website](https://maa-mansa-devi-glass-works.vercel.app/) · [Source Code](https://github.com/jangra200806-tech/Glass-work)

### Quizzy Class
A browser-based 2D cartoon quiz game with characters, combos, power-ups and classroom progression.
Built with Google AI Studio.

[Play Quizzy Class](https://crosswordmaster.ai.studio) · [Source Code](https://github.com/jangra200806-tech/Quizzy-class)

## Blog Automation

I built [Blog Agent](https://github.com/jangra200806-tech/Blog-Agent), a Python-assisted blog automation project that supports scheduled publishing to my portfolio and Blogger on a four-days-per-week schedule.

## Currently Learning

- Web development with React and modern JavaScript
- AI tools, prompt engineering and practical AI-assisted workflows
- Git, GitHub and clean project documentation
- Digital marketing, SEO and GEO fundamentals

## Connect

- **Portfolio:** [naina-jangra.vercel.app](https://naina-jangra.vercel.app/)
- **LinkedIn:** [Naina Jangra](https://www.linkedin.com/in/nainajangra/)
- **Blogger:** [nainajangra.blogspot.com](https://nainajangra.blogspot.com/)
- **GitHub:** [jangra200806-tech](https://github.com/jangra200806-tech)
- **Email:** [nainajangra009@gmail.com](mailto:nainajangra009@gmail.com)
```

Also set the `jangra200806-tech` repository description to:

```text
GitHub profile README and project index for Naina Jangra.
```

Topics: `profile-readme`, `github-profile`, `portfolio`, `projects`.

---

## 3. GitHub repository descriptions, homepages and topics

> **Status (31 Dec 2026): repository metadata updates APPLIED via GitHub API and verified.** Topics added to `dailymate-ai`, `Band-Buddy-Ai`, `exotic-salon-website`, `Glass-work`, `Quizzy-class`, `Portfolio`, `Blog-Agent`, `smart-glass-assistant`, `naina` and `jangra200806-tech`. `Glass-work` homepage/description, `Portfolio` description, `Blog-Agent` description and `jangra200806-tech` description updated. Broken homepage URLs removed from `smart-glass-assistant`, `naina`, `Gyan-Gurukul-AI` and `Mychatbot` (Mychatbot also had the same 404 Replit URL; it was not in the original 13-repository table). Holds kept: `Gyan-Gurukul-AI` description/topics remain blank and `jangra2008` was left untouched. `maa-mansa-evi-glass-work-website` was archived (see section 4). The manual steps and table below remain the source of truth for reference.

Open each repository → **Settings** (or the gear icon beside About) → edit Description, Website and Topics → **Save changes**.

All 13 repositories originally had zero topics. The approved topics are listed below.

| Repository | Website / homepage action | Recommended description | Topics |
|---|---|---|---|
| `dailymate-ai` | Keep verified live URL: `https://dailymate-ai-lilac.vercel.app` | Keep current accurate description | `ai`, `personal-assistant`, `typescript`, `writing-assistant`, `study-tools`, `vercel`, `gemini-api` |
| `Band-Buddy-Ai` | Keep verified live URL: `https://band-buddy-ai.vercel.app` | Keep current accurate description | `ai`, `ielts`, `pte`, `speaking-practice`, `writing-check`, `study-planner`, `javascript`, `groq-api` |
| `exotic-salon-website` | Keep verified live URL: `https://exotic-salon.vercel.app` | Keep current accurate description | `html`, `css`, `javascript`, `salon-website`, `local-business`, `brevo`, `vercel` |
| `Glass-work` | **Add** verified live URL: `https://maa-mansa-devi-glass-works.vercel.app/` | `Website for Maa Mansa Devi Glass Works, Kaithal — product catalog, project gallery, service pages and enquiry forms with a Node.js/Express backend.` | `html`, `css`, `javascript`, `nodejs`, `express`, `business-website`, `glass-work`, `vercel` |
| `Quizzy-class` | Keep verified live URL: `https://crosswordmaster.ai.studio` | Keep current accurate description | `game`, `quiz-game`, `typescript`, `educational-game`, `learning`, `google-ai-studio` |
| `Portfolio` | Set if not already set: `https://naina-jangra.vercel.app/` | `Personal portfolio and blog of Naina Jangra — web developer, AI enthusiast and digital creator.` | `portfolio`, `personal-website`, `web-development`, `javascript`, `html`, `seo`, `vercel` |
| `Blog-Agent` | No public demo required | `Python blog automation for scheduled publishing to Naina Jangra's portfolio and Blogger.` | `python`, `automation`, `blogging`, `blogger-api`, `content-automation`, `ai` |
| `smart-glass-assistant` | **Remove the broken homepage** `https://smart-glass-assistant-chi.vercel.app` (returns 404). Only add a live URL after it is fixed and verified. | Keep current accurate description | `ai`, `javascript`, `groq-api`, `local-business`, `html`, `css`, `vercel` |
| `naina` | **Remove the broken homepage** `https://replit.com/@jangra200806/DAV-PPS-Kaithal-AI-Chatbot` (returns 404). Only add a working URL after verification. | Keep current accurate description | `ai`, `chatbot`, `school`, `education`, `replit` |
| `Gyan-Gurukul-AI` | **Remove the broken homepage** `https://gyan-gurukul-ai.vercel.app` (returns 404). Do not publish guessed copy. | **Hold** — add only after owner confirms what the app does | **Hold** — add only verified topics after confirmation |
| `maa-mansa-evi-glass-work-website` | Do not update; archive after approval (see section 4) | Duplicate/empty repo; canonical Maa Mansa repo is `Glass-work` | None |
| `jangra200806-tech` | No homepage needed | `GitHub profile README and project index for Naina Jangra.` | `profile-readme`, `github-profile`, `portfolio`, `projects` |
| `jangra2008` | Leave homepage blank | **Hold** — clarify purpose before writing a description | **Hold** until purpose is verified |

**Do not add `Gyan-Gurukul-AI` copy until the owner confirms its purpose.** Its live URL is also broken.

---

## 4. Pin repositories and archive the empty duplicate

> **Status:** Pin order is **manual only** — GitHub exposes no API mutation for profile pins, and no pinned repositories were detected via GraphQL. Archive is **DONE** — `maa-mansa-evi-glass-work-website` is archived (`archived=true`) and was not deleted.

### Pin order (Profile → Customize your pins)

After the profile README and repo metadata are saved, pin these six repositories in this order:

1. `dailymate-ai` — DailyMate AI
2. `Band-Buddy-Ai` — BandBuddy AI
3. `exotic-salon-website` — Exotic Hair & Beauty Salon
4. `Glass-work` — Maa Mansa Devi Glass Works
5. `Quizzy-class` — Quizzy Class
6. `Portfolio` — Portfolio website

If GitHub shows the old “Popular repositories” section instead, open **Customize your pins** and select these six.

### Archive empty duplicate (approved; do not delete)

Canonical Maa Mansa repository is `Glass-work`. `maa-mansa-evi-glass-work-website` is an empty duplicate (GitHub API returned `409 Git Repository is empty.`) and has no README.

1. Open `https://github.com/jangra200806-tech/maa-mansa-evi-glass-work-website`
2. Go to **Settings** → **General** → **Danger Zone**
3. Choose **Archive this repository** (not Delete)
4. Confirm the repository name when prompted
5. Leave it archived; do not delete it

---

## 5. LinkedIn manual edits

> **Status: NOT APPLIED — manual only.** LinkedIn returned HTTP 999 during automated checks, so these steps must be done and checked manually in a logged-out/incognito browser. Do not change the LinkedIn username/URL.

LinkedIn returned HTTP 999 during automated checks, so these steps must be checked manually in a logged-out/incognito browser after editing. Do not change the LinkedIn username/URL.

### Profile fields

| Field | Exact value |
|---|---|
| First name | `Naina` |
| Last name | `Jangra` |
| Headline | `Naina Jangra | Aspiring Web Developer | AI Enthusiast | Digital Creator | BCA Student at MDU University` |
| Location | `Kaithal, Haryana, India` |
| Website | `https://naina-jangra.vercel.app/` |
| Public profile URL | `https://www.linkedin.com/in/nainajangra/` — keep unchanged |

### About section

```text
I am Naina Jangra, an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, India. I am pursuing a BCA at MDU University and learning digital marketing with AI.

I enjoy building responsive websites, AI-assisted tools and interactive learning projects. My current work includes DailyMate AI, an AI workspace with chat, writing, planning, study and summarization tools; Band Buddy AI, an IELTS and PTE practice tool; and websites for local businesses in Kaithal.

My areas of interest include artificial intelligence, generative AI, prompt engineering, web development, HTML, CSS, JavaScript, TypeScript, digital marketing, SEO, GEO, AI image and video creation, and website and UI design.

I also share what I learn through my portfolio blog and Blogger.

Official portfolio: https://naina-jangra.vercel.app/
GitHub: https://github.com/jangra200806-tech
Blogger: https://nainajangra.blogspot.com/

I am open to freelance website projects, internships and collaborations.
```

### Visibility and Featured section

1. Set the website field to `https://naina-jangra.vercel.app/`.
2. Open **Settings → Visibility → Edit your public profile** and confirm:
   - Public profile visibility is on.
   - Search-engine visibility is enabled.
   - The public profile URL is `https://www.linkedin.com/in/nainajangra/`.
3. Add Featured items in this order, using only working links:
   1. Official portfolio — `https://naina-jangra.vercel.app/`
   2. DailyMate AI — `https://dailymate-ai-lilac.vercel.app` or a real DailyMate post
   3. BandBuddy AI — `https://band-buddy-ai.vercel.app`
   4. Exotic Hair & Beauty Salon — `https://exotic-salon.vercel.app`
   5. GitHub profile — `https://github.com/jangra200806-tech`
   6. Optional: a relevant portfolio blog article
4. Do not feature the SmartGlass live URL until its 404 is fixed. Use real screenshots only; do not invent metrics or client results.
5. Open `https://www.linkedin.com/in/nainajangra/` in a logged-out/incognito browser and click every Featured link to verify it works.

Save any future LinkedIn posts as drafts first and publish only after separate approval.

### LinkedIn post drafts (ready, not published)

Five original LinkedIn post drafts are ready in `docs/NAINA_JANGRA_BRAND_AUTHORITY_DRAFTS.md` section 6 (What building my portfolio taught me; DailyMate AI; Band Buddy AI; Exotic Salon website; What I learned about being findable online). They remain **drafts only**. After the profile edits are saved, publish at most one post at a time only with separate approval, use real screenshots, do not invent metrics, and record the live post URL and any verified links.

---

## 6. After the portfolio is deployed: Google Search Console (GSC)

The portfolio changes are now deployed to production. **IndexNow was submitted on 31 Dec 2026: 25 production URLs from `/sitemap.xml` returned HTTP 200 OK** (this helps IndexNow participants such as Bing/Yandex, not Google). **Google Search Console remains manual**; complete these GSC steps in Google Search Console.

1. Open Google Search Console for the portfolio property.
2. Confirm the deployed pages serve the new identity and links:
   - Homepage Person schema name is `Naina Jangra`; `alternateName` is `Naina Devi`.
   - `/projects` title is `Projects & Case Studies | Naina Jangra`.
   - These return HTTP 200:
     - `https://naina-jangra.vercel.app/projects/dailymate-ai`
     - `https://naina-jangra.vercel.app/projects/bandbuddy-ai`
     - `https://naina-jangra.vercel.app/projects/exotic-salon`
     - `https://naina-jangra.vercel.app/projects/quizzy-class`
     - `https://naina-jangra.vercel.app/projects/maa-mansa-devi-glass-works`
   - Footer links to GitHub, LinkedIn, Blogger and Instagram carry `rel="me"`.
   - `/contact` profile links carry `rel="me"`.
3. Open **Sitemaps** and submit:

   ```text
   https://naina-jangra.vercel.app/sitemap.xml
   ```

4. Confirm the sitemap includes the five new case-study URLs. If GSC still shows the old sitemap cached, wait for the next fetch and check again.
5. Use **URL Inspection** → **Request Indexing** for:
   - `https://naina-jangra.vercel.app/`
   - `https://naina-jangra.vercel.app/projects`
   - `https://naina-jangra.vercel.app/projects/dailymate-ai`
   - `https://naina-jangra.vercel.app/projects/bandbuddy-ai`
   - `https://naina-jangra.vercel.app/projects/exotic-salon`
   - `https://naina-jangra.vercel.app/projects/quizzy-class`
   - `https://naina-jangra.vercel.app/projects/maa-mansa-devi-glass-works`
6. Request indexing again after the GitHub and LinkedIn edits are saved, so Google can recrawl the updated external profile links.

**Expectation:** Google indexing of the portfolio, Blogger, GitHub and LinkedIn profiles together is not guaranteed. After changes go live, indexing and ranking updates usually take **2–6 weeks**. Do not repeatedly resubmit the same URLs every day; request indexing once after deploy and again after the profile updates.

---

## 7. Manual verification searches

Run these in a fresh private window before and after the changes to record your own baseline:

```text
Naina Jangra
Naina Jangra GitHub
Naina Jangra LinkedIn
Naina Jangra portfolio
site:github.com jangra200806-tech
site:linkedin.com/in nainajangra
site:naina-jangra.vercel.app
site:nainajangra.blogspot.com
```

Search-tool order is not the same as verified Google rankings. Record what you see and when; do not claim a ranking position without evidence.

---

## 8. What was implemented locally in this phase

Committed as `18a9e78` on `seo/github-portfolio-phase1-2`, fast-forwarded to `main`, pushed to GitHub and deployed to Vercel production on 31 December 2026:

- Five case-study pages under `/projects/` with a shared `assets/css/case-study.css`
- Updated `/projects` title, meta description, schema name/description and `#case-studies` section
- Profile footer links with `rel="me noopener"` on all portfolio static pages and in `api/blog.js` `SITE_FOOTER`
- Privacy-policy Blogger mention also uses `rel="me noopener"`
- Sitemap static routes updated in both `api/sitemap.js` and `scripts/generate-sitemap.js`
- Offline GEO audit expanded to 908 checks covering case-study pages, breadcrumbs, live/repo links, footer `rel="me"` links, sitemap parity and case-study discoverability
- `scripts/test-seo.js` valid internal routes extended for the five case-study pages
- Verified locally: `npm test` → **908 passed, 0 failed, 0 warnings**; blog-agent upgrade checks → **77 passed, 0 failed**
- Verified live on production: homepage, `/projects`, all five case-study pages, `/about`, `/contact`, both privacy pages, `/sitemap.xml` and `assets/css/case-study.css` return **HTTP 200**; `/projects` links all five case studies; `/sitemap.xml` includes all five case-study URLs; footer profile links with `rel="me"` are present; homepage Person schema uses `Naina Jangra` with alternate `Naina Devi`
- GitHub repository actions completed via API on 31 Dec 2026 and verified: profile README commit `a247de5`; topics on 10 repositories; descriptions/homepages as listed in section 3; broken homepage URLs removed from four repositories; `maa-mansa-evi-glass-work-website` archived (`archived=true`)
- IndexNow submitted 25 URLs from the production sitemap on 31 Dec 2026 → **HTTP 200 OK**
- Fresh read-only off-page audit on 31 Dec 2026: **25 pages / 210 checks passed / 0 failed**, 69 internal links/assets checked / 0 broken, 25 sitemap URLs; backlink tracker 39 rows, 0 errors, 2 expected warnings; report saved at `review/offpage/reports/weekly-seo-report-2026-12-31.md`

**Still manual:** GitHub profile fields + social links (section 1), pin order (section 4), LinkedIn edits and verification (section 5), Google Search Console sitemap/Request Indexing (section 6), and the held items `Gyan-Gurukul-AI`/`jangra2008`. Blogger remote edits remain out of scope and untouched.
