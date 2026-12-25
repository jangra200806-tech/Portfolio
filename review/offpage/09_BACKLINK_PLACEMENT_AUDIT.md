# Task 9 — Backlink Placement Audit

**Audit date:** 23 December 2026  
**Official website:** https://naina-jangra.vercel.app/  
**Scope:** All 11 existing profile URLs tracked in the Off-Page SEO campaign  
**Mode:** Read-only public checks and HTML inspection. No login, CAPTCHA bypass, profile edit, publication, outreach, deployment, commit or push.

> **Core rule:** A profile URL is not itself a backlink. This audit distinguishes (1) a public profile that is merely accessible, (2) an official URL shown as plain text, and (3) a confirmed anchor placement containing an actual `<a href>` to the official portfolio domain.

---

## 1. Definitions used

| Classification | Meaning in this audit |
|---|---|
| **Confirmed anchor placement** | An actual `<a href="...">` pointing to `naina-jangra.vercel.app` was observed in the public page HTML, with the live page URL and placement recorded. `rel` is recorded where accessible. This is still not a ranking guarantee. |
| **URL present — plain text only** | The official URL appears in public profile text, but no `<a>` anchor to it was found. This is **not** a backlink placement. |
| **Accessible profile — URL absent** | The public profile page was reachable and inspected, but no official URL or anchor was found in the accessible public content. |
| **Inaccessible / manual verification** | Automated public access was blocked, challenged, private or did not reveal profile content. Absence of the URL cannot be inferred; owner must verify while logged in. |

---

## 2. Executive summary

| Result | Count | Profiles |
|---|---:|---|
| Profiles inspected | **11** | All tracked profile URLs |
| Publicly accessible profile pages/content inspected | **5** | GitHub, Blogger, DEV Community, Medium, Hashnode |
| Inaccessible / manual verification pending | **6** | LinkedIn, Instagram, Behance, Quora, Reddit, Pinterest |
| Confirmed anchor placements | **3 profiles / 5 anchors** | GitHub (3 anchors), Medium (1 anchor), Hashnode (1 anchor) |
| Official URL present as plain text only — not a backlink | **1** | Blogger |
| Publicly accessible profile with no official URL found | **1** | DEV Community |
| Placements with `nofollow` or `ugc` in `rel` | **4 anchors on 2 profiles** | GitHub (3, all `nofollow`), Hashnode (1, `nofollow ugc`) |
| Placements with no `nofollow`/`ugc`/`sponsored` token observed | **1 anchor on 1 profile** | Medium (`rel="noopener follow"`) — no ranking or crawl effect was measured |

**Bottom line:** The previous "0 confirmed backlinks" status can now be updated only to the extent supported by direct evidence: **3 profiles contain 5 confirmed anchor placements to the official domain** — GitHub, Medium and Hashnode. Blogger has the URL as plain text, not an anchor. DEV Community is accessible but has no official URL in the checked public profile. The other 6 profiles remain **unverified** and must not be counted as backlinks.

---

## 3. Profile-by-profile placement audit

