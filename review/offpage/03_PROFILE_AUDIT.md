# Task 3 — Existing Profile Audit

**Initial audit date:** 22 December 2026  
**Profile URL collection update:** 23 December 2026  
**Official identity:** Naina Devi (Naina Jangra)  
**Official website:** https://naina-jangra.vercel.app/  
**Mode:** Read-only public checks. No profile was edited and no account was created.

> **Update note (23 Dec 2026):** Seven exact profile URLs were supplied by the account owner: DEV Community, Medium, Hashnode, Behance, Quora, Reddit and Pinterest. They are marked **user-provided** below. Public accessibility was checked read-only where possible. Accessibility is not treated as a confirmed followed backlink, and link `rel` attributes remain unverified unless explicitly stated.

## 1. Audit coverage

| Platform | Exact profile URL | Audit status |
|---|---|---|
| GitHub | https://github.com/jangra200806-tech | **Audited** via public GitHub API (`/users/...`, `/repos`, README). Portfolio repo homepage correction verified 23 Dec 2026. |
| LinkedIn | https://www.linkedin.com/in/nainajangra/ | URL supplied by site; automated fetch returned HTTP **999** (anti-bot), including on 23 Dec 2026. **Manual verification pending.** |
| Instagram | https://www.instagram.com/nainajangra/ | Profile reachable (HTTP 200), but anonymous view did not expose bio/website link. **Manual verification pending.** |
| Blogger | https://nainajangra.blogspot.com/ | **Audited** via public blog and blog post pages; profile bio includes official portfolio URL. |
| DEV Community | https://dev.to/nainajangra2008 | **URL user-provided 23 Dec 2026.** Public profile HTTP 200; title `Naina - DEV Community`, profile description matches. Draft only; not a confirmed backlink. |
| Medium | https://medium.com/@jangra200806/about | **URL user-provided 23 Dec 2026.** Public About page text retrieved, showing `Naina Jangra`, bio and `https://naina-jangra.vercel.app/`; direct automated fetch returned HTTP 403 Cloudflare. Link `rel` not inspected; not a confirmed backlink. |
| Behance | https://www.behance.net/nainajangra | **URL user-provided 23 Dec 2026.** Automated public fetch returned HTTP 403; public content/link and manual verification pending. |
| Hashnode | https://hashnode.com/@NainaJangra | **URL user-provided 23 Dec 2026.** Public profile HTTP 200; title identifies `Naina (@NainaJangra)` on Hashnode, description matches, official domain present in HTML. Link `rel` not verified; not a confirmed backlink. |
| Quora | https://www.quora.com/profile/Naina-2130 | **URL user-provided 23 Dec 2026.** Automated fetch returned HTTP 403/Cloudflare and text fetch errored; manual verification pending. |
| Reddit | https://www.reddit.com/user/nainajangra2008/ | **URL user-provided 23 Dec 2026.** Direct fetch returned HTTP 200 JavaScript shell; text fetch showed a humanity challenge and JSON endpoints returned 403. Manual verification pending. |
| Pinterest | https://in.pinterest.com/nainajangra2008/ | **URL user-provided 23 Dec 2026.** Landing page HTTP 200 identifies `Naina`, but states the profile is private; bio/website link not publicly visible. Manual owner verification pending. |

**Profile collection count (23 Dec 2026):** 11 profiles tracked — **5 verified publicly accessible** (GitHub, Blogger, DEV Community, Medium, Hashnode) and **6 unverified / manual verification pending** (LinkedIn, Instagram, Behance, Quora, Reddit, Pinterest). No profile was promoted to a confirmed backlink; **0 confirmed backlinks** were established by this update.

> No user-provided URLs were added to the website `sameAs` schema and no website code, external profile or account was edited during this update.

---

## 2. GitHub audit — strongest existing profile, with two specific fixes

### Observed facts (22 Dec 2026, GitHub API)

