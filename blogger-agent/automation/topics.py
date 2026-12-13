"""Topic research and duplicate prevention.

Free sources only:
  * Google Trends RSS (India)
  * a curated evergreen backlog (evergreen_topics.json)

Trends are filtered to the blog's niche; unrelated news topics are skipped.
"""

from __future__ import annotations

import json
import re
from typing import Any

import requests

from automation import config

TRENDS_URL = "https://trends.google.com/trending/rss?geo=IN"
EVERGREEN_FILE = config.PKG_DIR / "evergreen_topics.json"

NICHE_WORDS = {
    "ai", "seo", "blog", "blogging", "blogger", "website", "wordpress", "google",
    "marketing", "developer", "freelance", "freelancer", "career", "business",
    "content", "traffic", "ranking", "search", "social", "instagram", "youtube",
    "ads", "analytics", "email", "ecommerce", "shopify", "hosting", "domain",
    "design", "portfolio", "startup", "skills", "tools", "writing", "digital",
}


def normalize(text: str) -> str:
    return " ".join(
        "".join(ch.lower() if ch.isalnum() else " " for ch in str(text or "")).split()
    )


def tokens(text: str) -> set[str]:
    return {word for word in normalize(text).split() if len(word) >= 3}


def jaccard(left: str | set[str], right: str | set[str]) -> float:
    a = left if isinstance(left, set) else tokens(left)
    b = right if isinstance(right, set) else tokens(right)
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def load_evergreen() -> list[dict[str, Any]]:
    try:
        raw = json.loads(EVERGREEN_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    return [item for item in raw if isinstance(item, dict) and item.get("title") and item.get("keyword")]


def _is_niche(title: str) -> bool:
    words = set(normalize(title).split())
    return bool(words & NICHE_WORDS)


def fetch_trends(timeout: int = 15) -> list[dict[str, Any]]:
    """Free Google Trends RSS. Network failures return an empty list."""
    try:
        response = requests.get(
            TRENDS_URL,
            timeout=timeout,
            headers={"User-Agent": "AIBlogAgent/1.0 (+automation)"},
        )
        response.raise_for_status()
        titles = re.findall(r"<item>.*?<title>(.*?)</title>", response.text, re.S)
    except Exception:  # noqa: BLE001 - research must never kill the run
        return []

    out: list[dict[str, Any]] = []
    for raw in titles:
        title = re.sub(r"<!\[CDATA\[|\]\]>", "", raw).strip()
        title = re.sub(r"<[^>]+>", "", title).strip()
        if not title or not _is_niche(title):
            continue
        keyword = normalize(title)
        words = keyword.split()
        if not (2 <= len(words) <= 5):
            keyword = " ".join(words[:4])
        if len(keyword.split()) < 2:
            continue
        out.append({
            "title": title[:90],
            "keyword": keyword,
            "category": "AI & Tools",
            "reader": config.TARGET_READER,
            "source": "trends",
        })
    return out


def candidates() -> list[dict[str, Any]]:
    rows = fetch_trends()
    rows += [{**item, "source": "evergreen"} for item in load_evergreen()]
    return rows


def is_duplicate(title: str, keyword: str, existing_titles: list[str],
                 existing_keywords: list[str]) -> str | None:
    key = normalize(keyword)
    if key and key in {normalize(item) for item in existing_keywords}:
        return "keyword already used"
    needle = normalize(title)
    for old in existing_titles:
        old_norm = normalize(old)
        if not old_norm:
            continue
        if old_norm == needle:
            return "title already used"
        if jaccard(needle, old_norm) >= 0.75:
            return "very similar title"
    return None


def pick_topic(existing_titles: list[str], existing_keywords: list[str]) -> dict[str, Any] | None:
    """Best unused topic, or None when the backlog is exhausted."""
    best: dict[str, Any] | None = None
    best_score = -1.0

    for item in candidates():
        title = str(item.get("title", "")).strip()
        keyword = str(item.get("keyword", "")).strip()
        if not title or not keyword:
            continue
        if is_duplicate(title, keyword, existing_titles, existing_keywords):
            continue

        niche_hits = len(tokens(title) & NICHE_WORDS)
        novelty = 1.0 - max(
            [jaccard(title, old) for old in existing_titles] or [0.0]
        )
        source_bonus = 0.35 if item.get("source") == "evergreen" else 1.0
        score = niche_hits * 0.8 + novelty + source_bonus

        if score > best_score:
            best_score = score
            best = {**item, "score": round(score, 3)}

    return best
