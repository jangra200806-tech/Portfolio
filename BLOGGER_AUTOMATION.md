# Blogger Automation - 4 Posts per Week

## Schedule

- Vercel Cron in `vercel.json`: `0 5 * * 1,3,5,0` UTC
- Equivalent to **10:30 AM IST on Monday, Wednesday, Friday and Sunday**
  (`Asia/Kolkata`) - 4 posts per week
- Endpoint: `/api/auto-post`
- One post per scheduled IST date (`run_key = YYYY-MM-DD`). A duplicate run for
  the same date returns `already_published_today`.
- A failed publish reuses the draft already created for that IST date instead
  of creating a second draft.
- Code also enforces a ceiling of 4 **published** posts per Mon-Sun IST week
  (`weekly_limit_reached`) so extra or accidental runs cannot exceed the weekly
  target.
- The old GitHub Actions schedules were removed so only this job publishes.

Vercel Cron always uses UTC. On the Hobby plan, execution starts at any point
within the scheduled UTC hour, so the production invocation window is
**10:30 AM - 11:29 AM IST** on the four scheduled days. Every invocation still
lands on the intended IST date.

## Live-publishing approval gates

There are two independent gates, and both only accept the exact value `true`:

1. `AUTO_PUBLISH_ENABLED=true` enables live publishing for **manual POST**
   requests. It must be set in the Vercel Production environment and followed
   by a new deployment (Vercel does not apply env changes to existing
   deployments).
2. `CRON_AUTOMATION_ENABLED=true` additionally enables **Vercel Cron** (`GET`)
   runs. Both gates must be true for scheduled publishing to work.

This lets a single approved manual live test run with `AUTO_PUBLISH_ENABLED=true`
while the recurring 4-post weekly schedule stays disabled because
`CRON_AUTOMATION_ENABLED` is unset/false.

If `AUTO_PUBLISH_ENABLED` is missing, `false`, or any value other than `true`,
`/api/auto-post` returns HTTP 200 with `skipped: true` and
`reason: "auto_publish_disabled"`. A scheduled GET run that reaches the handler
while `CRON_AUTOMATION_ENABLED` is not true returns HTTP 200 with `skipped: true`
and `reason: "cron_automation_disabled"`. Neither case creates history, a
Blogger draft, a post or a notification.

**Keep both gates off until explicitly approved.** For a single approved manual
test, set only `AUTO_PUBLISH_ENABLED=true`, redeploy, validate, and send one
`POST` request. Disable it again after the test. To later activate the regular
4-post weekly schedule, set `CRON_AUTOMATION_ENABLED=true` as well and redeploy;
`?action=validate` reports `ready_for_live: true` only when the checks pass and
both gates are enabled.

## Endpoint

```bash
# Read-only diagnostics (no writes, no publishing)
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://naina-jangra.vercel.app/api/auto-post?action=validate"

# Safe dry run: generates an article + picks images in memory and returns a
# preview. Does NOT save history, create a Blogger draft, notify or publish.
curl -X POST -H "Authorization: Bearer $CRON_SECRET" \
  "https://naina-jangra.vercel.app/api/auto-post?action=preview"

# Non-publishing check that history storage can write and read back. This only
# updates the internal state draft (never an article and never a live post).
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://naina-jangra.vercel.app/api/auto-post?action=probe"

# Approved live run only (requires AUTO_PUBLISH_ENABLED=true in the deployment;
# POST is treated as a manual run and does not require CRON_AUTOMATION_ENABLED)
curl -X POST -H "Authorization: Bearer $CRON_SECRET" \
  "https://naina-jangra.vercel.app/api/auto-post"

# Safe retry of the same IST date: skips if already published, or reuses that
# date's existing draft instead of creating a second one.
```