| # | Platform | Exact profile URL | Public access — 23 Dec 2026 | Official URL present? | Exact page and placement | `rel` / target where accessible | Classification |
|---:|---|---|---|---|---|---|---|
| 1 | **GitHub** | https://github.com/jangra200806-tech | HTTP **200**; GitHub API `blog` = `https://naina-jangra.vercel.app/` | **Yes — 3 anchors** | `https://github.com/jangra200806-tech`: (a) sidebar website field, anchor text `https://naina-jangra.vercel.app/`; (b) profile README contact paragraph, anchor text `Portfolio`; (c) profile README contact list, anchor text `naina-jangra.vercel.app` | (a) `rel="nofollow me"`; (b) `rel="nofollow"`; (c) `rel="nofollow"`; no `target` set | **Confirmed anchor placement — nofollow** (3 anchors) |
| 2 | **Blogger** | https://nainajangra.blogspot.com/ | HTTP **200** | **Yes — plain text only** (1 occurrence, 0 anchors) | `https://nainajangra.blogspot.com/`: sidebar Profile gadget bio block, sentence `Explore my portfolio: https://naina-jangra.vercel.app/`; no `<a>` element around the URL | N/A — not an anchor | **Accessible profile + plain-text URL only — NOT a backlink placement** |
| 3 | **DEV Community** | https://dev.to/nainajangra2008 | HTTP **200**; public DEV API HTTP 200 | **No** — 0 official-domain occurrences in profile page HTML; API `website_url` is empty `""`; API `summary` contains no portfolio URL | `https://dev.to/nainajangra2008`: public profile is live (`Naina - DEV Community`), but no official website link or URL placement found | N/A — no link present | **Accessible profile — no official URL placement found** |
| 4 | **Medium** | https://medium.com/@jangra200806/about | Public About HTML/text retrieved; direct Node fetch returned **403 Cloudflare** | **Yes — 1 anchor** | `https://medium.com/@jangra200806/about` — About tab bio paragraph headed `Explore my personal portfolio:`; anchor text is the full URL `https://naina-jangra.vercel.app/` | `href="https://naina-jangra.vercel.app/?source=user_about...` (official domain with `source` query); `rel="noopener follow"`; `target="_blank"`; **no `nofollow`/`ugc`/`sponsored` token observed**. Href destination returned HTTP 200 | **Confirmed anchor placement — no nofollow token observed** (1 anchor) |
| 5 | **Hashnode** | https://hashnode.com/@NainaJangra | HTTP **200** | **Yes — 1 anchor**; official domain also appears in schema `sameAs` (not counted as an anchor) | `https://hashnode.com/@NainaJangra`: profile header/bio action button beside bio and `Joined November 2026`, anchor text `Website` with globe icon | `href="https://naina-jangra.vercel.app/"`; `rel="noopener noreferrer nofollow ugc"`; `target="_blank"` | **Confirmed anchor placement — nofollow/UGC** (1 anchor) |
| 6 | **LinkedIn** | https://www.linkedin.com/in/nainajangra/ | HTTP **999** anti-bot/login protection | **Not assessable** | No public content returned; exact profile/featured placement needs owner login check | Not accessible | **Inaccessible — manual verification pending**; not counted as a backlink |
| 7 | **Instagram** | https://www.instagram.com/nainajangra/ | HTTP **200**, but response was generic `Instagram` HTML/JS; anonymous HTML did not expose bio or `external_url` fields | **Not assessable** — 0 official-domain occurrences in accessible HTML; this does not prove absence | Public profile bio/link area not exposed anonymously; manual check required | Not accessible | **Inaccessible content — manual verification pending**; not counted as a backlink |
| 8 | **Behance** | https://www.behance.net/nainajangra | HTTP **403** to automated public request | **Not assessable** | No public profile HTML/content returned; manual check required | Not accessible | **Inaccessible — manual verification pending**; not counted as a backlink |
| 9 | **Quora** | https://www.quora.com/profile/Naina-2130 | HTTP **403** / Cloudflare challenge; text retrieval errored | **Not assessable** | No public profile content returned; manual check required | Not accessible | **Inaccessible — manual verification pending**; not counted as a backlink |
| 10 | **Reddit** | https://www.reddit.com/user/nainajangra2008/ | Direct HTTP 200 returned JavaScript shell; text fetch showed `Prove your humanity`; about/JSON endpoints returned **403**; old.reddit redirected to login | **Not assessable** | No public profile bio/content exposed; manual check required | Not accessible | **Inaccessible — manual verification pending**; not counted as a backlink |
| 11 | **Pinterest** | https://in.pinterest.com/nainajangra2008/ | Landing page HTTP **200** identifies `Naina`, but states profile is **private** (`Only approved followers can view their profile, Pins, boards, followers and following lists`) | **Not publicly assessable** — official URL not visible in accessible HTML | No public bio/website area visible; owner check required | Not accessible | **Private/inaccessible — manual verification pending**; not counted as a backlink |

---

## 4. Evidence details for accessible profiles

### 4.1 GitHub — confirmed

Page audited: `https://github.com/jangra200806-tech` (HTTP 200). GitHub public API also returned `blog: "https://naina-jangra.vercel.app/"`.

Exact anchors observed in page HTML:

```html
<a rel="nofollow me" class="Link--primary wb-break-all" href="https://naina-jangra.vercel.app/">https://naina-jangra.vercel.app/</a>

<a href="https://naina-jangra.vercel.app/" rel="nofollow">Portfolio</a>

<a href="https://naina-jangra.vercel.app/" rel="nofollow">naina-jangra.vercel.app</a>
```

- **Placement 1:** profile sidebar website field — `rel="nofollow me"`.
- **Placement 2:** profile README contact paragraph — `rel="nofollow"`.
- **Placement 3:** profile README project/contact list — `rel="nofollow"`.
- **Result:** 3 confirmed anchors; all are explicitly `nofollow`. The `me` token on the website field is an identity signal, not a followed-link signal.

### 4.2 Medium — confirmed, no `nofollow` token observed

Page audited: `https://medium.com/@jangra200806/about` — About tab bio. Direct Node fetch returned HTTP 403 Cloudflare, but the public HTML was retrieved through the public text/HTML fetch path.

Observed anchor in the About bio paragraph `Explore my personal portfolio:`:

