# Complete SEO Audit & Improvement Plan — naina-jangra.vercel.app

**Prepared:** 24 December 2026
**Target site:** https://naina-jangra.vercel.app/
**Source found locally at:** `C:\Users\NCR\Desktop\my portfolio nina`
**Mode:** Read-only live audit + local source inspection. **No file in the site was edited, no database change was made, nothing was committed or deployed.**

Evidence files (this folder, excluded from Vercel uploads by `.vercelignore`):
- `evidence-live-audit.json` — full crawl of all 19 sitemap URLs (titles, descriptions, canonicals, headings, schema, images, links)
- `evidence-rendered-dom.json` — rendered DOM checks in headless Chrome (links, broken images, entity mentions)
- `evidence-lighthouse-summary.json` — Lighthouse (local Chrome, mobile + desktop) results

---

## 1. Executive summary

The site has a **strong technical foundation** (clean URLs, HTTPS/HSTS, brotli, unique titles & descriptions, self-referencing canonicals, valid JSON-LD, AI crawlers allowed, llms.txt, fast static pages). The opportunity is **not** "fixing SEO basics" — it is fixing a few **live defects** and removing the **content/visibility ceiling** that is keeping impressions at 60.

**GSC snapshot:** 35 clicks · 60 impressions · 58.3% CTR · avg position 1.2
**Interpretation:** 60 impressions in total and position 1.2 means the site is almost only visible for **brand/navigational searches** (e.g. "Naina Jangra", "Naina Devi"). CTR is not the problem — **demand capture is**. The site needs (a) defects fixed, (b) real depth on blog articles so they can rank for non-brand questions, (c) internal links that pass authority to every page, (d) entity consistency so AI/search engines connect "Naina Devi" = "Naina Jangra" = one person.

### Top 6 things found today

| # | Priority | Finding | Impact |
|---|---|---|---|
| 1 | **P0** | Footer "Privacy Policy" link points to `/privacy-policy` on **all 19 pages**, which returns **404** on the live site; the real `/privacy` page has **zero** inbound internal links | Sitewide broken internal link, crawl waste, trust/UX |
| 2 | **P0** | `/about` (1 image) and `/projects` (all 3 project screenshots) show **broken images** — the inline `data:image/webp;base64,...` URIs are truncated and end with literal `...` | Broken visuals on 2 key pages, console errors |
| 3 | **P0** | `/about` **FAQPage schema does not match visible FAQ**: schema has "Who is Naina Devi?" (not visible) while visible FAQ has "What is Naina Jangra studying?" (not in schema) | Violates Google structured-data rule (must match visible content); local `geo-audit` already fails on this |
| 4 | **P1** | Live blog articles are **~44–69 words** (1 min read, 0 `<h2>`, only H3/H4) | Cannot rank for any non-brand query. A prepared upgrade exists locally (`005_blog_seo_content_upgrade.sql`, 478–670 words + FAQs) but is **not applied/deployed** |
| 5 | **P1** | Blog article mobile **LCP 9.7 s**, Lighthouse mobile **66** — LCP element is a **1.37 MB PNG** cover image from Supabase (cache 1 h only); blog index total image weight ~1.87 MB | Core Web Vitals failure on the most important content pages |
| 6 | **P1** | **"Naina Devi" appears 0 times in visible body text** on all 19 pages (only in titles/schema/meta); role headline differs across pages ("Web Developer & AI Creator" vs "Digital Marketer & Web Developer" vs "Website Builder & Social Media Manager…") | Weakens entity/GEO/AEO consistency ("Naina Devi" vs "Naina Jangra") |

### Already confirmed **passing** (do not regress)
- All 19 sitemap URLs return **HTTP 200**; unknown URLs return proper **404**; trailing slash & `.html` variants **308-redirect** to clean URLs.
- **No duplicate titles, descriptions or canonicals** across the 19 pages.
- One `<h1>` per page on all 19 pages; titles 35–59 chars; descriptions 83–155 chars (some blog ones are short — see P2).
- Self-referencing absolute canonicals on `https://naina-jangra.vercel.app/`; `og:url` = canonical; `lang="en-IN"`; robots meta `index,follow,max-image-preview:large`.
- JSON-LD parses on every page: `WebSite`, `Person` (`#person` @id, sameAs ×4), `WebPage`/`ProfilePage`, `BreadcrumbList` (all inner pages), `FAQPage` (`/about`, 8 Qs), `Blog` + `CollectionPage` + `ItemList` (`/blog`), `BlogPosting` ×10 (headline, datePublished, dateModified, author @id, publisher, image, mainEntityOfPage, articleSection, wordCount).
- `robots.txt`: wildcard + Googlebot/Bingbot/OAI-SearchBot/GPTBot/PerplexityBot/ClaudeBot/Applebot etc. all allowed; `/admin` and `/api/` disallowed; sitemap declared. AI crawlers are **not** blocked.
- `/admin` sends `X-Robots-Tag: noindex, nofollow` + noindex meta; `/llms.txt` is live; `/sitemap.xml` is live.
- HSTS, brotli, Vercel edge cache; static page TTFB ~30–40 ms.
- Rendered: **no horizontal overflow** at 1366px; home has 0 broken images and 0 console errors.
- Lighthouse: home desktop **100**, blog index mobile **99**, about mobile perf **100**, home mobile **85**.
- Local `node scripts/geo-audit.js`: 555 passed, **2 failed** (both listed in this report).

