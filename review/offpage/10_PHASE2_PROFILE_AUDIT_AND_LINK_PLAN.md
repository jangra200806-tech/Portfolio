# Phase 2 — Profile Audit, Missing Links & Link Optimization Plan

**Date:** 24 December 2026  
**Official website:** https://naina-jangra.vercel.app/  
**Official public name (current site identity):** **Naina Jangra**  
**Scope:** All 11 existing professional profiles; missing portfolio links; profile link optimization instructions; selection of the best three existing article drafts for DEV, Hashnode and Medium.  
**Mode:** Read-only public checks and draft preparation only. **No profile edit, publication, submission, email, account creation, website change, Supabase/admin change, deployment, commit or push was performed.**

> **Identity note:** The portfolio's visible-name update is already live and uses **Naina Jangra**. New drafts and proposed profile copy below use **Naina Jangra only**; they do not reintroduce the older alias. Historical Phase 1 documents remain unchanged as historical evidence.

---

## 1. Evidence method and limits

- Fresh read-only audit run: `review/offpage/tools/profile-link-audit.js` on **24 December 2026** (UTC `2026-12-24T04:47:33Z`).
- Raw evidence: [`evidence/phase2-profile-audit.json`](evidence/phase2-profile-audit.json).
- The audit requested each public profile without logging in, bypassing CAPTCHA, editing or submitting anything.
- **7 profiles returned HTTP 200** (GitHub, Instagram, Blogger, DEV Community, Hashnode, Reddit, Pinterest), though Instagram and Reddit returned JS shells and Pinterest returned a private-profile landing page. Four returned HTTP 403/999 blocks or challenges (LinkedIn, Medium, Behance, Quora).
- A JS shell, login wall, private profile or blocked request is **not evidence that a link is absent**. Those profiles remain **manual verification pending**.
- **Medium** returned HTTP 403 to the refreshed direct request. Its confirmed anchor is carried forward from the 23 December 2026 public HTML evidence in [`09_BACKLINK_PLACEMENT_AUDIT.md`](09_BACKLINK_PLACEMENT_AUDIT.md); no fresh direct fetch contradicted or confirmed it on 24 December.
- **Domain Authority is blank everywhere**; no reliable dated DA source was available.
- A confirmed anchor is **not** a ranking guarantee. `nofollow`/`ugc` anchors can still help discovery and brand identity, but are not counted as followed SEO links.

### Definitions used

| Classification | Meaning |
|---|---|
| **Confirmed anchor placement** | An actual `<a href="https://naina-jangra.vercel.app...">` was observed in public HTML; `rel` recorded where visible. |
| **URL present — plain text only** | Official URL appears as text but no `<a>` anchor was observed — **not a backlink**. |
| **Missing link** | Public profile was accessible, but no official-domain URL or anchor was found. |
| **Manual verification pending** | Request was blocked, challenged, private or did not expose profile content. Absence cannot be inferred. |

---

## 2. Audit of all 11 existing profiles — 24 December 2026