Vercel Cron calls the same URL with `GET` and the
`Authorization: Bearer <CRON_SECRET>` header automatically when `CRON_SECRET`
is configured in the project. A scheduled `GET` run requires both
`AUTO_PUBLISH_ENABLED=true` and `CRON_AUTOMATION_ENABLED=true`; a manual live
run uses `POST` and requires only `AUTO_PUBLISH_ENABLED=true`.

## Scheduled flow

1. Check the gates before reading or writing anything when running live:
   `AUTO_PUBLISH_ENABLED` for every live run, plus `CRON_AUTOMATION_ENABLED` for
   scheduled GET (Vercel Cron) runs.
2. Read history from Supabase `site_settings.ai_agent` when available. If
   Supabase is not server-writable, read the internal Blogger state draft
   `__naina_auto_post_state_v1__` automatically.
3. Stop if today's IST `run_key` is already marked `published`, or if 4 posts
   are already published in this IST week.
4. Run a writable-history preflight and readback before touching Blogger. If
   the active backend cannot be written, the run fails safely without
   publishing.
5. Reuse today's existing draft when a previous publish attempt failed.
6. Select the least-used category and an unused curated topic; fall back to a
   validated AI-generated topic after the curated backlog is exhausted.
7. Research the topic with SerpAPI (related questions/searches/top titles only;
   no copied facts or snippets).
8. Generate an original long-form article with Groq. The chat model is selected
   from the models actually available to the API key (with `GROQ_MODEL` as an
   optional override), and a later preferred model is tried if a model is
   unavailable. Validate word count, H2/H3 structure, title/keyword, 3-5 labels,
   metadata lengths, unsupported statistics/claims and duplicate titles before
   publishing. Headline capitalization and overlong/undersized meta descriptions
   are normalized deterministically.
9. Fetch two Pixabay images (cover + inline) as optional search candidates.
   Upload them to Cloudinary when a valid `CLOUDINARY_URL` is configured. Raw
   Pixabay `/get/` URLs are never published directly because they are
   hotlink-protected and expire with HTTP 400; when Cloudinary is unavailable or
   upload fails, stable bundled category images on the site are used instead.
   Both images have descriptive alt text. Standalone images are removed from
   model HTML.
10. Add up to two relevant internal links to existing live Blogger posts when
    at least two meaningful tokens match and titles are not near-duplicates. If
    no relevant post matches, no link block is added.
11. Fresh duplicate check against Blogger live + article drafts immediately
    before draft creation. The internal state draft is excluded.
12. Create one Blogger draft, save its `post_id` in history, publish it LIVE,
    then verify `status=LIVE` and the public URL.
13. Persist the final record and send a success/failure notification.

## Source files

- `api/auto-post.js` - Vercel Cron handler, approval gate, preview mode, weekly
  cap, workflow, validation and publishing
- `api/_lib/blogger.js` - Blogger API v3 wrapper, OAuth alias resolution, retries metadata
- `api/_lib/blog-topics.js` - curated seven-category topic backlog and rotation
- `api/_lib/blog-automation.js` - text/HTML helpers, validation, internal-link
  selection, image HTML, redaction and IST date/week keys
- `api/_lib/automation-store.js` - history routing (Supabase preferred, Blogger state fallback)
- `api/_lib/blogger-state.js` - compact state storage in a reserved internal draft
- `api/_lib/notify.js` - ntfy/webhook/Telegram/Resend notifications
- `api/_lib/cloudinary.js` - image hosting
- `vercel.json` - four-day UTC schedule, 60s function duration, routing

## Environment variables

Required for the automation (server-side only):

| Variable | Purpose |
| --- | --- |
| `AUTO_PUBLISH_ENABLED` | Manual live-publishing approval gate; only exact value `true` enables live publishing |
| `CRON_AUTOMATION_ENABLED` | Scheduled Vercel Cron gate; only exact value `true` (together with `AUTO_PUBLISH_ENABLED=true`) enables scheduled live publishing |
| `CRON_SECRET` | Protects the endpoint; Vercel Cron sends it as Bearer |
| `GROQ_API_KEY` | Article + fallback topic generation |
| `SERPAPI_KEY` | Topic research signals |
| `PIXABAY_API_KEY` | Cover and inline images |
| `GOOGLE_CLIENT_ID` | Blogger OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Blogger OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | Blogger OAuth refresh token |
| `BLOGGER_BLOG_ID` | Target Blogger blog |

