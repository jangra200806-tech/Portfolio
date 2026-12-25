# Task 7 — Automation, Link Checking and Weekly Reporting

**Scope:** Local, read-only/assistive tooling inside `review/offpage/` only.  
**No website code, deployment config, Blogger automation, database, admin panel or external account was changed.**  
**No outbound action is automated.**

## 1. What was built

| Tool | Purpose | How to run | Output | Outbound actions |
|---|---|---|---|---|
| `review/offpage/tools/live-site-audit.js` | Repeatable read-only live SEO audit of the portfolio: statuses, sitemap, titles, descriptions, canonicals, robots meta, Open Graph URL, h1 count, JSON-LD, same-site links/assets, robots.txt, llms.txt, protected API and 404 checks | `node review/offpage/tools/live-site-audit.js` | `review/offpage/evidence/live-site-audit.json` | **None** |
| `review/offpage/tools/backlink-tracker.js` | Validates tracking CSV; optionally checks populated Live Backlink URLs with plain GET requests; generates a weekly markdown report from CSV + evidence | `node review/offpage/tools/backlink-tracker.js --check --report` or `--validate` / `--report` | `review/offpage/evidence/backlink-check.json`, `review/offpage/reports/weekly-seo-report-YYYY-MM-DD.md` | **None** |

Both scripts use only Node.js built-ins. They do not log in, fill forms, send email, publish, edit profiles, bypass CAPTCHA, use browser bots, or change the CSV.

## 2. First automation run — 22 December 2026

### Live website audit

- Pages checked: **19**
- Checks passed: **162**
- Checks failed: **0**
- Same-site links/assets checked: **63**
- Broken same-site links/assets: **0**
- Sitemap URLs: **19**, all HTTP 200
- Live evidence stored at `review/offpage/evidence/live-site-audit.json`

### Tracker validation

- CSV rows: **25**
- Headers: exact match to the required 12 columns
- Validation errors: **0**
- Warnings: **0**
- Status counts: Research Pending **7**, Draft Ready **5**, Approval Required **5**, Submitted **0**, Published **5**, Verified **0**, Rejected **3**

### Live backlink URL checks

Only the 5 unique URLs present in the CSV `Live Backlink URL` column were requested.

| Website | URL | HTTP | Automated classification | Note |
|---|---|---:|---|---|
| GitHub — Profile | https://github.com/jangra200806-tech | 200 | Reachable | Website field already official URL (verified via GitHub API); page HTML contains portfolio domain |
| GitHub — Portfolio repository homepage | https://github.com/jangra200806-tech/Portfolio | 200 | Reachable | **Stale homepage field still needs correcting** to official domain; not counted as verified official-domain backlink |
| LinkedIn — Profile | https://www.linkedin.com/in/nainajangra/ | 999 | Manual verification required (anti-bot/access block) | Not evidence of a broken link; owner must verify while logged in |
| Instagram — Profile | https://www.instagram.com/nainajangra/ | 200 | Reachable | Anonymous page HTML contains portfolio domain, but bio/website link exposure and `rel` are not proven; owner verification still recommended |
| Blogger — Blog/Profile | https://nainajangra.blogspot.com/ | 200 | Reachable | Profile bio displays official portfolio URL; `rel` not verified |

**Summary:** 5 unique live URLs checked; **4 reachable, 1 blocked/manual verification, 0 broken/error**. Reachable is **not** the same as a verified followed backlink. No `rel` attributes were asserted as follow.

Weekly report generated: `review/offpage/reports/weekly-seo-report-2026-12-22.md`

## 3. Weekly workflow (human in the loop)

Suggested cadence: **once a week**, same day each week (for example Friday afternoon). Takes about 15–20 minutes.

1. **Run the live audit**
   ```powershell
   node review/offpage/tools/live-site-audit.js
   ```
   - If checks fail, open `evidence/live-site-audit.json`, inspect failures and fix only with approval.
   - Do not automatically modify code or deploy from the script.

2. **Update the tracker manually**
   - Edit `review/offpage/backlink-tracking.csv` only after an action really happened.
   - Use only the agreed statuses:
     - `Research Pending` — still researching; no draft/action ready
     - `Draft Ready` — article/draft exists locally; not submitted/published
     - `Approval Required` — outreach/submission prepared; waiting for explicit approval
     - `Submitted` — actually sent/submitted (record date)
     - `Published` — live page/article exists (record live URL)
     - `Verified` — opened live URL and confirmed the target link exists
     - `Rejected` — rejected by target, paused, incompatible, or no longer pursued
   - Do not mark `Verified` based only on HTTP 200. Confirm the link is visible on the live page (and check `rel` if relevant).
   - Leave Domain Authority blank unless you have a reliable, dated source.

3. **Run the tracker check and report**
   ```powershell
   node review/offpage/tools/backlink-tracker.js --check --report
   ```
   - Review the console output and `evidence/backlink-check.json`.
   - Read the new report under `review/offpage/reports/`.
   - If a live URL returns 401/403/429/999, mark it for manual verification, not as broken.

4. **Do the manual checks**
   - Log in to LinkedIn/Instagram when you choose to verify profile-field links.
   - Confirm the GitHub repo homepage correction after approval.
   - Check new live backlinks in the browser/page source and record exact verification date and notes.

5. **Plan the next week**
   - Pick at most 1–2 next actions:
     - approve/fix a stale profile link
     - publish one ready article (after approval)
     - send one approved pitch and log it
     - improve one existing portfolio page/article
     - manually verify one live link
   - Do not batch-submit everywhere or generate lots of thin posts.

## 4. Intentionally NOT automated

These remain manual and require explicit approval where they affect external accounts or the website:

- Submitting forms or articles on any platform
- Sending outreach or follow-up emails/messages
- Publishing, editing or deleting external profiles/posts
- Editing the website, sitemap, metadata, admin panel, Supabase, Blogger automation or Vercel config
- Logging into accounts, bypassing CAPTCHA/anti-bot controls or using bots
- Creating accounts/duplicate profiles
- Buying backlinks, sponsored posts or paid placements
- Changing CSV statuses automatically
- Sending mass comments, DMs, Reddit/Quora posts or link drops

## 5. Suggested next 4 weekly runs

| Week | Focus | Output |
|---|---|---|
| Week 1 (immediate) | Fix approved profile issues (GitHub stale homepage/name; verify LinkedIn/Instagram links); provide missing exact profile URLs | Updated CSV + clean live check |
| Week 2 | Publish 1–2 approved original articles on existing accounts; add portfolio link in author bio; verify live backlink URL + rel | New Published/Verified rows |
| Week 3 | Send 1–2 approved pitches (best fit first: Smashing/ALA or Hongkiat if tutorial ready); log Submitted date | Outreach status updated |
| Week 4 | Review Search Console/Bing (manual), publish next approved article, update one existing page; rerun tracker + audit | New weekly report + 30-day review |

**Reminder:** Do not deploy or commit website/Privacy Policy changes as part of this off-page work without separate explicit approval. The tools above are local/read-only and live outside the public deployment directories (`review/` is ignored by `.vercelignore`).
