# Task 1 — Website SEO Audit

**Site audited:** https://naina-jangra.vercel.app/  
**Audit date:** 22 December 2026  
**Mode:** Read-only. No website code, database, admin panel, Blogger automation, deployment or external account was changed.

## 1. Result summary

| Check | Result |
|---|---|
| Local GEO/AEO/SEO audit (`npm run audit:geo`) | **557 passed, 0 failed, 0 warnings** |
| Live SEO audit (`review/offpage/tools/live-site-audit.js`) | **162 passed, 0 failed** across 19 public pages |
| Public pages checked | 19 (9 static pages + 10 blog articles) |
| Sitemap URLs | 19; every sitemap URL returned HTTP 200 |
| Same-site links/assets checked | 63; **0 broken** |
| Self-referencing canonical URLs | 19 / 19 |
| `og:url` matching canonical | 19 / 19 |
| Valid JSON-LD blocks | Present and valid on all 19 pages |
| Sitemap / robots.txt / llms.txt | All HTTP 200 |
| Unauthenticated `/api/auto-post` | HTTP 401 (protected) |
| Unknown URL | HTTP 404 (correct) |

Evidence file: `review/offpage/evidence/live-site-audit.json`

## 2. Canonical URLs, titles, descriptions and indexability

All 19 live public URLs pass the read-only checks:

- One `<h1>` per page.
- Title length between **35 and 59 characters**.
- Meta description length between **83 and 155 characters**.
- `robots` allows indexing (`index,follow`; blog pages also allow large image previews, unlimited snippets and video previews).
- Self-referencing absolute canonical on `https://naina-jangra.vercel.app/`.
- `og:url` equals the canonical URL.
- Open Graph and Twitter Card metadata present.
- JSON-LD parses without errors and uses production URLs only.
- No old preview host (`naina-portfolio-blush.vercel.app`), `localhost` or `127.0.0.1` appears in live page markup.

### Live page inventory

| Page | HTTP | Title length | Description length | Main schema |
|---|---:|---:|---:|---|
| `/` | 200 | 54 | 144 | WebSite, Person, WebPage |
| `/about` | 200 | 52 | 145 | WebSite, Person, BreadcrumbList, ProfilePage, FAQPage |
| `/services` | 200 | 47 | 151 | WebSite, Person, BreadcrumbList, WebPage |
| `/skills` | 200 | 50 | 146 | WebSite, Person, BreadcrumbList, WebPage |
| `/journey` | 200 | 52 | 151 | WebSite, Person, BreadcrumbList, WebPage |
| `/projects` | 200 | 47 | 148 | WebSite, Person, BreadcrumbList, WebPage |
| `/blog` | 200 | 54 | 135 | WebSite, Person, Blog, CollectionPage, ItemList, BreadcrumbList |
| `/contact` | 200 | 35 | 152 | WebSite, Person, BreadcrumbList, WebPage |
| `/privacy` | 200 | 42 | 155 | WebSite, Person, BreadcrumbList, WebPage |
| 10 live `/blog/<slug>` posts | 200 (all) | 46–59 | 83–147 | WebSite, Person, Blog, BlogPosting, BreadcrumbList |

## 3. Sitemap and robots.txt

### Sitemap

- Live URL: https://naina-jangra.vercel.app/sitemap.xml
- Contains 9 static routes and 10 published blog URLs.
- All URLs use the production domain and return HTTP 200.
- No draft/noindex article URLs detected in the live sitemap.
- Static routes in order: `/`, `/about`, `/services`, `/skills`, `/journey`, `/projects`, `/blog`, `/contact`, `/privacy`.

### robots.txt

- Live URL: https://naina-jangra.vercel.app/robots.txt
- Declares `Sitemap: https://naina-jangra.vercel.app/sitemap.xml`.
- Disallows `/admin` and `/api/`.
- Allows public pages and includes separate groups for Googlebot, Bingbot, OAI-SearchBot, GPTBot, PerplexityBot, ClaudeBot, Applebot and related agents.
- No CSS, JS or image directory is blocked.