| # | Platform | Existing profile URL | 24 Dec public check | Confirmed official-domain anchors | Link status | Missing link / next action |
|---:|---|---|---|---:|---|---|
| 1 | **GitHub** | https://github.com/jangra200806-tech | HTTP **200**; title matches profile | **3** | **Confirmed anchors:** sidebar website field `rel="nofollow me"`; README `Portfolio` `rel="nofollow"`; README `naina-jangra.vercel.app` `rel="nofollow"` | No missing portfolio link. Optional only: align display name from `Naina` to `Naina Jangra` after approval; no README rewrite needed. |
| 2 | **LinkedIn** | https://www.linkedin.com/in/nainajangra/ | HTTP **999** anti-bot | Not assessable | **Manual verification pending**; not counted as a backlink | **Manual owner check:** Contact info → Website and Featured section; correct to official URL only if missing/stale and approved. |
| 3 | **Instagram** | https://www.instagram.com/nainajangra/ | HTTP **200**, generic JS shell | Not assessable | **Manual verification pending**; 0 occurrences in accessible HTML does not prove absence | **Manual owner check:** single link in bio; confirm it resolves to official portfolio. Brand/referral channel; low SEO value. |
| 4 | **Blogger** | https://nainajangra.blogspot.com/ | HTTP **200**; title `Naina Jangra` | **0** | **URL present as plain text only** — 1 official-domain occurrence; **not a backlink** | **Missing clickable anchor.** Approve a profile bio edit to make the URL an anchor; verify rendered HTML and `rel`. |
| 5 | **DEV Community** | https://dev.to/nainajangra2008 | HTTP **200**; public API HTTP 200 | **0** | **Missing portfolio link.** 0 official-domain occurrences in profile HTML; DEV API `website_url` is `""` | **P1 fix:** add `https://naina-jangra.vercel.app/` to the profile website field after approval; verify rendered link and `rel`. |
| 6 | **Medium** | https://medium.com/@jangra200806/about | Direct request HTTP **403** Cloudflare; prior public HTML from 23 Dec | **1** | **Confirmed anchor (carried forward from 23 Dec public HTML):** `rel="noopener follow"`, `target="_blank"`, no `nofollow`/`ugc`/`sponsored` token observed; href uses official domain with Medium `source` query | No edit required. Direct automated fetch blocked; owner may optionally verify in a logged-in browser. |
| 7 | **Behance** | https://www.behance.net/nainajangra | HTTP **403** | Not assessable | **Manual verification pending**; 0 public content inspected | **Manual check:** profile and existing website field. Project description draft prepared at [`drafts/behance-project-description.md`](drafts/behance-project-description.md); publish only after approval. |
| 8 | **Hashnode** | https://hashnode.com/@NainaJangra | HTTP **200**; title `Naina (@NainaJangra) | Hashnode` | **1** | **Confirmed anchor:** header Website button, `rel="noopener noreferrer nofollow ugc"`, `target="_blank"` | No missing portfolio link; no edit needed. Keep the current Website field. |
| 9 | **Quora** | https://www.quora.com/profile/Naina-2130 | HTTP **403** Cloudflare | Not assessable | **Manual verification pending**; not counted as a backlink | **Manual check only, low priority:** profile/credential link; use only for genuinely helpful answers, never unrelated link drops. |
| 10 | **Reddit** | https://www.reddit.com/user/nainajangra2008/ | HTTP **200** JS shell; 0 occurrences | Not assessable | **Manual verification pending**; not counted as a backlink | **Manual check only, low priority:** profile bio/link; follow each subreddit's self-promotion rules; genuine participation only. |
| 11 | **Pinterest** | https://in.pinterest.com/nainajangra2008/ | HTTP **200**; landing page identifies Naina but profile is **private** | Not assessable | **Manual verification pending**; no public anchor/link verified | **Owner check:** decide whether profile stays private; verify website/bio link. Pin description drafts prepared at [`drafts/pinterest-pin-descriptions.md`](drafts/pinterest-pin-descriptions.md). |

### Audit summary

| Result | Count | Profiles |
|---|---:|---|
| Profiles included | **11** | All existing profiles |
| HTTP 200 responses | **7** | GitHub, Instagram, Blogger, DEV, Hashnode, Reddit, Pinterest |
| Blocked/challenged (non-200) | **4** | LinkedIn (999), Medium (403), Behance (403), Quora (403); Medium's prior 23 Dec anchor evidence retained |
| HTTP 200 but profile-link content not exposed | **3** | Instagram (JS shell), Reddit (JS shell), Pinterest (private landing page) |
| Confirmed anchor placements | **3 profiles / 5 anchors** | GitHub (3), Medium (1, carried forward from 23 Dec public HTML), Hashnode (1) |
| Explicit `nofollow` / `ugc` anchors | **4 anchors / 2 profiles** | GitHub (3 `nofollow`), Hashnode (1 `nofollow ugc`) |
| No `nofollow`/`ugc`/`sponsored` token observed | **1 anchor / 1 profile** | Medium (`rel="noopener follow"`; no ranking effect measured) |
| URL present as plain text only | **1 profile** | Blogger (0 anchors — not a backlink) |
| Accessible profile with official link missing | **1 profile** | DEV Community (`website_url` empty; 0 anchors) |
| Manual verification pending | **6 profiles** | LinkedIn, Instagram, Behance, Quora, Reddit, Pinterest (not counted as backlinks) |

**Bottom line:** The evidence supports **3 profiles with 5 official-domain anchors** (GitHub, Medium, Hashnode). Blogger has only a plain-text URL. DEV Community has no official website link. Six profiles remain unverified and cannot be claimed as backlinks. No new profile links were created in Phase 2.

---

## 3. Missing or unverified portfolio links — priority breakdown