- **Profile URL:** https://github.com/jangra200806-tech
- **Display name:** `Naina`
- **Bio:** `Turning Curiosity into Creativity | BCA Student | Exploring AI & Technology | Learning Today, Building Tomorrow`
- **Website field:** `https://naina-jangra.vercel.app/` ✅ correct official domain
- **Location:** `kaithal haryana`
- **Public repositories:** 9
- **Profile README repository:** `jangra200806-tech/jangra200806-tech` — exists; README includes:
  - Portfolio link (multiple times) to official site
  - LinkedIn link and email
  - Kaithal, Haryana, India; BCA at MDU University; training details
  - Services, skills, education, featured projects and links
  - Project links: Maa Mansa Devi Glass Work, Quizzy Class; LinkedIn, GitHub, portfolio
- **Blog-Agent** repo exists; **Portfolio** repo description is `PORTFOLIO`.
- **Portfolio repository homepage (verified 23 Dec 2026):** `https://naina-jangra.vercel.app/`; previous value was `https://naina-portfolio-blush.vercel.app`.

### Issues found

1. **Stale repo homepage URL (P0) — resolved 23 Dec 2026:** at the 22 Dec 2026 audit, GitHub API showed the `Portfolio` repository homepage was `https://naina-portfolio-blush.vercel.app` — an old/unofficial preview domain while the official domain is `https://naina-jangra.vercel.app/`. With explicit one-field approval, the homepage was updated on 23 Dec 2026:
   - GitHub PATCH response and subsequent authenticated/public API reads returned `https://naina-jangra.vercel.app/`.
   - The rendered repository page contained the new official URL and no longer contained the old preview URL.
   - Target `https://naina-jangra.vercel.app/` returned HTTP 200.
   - Repository name `Portfolio`, description `PORTFOLIO`, default branch `main`, display name, code and last push timestamp were unchanged; no commit or push was made.
2. **Display-name consistency (P1):** profile name is `Naina`; the official dual identity used on the portfolio is **Naina Devi (Naina Jangra)**. Update only the display name if desired; the README is already substantial and does not need a rewrite.
3. **Some project repo homepages are empty:** e.g. `Glass-work`, `maa-mansa-evi-glass-work-website` have no homepage field. These are optional secondary improvements; do not make bulk changes without checking each repo.
4. **No fake credentials seen:** the README describes education/training and AI tool experience as provided by the owner. Do not add certifications, employer claims or metrics not actually held.

### Recommended action

- **Do not rewrite the existing README unnecessarily.** It is one of the better assets.
- Completed with explicit approval on 23 Dec 2026: the `Portfolio` repo homepage was changed to `https://naina-jangra.vercel.app/` and verified via API/public page. No code, commit or push occurred.
- Still requiring separate approval:
  1. Optionally change GitHub display name to `Naina Devi (Naina Jangra)`.
  2. Optionally add official live homepage links to project repos where appropriate.
- Keep the profile website field as the official portfolio.

---

## 3. LinkedIn audit — blocked from automated view

- **Known profile URL:** https://www.linkedin.com/in/nainajangra/
- **Automated result:** HTTP 999 from LinkedIn (anti-bot/login protection). This is **not** a broken link finding. Rechecked 23 Dec 2026: still HTTP 999; **manual verification remains pending**.
- **What needs manual owner verification:**
  1. Profile **Contact info → Website** points to `https://naina-jangra.vercel.app/`.
  2. **Featured** section (if used) points to the official portfolio and has a clear custom title.
  3. Name/headline use the official identity consistently: Naina Devi (Naina Jangra), BCA student at MDU University, aspiring web developer/AI enthusiast/digital creator.
  4. Location is Kaithal, Haryana, India if location is displayed.
  5. About section contains the official portfolio link and no stale preview domain.
- **Do not** change a headline simply for the sake of changing it if it is already accurate. The Draft 04 article is ready for LinkedIn after approval.
- **Suggested website-field anchor context:** “Portfolio — Naina Devi (Naina Jangra)”.

