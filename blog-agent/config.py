"""Central configuration for the Hinglish AI blog agent.

All secrets are read from environment variables (or the local ``.env`` file).
Edit the keyword lists and limits below whenever you want to tune the agent.
"""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _env(name: str, default: str = "") -> str:
    """Read a trimmed environment variable, falling back to *default*."""
    return (os.getenv(name, default) or "").strip()


# ---------------------------------------------------------------------------
# API keys and models
# ---------------------------------------------------------------------------
GROQ_API_KEY = _env("GROQ_API_KEY")
GROQ_MODEL = _env("GROQ_MODEL", "openai/gpt-oss-120b")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

PIXABAY_API_KEY = _env("PIXABAY_API_KEY")
PIXABAY_URL = "https://pixabay.com/api/"

# Optional Google Custom Search API (only used when both are present).
GOOGLE_API_KEY = _env("GOOGLE_API_KEY")
GOOGLE_CX = _env("GOOGLE_CX")
GOOGLE_CSE_URL = "https://www.googleapis.com/customsearch/v1"

# ---------------------------------------------------------------------------
# Blogger / Google OAuth
# ---------------------------------------------------------------------------
BLOG_ID = _env("BLOG_ID") or _env("BLOGGER_BLOG_ID")
BLOGGER_SCOPES = ["https://www.googleapis.com/auth/blogger"]

CLIENT_SECRET_FILE = BASE_DIR / _env("CLIENT_SECRET_FILE", "client_secret.json")
TOKEN_FILE = BASE_DIR / _env("TOKEN_FILE", "token.json")

# ---------------------------------------------------------------------------
# Local files
# ---------------------------------------------------------------------------
USED_TOPICS_FILE = BASE_DIR / _env("USED_TOPICS_FILE", "used_topics.json")
OUTPUT_DIR = BASE_DIR / "output"

# ---------------------------------------------------------------------------
# Network
# ---------------------------------------------------------------------------
REQUEST_TIMEOUT = 20
MAX_RETRIES = 3
USER_AGENT = (
    "Mozilla/5.0 (compatible; NainaBlogAgent/1.0; "
    "+https://naina-jangra.vercel.app/)"
)

# ---------------------------------------------------------------------------
# Topic sources (free RSS feeds, no API key needed)
# ---------------------------------------------------------------------------
GOOGLE_TRENDS_RSS = "https://trends.google.com/trending/rss?geo=IN"
GOOGLE_NEWS_RSS_EN = (
    "https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en"
)
GOOGLE_NEWS_RSS_HI = (
    "https://news.google.com/rss?hl=hi-IN&gl=IN&ceid=IN:hi"
)
GOOGLE_NEWS_SEARCH_URL = "https://news.google.com/rss/search"

# Used only when no trending item matches the niche. Max 2 searches per run.
GOOGLE_NEWS_SEARCH_KEYWORDS = [
    "AI tools for students India",
    "student career tips India",
    "technology news India",
]
MAX_NEWS_SEARCHES = 2

# Edit this list freely. Matching is case-insensitive and word-boundary aware,
# so "ai" matches "AI tools" but not "said".
NICHE_KEYWORDS = [
    # AI and automation
    "artificial intelligence",
    "ai",
    "ai tool",
    "ai tools",
    "chatgpt",
    "openai",
    "gemini",
    "claude",
    "copilot",
    "machine learning",
    "deep learning",
    "generative ai",
    "llm",
    "automation",
    # Technology, gadgets and apps
    "technology",
    "tech",
    "gadget",
    "gadgets",
    "smartphone",
    "mobile",
    "laptop",
    "computer",
    "tablet",
    "app",
    "apps",
    "software",
    "saas",
    "internet",
    "cyber",
    "cybersecurity",
    "cloud",
    "google",
    "microsoft",
    "apple",
    "android",
    "ios",
    "windows",
    "meta",
    "youtube",
    "instagram",
    "whatsapp",
    "coding",
    "programming",
    "developer",
    "web development",
    "python",
    "javascript",
    "java",
    # Student career, exams and free learning
    "job",
    "jobs",
    "internship",
    "internships",
    "career",
    "hiring",
    "recruitment",
    "placement",
    "placements",
    "salary",
    "exam",
    "exams",
    "education",
    "student",
    "students",
    "college",
    "university",
    "admission",
    "scholarship",
    "scholarships",
    "course",
    "courses",
    "free course",
    "free courses",
    "free tools",
    "online course",
    "online courses",
    "upskill",
    "upskilling",
    "skill",
    "skills",
    "learning",
    "study",
    "neet",
    "jee",
    "cuet",
    "cbse",
    "ugc",
    "gate",
    "mba",
    "bca",
    "btech",
    "mdu",
    "sarkari",
    "result",
    "results",
    "admit card",
    "syllabus",
]

# ---------------------------------------------------------------------------
# Article settings
# ---------------------------------------------------------------------------
POST_MIN_WORDS = 700
POST_MAX_WORDS = 1000
LABELS_MIN = 3
LABELS_MAX = 5
FAQ_MIN = 2
FAQ_MAX = 3

# Used only as a small site signature in the dry-run preview; Blogger gets the
# cleaned body without any wrapper document.
SITE_URL = _env("SITE_URL", "https://naina-jangra.vercel.app").rstrip("/")
AUTHOR_NAME = _env("AUTHOR_NAME", "Naina Jangra")