| Priority | Platform | Gap | Evidence | Action needed |
|---|---|---|---|---|
| **P1** | **DEV Community** | No website link in profile | Public HTML 0 occurrences; API `website_url: ""` | Add official URL to profile website field after approval; re-audit rendered link/rel. |
| **P1** | **Blogger** | URL is plain text, not clickable | 1 occurrence, 0 anchors in public HTML | Edit profile bio to render a real anchor; re-audit. |
| **P1** | **LinkedIn** | Website/Featured link not evidence-verifiable | HTTP 999 | Owner manually checks while logged in; approve correction only if missing/stale. |
| **P1** | **Instagram** | Bio link not exposed publicly | HTTP 200 JS shell; 0 occurrences | Owner manually checks single bio link; no automated edit. |
| **P2** | **Behance** | Profile/website link unverified | HTTP 403 | Manual check; project description draft is ready; add link/showcase only after approval. |
| **P2** | **Pinterest** | Private profile; no public link visible | HTTP 200 but private landing page | Owner checks visibility and website field; pin drafts are ready; do not publish without approval. |
| **P2** | **Quora** | Profile link unverified | HTTP 403 | Low priority; manual check only; no link drops. |
| **P2** | **Reddit** | Profile bio/link unverified | HTTP 200 JS shell | Low priority; manual check only; follow community rules. |
| **Optional** | **GitHub** | Display name is `Naina`, site uses `Naina Jangra` | 3 confirmed nofollow anchors already present | Optional display-name alignment to `Naina Jangra` only; no link change needed. |

---

## 4. Profile link optimization instructions

These are **instructions for approval**, not changes already made. Use the existing accounts only; do not create duplicate accounts. After any approved edit, inspect the public rendered page (and logged-in view if needed) for the actual `<a href>` and `rel` before updating verification status.

### GitHub — no link fix required

1. Keep the profile website field as `https://naina-jangra.vercel.app/` and keep the existing README links; they are already confirmed.
2. Optional consistency edit after approval: change display name from `Naina` to `Naina Jangra` (not the old alias). Do not rewrite the README unnecessarily.
3. Re-check that the 3 anchors remain; they are `nofollow`, so do not record them as followed links.

### Blogger — convert plain-text URL to a clickable anchor

1. Open the existing Blogger profile/bio editor while logged in.
2. Proposed bio sentence:
   > Explore my portfolio: Naina Jangra — https://naina-jangra.vercel.app/
3. If the bio field accepts HTML, use:
   ```html
   Explore my portfolio: <a href="https://naina-jangra.vercel.app/">Naina Jangra — portfolio</a>
   ```
4. Save, then inspect the public blog HTML. It must contain an actual `<a href="https://naina-jangra.vercel.app/">` to count as a placement; record `rel` if present.
5. If Blogger strips the anchor, do **not** force it or claim a backlink; keep the plain text and note that no anchor is possible in that field.
6. Keep the blog title/name as **Naina Jangra**.

### DEV Community — add the missing website field

1. Log in to the existing `nainajangra2008` account.
2. Open profile settings and add to the **website** field:
   `https://naina-jangra.vercel.app/`
3. Keep the display name/bio consistent with **Naina Jangra**. Optional bio wording:
   `BCA student at MDU University | Learning web development, AI tools and digital marketing | Kaithal, Haryana`
4. Save, then inspect the public profile HTML and DEV API (`website_url`) for the official URL. Inspect the rendered anchor and record its `rel`; do not assume it is followed.
5. No duplicate account, no article publication is covered by this profile edit approval.

### Medium — already has a confirmed anchor

1. No edit required. The About bio contains an anchor to the official domain (public HTML evidence from 23 Dec 2026; `rel="noopener follow"` observed).
2. Optional: owner checks the About tab in a logged-in browser because the 24 Dec automated request returned HTTP 403 Cloudflare.
3. Keep the current name/identity as **Naina Jangra**; do not add duplicate profile accounts.

### Hashnode — already has a confirmed nofollow/UGC anchor

1. No edit required. The profile header Website button points to `https://naina-jangra.vercel.app/` with `rel="noopener noreferrer nofollow ugc"` and `target="_blank"`.
2. Keep the existing Website field and public name `Naina Jangra`.
3. No duplicate account or profile rewrite needed.

### LinkedIn — manual verification, then fix only if needed

1. Owner logs in manually; automated access is blocked (HTTP 999) and must not be bypassed.
2. Check **Contact info → Website** (or the website field in the intro) and the **Featured** section.
3. If missing or stale, approve an edit to:
   - URL: `https://naina-jangra.vercel.app/`
   - Label/anchor context: `Portfolio — Naina Jangra`
