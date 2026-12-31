# Blogger Phase — Manual Checklist (Naina Jangra)

**Prepared:** 31 December 2026  
**Status:** NOT APPLIED — manual only. No Blogger content, profile, theme, automation or schedule was changed.  
**Official blog:** https://nainajangra.blogspot.com/  
**Official portfolio:** https://naina-jangra.vercel.app/  
**Primary identity:** Naina Jangra (alternate/earlier-name reference: Naina Devi only where needed)

**Preserve:** existing Blogger posts/content, existing automation, blog URL, username and the schedule `0 5 * * 1,3,5,0` UTC (Monday, Wednesday, Friday, Sunday at 10:30 AM IST).

---

## 1. What was verified earlier

From the 24 December 2026 off-page audits:

- Blogger returned HTTP 200; blog title identifies **Naina Jangra**.
- The public sidebar/profile bio contains the official portfolio URL as **plain text only** — 0 clickable portfolio anchors were observed in the public HTML.
- Existing posts are short credited summaries of portfolio articles; keep them distinct to avoid duplicate content. Do not paste full portfolio articles into Blogger without a canonical/duplication decision.
- Exact manual plan is also in `review/offpage/10_PHASE2_PROFILE_AUDIT_AND_LINK_PLAN.md` sections 4 and 6.

**Re-verify publicly before editing** because the 31 Dec 2026 fetch attempt timed out; the 24 Dec 2026 evidence is the latest confirmed public check in the repo.

---

## 2. Profile bio — make the portfolio URL clickable (manual)

1. Log in to the existing Blogger account and open the Blogger profile/bio editor.
2. Confirm the display name is **Naina Jangra**; do not change the blog URL/username.
3. Current/expected bio line includes: `Explore my portfolio: https://naina-jangra.vercel.app/`
4. If the bio field accepts HTML, use:
   ```html
   Explore my portfolio: <a href="https://naina-jangra.vercel.app/">Naina Jangra — portfolio</a>
   ```
   If HTML is not accepted, use plain text:
   ```text
   Explore my portfolio: Naina Jangra — https://naina-jangra.vercel.app/
   ```
5. Save and open the public blog in a logged-out/incognito window.
6. In the public HTML, confirm an actual `<a href="https://naina-jangra.vercel.app/">...</a>` appears. Record any `rel` attribute observed.
7. If Blogger strips the anchor, do **not** force it and do **not** claim a backlink. Keep the plain-text URL and note that this field does not support an anchor.

**Only after an anchor is observed:** update the tracking notes for `Blogger — Blog/Profile` and record the exact evidence. A 200 response alone is not proof of a followed backlink.

---

## 3. Existing posts — preserve and cross-link carefully

1. Do not delete, rewrite or change publish dates of existing Blogger posts.
2. Do not touch the scheduling config; keep `0 5 * * 1,3,5,0` UTC (Mon/Wed/Fri/Sun, 10:30 AM IST).
3. When separately approved, add at most one relevant contextual link per existing summary post to its matching portfolio article or case study, using natural anchor text:
   - Project summaries → relevant `/projects/<case-study>` page
   - SEO/AI learning summaries → matching portfolio blog article
   - Profile bio/sidebar → `https://naina-jangra.vercel.app/`
4. Do not publish full duplicate copies of portfolio articles on Blogger. If a full original Blogger article is planned, decide first whether it is unique to Blogger or needs canonical handling.
5. Do not publish the Draft 05 Blogger article until the duplication/canonical decision is approved.

---

## 4. Post-edit verification

- [ ] Public blog returns HTTP 200.
- [ ] Sidebar/profile bio shows clickable `<a href="https://naina-jangra.vercel.app/">` (or plain text documented if not supported).
- [ ] Existing blog posts and dates are unchanged.
- [ ] Blog title/identity displays **Naina Jangra**.
- [ ] Portfolio footer/blog author markup still links to Blogger with `rel="me"` (already live).
- [ ] Automation schedule remains `0 5 * * 1,3,5,0` UTC and original content is preserved.
- [ ] Run a read-only live audit and update tracking notes only with observed evidence.

---

## 5. Approval boundary

Blogger remote edits require separate explicit owner approval. This checklist does not authorize publishing, theme changes, automation changes, password changes or schedule changes.