---

## 4. Instagram audit — limited anonymous visibility

- **Known profile URL:** https://www.instagram.com/nainajangra/
- **Observed on 22 Dec 2026:** profile page returned HTTP 200; title/meta display `Naina Jangra (@nainajangra) • Instagram photos and videos`; anonymous page text showed 36 followers and 3 following; bio and external link were not visible through the anonymous request.
- **Recheck on 23 Dec 2026:** profile endpoint returned HTTP 200; anonymous view still did not expose bio or website link. **Manual verification remains pending.**
- **Assessment:** brand/referral channel, not a meaningful SEO backlink. Keep it only if it supports your visual/creative work.
- **Owner action:** verify the single link in bio resolves to the official site; keep display name consistent with `Naina Devi (Naina Jangra)` if you want entity consistency. Do not add unnecessary links or follow-for-follow schemes.

---

## 5. Blogger audit — working profile link, watch duplicate snippets

- **Blog URL:** https://nainajangra.blogspot.com/
- **Observed facts:**
  - Blog is live and titled **Naina Jangra**, with a welcome/description.
  - Blogger profile in the sidebar contains a bio ending with: **“Explore my portfolio: https://naina-jangra.vercel.app/”**.
  - Public posts dated 17 Dec 2026 include short summaries of portfolio articles, each marked **“Originally published on Naina Jangra's portfolio blog”** and linked to the corresponding portfolio article.
  - Sample post checked: `https://nainajangra.blogspot.com/2026/12/why-small-businesses-in-kaithal-need.html` — the post is a short excerpt with attribution link, not a full duplicate of the portfolio article.
- **Assessment:**
  - Good: existing profile/bio link, clear attribution back to portfolio, no invented claims.
  - Watch: post titles mirror portfolio articles and snippets are similar. Keep these as short summaries, or make each post meaningfully different, and review canonical/duplicate settings before posting full articles there. Do not publish the same full article with a self-canonical on Blogger and on the portfolio without a deliberate canonical plan.
  - Name in profile is **Naina Jangra**; consider adding **Naina Devi** as the display name/alias after approval.
  - Draft 05 (“Practical SEO Strategies for Beginners”) is prepared for Blogger, but publish only after deciding whether it is unique to Blogger or canonicalized to the portfolio.

---

## 6. User-provided profile URLs — collection and public checks (23 Dec 2026)

The account owner supplied seven exact profile URLs on 23 Dec 2026. They are marked **user-provided**; none was guessed or inferred. Public accessibility was checked read-only; no login, account access, profile edit or publishing occurred. Reachability or visibility of a profile URL does **not** establish a followed or confirmed backlink; link `rel` was not inspected.

| Platform | Exact user-provided profile URL | Public accessibility check | Content opportunity / pending caveat |
|---|---|---|---|
| DEV Community | https://dev.to/nainajangra2008 | **Verified publicly accessible:** HTTP 200; title `Naina - DEV Community`; profile description matches the BCA/AI/web-development bio. Official domain was not found in the initial HTML; link `rel` not inspected. | Draft 01 ready; approval required before publishing. |
| Medium | https://medium.com/@jangra200806/about | **Public About content verified via text retrieval:** displayed `Naina Jangra`, bio and `https://naina-jangra.vercel.app/`. Direct automated request returned HTTP 403 Cloudflare; link attributes/`rel` not inspected. | Draft 02 ready; approval required. Not a confirmed backlink. |
| Hashnode | https://hashnode.com/@NainaJangra | **Verified publicly accessible:** HTTP 200; title identifies `Naina (@NainaJangra)` on Hashnode; description matches and official domain is present in HTML. Link `rel` not inspected. | Draft 03 ready; approval required. |
| Behance | https://www.behance.net/nainajangra | **Unverified:** automated public fetch returned HTTP 403; content/link not visible. Manual owner check pending. | Add official website and project showcase only after approval and verification. |
| Quora | https://www.quora.com/profile/Naina-2130 | **Unverified:** automated fetch returned HTTP 403/Cloudflare and text retrieval errored. Manual owner check pending. | Helpful answers only; low priority. |
| Reddit | https://www.reddit.com/user/nainajangra2008/ | **Unverified:** direct fetch returned HTTP 200 JavaScript shell; text fetch showed “Prove your humanity” challenge; about/JSON endpoints returned 403 and old.reddit redirected to login. Manual owner check pending. | Community participation only; follow subreddit rules. |
| Pinterest | https://in.pinterest.com/nainajangra2008/ | **Unverified / private:** landing page returned HTTP 200 identifying `Naina` but said “This profile is private — Only approved followers can view their profile, Pins, boards, followers and following lists.” No public bio or website link visible. Owner check pending. | Visual/referral channel only; confirm profile visibility and any website link before planning. |