---

## 2. Master issue register (priority order)

Priority key: **P0** = fix immediately (broken/misleading on live) · **P1** = high impact on impressions, rankings or CWV · **P2** = medium (structure, schema depth, polish) · **P3** = low / nice-to-have.

### P0 — Critical

| ID | Area | Issue & evidence | Affected | Recommended fix |
|---|---|---|---|---|
| **P0-1** | Internal links / canonical | Footer link `href="/privacy-policy"` exists on all 19 live pages; `/privacy-policy` → **404** (live). `/privacy` (real policy, in sitemap, canonical) has **0 inbound internal links**. Local `privacy-policy.html` ("Blog Agent Privacy Policy") exists but is not deployed and is a different document. | All pages (`index.html`, `about/`, `services/`, `skills/`, `journey/`, `projects/`, `contact/`, `privacy.html`, `api/blog.js` nav/footer) | Change every footer link to `/privacy`; add a `301` in `vercel.json` for `/privacy-policy` → `/privacy`; decide whether the separate Blog Agent privacy page is still needed (if yes, publish it and link it from `/privacy`, not from the global footer). Re-verify 0 broken internal links. |
| **P0-2** | Images | `/about`: hero portrait `<img src="data:image/webp;base64,…">` is **corrupted** (base64 truncated, ends with literal `...`, `net::ERR_INVALID_URL`) → broken image. `/projects`: **all 3** project screenshots (`Maa Mansa Devi`, `Exotic Salon`, `Quizzy Class`) are broken data URIs for the same reason. 4 console errors. | `/about`, `/projects` | Replace data URIs with real files: `/about` → `/assets/images/blog/naina-portrait.webp` (or optimized 600×600 WebP/AVIF local file); `/projects` → optimized WebP/JPEG versions of the real screenshots under `/assets/images/projects/` (e.g. reuse `project-maa-mansa-*.jpg` / `proj_4.webp` / `proj_8.webp` or new 1100px WebP). Keep existing alt text, width/height, `loading="lazy"`, `decoding="async"`. |
| **P0-3** | Structured data ↔ visible content | `/about` FAQPage schema lists **8** questions including **"Who is Naina Devi?"**; the visible FAQ lists 8 different ones and **does not include** "Who is Naina Devi?" (it has "What is Naina Jangra studying?" which is not in schema). Google requires FAQ structured data to match visible content. Local `geo-audit` failure #1. | `/about` | Make visible FAQ + FAQPage schema identical (recommended: add visible "Who is Naina Devi?" Q&A and keep "What is Naina Jangra studying?" by adding it to schema too). Local audit failure #2: update `api/blog.js` author box to "Naina Devi, also known as Naina Jangra, is a BCA student at MDU University…" (already expected by `scripts/geo-audit.js`). |

### P1 — High

