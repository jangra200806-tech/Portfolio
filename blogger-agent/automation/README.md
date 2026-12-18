# Automated Blogger agent

Draft-first automation for the Streamlit AI Blog Agent.

## Safety default

Every run creates a **draft**. A post is published only when all of these are true:

1. `AUTOMATION_MODE=live`
2. `ALLOW_LIVE_PUBLISH=true`
3. all SEO checks pass
4. no duplicate title/keyword/slug
5. content similarity is under `PLAGIARISM_MAX`
6. facts policy allows it (`FACTS_POLICY=warn`)
7. custom `AUTOMATION_NOTES` are set
8. a cover image was attached

With the default strict policy (`FACTS_POLICY=hold`) any article with a facts
list stays a draft for human review. This is intentional.

## Schedule (Asia/Kolkata)

| Slot | IST | GitHub cron (UTC) |
|---|---|---|
| morning | 09:00 | `30 3 * * *` |
| evening | 18:00 | `30 12 * * *` |

GitHub may start scheduled jobs a few minutes late.

## GitHub secrets

```
ANTHROPIC_API_KEY
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REFRESH_TOKEN
BLOGGER_BLOG_ID
CLOUDINARY_URL
SMTP_HOST
SMTP_PORT
SMTP_USER
SMTP_PASSWORD
ALERT_EMAIL_FROM
ALERT_EMAIL_TO
```

## GitHub variables

```
AUTOMATION_MODE=draft
ALLOW_LIVE_PUBLISH=false
AI_MODEL=claude-sonnet-4-6
DAILY_TARGET=2
FACTS_POLICY=hold
PLAGIARISM_MAX=0.06
NOTIFY_ON_SUCCESS=false
AUTOMATION_NOTES=<3 lines, one per line>
```

## Manual run

GitHub -> Actions -> **Blogger Agent** -> Run workflow:

- `slot`: auto / morning / evening
- `mode`: draft (safe) or live
- `dry_run`: generate and verify without writing to Blogger

## Local run

```powershell
cd blogger-agent
.venv\Scripts\python.exe -m automation.run_job --slot auto --mode draft --dry-run
.venv\Scripts\python.exe -m automation.run_job --slot auto --mode draft
```

## Run history

`automation/state/runs.jsonl` is committed by the workflow to the
`automation-state` branch (never to `main`). The Streamlit app has an
"Automation" panel with a **Sync run history** button that fetches it.

## Tests

```powershell
.venv\Scripts\python.exe -m automation.tests_automation
```
