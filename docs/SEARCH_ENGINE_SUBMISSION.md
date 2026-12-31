# Search engine submission preparation

Official domain: **https://naina-jangra.vercel.app/**  
Canonical policy: every canonical, Open Graph URL, sitemap URL and schema URL uses this production domain. Never use temporary Vercel preview deployment URLs as canonical URLs.

## 1. Google Search Console

1. Open Google Search Console for `https://naina-jangra.vercel.app/`.
2. The homepage already contains the existing Google verification meta tag (`google-site-verification`). Keep using the verified property; do not add a duplicate verification tag.
3. Submit `https://naina-jangra.vercel.app/sitemap.xml`.
4. Use **URL Inspection** for:
   - `/`
   - `/about` (comprehensive profile and FAQ)
   - `/projects`
   - `/blog`
   - each current `/blog/<slug>` article
5. Monitor **Pages**, **Sitemaps**, **Core Web Vitals** and **Enhancements** (Breadcrumbs, Article) after deployment.

## 2. Bing Webmaster Tools / Microsoft Copilot

1. Add site `https://naina-jangra.vercel.app/` in Bing Webmaster Tools.
2. Verify via DNS/import from Google Search Console, or add the Bing verification meta tag only after a real token is issued.
3. Submit `https://naina-jangra.vercel.app/sitemap.xml`.
4. `robots.txt` explicitly allows `Bingbot` and does not block CSS, JavaScript or images.
5. Track indexing and crawl errors in Bing Webmaster Tools after deployment.

## 3. XML sitemap

- Live endpoint: `https://naina-jangra.vercel.app/sitemap.xml` (rewrites to `api/sitemap.js`).
- Includes all public static routes (`/`, `/about`, `/services`, `/skills`, `/journey`, `/projects`, `/projects/dailymate-ai`, `/projects/bandbuddy-ai`, `/projects/exotic-salon`, `/projects/quizzy-class`, `/projects/maa-mansa-devi-glass-works`, `/blog`, `/contact`, `/privacy`, `/privacy-policy`) and published, indexable blog posts.
- Static routes use the shared `STATIC_CONTENT_LASTMOD` date (`2026-12-31`, the last recorded content release); update that constant on the next approved content release. Blog posts use their `updated_at` date, including the `2026-12-28T15:49:25.000Z` render-time overlay timestamp for the pending Migration 005 content upgrade.
- Manual regeneration helper: `scripts/generate-sitemap.js` (requires Supabase credentials; keep its static route list and robots output in sync with `api/sitemap.js` and `robots.txt`).

## 4. URL inspection checklist

- Confirm `<link rel="canonical">` is self-referencing and absolute on every page.
- Confirm `og:url` equals canonical.
- Confirm page is indexable (`robots: index,follow...`) except `/admin`, `/404` and filtered/search empty states.
- Confirm structured data is detected: Person/ProfilePage/WebSite/WebPage/BreadcrumbList/FAQPage on About, and BlogPosting/BreadcrumbList on articles.

## 5. Indexing monitoring

- Review Google Search Console and Bing Webmaster Tools weekly after deployment.
- Watch for 404/soft-404 spikes, canonical conflicts, robots exclusions and structured-data warnings.
- Run the live SEO test after deployment: `BASE_URL=https://naina-jangra.vercel.app node scripts/test-seo.js` (requires the reviewed blog content migration to be applied for content-depth checks).
- Run the offline GEO audit before every deployment: `npm run audit:geo` (runs `node scripts/geo-audit.js`).

## 6. IndexNow

**Status (31 Dec 2026):** Key file confirmed live; `node scripts/indexnow-submit.js` submitted **25 production URLs** from `/sitemap.xml` → **HTTP 200 OK**. Google does not use IndexNow, so the Google Search Console steps in section 1 remain manual.

Key generated for this project: `519f88de21587556cfb3f75d1f36825f`.

1. The public key file is in the project root at `519f88de21587556cfb3f75d1f36825f.txt` (this repo's Vercel static root is the project root, not a `public/` folder).
2. After an approved deployment, verify:
   - `https://naina-jangra.vercel.app/519f88de21587556cfb3f75d1f36825f.txt` returns only the key.
3. Set `INDEXNOW_KEY=519f88de21587556cfb3f75d1f36825f` in the environment (or `.env.local`), then run:

```bash
node scripts/indexnow-submit.js --dry-run
node scripts/indexnow-submit.js
```

4. Submit only production URLs (`https://naina-jangra.vercel.app/...`) and only when the key file is live.
5. Re-run submission when an article is published or materially updated.