```html
<a title="https://naina-jangra.vercel.app/"
   href="https://naina-jangra.vercel.app/?source=user_about----------------------52244f228267-------------------------"
   rel="noopener follow" target="_blank">https://naina-jangra.vercel.app/</a>
```

- The href resolves to the official domain with a Medium `source` query parameter; requesting it returned HTTP 200.
- `rel` contains `noopener follow` and **no `nofollow`, `ugc` or `sponsored` token was observed**.
- Anchor text is the full URL.
- This is the only confirmed placement that is not explicitly marked nofollow/UGC. It does not prove crawl treatment or ranking impact; no Google indexing/authority test was performed.

### 4.3 Hashnode — confirmed

Page audited: `https://hashnode.com/@NainaJangra` (HTTP 200). The official domain also appears in the page's JSON-LD `sameAs`, but that was **not** counted as an anchor.

Observed anchor in the profile header/bio action area:

```html
<a href="https://naina-jangra.vercel.app/" target="_blank"
   rel="noopener noreferrer nofollow ugc" ...>...Website</a>
```

- Anchor text: `Website` (with globe icon).
- `rel="noopener noreferrer nofollow ugc"`; `target="_blank"`.
- **Result:** 1 confirmed anchor; explicitly nofollow/UGC.

### 4.4 Blogger — accessible, URL present as plain text only

Page audited: `https://nainajangra.blogspot.com/` (HTTP 200).

Observed sidebar Profile gadget bio text:

```html
... Explore my portfolio: https://naina-jangra.vercel.app/ </div>
```

- Count in page HTML: **1** official-domain occurrence, **0** `<a>` anchors pointing to the official domain.
- The URL is not wrapped in a hyperlink; `rel` does not apply.
- **Result:** The profile is publicly accessible and the URL text is present, but **no backlink placement exists** in the current HTML.
- A separate internal Blogger link to the owner's Blogger profile exists (`profile-link` / `rel="author"`); it is unrelated to the official portfolio placement.

### 4.5 DEV Community — accessible, no official URL placement found

Page audited: `https://dev.to/nainajangra2008` (HTTP 200, title `Naina - DEV Community`).

- Profile page HTML: **0** occurrences of `naina-jangra.vercel.app`.
- Public DEV API `https://dev.to/api/users/by_username?url=nainajangra2008` returned HTTP 200:
  - `website_url`: `""` (empty)
  - `summary`: BCA/AI/web-development bio with no official portfolio URL
  - `github_username`: `jangra200806-tech`
- **Result:** Profile is publicly accessible, but no official website URL or anchor placement was found in the checked public profile fields/content. Do not claim a DEV backlink.

---

## 5. Accessible profiles vs confirmed placements

| Category | Profiles | Count |
|---|---|---:|
| Accessible profile with confirmed anchor placement | GitHub (nofollow ×3), Medium (no nofollow token observed ×1), Hashnode (nofollow/UGC ×1) | **3** |
| Accessible profile with official URL as plain text only | Blogger | **1** |
| Accessible profile with no official URL found | DEV Community | **1** |
| Inaccessible / manual verification pending | LinkedIn, Instagram, Behance, Quora, Reddit, Pinterest | **6** |
| **Total profiles** | | **11** |

**Anchor totals:** 5 confirmed anchors across 3 profiles; 1 of those anchors has no nofollow/UGC/sponsored token observed (Medium), while 4 anchors on GitHub and Hashnode are explicitly nofollow/UGC. All 6 inaccessible profiles remain unconfirmed and uncounted.

---

## 6. Tracking spreadsheet updates

Updated file: `review/offpage/backlink-tracking.csv`

- **Records:** 28 data rows — all 26 existing records preserved, plus **2 new evidence-backed profile placement rows** so confirmed profile placements are not conflated with unpublished article rows:
  - `Medium — Profile/About` — `Verified`, live URL `https://medium.com/@jangra200806/about`.
  - `Hashnode — Profile` — `Verified`, live URL `https://hashnode.com/@NainaJangra`.
- **GitHub — Profile:** changed to `Verified`; live URL `https://github.com/jangra200806-tech`; recorded 3 confirmed nofollow anchors and exact `rel` values.
- **Medium — Article 02 / Hashnode — Article 03:** existing rows remain `Draft Ready` and unpublished; notes point to the separate confirmed profile-placement rows.
- **Blogger — Blog/Profile:** changed from `Published` to `Approval Required` for backlink placement; `Live Backlink URL` cleared because the URL is plain text, not an anchor. Blog remains live; proposed bio edit needs approval.
- **LinkedIn — Profile / Instagram — Profile:** `Live Backlink URL` cleared — the profile URL itself is not counted as a backlink; manual verification remains pending. `Publication Status` remains `Published` for the live profile asset, causing 2 expected validator warnings because no confirmed live backlink URL is stored yet.
- **Behance, Quora, Reddit, Pinterest:** kept `Research Pending` with dated manual-verification notes; no backlink counted.
- **DEV Community — Article 01:** kept `Draft Ready`; verification status records that public profile has no official URL (`website_url` empty) and no placement.
- **GitHub — Portfolio repository homepage:** left unchanged (already verified from the earlier approved homepage correction; outside the 11 profile scope).