### llms.txt

- Live URL: https://naina-jangra.vercel.app/llms.txt
- Returns 200 and states the official identity, official domain and verified profile URLs (GitHub, LinkedIn, Instagram, Blogger).
- **Observation:** It still describes `/privacy` as “Privacy Policy” and does not list `/privacy-policy`. That is expected until the already-prepared Privacy Policy deployment is approved; this off-page task did not change it.

## 4. Broken links and external destinations

- **Internal:** 63 unique same-site links/assets across the 19 pages returned successful responses; **0 broken**.
- **Live project links:** all three returned HTTP 200:
  - https://maa-mansa-devi-glass-works.vercel.app/
  - https://exotic-salon.vercel.app/
  - https://crosswordmaster.ai.studio/
- **Verified profiles tested:** GitHub, Instagram, Blogger and WhatsApp returned HTTP 200.
- **LinkedIn:** returned HTTP **999** to an automated request. That is LinkedIn's anti-bot response, not evidence that the profile is broken; owner must verify manually in a logged-in browser.
- **Share links:** the audit found normal social share/profile destinations in page content. No broken same-site destination was found.

## 5. Important pages for backlink targeting

| Priority | Target page | Recommended anchor theme | Why |
|---|---|---|---|
| 1 | `/` — home | `Naina Devi (Naina Jangra) portfolio` / brand name | Main entity and conversion page; use for profile links |
| 1 | `/projects` | `Naina Jangra projects` / project name case studies | Strongest proof page; best target for showcase/community links |
| 1 | `/about` | `about Naina Devi (Naina Jangra)` | Full profile + FAQ; best target for profile and educational links |
| 2 | `/blog` and selected articles | natural topic titles | Topical authority; best target for content/guest-post links |
| 2 | `/journey` | `Naina Jangra learning journey` | Useful for educational/community references |
| 2 | `/services` | `website and AI services in Kaithal` | Local-business and service references |
| 3 | `/skills` | `web development and AI skills` | Supporting page; do not overuse as a link target |
| 3 | `/contact` | `contact Naina` | Conversion page, not a link-building target |
| Low | `/privacy` and pending `/privacy-policy` | trust/reference only | Important for trust, not for acquiring backlinks |

## 6. Findings and recommendations

### Passed now

1. Clean indexability and canonical discipline on all live public pages.
2. Consistent official domain across metadata and structured data.
3. Working sitemap, robots policy and `llms.txt`.
4. All three project links live and reachable.
5. No broken internal links/assets found.
6. Verified projects and official profile links are present on `/about`.

### Items needing separate owner action (not changed in this task)

1. **Privacy Policy deployment is still pending approval.** Live `/privacy-policy` currently returns 404; live `/privacy` still serves the older page. Do not confuse this with an off-page SEO change.
2. **LinkedIn link/profile verification:** automated read is blocked; verify the profile's website field and featured link manually.
3. **Search Console / Bing Webmaster Tools:** sitemap submission and URL inspection require Naina's logged-in account access; they were not performed.
4. **GitHub stale repository homepage:** repository `Portfolio` still has an old `naina-portfolio-blush.vercel.app` homepage link. This is an external profile consistency issue, detailed in `03_PROFILE_AUDIT.md`; it was not edited.
5. **Blogger duplicate-content awareness:** Blogger posts are short summaries that link to the portfolio, not full copies. Keep them short and distinct, and review canonical/indexing before publishing full articles there.
6. **No traffic or ranking claims are made here.** No Google Search Console, Bing, analytics or rank-tool access was available, so this audit does not claim rankings, clicks or Domain Authority.

## 7. Method

- Local: `npm run audit:geo` (static source/content audit).
- Live: `node review/offpage/tools/live-site-audit.js` — reads public HTML only, follows sitemap URLs, checks metadata/canonical/JSON-LD/robots/llms/same-site links, and stores JSON evidence. It does not submit forms, log in, post, or call mutation endpoints.
