# Daily Blogger Automation

## Schedule

- Vercel Cron in `vercel.json`: `0 5 * * *` UTC
- Equivalent to **10:30 AM IST daily** (`Asia/Kolkata`)
- One post per IST date; duplicate runs return `already_published_today`
- Endpoint: `/api/auto-post`

The old GitHub Actions schedules were removed so only this job publishes daily.

## Endpoint

```bash
# Read-only diagnostics (no writes, no publishing)
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://naina-jangra.vercel.app/api/auto-post?action=validate"

# Non-publishing check that history storage can write and read back
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://naina-jangra.vercel.app/api/auto-post?action=probe"

# Manual run / test article
curl -X POST -H "Authorization: Bearer $CRON_SECRET" \
  "https://naina-jangra.vercel.app/api/auto-post"

# Safe retry of the same IST day: skips if already published, or reuses today's
# existing draft instead of creating a second one.
```

Vercel Cron calls the same URL with `GET` and the `Authorization: Bearer <CRON_SECRET>`
header automatically when `CRON_SECRET` is configured in the project.

## Daily flow

1. Read history from Supabase `site_settings.ai_agent` when available. If
   Supabase is not server-writable, read the internal Blogger state draft
   `__naina_auto_post_state_v1__` automatically.
2. Run a writable-history preflight and readback before touching Blogger. If the
   active backend cannot be written, the run fails safely without publishing.
3. Stop if today's IST `run_key` is already marked `published`.
4. Reuse today's existing draft when a previous publish attempt failed.
5. Select the least-used category and an unused curated topic; fall back to a
   validated AI-generated topic after the 49-topic backlog is exhausted.
6. Research the topic with SerpAPI (related questions/searches/top titles only;
   no copied facts or snippets).
7. Generate an original long-form article with Groq. The chat model is selected
   from the models actually available to the API key (with `GROQ_MODEL` as an
   optional override), and a later preferred model is tried if a model is
   unavailable. Validate word count, H2/H3 structure, title/keyword, 3-5 labels,
   metadata lengths, unsupported statistics/claims and duplicate titles before
   publishing. Headline capitalization and overlong/undersized meta descriptions
   are normalized deterministically.
8. Fetch two Pixabay images (cover + inline). Upload them to Cloudinary when a
   valid `CLOUDINARY_URL` is configured; otherwise use the Pixabay image URL (or
   a curated category image as the final fallback). Both images have descriptive
   alt text. Standalone images are removed from model HTML.
9. Fresh duplicate check against Blogger live + article drafts immediately
   before draft creation. The internal state draft is excluded.
10. Create one Blogger draft, save its `post_id` in history, publish it LIVE,
    then verify `status=LIVE` and the public URL.
11. Persist the final record and send a success/failure notification.

## Source files

- `api/auto-post.js` - Vercel Cron handler, workflow, validation and publishing
- `api/_lib/blogger.js` - Blogger API v3 wrapper, OAuth alias resolution, retries metadata
- `api/_lib/blog-topics.js` - curated seven-category topic backlog and rotation
- `api/_lib/blog-automation.js` - text/HTML helpers, validation, image HTML, redaction
- `api/_lib/automation-store.js` - history routing (Supabase preferred, Blogger state fallback)
- `api/_lib/blogger-state.js` - compact state storage in a reserved internal draft
- `api/_lib/notify.js` - ntfy/webhook/Telegram/Resend notifications
- `api/_lib/cloudinary.js` - image hosting
- `vercel.json` - daily UTC schedule, 60s function duration, routing

## Environment variables

Required for the automation (server-side only):

| Variable | Purpose |
| --- | --- |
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
| `CLOUDINARY_URL` | Optional image hosting as `cloudinary://api_key:api_secret@cloud_name`; a placeholder or invalid value is skipped and Pixabay URLs are used |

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
  URL, status, category, focus keyword, metadata, labels, images, research
  signals, verification and notification result.
- `logs`: last 120 redacted run log entries.
- `last_run`, `last_status`, `last_url`, `last_post_id`, `last_error`.

The validation endpoint reports the active `backend` (`supabase` or
`blogger-draft`), and `?action=probe` verifies write + readback on that backend
without publishing.

## Notes / platform limits

- Blogger API v3 does not expose a post "Search Description" / meta-description
  field. `meta_description` is generated, validated, stored in history and
  returned by the endpoint; set it per post in Blogger's UI only if desired.
- Blogger's post title is the article's H1; the body intentionally avoids a
  second H1 and uses H2/H3 sections.
- If Cloudinary credentials are missing/invalid, images remain on Pixabay URLs or
  the curated local fallback images; the article still publishes.
- Vercel Cron schedules use UTC. Vercel Hobby cron executions may start later
  within the scheduled hour on some plans. The run key is always the IST date.
