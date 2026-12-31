# Off-Page SEO Working Folder

**Owner:** Naina Jangra — https://naina-jangra.vercel.app/  
**Prepared:** 22 December 2026 · **Phase 2 update:** 24 December 2026  
**Status:** Phase 1 audit/research/drafts complete; Phase 2 profile audit, selected article drafts, Behance/Pinterest drafts, additional guest-opportunity research, tracker evidence and weekly monitoring report complete. **No external action taken.** Every publication, profile edit, pitch or submission needs explicit approval first.

> This folder lives under `review/`, which is ignored by `.vercelignore` and is not part of the public website. Website code, Supabase/database, admin panel, Blogger automation and the pending Privacy Policy changes were not modified.

> **Status update (31 Dec 2026):** The portfolio identity/case-study update is deployed (`18a9e78`), GitHub repository README/metadata/topics/broken-URL cleanup/archive were applied via the GitHub API (`a247de5` README commit), and IndexNow accepted 25 production URLs (HTTP 200 OK). Profile fields/social links/pins, LinkedIn and Google Search Console actions remain manual. Latest read-only weekly report: `reports/weekly-seo-report-2026-12-31.md`. Current consolidated handover: `docs/NAINA_JANGRA_SEO_DIGITAL_PR_FINAL_REPORT.md`.

## Start here

| Task | File |
|---|---|
| Final overview + 30-day plan | [`08_FINAL_REPORT.md`](08_FINAL_REPORT.md) |
| 1. Website SEO audit | [`01_WEBSITE_SEO_AUDIT.md`](01_WEBSITE_SEO_AUDIT.md) |
| 2. Verified backlink opportunities | [`02_BACKLINK_OPPORTUNITIES.md`](02_BACKLINK_OPPORTUNITIES.md) |
| 3. Existing profile audit | [`03_PROFILE_AUDIT.md`](03_PROFILE_AUDIT.md) |
| 4. Six ready article drafts | [`articles/`](articles/) — files 01–06 |
| 5. Ten targets + five outreach drafts | [`05_GUEST_POST_OUTREACH.md`](05_GUEST_POST_OUTREACH.md) |
| 6. Backlink tracking spreadsheet | [`backlink-tracking.csv`](backlink-tracking.csv) |
| 7. Safe automation + first weekly report | [`07_AUTOMATION_AND_WEEKLY_REPORT.md`](07_AUTOMATION_AND_WEEKLY_REPORT.md) and [`reports/`](reports/) |

## Phase 2 — 24 December 2026

| Task | File |
|---|---|
| 1–3. Audit 11 profiles, identify missing links, optimization instructions | [`10_PHASE2_PROFILE_AUDIT_AND_LINK_PLAN.md`](10_PHASE2_PROFILE_AUDIT_AND_LINK_PLAN.md) |
| 4–5. Selected best 3 drafts (DEV/Medium/Hashnode) + natural contextual links | [`articles/01`](articles/01-building-portfolio-with-vercel.md), [`articles/02`](articles/02-digital-marketing-with-ai-journey.md), [`articles/03`](articles/03-ai-tools-for-seo.md) — draft only |
| 6. Behance project description + Pinterest pin descriptions | [`drafts/behance-project-description.md`](drafts/behance-project-description.md), [`drafts/pinterest-pin-descriptions.md`](drafts/pinterest-pin-descriptions.md) |
| 7. 10 additional verified free guest-post opportunities | [`11_PHASE2_ADDITIONAL_GUEST_POSTS.md`](11_PHASE2_ADDITIONAL_GUEST_POSTS.md) |
| 8. Tracker updated with actual evidence | [`backlink-tracking.csv`](backlink-tracking.csv) — 39 rows, exact 12 columns; validation 0 errors / 2 expected warnings |
| 9. Weekly backlink monitoring report | [`reports/weekly-backlink-monitoring-2026-12-24.md`](reports/weekly-backlink-monitoring-2026-12-24.md) |
| Evidence | [`evidence/phase2-profile-audit.json`](evidence/phase2-profile-audit.json), [`evidence/phase2-guest-opportunities.json`](evidence/phase2-guest-opportunities.json), [`evidence/backlink-check.json`](evidence/backlink-check.json) |

**Phase 2 approval queue — first 3 recommended placements (nothing executed):**
1. DEV Community profile — add missing website field `https://naina-jangra.vercel.app/`.
2. Blogger profile bio — turn plain-text portfolio URL into a clickable anchor.
3. LinkedIn profile — owner manually verify website/Featured link; edit only if missing/stale and approved.

## Phase 1 historical priorities (already addressed/superseded)

The Phase 1 list below is retained for history. GitHub repo homepage and profile URLs were handled in Phase 1; see the Phase 2 approval queue above and [`10_PHASE2_PROFILE_AUDIT_AND_LINK_PLAN.md`](10_PHASE2_PROFILE_AUDIT_AND_LINK_PLAN.md) for current priorities.

1. **P0:** approve replacement of the GitHub `Portfolio` repo homepage `https://naina-portfolio-blush.vercel.app` with `https://naina-jangra.vercel.app/`.
2. Manually check LinkedIn website/Featured link and Instagram bio link while logged in.
3. Send the exact profile URLs for **DEV Community, Medium, Hashnode, Behance, Quora and Reddit** if you want them audited (no guesses were added).
4. Approve original articles one at a time; do not cross-post identical text without a canonical plan.
5. Keep InfoQ on hold until technical/production evidence is stronger; test Linux Handbook commands/screenshots on Linux before any pitch.

## Weekly read-only commands

```powershell
node review/offpage/tools/live-site-audit.js
node review/offpage/tools/backlink-tracker.js --check --report
```

- `live-site-audit.js` only reads public pages and writes `evidence/live-site-audit.json`.
- `backlink-tracker.js` validates the CSV, optionally checks populated live URLs with plain GET requests, and writes `evidence/backlink-check.json` plus a dated report in `reports/`.
- Neither tool logs in, edits profiles, sends email, submits forms, publishes content, changes the CSV or performs any outbound action.

## Rules

- Never buy links, paid guest posts or sponsored placements.
- No bots, fake engagement, mass submissions, CAPTCHA bypass or automated posting.
- Leave Domain Authority blank unless a reliable dated source is available; no DA numbers were invented.
- A 200 response is not proof of a followed backlink. Check the live page and `rel` manually before marking **Verified**.
- Status values in the CSV: `Research Pending`, `Draft Ready`, `Approval Required`, `Submitted`, `Published`, `Verified`, `Rejected`.
- The pending Privacy Policy `/privacy-policy` deployment is a separate approval item and is not changed by this off-page work.
