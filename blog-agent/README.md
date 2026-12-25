# Hinglish AI Blog Agent

A small Python agent that finds a fresh trending topic for an Indian student audience, writes an original Hinglish blog post with Groq, adds a Pixabay image at the top, and publishes it to Blogger using the Blogger API v3.

Topic niche: **AI tools, technology news, gadgets/apps, coding, and student career tips** (jobs, internships, exams, free learning).

> Default behaviour without flags is a **live publish** on Blogger. Use `--dry-run` to test locally or `--draft` to publish as a Blogger draft.

## Project structure

```text
blog-agent/
├── main.py                 # Orchestrator: --dry-run, --draft
├── config.py               # Env settings + editable niche keyword list
├── topic_finder.py         # Google Trends/News RSS, niche filter, Groq fallback, history
├── blog_writer.py          # Groq Hinglish writer + HTML/word-count validation
├── image_fetcher.py        # Pixabay landscape image + alt text + credit
├── blogger_publisher.py    # Blogger API v3 + OAuth 2.0 Desktop flow
├── utils.py                # Shared logging, retrying HTTP GET, Groq chat helpers
├── requirements.txt
├── .env.example
├── .gitignore
├── used_topics.json        # Auto-created history of used topics
├── token.json              # Auto-created OAuth token (never commit/skip)
├── client_secret.json      # You provide this OAuth Desktop client JSON
└── output/                 # Auto-created saved HTML for every run
```

`.env`, `client_secret.json`, `token.json`, `used_topics.json`, and `output/` are git-ignored.

## 1. Setup

Requires Python 3.10 or newer.

```powershell
cd blog-agent
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cd blog-agent
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

## 2. Fill `.env`

| Variable | Required | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | Yes | Groq API key for writing posts and topic fallback (free key: <https://console.groq.com/keys>) |
| `GROQ_MODEL` | No | Groq model ID. Default: `openai/gpt-oss-120b` (override from `.env`) |
| `PIXABAY_API_KEY` | Recommended | Pixabay API key (free: <https://pixabay.com/api/docs/>). If missing, posts continue without an image. |
| `BLOG_ID` | Yes | Blogger blog ID (the long number in your Blogger dashboard URL). `BLOGGER_BLOG_ID` is accepted as an alias. |
| `GOOGLE_API_KEY`, `GOOGLE_CX` | No | Optional Google Custom Search API source. Enabled only when both are set. |
| `CLIENT_SECRET_FILE`, `TOKEN_FILE` | No | Optional file overrides; defaults are `client_secret.json` and `token.json` in this folder. |

## 3. Google Cloud + Blogger OAuth setup

1. In [Google Cloud Console](https://console.cloud.google.com/), create/select a project.
2. Go to **APIs & Services -> Library**, search for **Blogger API v3**, and enable it.
3. Configure **OAuth consent screen** (External is fine for a personal Gmail account). Add your Google account as a test user while the app is in Testing mode.
4. Go to **Credentials -> Create credentials -> OAuth client ID -> Desktop app**.
5. Download the JSON and save it in this folder as `client_secret.json`.
6. Run the agent once (for example `python main.py --dry-run` will not need Blogger until publishing, so run `python main.py --draft` for the first auth). On the first publish attempt the browser opens for Google consent. After you approve, `token.json` is saved automatically and refreshed on later runs.

**Important:** In Google OAuth Testing mode, refresh tokens can expire after about 7 days (`invalid_grant: Token has been expired or revoked`). If you want unattended daily runs, move the OAuth consent screen to **Production** (for a personal app). If the token is ever revoked or invalid, delete `token.json` and run again to log in.

Make sure the Google account you authorize is an owner/author of the Blogger blog whose `BLOG_ID` you configured.

## 4. Usage

Run from inside `blog-agent/` with the virtualenv active:

```powershell
# Generate and save HTML only. Does NOT post to Blogger.
python main.py --dry-run

# Publish as a hidden Blogger draft (isDraft=true).
python main.py --draft