**Verified/unverified count for this collection:** 11 profiles total — **5 verified publicly accessible** (GitHub, Blogger, DEV Community, Medium, Hashnode) and **6 unverified / manual verification pending** (LinkedIn, Instagram, Behance, Quora, Reddit, Pinterest). **No confirmed backlinks added**; all link `rel` attributes remain unverified.

These URLs are recorded locally only; no website `sameAs`/schema or external profile was edited. Only add a verified URL to `Person.sameAs` if the owner approves a website code change.

---

## 7. Overall profile consistency findings

### What is already good

- Official portfolio URL is present on GitHub (website field + README), Blogger profile bio, and the portfolio's verified `sameAs` schema includes GitHub, LinkedIn, Instagram and Blogger.
- The GitHub Portfolio repository homepage was corrected to `https://naina-jangra.vercel.app/` on 23 Dec 2026 and verified through GitHub API plus the rendered repository page. No code/commit/push or display-name change occurred.
- The GitHub README already positions Naina as a BCA student at MDU University in Kaithal, Haryana, learning AI/generative AI and web development, with real projects and contact email.
- Blogger posts correctly credit the original portfolio articles.
- Seven user-provided profile URLs are now recorded. DEV Community, Medium and Hashnode profiles are publicly accessible in addition to GitHub and Blogger.
- No fake reviews, paid followers or fabricated credentials were found.

### Fix list (ranked)

| Priority | Platform | Fix | Status / approval needed before editing |
|---|---|---|---|
| P0 | GitHub | Replace old `naina-portfolio-blush.vercel.app` repo homepage with official domain | **Completed and verified 23 Dec 2026** under explicit one-field approval; no code/commit/push |
| P1 | LinkedIn | Manually verify website/featured link points to official domain | Pending owner manual check; automated fetch HTTP 999 |
| P1 | Instagram | Manually verify link in bio points to official domain | Pending owner manual check; anonymous view did not expose bio/website link |
| P1 | GitHub | Optionally align display name to `Naina Devi (Naina Jangra)` | Approval required; unchanged on 23 Dec 2026 |
| P1 | Blogger | Optionally add `Naina Devi` alias in display name; review duplicate/canonical plan | Approval required |
| P1 | Profiles | Seven user-provided URLs recorded; 5 publicly accessible verified and 6 unverified/manual pending overall | Collection done 23 Dec 2026; remaining profile edits/verifications need approval or owner check |
| P2 | Behance | Verify profile/link manually, then add official website and project showcase | Approval required; automated fetch HTTP 403 |
| P2 | Quora / Reddit | Manually verify user-provided profiles; participate helpfully only after approval | Approval required; automated access blocked/challenged |
| P2 | Pinterest | Confirm profile visibility and any website/bio link manually | Owner check pending; profile page currently private |
| P2 | GitHub project repos | Add live homepages for glass/salon/project repos where missing | Approval required |

**Do not rewrite profiles that are already accurate.** Focus on stale links, missing official links, and naming consistency. Profile accessibility verification is not a claim that any link is a confirmed followed backlink.