4. Check the About section for the official link and remove any old preview URLs if present.
5. Keep name/headline consistent with **Naina Jangra**; do not rewrite accurate fields just for the sake of editing.
6. LinkedIn links are platform-controlled; after any edit, inspect the public/logged-in link and record that `rel` is generally not exposed.

### Instagram — manual check of the single bio link

1. Owner checks the profile while logged in; anonymous HTML did not expose the bio/external URL.
2. Confirm the single link points to `https://naina-jangra.vercel.app/`. If missing/stale, correct it only after approval.
3. Keep display name consistent with **Naina Jangra**. Do not add follow-for-follow, bots or fake engagement; treat Instagram as a brand/referral channel.

### Behance — verify profile, use prepared draft

1. Owner logs in and checks the existing profile URL, profile website field and any existing project links.
2. If missing/stale, add `https://naina-jangra.vercel.app/` only after approval; use **Naina Jangra**.
3. Use [`drafts/behance-project-description.md`](drafts/behance-project-description.md) as the draft for a project showcase; capture real screenshots and confirm all project facts before publishing.
4. Do not create a duplicate account. After publication, inspect the live page for the actual link and `rel` before recording it as verified.

### Quora — low priority

1. Owner manually checks the existing profile and any credential/website link.
2. Only add official link if appropriate and approved; do not drop links in unrelated answers.
3. Use genuine, helpful answers only; no automated posting. Treat as low SEO value.

### Reddit — low priority

1. Owner manually verifies the existing profile bio/link while logged in.
2. Follow each subreddit's self-promotion rules; no cold link drops, bots, vote manipulation or mass posting.
3. Add official profile link only if appropriate and approved; treat as low/uncertain SEO value.

### Pinterest — verify visibility first

1. Owner decides whether the profile remains private or becomes public; public landing page currently says private.
2. Check the existing website/bio field while logged in; add `https://naina-jangra.vercel.app/` only after approval if appropriate.
3. Use [`drafts/pinterest-pin-descriptions.md`](drafts/pinterest-pin-descriptions.md) for low-volume visual pins only after approval; no spam, bots or mass boards.
4. Verify link behavior after publication; Pinterest is a visual/referral channel, not a guaranteed followed backlink.

---

## 5. Best three existing article drafts for DEV, Medium and Hashnode

The three strongest existing drafts were selected and aligned to the current public name **Naina Jangra**. All remain **drafts only — not published**.