History storage (one writable backend is required at runtime):

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) | Optional preferred history backend; requires `UPDATE/SELECT` privileges on `site_settings` and read access to blog posts |
| `GOOGLE_*` + `BLOGGER_BLOG_ID` | Blogger credentials above also power the automatic internal-draft history fallback when Supabase is read-only |

`SUPABASE_KEY` / `SUPABASE_ANON_KEY` may be a publishable key for portfolio reads;
it is not sufficient for server history writes. The automation prefers Supabase
automatically once a server-writable key and the required table privileges are
verified.

Images and research:

| Variable | Purpose |
| --- | --- |
| `CLOUDINARY_URL` | Optional image hosting as `cloudinary://api_key:api_secret@cloud_name`; a placeholder or invalid value is skipped and bundled category images on the site are used (raw Pixabay URLs are never published) |

Notifications (at least one):

| Variable | Purpose |
| --- | --- |
| `NTFY_TOPIC` | Default ntfy.sh notification topic |
| `NOTIFY_WEBHOOK_URL` | Slack/Discord/generic webhook |
| `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` | Telegram message |
| `RESEND_API_KEY` + `ALERT_EMAIL_TO` (+ `ALERT_EMAIL_FROM`) | Email |

Optional:

- `GROQ_MODEL` (auto-selected from available Groq chat models when unset)
- `SITE_URL` (default `https://naina-jangra.vercel.app`)
- `NTFY_URL` (default `https://ntfy.sh`)

The Blogger wrapper also accepts the existing Vercel aliases `CLIENT_ID`,
`clientid`, `secretclient`, `GOOGLE_CLIENT_ID_SECRET`, and `RefreshToken`.

## History

Preferred storage is Supabase `public.site_settings.ai_agent`. When that row is
not writable with the configured server credentials, history is stored in a
reserved Blogger draft titled `__naina_auto_post_state_v1__` (gzip+base64 JSON in
the draft body, never published or indexed). Do not delete or publish that
internal draft while it is the active history backend.

Both backends keep the same state shape:

- `history`: one latest record per IST `run_key` (last 120), including post ID,
  URL, status, category, focus keyword, metadata, labels, internal links,
  images, research signals, verification and notification result.
- `logs`: last 120 redacted run log entries.
- `last_run`, `last_status`, `last_url`, `last_post_id`, `last_error`.
- schedule metadata: `per_week: 4`, `publish_days_ist`, `cron_schedule_utc`.

The validation endpoint reports the active `backend` (`supabase` or
`blogger-draft`), the approval gate status and the exact schedule. `?action=probe`
verifies write + readback on that backend without publishing.

## Notes / platform limits

- Blogger API v3 does not expose a post "Search Description" / meta-description
  field. `meta_description` is generated, validated, stored in history and
  returned by the endpoint; set it per post in Blogger's UI only if desired.
- Blogger's post title is the article's H1; the body intentionally avoids a
  second H1 and uses H2/H3 sections.
- If Cloudinary credentials are missing/invalid or an upload fails, the bundled
  category images hosted on the portfolio site are used so Blogger posts never
  contain fragile Pixabay hotlink URLs; the article still publishes.
- Vercel Cron schedules use UTC. Vercel Hobby cron executions may start later
  within the scheduled hour. The run key is always the IST date.
- `?action=preview` never writes history or publishes, but it does call Groq,
  SerpAPI (when configured) and Pixabay. `?action=probe` updates the internal
  history state draft only, never an article or a live post.