| ID | Area | Issue & evidence | Affected | Recommended fix |
|---|---|---|---|---|
| **P1-1** | Blog content depth | Live articles: visible article text ≈ 214 words including UI; body = **2 short paragraphs**; `BlogPosting.wordCount` = **44–69**; `<h2>` = **0** on 8/10 posts; "1 min read". Competitive topics ("what is SEO", "what is prompt engineering") cannot rank with this. **Prepared locally (not live):** `supabase/migrations/005_blog_seo_content_upgrade.sql` updates all 10 posts to **478–670 words**, 64 `<h2>` + 36 `<h3>`, 10 FAQ arrays, new meta titles/descriptions, focus keywords, tags, cover alt text, cover dimensions, external references; updated `api/blog.js` renders FAQ accordion + TOC + references. | 10 `/blog/<slug>` pages | **Needs explicit approval** (it writes to the production Supabase DB): take backup → review migration → apply 005 → deploy updated `api/blog.js` + `api/sitemap.js` → verify rendered pages (wordCount, H2, FAQ, schema). After that, still plan a second pass expanding the 3–4 highest-potential posts to **1,000–1,500 words** with original examples/screenshots and more long-tail answers. |
| **P1-2** | Core Web Vitals / image delivery | Blog article (mobile Lighthouse): **Performance 66**, **LCP 9.7 s** (LCP element = `img.post-cover` = `1797067044823-…SEO_Infographic_Icon_Network.png`, **1.37 MB**), TTFB 630 ms, total page 1.6 MB, image savings ≈ **1,390 KiB**, cache savings ≈ 1,205 KiB (Supabase `max-age=3600`). Blog index: total 1.68 MB, image savings ≈ 1,430 KiB, 10 covers ≈ 1,866 KB. | `/blog`, `/blog/what-is-seo-…` and every post using heavy PNG covers | Re-encode every cover to **WebP ≤ 100–150 KB at 1200×630** (or 800×420 for cards with `srcset`), upload optimized files to Cloudinary/local `/assets` (long cache) instead of Supabase public URLs, keep `width`/`height`, keep `fetchpriority="high"` + `loading="eager"` on the single article cover only, `loading="lazy"` on related/author/other images; re-run Lighthouse until article LCP < 2.5 s. |
| **P1-3** | Internal linking | Home nav uses **hash anchors** (`#about`, `#services`, `#skills`, `#journey`, `#projects`, `#contact`) instead of real pages, so from the homepage the dedicated pages `/about`, `/services`, `/skills`, `/journey`, `/projects`, `/contact` are **not linked** (only `/about#faq`, `/blog`, blog posts, `/admin`, `/privacy-policy`); blog article nav uses `/#about`, `/#skills`… anchors (not the real pages). Blog body has **no contextual internal links** (only auto "Related Articles" + author box `/about`, `/projects`). `/privacy` has 0 inbound links (P0-1). | Home, all blog posts, inner-page nav | Use real URLs in primary nav everywhere (`/about`, `/services`, `/skills`, `/journey`, `/projects`, `/blog`, `/contact`); on home add "Explore / Learn more →" links from each section to its full page (`/about`, `/services`, `/skills`, `/journey`, `/projects`, `/contact`); inside blog articles add 2–4 natural contextual links per post to `/about`, `/projects`, `/skills`, `/services`, `/contact` and sibling articles; keep breadcrumb + related articles. Add `rel="nofollow"` to the public `/admin` link (or remove from public nav/footer). |
| **P1-4** | Mobile performance (home) | Home mobile Lighthouse: **Performance 85**, FCP 2.2 s, LCP 2.4 s, **TBT 420 ms**, main-thread work 3.4 s, max potential FID 700 ms (desktop 100). Contributors: 3 Google Font families (DM Sans, Sora, Poppins — render-blocking, ~520 ms on article test; ~940 ms in render-blocking insight), `gtag/js` 184 KB (≈77 KB unused), 5 inline script blocks (10.4 KB) + 5 inline style blocks (21.7 KB), 32 images. | `/` (and every static page using the same head/fonts/GA) | Reduce to 2 font families / fewer weights, `preconnect` to `fonts.gstatic.com` (or self-host woff2 + `font-display: swap`), move GA4 to load after first interaction/idle (or Partytown-free deferred snippet), defer/split non-critical inline JS, consider critical-CSS inlining. Target mobile Performance ≥ 95, TBT < 200 ms, FCP < 1.8 s. |
| **P1-5** | Entity consistency (GEO/AEO) | Visible body text mentions: **"Naina Devi" = 0 on all 19 pages**; only "Naina Jangra" (home 10×, about 17×, posts 5–10×). "Naina Devi" exists only in `<title>`, meta description, schema `name`, `llms.txt`. Headline/role inconsistent: schema `jobTitle` "Aspiring Web Developer \| AI Enthusiast \| Digital Creator"; blog title "Digital Marketer & Web Developer"; blog post "Website Builder & Social Media Manager in Kaithal"; llms.txt "aspiring web developer, AI enthusiast and digital creator". `WebSite.name` differs on blog pages ("Naina Devi (Naina Jangra) Portfolio" vs "Naina Devi (Naina Jangra) \| Portfolio"). | All pages | Adopt **one canonical identity sentence** and use it visibly: e.g. *"Naina Devi, also known as Naina Jangra, is an aspiring web developer, AI enthusiast and digital creator from Kaithal, Haryana, pursuing BCA at MDU University."* Place it on Home (intro/hero supporting text) and `/about` (first paragraph + `#faq` "Who is Naina Devi?"); add visible byline "By Naina Devi (Naina Jangra)" on blog posts; keep one consistent role descriptor everywhere (site, schema `jobTitle`/`description`, social bios, llms.txt); standardise `WebSite.name`. Optional: add the **ZedGen YouTube channel** (`https://www.youtube.com/@zedgenofficial`) to `Person.sameAs` + `llms.txt` verified profiles if it is officially hers (only after she confirms ownership). |
| **P1-6** | Search visibility / impressions | GSC: 60 impressions, 35 clicks, 58.3% CTR, avg pos **1.2** → brand-only demand. No non-brand query coverage at scale. (Cannot see GSC reports directly from this environment.) | Whole site | In GSC (owner): Performance → Queries to confirm brand vs non-brand; Pages report to check indexed vs "Crawled – currently not indexed / Discovered – currently not indexed"; URL-inspect the 10 key pages; re-submit sitemap. Then execute P1-1 + P1-3 + P2-5 + Phase 3 content clusters (non-brand, long-tail, local intent queries) and track impressions weekly. |

### P2 — Medium