# Publish live to Blogger.
python main.py
```

- `--dry-run` saves a standalone preview in `output/` and prints the file path. It does not post, does not require Blogger auth, and does not add the topic to `used_topics.json`.
- `--draft` posts with `isDraft=true` and prints the draft URL. The topic is saved to history after success.
- With no flags the post is published live and the final post URL is printed.
- If both `--dry-run` and `--draft` are passed, `--dry-run` wins.

Every live/draft run also saves a local copy of the generated HTML in `output/` named like `20261225-103000-lowercase-title-slug.html`.

## 5. How each part works

### `topic_finder.py`

Sources tried in order:

1. **Google Trends daily trending RSS for India** (`trends.google.com/trending/rss?geo=IN`).
2. **Google News RSS for India** (English and Hindi feeds).
3. **Optional Google Custom Search API** if both `GOOGLE_API_KEY` and `GOOGLE_CX` are set.

All candidates are filtered by `NICHE_KEYWORDS` in `config.py` (case-insensitive, word-boundary aware, so `ai` matches "AI tools" but not "said"). Used topics are skipped using exact, token-overlap, and string-similarity checks.

If no trending item matches the niche:

- It runs **Google News RSS search** for `GOOGLE_NEWS_SEARCH_KEYWORDS`, using at most `MAX_NEWS_SEARCHES` (default 2) searches per run, and picks the freshest unused result.
- If that still fails, it asks **Groq** for one fresh niche topic idea. Groq is instructed not to invent news/statistics and not to repeat history.

After a successful live or draft publish, the chosen topic is appended to `used_topics.json` (auto-created). The file stores the title, normalized form, source, URL, and timestamp; if the file is missing or corrupt, the agent starts with an empty history and logs a warning.

You can edit `NICHE_KEYWORDS`, `GOOGLE_NEWS_SEARCH_KEYWORDS`, and `MAX_NEWS_SEARCHES` in `config.py` whenever you want to tune the niche.

### `blog_writer.py`

Calls Groq with a detailed system prompt and validates every response:

- **Hinglish in Roman script only** — Devanagari characters are rejected and regenerated.
- Original content; the reference headline is inspiration only. The prompt forbids invented facts, dates, numbers, studies, quotes, salaries, or statistics; uncertain details should stay general.
- **Structure:** opening intro `<p>`, 4-6 `<h2>` sections total (main sections + one FAQ + one conclusion CTA), 2-3 FAQ questions as `<h3>` (only FAQ questions may be `<h3>`), at least one `<ul><li>` practical list, and 700-1000 words (aiming around 850).
- **Clean HTML:** an allow-list sanitizer keeps `<p>`, `<h2>`, `<h3>`, `<ul>`, `<ol>`, `<li>`, `<strong>`, `<em>`, `<b>`, `<i>`, `<a>` (http/https only), `<br>`, and `<blockquote>`; scripts/styles/other tags are stripped or escaped. Markdown output is rejected.
- **Metadata:** title 55-95 chars encouraged (15-130 enforced), 3-5 short labels, and 1-4 simple English words for `image_keyword`.
- Up to 3 attempts on invalid JSON or failed checks. Each retry includes the exact validation failure as feedback to the model.

### `image_fetcher.py`

- Calls Pixabay API with the model's `image_keyword` (`image_type=photo`, `orientation=horizontal`, `safesearch=true`).
- Picks the first usable result, preferring `largeImageURL`.
- Inserts an HTML block at the very top of the Blogger content:

```html
<p><img src="https://..." alt="Photo showing ..." /></p>
<p><em>Image from Pixabay</em></p>
```

- Alt text is short and descriptive (built from Pixabay tags/title, max 160 chars).
- If `PIXABAY_API_KEY` is missing, no result is found, or the API fails, it logs a warning and the post continues without an image — image failure never blocks publishing.

### `blogger_publisher.py`

- Uses the Google OAuth 2.0 Desktop app flow via `google-auth-oauthlib` and Blogger API v3 via `google-api-python-client`.
- If `token.json` exists and is valid, it is reused. If expired, it is refreshed with the stored refresh token and saved back to `token.json`.
- If no valid token exists, it opens the browser (loopback server on an available localhost port) and requests offline access.
- Publishes with `title`, `content`, `labels`, and `isDraft=true` when `--draft` is set.
- Retries network errors, HTTP 429, and HTTP 5xx. Helpful messages are provided for 401 (bad/expired token), 403 (permission or quota), 404 (blog ID), and 400 (bad data).
- Prints the final URL on success. For drafts without a returned URL, it falls back to the Blogger post editor URL.

### `main.py`

Runs the pipeline: load history -> find topic -> write post -> fetch image -> add image block at top -> save local HTML copy -> if `--dry-run` stop -> otherwise publish (draft or live) -> save used topic -> print final URL.

Logging includes timestamps and module names. Any unexpected error is logged with a helpful message and the process exits non-zero.

## 6. Output files and history

`output/` contains a human-readable standalone preview document (title, post HTML, basic mobile-friendly CSS). For a live/draft run it is a local copy of the generated post.

`used_topics.json` example:

```json
[
  {
    "title": "AI Tools For Students: Simple Guide",
    "normalized": "ai tools for students simple guide",
    "source": "Google News India (English)",
    "url": "https://news.google.com/...",
    "saved_at": "2026-12-25T05:30:00+00:00"
  }
]
```

## 7. Troubleshooting

| Problem | What to do |
| --- | --- |
| `GROQ_API_KEY is missing` | Copy `.env.example` to `.env` and add your Groq key. |
| Groq HTTP 401/403 | API key is invalid. Generate a new key at <https://console.groq.com/keys>. |
| Groq model 404 | Set `GROQ_MODEL` in `.env` to a model available to your key (check Groq console). |
| Groq HTTP 429/5xx | Free-tier rate limit or temporary error; wait and retry. The utils layer retries a few times automatically. |
| `invalid_grant` / token expired or revoked | Delete `token.json` and run a real publish/draft again to sign in. For long-lived automation, publish the OAuth consent screen to Production to avoid Testing-mode 7-day expiry. |
| OAuth browser flow fails | Confirm Blogger API v3 is enabled and `client_secret.json` is an OAuth **Desktop app** client, saved in `blog-agent/`. |
| Blogger 403 permission/quota | Check the signed-in account is an owner/author of the blog and check Blogger API quota. |
| Blogger 404 | Check `BLOG_ID` in `.env`; it is the long numeric ID in the Blogger dashboard URL. |
| No image in post | Check `PIXABAY_API_KEY`; image failures are non-fatal by design. |
| `Could not generate a valid blog after 3 attempts` | Read the logged reason (word count, sections, labels, Devanagari, Markdown, JSON). Try again or adjust `GROQ_MODEL` in `.env`. |
| `Run failed: Could not find a fresh niche topic` | Feeds and Groq fallback all failed or returned only used topics. Check internet access and `GROQ_API_KEY`, or add keywords to `NICHE_KEYWORDS`. |

## 8. Editorial safety notes

- The writer is prompted to avoid invented facts/statistics and to keep uncertain details general, but AI drafts still deserve a human read before live publishing. `--draft` is a safer default workflow.
- No fake engagement, bot posting, or CAPTCHA bypass is involved: one post per invocation using the official Blogger API.
- Do not commit `.env`, `client_secret.json`, or `token.json`.