| Platform | Selected draft | Why this is the best fit | Natural contextual links already in the draft |
|---|---|---|---|
| **DEV Community** | **Draft 01** — [`articles/01-building-portfolio-with-vercel.md`](articles/01-building-portfolio-with-vercel.md) | A practical, platform-native developer walkthrough of building and auditing a real portfolio; matches DEV's web-dev/beginner audience and supports Draft 01's existing structure. | Closing paragraph links to [portfolio](https://naina-jangra.vercel.app/), [projects](https://naina-jangra.vercel.app/projects) and [about](https://naina-jangra.vercel.app/about); author bio also links portfolio, projects, blog and contact. |
| **Medium** | **Draft 02** — [`articles/02-digital-marketing-with-ai-journey.md`](articles/02-digital-marketing-with-ai-journey.md) | A first-person learning narrative about digital marketing with AI; fits Medium's narrative/search audience and complements the confirmed Medium About anchor. | Body links to [projects](https://naina-jangra.vercel.app/projects), [about](https://naina-jangra.vercel.app/about), [blog](https://naina-jangra.vercel.app/blog) and [services](https://naina-jangra.vercel.app/services); closing links portfolio and the [SEO guide](https://naina-jangra.vercel.app/blog/what-is-seo-and-how-does-it-work-a-simple-guide). |
| **Hashnode** | **Draft 03** — [`articles/03-ai-tools-for-seo.md`](articles/03-ai-tools-for-seo.md) | A practical AI + SEO workflow for developers/technical writers; fits Hashnode's technical community and the confirmed Hashnode Website anchor. | Intro links [portfolio](https://naina-jangra.vercel.app/); body links the SEO guide, [projects](https://naina-jangra.vercel.app/projects) and [about](https://naina-jangra.vercel.app/about); closing links [blog](https://naina-jangra.vercel.app/blog) and SEO guide. |

**Changes made to selected drafts on 24 Dec 2026:**
- Replaced older identity wording with **Naina Jangra** throughout Drafts 01, 02 and 03.
- Added a Phase 2 selection/draft-only note to each.
- Kept existing contextual links natural; no keyword-stuffed or repeated exact-match anchors were added.
- Drafts 04–06 remain available for LinkedIn/Blogger/outreach and were not selected as the three platform drafts here.

**Approval:** Publishing any draft requires separate explicit approval per platform. No article was posted, scheduled or submitted.

---

## 6. First 3 recommended backlink placements — for approval

These are the first three placements recommended for action. **Nothing below has been executed; please approve by number (or decline) before any change.**

### 1) DEV Community — add missing profile website field

- **Where:** Existing DEV profile `https://dev.to/nainajangra2008` → profile website field.
- **Why first:** Currently the only publicly accessible profile with a confirmed missing official link: 0 occurrences in profile HTML and DEV API `website_url: ""`. Existing account, low effort, developer audience.
- **Proposed edit:** Add `https://naina-jangra.vercel.app/` to the website field; use anchor context `Naina Jangra — portfolio`.
- **Verification after edit:** Public profile HTML/API must show the URL; inspect actual `<a>` anchor and `rel`. Do not call it followed unless observed.
- **Approval needed:** Explicit approval to edit this one DEV profile field. No article publication included.

### 2) Blogger — turn plain-text URL into an actual anchor

- **Where:** Existing Blogger profile/bio: `https://nainajangra.blogspot.com/`.
- **Why second:** Blog is public and already includes the official URL, but it is plain text with **0 anchors**, so currently there is no backlink placement from this bio.
- **Proposed edit:** Replace the bio line with `Explore my portfolio: Naina Jangra — https://naina-jangra.vercel.app/`, or use the HTML anchor from §4 if Blogger accepts it.
- **Verification after edit:** Confirm the public HTML contains `<a href="https://naina-jangra.vercel.app/">...`; record `rel` if present. If Blogger strips anchors, do not claim a backlink.
- **Approval needed:** Explicit approval to edit the Blogger profile bio only. No new post or canonical change included.

### 3) LinkedIn — manual verification of website/Featured link, then correction only if needed

- **Where:** Existing LinkedIn profile `https://www.linkedin.com/in/nainajangra/`.
- **Why third:** High-value professional profile, but automated access is blocked (HTTP 999); its website/Featured links remain unverified. This is the highest-impact manual check among the six unverified profiles.
- **Owner action:** Log in manually and check **Contact info → Website** and **Featured**. If missing/stale, approve setting official URL `https://naina-jangra.vercel.app/` with label `Portfolio — Naina Jangra`; also check About for old preview URLs.
- **Verification after edit:** Confirm in logged-in/public view; LinkedIn may not expose `rel`. Do not claim a followed link or bypass login/anti-bot protections.
- **Approval needed:** Owner manual check first; separate explicit approval before any LinkedIn profile edit.

**Current approval state:** Awaiting Naina's explicit approval for items 1–3. No external action, profile edit, publication, email or form submission has been made.

---

## 7. What was and was not changed

**Done inside `review/offpage/` only:**
- Refreshed read-only audit evidence at `evidence/phase2-profile-audit.json`.
- Wrote this Phase 2 audit/optimization report.
- Updated selected drafts `articles/01`, `02`, `03` with `Naina Jangra` identity and draft-only selection notes.
- Created Behance and Pinterest content drafts under `drafts/`.
- Prepared additional guest-post research and updated the local tracker — see [`11_PHASE2_ADDITIONAL_GUEST_POSTS.md`](11_PHASE2_ADDITIONAL_GUEST_POSTS.md) and [`backlink-tracking.csv`](backlink-tracking.csv).

**Not done:**
- No website code, `privacy-policy.html`, Supabase, admin panel, deployment, commit or push.
- No profile edit, account creation, article publication, outreach, email, form submission or payment.
- No paid links, sponsored placements, link farms, bots, fake engagement or CAPTCHA/login bypass.
- `privacy-policy.html` deployment and all other previously pending gates remain separate.

---

## 8. Evidence/reference files

- [`evidence/phase2-profile-audit.json`](evidence/phase2-profile-audit.json) — fresh 24 Dec read-only profile audit.
- [`tools/profile-link-audit.js`](tools/profile-link-audit.js) — read-only audit script.
- [`09_BACKLINK_PLACEMENT_AUDIT.md`](09_BACKLINK_PLACEMENT_AUDIT.md) — detailed Phase 1 placement evidence, including Medium public HTML.
- [`03_PROFILE_AUDIT.md`](03_PROFILE_AUDIT.md) — Phase 1 profile inventory.
- [`backlink-tracking.csv`](backlink-tracking.csv) — updated tracker with exact 12-column schema preserved.