**Validator result:** `Tracker rows: 28; validation errors: 0; warnings: 2` — both warnings are for `LinkedIn — Profile` and `Instagram — Profile` having `Published` status with a blank `Live Backlink URL` pending manual verification. The warnings are intentional evidence that those placements are not confirmed.

**Status counts after update:** `Verified` 3, `Published` 3, `Approval Required` 6, `Draft Ready` 5, `Research Pending` 8, `Rejected` 3, `Submitted` 0.

---

## 7. Actions requiring your approval

Nothing below has been performed. No external profile, website file, article, email, commit, push or deployment was changed.

### A. Profile edits/actions requiring explicit approval

| Priority | Platform | Proposed action | Why it is needed | Evidence/status |
|---|---|---|---|---|
| **P1** | **Blogger** | Edit the Blogger Profile bio to make the official portfolio URL an actual clickable hyperlink (preserving the sentence), then re-audit placement and `rel` | Current URL is plain text only; no backlink placement exists | Confirmed 1 plain-text URL, 0 anchors on public blog HTML |
| **P1** | **DEV Community** | Add `https://naina-jangra.vercel.app/` to the DEV profile website field, then re-audit the rendered profile link and `rel` | Current public profile has no official website URL (`website_url` empty) | Profile accessible HTTP 200; no placement found |
| **P1** | **LinkedIn** | Owner manually checks Contact info → Website and Featured section while logged in; if missing or stale, approve a correction to the official URL | Automated access blocked with HTTP 999; cannot confirm or edit safely | Manual verification pending |
| **P1** | **Instagram** | Owner manually checks the single link in bio; if missing/incorrect, approve updating it to the official portfolio URL | Bio/external link not exposed anonymously | Manual verification pending |
| **P2** | **Behance** | Manually confirm the profile and official website field; if desired, approve adding the official URL and a project showcase | Automated fetch blocked HTTP 403; no public content inspected | Manual verification pending |
| **P2** | **Quora** | Manually confirm profile and any website/credential link; approve any profile edit or future helpful answer separately | Automated fetch blocked; no content inspected | Manual verification pending |
| **P2** | **Reddit** | Manually confirm profile bio/link while logged in; approve any profile edit or genuine community participation separately; follow subreddit rules | Challenge/403 blocks automated review | Manual verification pending |
| **P2** | **Pinterest** | Owner decides whether profile should remain private; confirm visibility and any website/bio link; approve any profile edit separately | Landing page says profile is private; no public link visible | Manual verification pending |
| **P3** | **Medium (optional)** | No edit required for placement; optionally verify the About link in a logged-in browser because direct automated request returned 403 Cloudflare | Placement is already confirmed via public HTML | Confirmed anchor, `rel="noopener follow"` |
| **P3** | **GitHub profile (optional)** | Approve any optional display-name alignment or project repo homepage updates if you want them; existing profile placements already confirmed nofollow | No backlink fix needed; these are optional entity/consistency improvements | GitHub profile has 3 confirmed nofollow anchors |

### B. Separate approvals not to bundle with profile edits

- **Publishing articles:** drafts 01–06 remain unpublished; approve each platform/article individually before publication.
- **Outreach/emails/forms:** no outreach has been sent; guest-post pitches require separate explicit approval.
- **Website schema/code:** adding any newly verified profile URL to `Person.sameAs` would require a separate website code change approval. No website code was edited in this task.
- **Deployment/commit/push:** none performed or approved here.
- **Privacy Policy / Blogger automation / Migration 005:** remain separate pending approval gates and were not touched.

---

## 8. Evidence limitations

- A public anchor placement does not guarantee indexing, ranking impact or authority. Domain Authority remains blank.
- Medium direct runtime fetch was blocked with HTTP 403 Cloudflare; its public HTML was retrieved via the public text/HTML fetch path. The anchor itself was observed in that HTML, and the destination returned HTTP 200. A browser-level manual check is still reasonable.
- For the 6 inaccessible/manual profiles, zero occurrences in blocked/shell responses is **not evidence of absence**; no placement conclusion was recorded for them beyond "manual verification pending".
- `rel` attributes were technically accessible and recorded only for GitHub, Medium and Hashnode. No login, CAPTCHA bypass, private-endpoint workaround or external edit was used.
