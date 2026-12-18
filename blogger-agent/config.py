"""
Central configuration for the AI Blog Agent.

Everything that is *not* a secret lives here so you can edit it in one
place: categories, author details, limits, stop words, etc.
Secrets are only ever read from the environment (see .env.example).
"""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

# Load .env from this folder (never hardcode secrets in code).
load_dotenv(BASE_DIR / ".env")

# ------------------------------------------------------------------ #
# Files
# ------------------------------------------------------------------ #
DATA_FILE = BASE_DIR / "blogs.json"

# ------------------------------------------------------------------ #
# AI
# ------------------------------------------------------------------ #
AI_MODEL = os.getenv("AI_MODEL", "claude-sonnet-4-6")
AI_MAX_TOKENS = 8000
AI_TIMEOUT_SECONDS = 120

# ------------------------------------------------------------------ #
# Author / site
# ------------------------------------------------------------------ #
AUTHOR_NAME = os.getenv("AUTHOR_NAME", "Naina Jangra")
AUTHOR_ROLE = os.getenv("AUTHOR_ROLE", "Web Developer & Blogger")
AUTHOR_LOCATION = "Kaithal, Haryana"
SITE_URL = os.getenv("SITE_URL", "https://naina-jangra.vercel.app").rstrip("/")

# Verified portfolio pages that posts can link to naturally. Homepage anchors
# are used so links keep working even if a standalone section page is retired.
PORTFOLIO_LINKS = [
    {"title": "About Naina Jangra", "url": f"{SITE_URL}/#about"},
    {"title": "Web development services", "url": f"{SITE_URL}/#services"},
    {"title": "Skills and tools", "url": f"{SITE_URL}/#skills"},
    {"title": "Projects", "url": f"{SITE_URL}/#projects"},
    {"title": "Contact Naina Jangra", "url": f"{SITE_URL}/#contact"},
]

# External reference links in posts must point to one of these official domains.
EXTERNAL_REFERENCE_DOMAINS = (
    "support.google.com",
    "developers.google.com",
    "developer.mozilla.org",
    "web.dev",
    "schema.org",
    "www.w3.org",
)
EXTERNAL_LINK_MIN = 1
EXTERNAL_LINK_MAX = 2

AUTHOR_BIO = (
    f"{AUTHOR_NAME} is a web developer and blogger based in {AUTHOR_LOCATION}. "
    "She writes simple, practical guides about websites, SEO and small business "
    "growth for Indian readers."
)

# ------------------------------------------------------------------ #
# Categories (editable)
# ------------------------------------------------------------------ #
_DEFAULT_CATEGORIES = [
    "AI & Tools",
    "Digital Marketing",
    "Blogging & SEO",
    "Web Development",
    "Small Business",
    "Career & Skills",
]

_env_categories = os.getenv("BLOG_CATEGORIES", "").strip()
if _env_categories:
    CATEGORIES = [c.strip() for c in _env_categories.split(",") if c.strip()]
else:
    CATEGORIES = list(_DEFAULT_CATEGORIES)

# ------------------------------------------------------------------ #
# Form options
# ------------------------------------------------------------------ #
LANGUAGES = ["English", "Hindi", "Hinglish"]

STATUS_DRAFT = "Draft"
STATUS_SCHEDULED = "Scheduled"
STATUS_PUBLISHED = "Published"
STATUS_OPTIONS = [STATUS_DRAFT, STATUS_SCHEDULED, STATUS_PUBLISHED]

# ------------------------------------------------------------------ #
# Rules / limits
# ------------------------------------------------------------------ #
KEYWORD_MIN_WORDS = 2
KEYWORD_MAX_WORDS = 5

TITLE_MIN = 40
TITLE_MAX = 65

SLUG_MIN_WORDS = 3
SLUG_MAX_WORDS = 6

META_TITLE_MAX = 60
META_DESC_MIN = 140
META_DESC_MAX = 160

EXCERPT_MAX = 200
CONTENT_MIN_WORDS = 800
CONTENT_MAX_WORDS = 1500

FAQ_MIN = 3
FAQ_MAX = 5
TAG_MIN = 3
TAG_MAX = 6
INTERNAL_LINK_MIN = 2
INTERNAL_LINK_MAX = 3
H2_MIN = 5
H2_MAX = 8

WORDS_PER_MINUTE = 200

# Posts per day warning
DAILY_PUBLISH_ADVICE = 1  # warn when more than this many go out in one day

# ------------------------------------------------------------------ #
# Auto-publish (safety flag)
# ------------------------------------------------------------------ #
# When True, clicking "Save Draft" will publish immediately if ALL SEO
# checks pass AND there are no facts-to-check. Default False = draft only.
AUTO_PUBLISH = os.getenv("AUTO_PUBLISH", "false").lower() == "true"

# Words that should not appear in a slug
STOP_WORDS = {
    "a", "an", "the", "of", "to", "in", "on", "for", "and", "or", "with",
    "at", "by", "from", "is", "are", "was", "were", "be", "as", "it",
    "this", "that", "these", "those", "my", "your", "our", "you",
}

# Text inside these chat bubbles must never be shown verbatim to readers;
# the AI is told to write for the reader only.
BLOG_SCOPE_NOTE = (
    "Blog content is written for the reader. Never address the writer "
    "inside the blog (no 'I am writing this for you', no meta commentary)."
)


def keyword_segments(keyword: str) -> list[str]:
    """Lowercase word list of a keyword phrase."""
    return [w for w in "".join(
        ch.lower() if ch.isalnum() else " " for ch in (keyword or "")
    ).split() if w]