| ID | Area | Issue & evidence | Affected | Recommended fix |
|---|---|---|---|---|
| **P2-1** | Heading hierarchy | H1 → **H3 skip** with no `<h2>`: `/services` (6 H3s, 0 H2), `/skills` (6 H3s, 0 H2), `/projects` (3 H3s, 0 H2), `/contact` (5 H3s, 0 H2), `/journey` (H1 → H3… then 1 H2), `/blog` (H1 → H3 tagline before any H2), **all 10 blog articles** (H1 → H3 only). There is also an **empty `<h2>`** on services/skills/journey/projects/contact. Lighthouse `heading-order` fails on blog article. | See left | Add real `<h2>` section headings (e.g. Services: "What I can build for you" sections; Skills: "Frontend", "AI & prompting", "Tools & workflows"; Projects: "Selected projects"; Contact: "Ways to reach me" + "Send a message"; Blog article: article `<h2>`s come with migration 005) and demote card titles to `<h3>`/`<h4>` so order is H1 → H2 → H3. Remove empty headings. |
| **P2-2** | H1 keywords | H1s are brand/generic only: "Hi, I'm Naina Jangra" (home), "About Naina Jangra", "Services I Offer", "Technical Skills", "Education & Experience", "My creative projects", "Let's get in contact", "Ideas, guides & honest lessons". No role/location keyword in H1 except blog titles. | Home + 7 static pages | Naturally enrich H1 without design change: e.g. *"Hi, I'm Naina Jangra — Web Developer & AI Creator from Kaithal"*; *"Services — Web Development, AI Chatbots & SEO"*; *"My Projects — Websites, Chatbots & Games"*; *"Contact Naina Devi (Naina Jangra)"*. Keep one H1 per page. |
| **P2-3** | Structured data enhancements | (a) Blog articles: FAQ content (after migration 005) has **no FAQPage schema**; (b) Home has a visible FAQ ("Questions, Answered") with **no FAQPage schema**; (c) `BlogPosting.keywords` absent on live (tags null) & `wordCount` 44–69; (d) `WebSite.name` inconsistent; (e) `WebSite` has no `potentialAction` (`SearchAction`); (f) `WebPage`/`ProfilePage` have no `dateModified`; (g) About `ProfilePage.mainEntity` OK; (h) the `Blog` node is fine. | `/about`, `/`, `/blog/<slug>` | Add **FAQPage** JSON-LD on each article built from the same FAQ array rendered on-page (and on Home from the visible FAQ, only if verbatim-matched). Build schema from the same data source as the HTML to prevent drift. Add `keywords` (from tags), keep `wordCount` updated, standardise `WebSite.name`, add `dateModified` to WebPage/ProfilePage. Optional: `SearchAction` targeting `/blog?q={search_term_string}` (verify search works) + `Person.sameAs` additions. Note: Google restricted FAQ rich results to authoritative gov/health sites in 2023 — this is mainly for AEO/entity understanding, not guaranteed rich snippets. |
| **P2-4** | Blog cover image SEO | 10 covers on `/blog` are Supabase public URLs; formats mixed PNG/JPG/WebP; one is **1.37 MB PNG**; total ≈ 1.87 MB; `cache-control: public, max-age=3600`; alt text is generic `"<Title> — featured image"`; no `srcset`/`sizes` (only fixed 600×338). | `/blog`, posts | Optimize + host on long-cache storage (Cloudinary or `/assets/images/blog/`), use WebP 1200×630 (≈60–120 KB), add `srcset`/`sizes` for grid cards, write descriptive alts (e.g. "Infographic explaining the three pillars of SEO: on-page, off-page and technical SEO"), keep width/height. |
| **P2-5** | Index bloat / near-duplicate archives | `/blog?category=AI` (2 posts), `?category=Digital%20Marketing` (3), `?category=Vibe%20Coding`, `?category=About%20Me`, `?category=Small%20Business` and `/blog?page=2` (1 post) all return **200, indexable, self-canonical**, with the same card template; near-duplicate of `/blog` with thin unique text. `/blog?category=Nonexistent` returns **200** with `noindex,follow` (not in sitemap). | Filter/pagination URLs | Either (a) add a unique 60–120-word intro/description per category (keyword-relevant) and keep indexable as topic hubs, or (b) set these filtered/paginated URLs to `noindex,follow` (or canonical to `/blog`) to avoid near-duplicate indexing. Make invalid category return 404 or 301 to `/blog`. |
| **P2-6** | Blog titles/descriptions | Descriptions under 120 chars: About post **89**, Prompt Engineering **83**, Website Without Coding **85**, YouTube Algorithm **104**, Chatbot **105**, ChatGPT **133**…; title of About post is hard-truncated with an ellipsis: `"About Naina Jangra: Website Builder & Social Media Manager…"` (59 chars) — weak in SERP. New titles/descriptions already exist in migration 005 — verify lengths after applying. | Blog posts | Use migration 005 client/meta fields; rewrite the About-post title without ellipsis (e.g. "About Naina Jangra — Website Builder in Kaithal") and bring all descriptions to **120–155 chars** with keyword + benefit. |
| **P2-7** | Social/OG image | `og:image` = `https://naina-jangra.vercel.app/assets/images/blog/naina-portrait.webp` (**600×600 square, WebP, 25 KB**) used with `twitter:card=summary_large_image` (needs ~1.91:1, 1200×630) — some platforms don't render WebP reliably. | All static pages | Create a dedicated **1200×630 JPG/PNG** OG image (portrait + "Naina Devi (Naina Jangra) — Web Developer & AI Creator, Kaithal"), update `og:image*`, `twitter:image*`; per-article OG image = the optimized cover. |
| **P2-8** | Sitemap | 19 URLs, all 200; **only 10 blog URLs have `<lastmod>`**; static pages have no lastmod; uses `changefreq`/`priority` (ignored by Google); no image sitemap (`image:image` optional); `<loc>` only. | `/sitemap.xml` (`api/sitemap.js`, `scripts/generate-sitemap.js`) | Add accurate `<lastmod>` to all 9 static pages (real content change dates, not build time), keep blog `updated_at`, drop or keep changefreq/priority (harmless but unused), optionally add image entries for project screenshots. Re-verify after deploy. |
| **P2-9** | `/admin` & `/api/blog` crawl hygiene | Public home & blog pages link to `/admin` ("🤖 AI Blog Agent") — robots.txt disallows `/admin` + header noindex, so link equity is wasted; `/api/blog` returns 200 indexable HTML with canonical `/blog` while robots.txt blocks `/api/`. | `/`, `/blog`, `/api/blog` | Add `rel="nofollow"` to the public `/admin` link (or move it out of public UI); add `X-Robots-Tag: noindex, follow` header for `/api/*` in `vercel.json` as belt-and-braces. |
| **P2-10** | Soft 404 | `GET /404` returns **HTTP 200** serving the 404 page (rewrite `/404` → `/404.html`); unknown URLs correctly return 404. | `/404` | Remove the `/404` rewrite or make it return status 404 (`vercel.json` `"rewrite"` cannot set status; drop the rule and rely on Vercel's 404.html handling). |
| **P2-11** | Accessibility / UX signals | Lighthouse a11y: **about 96, blog index 96, blog article 94**. Color contrast fails: about nav links `#525252` on `#1a1a1a` (2.22:1); about inline links `#ff5a2a` on `#fafafa` (2.98) / `#ffffff` (3.11); blog badges `#6c5ce7` on `#efeaff` (4.13), `#ad6e93` on `#fff0f7` (3.51), `#367aa8` on `#eaf6ff` (4.24), `#b45d8b` on `#fff0f7` (3.9); article category badge 4.13. Non-descriptive link text: `/about` has 2 links whose anchor text is the raw URL `https://naina-jangra.vercel.app/`; `/projects` cards use raw URL + "Click to open · …" as anchor text. | About, Blog, articles, Projects | Darken link/badge foregrounds or lighten backgrounds to reach ≥ 4.5:1 (e.g. `#c2410c`/`#d9481f`-type tones for orange on white, `#5b4bd6`-type for purple badges); change raw-URL anchors to descriptive text ("Visit the official portfolio", "Visit Maa Mansa Devi Glass Works website") keeping the URL visible as supporting text. |
| **P2-12** | Missing PWA/icon files | `/manifest.json` → 404, `/favicon.ico` → 404 (favicon is a data-URI SVG; works in modern browsers but not all crawlers/bookmark contexts; no `apple-touch-icon`, no manifest). | Sitewide | Add `/favicon.ico`, `/apple-touch-icon.png` (180×180), `/manifest.json` (name, short_name, icons, theme_color `#0d0f0d`) and reference them in `<head>`. |

### P3 — Low / nice-to-have

- Standardise trailing/meta details: blog article live has a hidden empty "Table of Contents" box + "Written by Naina Jangra" block (fine; TOC auto-shows once H2s exist — after migration 005).
- `dateModified` visibility is good on posts ("Updated Dec 4, 2026"); ensure it bumps when migration 005 is applied.
- Add `rel="noopener noreferrer"` consistently on external profile links (currently `noopener` — acceptable).
- Home section headings include "Certificates", "Client Feedback" etc. — fine; consider `aria-labelledby`/landmarks if revamping a11y.
- Keep `msvalidate.01` and Google verification meta (present).
- `Person` knowsAbout etc. already rich (from previous GEO work) — keep.

---

## 3. Task-by-task audit results

### Task 1 — Technical SEO audit (all pages)
- **19/19 sitemap URLs HTTP 200**; `/about/`, `/services/`, `/blog/`, `/contact/`, `/index.html`, `*.html`, trailing-slash variants → 308 to clean canonical URL. `/blog/<slug>/` and `/blog/<slug>.html` → 308 to clean URL. `/random-404-page` → 404 with branded page. **PASS**
- `/404` → 200 (P2-10). `/privacy-policy` → 404 (P0-1). `/privacy-policy.html` → 308 → `/privacy-policy` → 404. `/manifest.json`, `/favicon.ico` → 404 (P2-12).
- Headers: HSTS `max-age=63072000; includeSubDomains; preload`, `content-encoding: br`, `x-vercel-cache: HIT`; HTML `cache-control: public, max-age=0, must-revalidate` (fine); `/assets/images/*` 30-day cache; fonts immutable 1 year; JS 1 day; blog Supabase images 1 hour (P1-2). `/admin` noindex header (PASS).
- Rendered checks (headless Chrome, 10 pages): no horizontal overflow, no missing images on home/blog, but **broken images on /about & /projects** (P0-2) and console errors there.
- Blog server latency: article TTFB ~630 ms in Lighthouse (cold serverless + Supabase fetch), blog requests 1.0–1.7 s in crawl vs 30–60 ms for static pages — after image fix, consider caching (`s-maxage` already 60 s).

### Task 2 — Titles & meta descriptions
- **No duplicates** (19 unique titles, 19 unique descriptions, 19 unique canonicals). Lengths: titles 35–59, descriptions 83–155. Static pages: all well-formed, include "Naina Devi (Naina Jangra)" + role. Blog: 8 descriptions are 83–118 chars (expand to 120–155); the About-post title ends in `…` (fix). Suggested rewrites are in migration 005 for blog; static titles are already good, optionally add local keyword to `/about` title ("About Naina Devi (Naina Jangra) — Web Developer in Kaithal") and `/services` title.

### Task 3 — H1/H2/H3
- H1: exactly one per page, all 19 pages (PASS). Content gap: keyword-less H1s (P2-2), missing H2 level on 5 static pages + `/blog` + all blog articles, empty H2 (P2-1). Home & About hierarchies fine. Full heading map saved in `evidence-live-audit.json`.

### Task 4 — Internal linking
- Nav/footer present on all inner pages with 9 items (Home, About, What I Do, Skills, Journey, Projects, Blog, Contact, Privacy Policy→404). Home nav = hash anchors; blog nav = `/#…` anchors; only footer `/privacy-policy` is a real link there (P1-3). Inbound link counts (unique pages): `/` 19, `/blog` 19, `/privacy-policy` 19 (404), `/about` 18, `/projects` 17, `/contact` 7, `/services` 6, `/skills` 6, `/journey` 6, `/privacy` **0**, blog posts 4–8. Home links to 10 blog posts + `/blog`, `/about#faq`, `/admin`, broken `/privacy-policy`. Blog posts: related articles + author box (`/about`, `/projects`) + share links; no in-body contextual links (P1-3). `/admin` linked from Home & Blog (P2-9).

### Task 5 — Canonical URLs, robots.txt, sitemap.xml
- Canonicals: 19/19 self-referencing absolute on production domain, `og:url` matches, **0 duplicates**, no old preview URLs found. PASS.
- robots.txt: valid groups for wildcard, Googlebot, Google-Extended, Bingbot, OAI-SearchBot, GPTBot, ChatGPT-User, PerplexityBot/User, ClaudeBot/Claude-SearchBot/Claude-User, Applebot/Applebot-Extended; `/admin`, `/api/` disallowed; sitemap declared. PASS (no change required; consider adding `Disallow: /privacy-policy.html` only if not redirecting).
- sitemap.xml: 19 URLs = 9 static + 10 posts; all 200; lastmod only on blog (10); no image tags; static lastmod missing (P2-8). `/api/blog` and filter URLs correctly not in sitemap.

### Task 6 — Structured data
Valid everywhere; detailed node-by-node results in section 2 (P0-3, P2-3). Summary:
- **Person**: same `#person` @id across 19 pages, name "Naina Devi", alternateName "Naina Jangra", URL, image, jobTitle, description, address (Kaithal, Haryana, IN), affiliation (MDU), knowsAbout (14), sameAs 4 (GitHub, LinkedIn, Instagram, Blogger). Optional: add YouTube (ZedGen) once confirmed.
- **WebSite**: present all pages; name differs on blog pages; no potentialAction (optional).
- **Article/BlogPosting**: 10/10 posts have BlogPosting with 18 properties (headline, dates, author @id, publisher, image, mainEntityOfPage, articleSection, wordCount). Missing `keywords` (tags null until migration) and FAQPage for post FAQs (after migration).
- **BreadcrumbList**: present on all inner pages + blog posts (Home > Blog > Post). Home has none (not needed).
- **FAQPage**: only `/about`, 8 Qs, but mismatch with visible content (P0-3). Home visible FAQ has no schema (P2-3). Articles will need FAQ schema once FAQs exist (P2-3).

### Task 7 — Image SEO
- Home: 32 images, all have non-empty alt, width/height, `loading="lazy"` except hero (preload + `fetchpriority="high"`, srcset webp/jpg — good); images total ≈ 0.74 MB (hero webp 54 KB, jpg fallback 161 KB, portrait 143 KB). PASS.
- `/about`: 1 broken data-URI image (P0-2). `/projects`: 3 broken data-URI images (P0-2). Project images exist in `/assets/images/perf/` and `/assets/images/projects/` locally.
- `/blog`: 10 external Supabase covers ≈ 1.87 MB, largest 1.37 MB PNG; 1-hour cache; generic alt (P2-4/P1-2). Article author avatar 25 KB webp good.
- OG image 600×600 webp (P2-7).

### Task 8 — Blog articles (search intent, keywords, FAQs, internal links)
- Live: 10 posts dated 25 Nov 2026 (updated 4 Dec 2026); each ~44–69 words (1 min read), 2 paragraphs, no H2, no FAQ, no contextual internal links, no references, generic descriptions on some. **Thin content — main reason impressions are only 60** (P1-1).
- Prepared locally (not live): migration 005 (10 posts → 478–670 words, H1→H2→H3 structure, FAQ arrays, tags, focus keywords, meta titles/descriptions, cover alts, external refs) and `api/blog.js` with TOC/FAQ/references + author box changes. Two local audit failures relate to this (`api/blog.js` author box & visible FAQ). Requires approval for DB write + deploy.
- Next-level plan (Phase 3): expand the 4 highest-value posts to 1,000–1,500 words: "What Is SEO…", "How to Make a Website Without Coding", "What Is Prompt Engineering…", "How to Make Your Own Chatbot With AI", plus add new cluster articles (see section 4).

### Task 9 — Naina Devi / Naina Jangra entity consistency (GEO/AEO)
- Titles/descriptions/schema consistently use "Naina Devi (Naina Jangra)" on static pages, "Naina Devi" as Person name, "Naina Jangra" as alternateName; `llms.txt` documents both names, Kaithal, MDU, skills, official profiles.
- **But visible text uses only "Naina Jangra"** (0 visible "Naina Devi" across 19 pages) and role descriptors vary across pages/blog titles/llms/schema; visible FAQ missing the "Who is Naina Devi?" question that schema promises (P0-3, P1-5).
- Fix: one canonical identity sentence visible on Home + About + author bio/byline; standardise role line & `WebSite.name`; add "Who is Naina Devi?" visible FAQ; align schema; optionally add ZedGen YouTube to sameAs + llms.txt verified profiles; update external profiles (prior off-page report flagged GitHub repo homepage still pointing to old `naina-portfolio-blush.vercel.app`).

### Task 10 — Mobile performance & Core Web Vitals (Lighthouse, local Chrome)

| Page | Strategy | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | TTFB | Notes |
|---|---|---:|---:|---:|---:|---|---|---|---|---|---|
| `/` | mobile | **85** | 100 | 100 | 100 | 2.2 s | 2.4 s | **420 ms** | 0.001 | 40 ms | main-thread 3.4 s, max FID 700 ms |
| `/` | desktop | 100 | 100 | 100 | 100 | 0.4 s | 0.5 s | 0 ms | 0.002 | 40 ms | — |
| `/blog` | mobile | 99 | 96 | 100 | 100 | 1.8 s | 1.8 s | 0 ms | 0 | 30 ms | total 1.68 MB, image savings 1,430 KiB, contrast fails |
| blog article `/blog/what-is-seo-…` | mobile | **66** | 94 | 100 | 100 | 2.2 s | **9.7 s** | 0 ms | 0 | 630 ms | LCP = 1.37 MB PNG cover; heading-order fail; contrast fail |
| `/about` | mobile | 100 | 96 | 96 | **92** | 1.3 s | 1.3 s | 70 ms | 0.03 | 30 ms | SEO 92 = non-descriptive link text (raw URL anchors) + console error (broken image) |

Field Core Web Vitals (CrUX) unavailable without GSC/CrUX API access — verify in GSC → Core Web Vitals after fixes deploy.

### Task 11 — Indexing issues & duplicate metadata
- Duplicate titles/descriptions/canonicals: **none** among the 19 canonical pages. PASS.
- Potential index-quality risks: thin blog articles (P1-1), near-duplicate category/pagination URLs indexable (P2-5), sitewide 404 footer link (P0-1), `/404` 200 (P2-10), `/api/blog` 200 HTML (P2-9, blocked by robots), blog `noindex` correct for missing post/category (PASS), `/admin` noindex (PASS).
- GSC data given shows extremely low impression volume (60). Recommended checks inside GSC: Pages report (indexed count vs sitemap 19; "Crawled – currently not indexed" / "Discovered – currently not indexed"); Performance → Queries (brand vs non-brand split); Sitemaps status; URL inspection for `/`, `/about`, `/projects`, `/blog`, and 2 posts. After deploy: re-submit sitemap + use existing `scripts/indexnow-submit.js` (IndexNow for Bing) and check Bing Webmaster Tools.

### Task 12 — Report
This document + JSON evidence files in this folder.

---

## 4. Improvement plan (phased)

### Phase 0 — Immediate local fixes (no DB, no deploy until approval)
Static pages + `vercel.json` + `api/blog.js` / `api/sitemap.js` only. Effort: ~0.5–1 day. Expected effect: removes broken links/images, fixes schema violation, improves entity signal & CWV.
1. **P0-1** Replace all `/privacy-policy` footer links with `/privacy` (7 static pages + privacy.html + `api/blog.js` templates); add 301 `/privacy-policy` → `/privacy` in `vercel.json`; decide fate of local `privacy-policy.html` (Blog Agent policy) — either publish + link from `/privacy` or keep unpublished.
2. **P0-2** Replace 4 corrupted data-URI images on `/about` and `/projects` with real optimized local images (+ correct alt, dimensions, lazy/eager).
3. **P0-3** Align `/about` visible FAQ ↔ FAQPage schema; update `api/blog.js` author bio text ("Naina Devi, also known as Naina Jangra…").
4. **P1-5** Add the canonical identity sentence visibly on Home + About (and blog byline after blog upgrade); standardise role descriptor + `WebSite.name`; optional YouTube in sameAs after confirmation.
5. **P2-1/P2-2** Fix heading hierarchy (add H2 sections, demote cards) and enrich H1s naturally.
6. **P1-3** Real URLs in nav everywhere; add section→page "Explore more" links on Home; add in-article contextual link slots (to be populated with content); mark `/admin` link `rel="nofollow"`.
7. **P2-11** Fix color contrast + raw-URL anchor texts on `/about`, `/projects`; **P2-7** new 1200×630 OG image; **P2-12** manifest + icons + favicon.ico; **P2-10** `/404` status; **P2-9** `/api/*` noindex header.
8. **Local verification before asking for approval:** `node scripts/geo-audit.js` must be 0 failed; rerun local HTML checks (links/assets 0 broken, schema JSON valid, headings order), run Lighthouse locally (mobile) to confirm home/blog improvements, diff against backup. **Then request deployment approval.**

### Phase 1 — Blog upgrade (DB write → explicit approval required)
1. Backup `blog_posts` (Supabase) and confirm backup verified.
2. Review & apply `supabase/migrations/005_blog_seo_content_upgrade.sql` in a staging/preview first if available; verify 10 rows updated (read-only verification query in migration footer).
3. Deploy updated `api/blog.js`, `api/sitemap.js`, `scripts/generate-sitemap.js` + any static changes (with Phase 0) — deploy only after approval.
4. Optimize + replace heavy blog covers (P1-2/P2-4): re-encode all 10 covers to WebP 1200×630 ≤ 100–150 KB; upload to Cloudinary (or local assets) and update DB `cover_url`/`cover_image` (again a DB write → approved migration/script); update alt/width/height/`srcset`.
5. Add FAQPage JSON-LD generated from the same `faqs` array rendered in the article (P2-3); add Home visible-FAQ schema if kept in sync.
6. Verify: article word counts 478–670, H2 count ≥ 4, FAQ visible + schema match, Lighthouse article mobile ≥ 90 with LCP < 2.5 s, sitemap lastmod updated.

### Phase 2 — Content depth & topic clusters (organic impressions engine)
Target non-brand long-tail queries where a beginner portfolio/blog can realistically rank. Each new/expanded article: 900–1,500 words, H2/H3 outline, FAQ (4–6 Qs), 2–4 internal links to `/about`, `/projects`, `/skills`, `/services` and sibling posts, 1–2 original examples/screenshots, descriptive meta, `BlogPosting` + `FAQPage` + `Breadcrumb`, optimized cover.

| Cluster | Expand / Create | Primary keyword / intent | Suggested title (H1) | Internal links |
|---|---|---|---|---|
| AI basics | Expand | what is prompt engineering (informational) | What Is Prompt Engineering? Examples, Tips & Beginner Guide | /skills, /services, /blog/what-is-chatgpt… |
| AI basics | Expand | how to make a chatbot with ai (how-to) | How to Make Your Own Chatbot With AI (No Coding, Step-by-Step) | /projects (Quizzy), /services |
| Web / vibe coding | Expand | how to make a website without coding (how-to, commercial-ish) | How to Make a Website Without Coding With AI in 2026 | /projects, /services, /about |
| Web / local business | Expand | why small businesses in kaithal need a website (local commercial) | Why Every Small Business in Kaithal Needs a Website (2026) | /services, /projects, /contact |
| SEO | Expand | what is seo and how does it work (informational) | What Is SEO and How Does It Work? Simple Guide for Beginners | /services, /blog/youtube-algorithm |
| AI tools | Expand | what is chatgpt and how does it work | What Is ChatGPT and How Does It Work? Simple Explanation | /skills, /blog/prompt-engineering |
| Digital marketing | Expand | what is digital marketing for beginners | What Is Digital Marketing? A Beginner's Guide With Channels | /services, /blog/seo |
| New | Create | seo checklist for small business website india | SEO Checklist for a Small Business Website (India) | /services, /blog/seo, /contact |
| New | Create | website cost in kaithal / website banane ka kharcha | How Much Does a Website Cost in Kaithal? (2026 Price Guide) | /services, /contact, /projects |
| New | Create | ai tools for students (Hindi/English) | Best Free AI Tools for Students in 2026 | /skills, /about |
| New | Create | naina jangra kaithal web developer (brand/support) | About Naina Devi (Naina Jangra) — Web Developer in Kaithal | /about, /projects |
| Local hub | Improve `/services` | web developer in kaithal / website design kaithal | Services — Website Design, AI Chatbots & SEO in Kaithal | /projects, /contact, /blog/why-small-businesses… |

Also: add unique 60–120-word intros to `/blog?category=…` pages (or noindex them). Publish a new article every 1–2 weeks, **update** old articles when facts change (visible "Updated" + schema dateModified).

### Phase 3 — Measurement & authority (ongoing, white-hat only)
- **GSC weekly:** impressions (goal: break out of brand-only demand), non-brand query count, indexed pages = 19+ (then more), Core Web Vitals group status, sitemap errors, rich result/FAQ reports, manual actions (should stay 0).
- **Bing Webmaster Tools + IndexNow** (`scripts/indexnow-submit.js`) after each publish/deploy; re-submit sitemap in GSC.
- **Entity/authority:** update GitHub portfolio repo homepage to official domain (prior off-page report); keep identical name/headline/bio on LinkedIn, GitHub, Instagram, Blogger (+ YouTube); add verified profile URLs to `llms.txt` and `Person.sameAs`; genuine participation (Q&A, local business communities, guest articles bylined "Naina Devi (Naina Jangra), naina-jangra.vercel.app") — **no bought links, no PBNs, no keyword stuffing, no duplicate syndication without canonical**.
- **AI visibility checks (monthly):** ask ChatGPT/Perplexity/Gemini "Who is Naina Jangra / Naina Devi, web developer in Kaithal?" — record whether the site/llms.txt/brand is cited; check llms.txt accuracy after changes.
- **Re-run this audit** after each deployment (same scripts can be re-run; evidence files regenerated).

### Approval gates (what I will NOT do without explicit "yes")
1. Deploying to Vercel / committing to git / pushing.
2. Applying `005_blog_seo_content_upgrade.sql` or any Supabase write (production DB), including updating covers/URLs/FAQ columns.
3. Publishing/editing any external profile, blog, directory or social post.
4. Any change that touches admin panel / automation / Blogger agent.

---

## 5. How local verification will be done (before requesting deployment approval)
1. `node scripts/geo-audit.js` → expect **0 failed** (currently 555 pass / 2 fail).
2. `node scripts/test-blog-agent-upgrade.js` and `node --check api/blog.js api/sitemap.js` → pass.
3. Local static server/preview (`npx serve` or `vercel dev` locally) → crawl all pages: 0 broken internal links/assets, all images load, JSON-LD parses, FAQ visible == schema, heading order valid, no duplicate titles/descriptions/canonicals.
4. Lighthouse (local Chrome, mobile) on `/`, `/about`, `/projects`, `/blog`, one blog article → confirm improvements (home TBT down, article LCP < 2.5 s, about SEO 100, a11y ≥ 95).
5. Present a short diff summary + before/after evidence → ask for approval → only then deploy (and, for Phase 1, apply DB migration after backup approval).

---

*End of report.*
