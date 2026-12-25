"""Find a fresh, niche-relevant topic from free RSS feeds, with Groq fallback.

Order of attempts:
1. Google Trends daily trending RSS for India + Google News RSS (India,
   English and Hindi) + optional Google Custom Search API when configured.
   All are filtered by the niche keyword list in config.py.
2. Google News RSS search for up to 2 niche keywords (max 2 searches/run).
3. Ask Groq for one fresh topic idea in the niche.

Topics already present in used_topics.json are never selected again.
"""

from __future__ import annotations

import html
import json
import logging
import os
import re
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from difflib import SequenceMatcher
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any

import config
import utils

logger = logging.getLogger(__name__)

_STOPWORDS = {
    "a",
    "an",
    "the",
    "and",
    "or",
    "for",
    "to",
    "of",
    "in",
    "on",
    "with",
    "is",
    "are",
    "how",
    "why",
    "what",
}

_NICHE_PATTERNS: list[re.Pattern[str]] | None = None


# ---------------------------------------------------------------------------
# Text helpers
# ---------------------------------------------------------------------------
def _clean_title(raw: str) -> str:
    """Strip HTML tags/entities and tidy whitespace in a feed title."""
    text = html.unescape(raw or "")
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text.strip('"“”')


def normalize_topic(text: str) -> str:
    """Normalize a title for duplicate checks."""
    value = html.unescape(str(text or "")).lower()
    value = re.sub(r"[^\w\s]", " ", value, flags=re.UNICODE)
    value = value.replace("_", " ")
    return " ".join(value.split())


def _topic_tokens(text: str) -> set[str]:
    return {word for word in normalize_topic(text).split() if word not in _STOPWORDS}


def is_topic_used(title: str, used_topics: list[Any]) -> bool:
    """Return True when *title* matches (or closely paraphrases) used history."""
    norm = normalize_topic(title)
    if not norm:
        return True
    new_tokens = _topic_tokens(title)

    for entry in used_topics or []:
        if isinstance(entry, dict):
            old_title = entry.get("title") or entry.get("topic") or ""
        else:
            old_title = str(entry or "")
        old_norm = normalize_topic(old_title)
        if not old_norm:
            continue
        if norm == old_norm:
            return True

        old_tokens = _topic_tokens(old_title)
        if new_tokens and old_tokens:
            intersection = len(new_tokens & old_tokens)
            union = len(new_tokens | old_tokens)
            if union and intersection / union >= 0.85:
                return True
        if SequenceMatcher(None, norm, old_norm).ratio() >= 0.92:
            return True
    return False


def _get_niche_patterns() -> list[re.Pattern[str]]:
    global _NICHE_PATTERNS
    if _NICHE_PATTERNS is None:
        patterns: list[re.Pattern[str]] = []
        for keyword in config.NICHE_KEYWORDS:
            cleaned = re.sub(r"\s+", " ", keyword.strip().lower())
            if not cleaned:
                continue
            # Word-boundary style matching: "ai" matches "AI tools" but not
            # "said", and "app" does not match "apple".
            patterns.append(
                re.compile(
                    r"(?<![a-z0-9])" + re.escape(cleaned) + r"(?![a-z0-9])",
                    re.IGNORECASE,
                )
            )
        _NICHE_PATTERNS = patterns
    return _NICHE_PATTERNS


def is_niche_relevant(title: str) -> bool:
    """Check whether a headline matches any keyword in config.NICHE_KEYWORDS."""
    if not title:
        return False
    return any(pattern.search(title) for pattern in _get_niche_patterns())


# ---------------------------------------------------------------------------
# RSS parsing
# ---------------------------------------------------------------------------
def _parse_date(value: str) -> tuple[float, str]:
    """Parse an RSS RFC-822 or ISO date. Returns (timestamp, ISO/raw string)."""
    raw = (value or "").strip()
    if not raw:
        return 0.0, ""
    dt: datetime | None = None
    try:
        dt = parsedate_to_datetime(raw)
    except (TypeError, ValueError, IndexError, OverflowError):
        dt = None
    if dt is not None:
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.timestamp(), dt.astimezone(timezone.utc).isoformat()
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        return 0.0, raw
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.timestamp(), dt.astimezone(timezone.utc).isoformat()


def _parse_rss(xml_text: str, source_label: str) -> list[dict[str, Any]]:
    """Parse RSS 2.0 or Atom XML into topic-entry dictionaries."""
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        raise RuntimeError(f"Invalid RSS XML from {source_label}: {exc}") from exc

    # Google Trends uses extra namespaced tags; stripping namespaces makes RSS
    # and Atom parsing work with plain local tag names.
    for element in root.iter():
        if isinstance(element.tag, str) and "}" in element.tag:
            element.tag = element.tag.split("}", 1)[1]

    entries: list[dict[str, Any]] = []
    items = root.findall(".//item")
    if items:
        for item in items:
            source_name = _clean_title(item.findtext("source") or "")
            title = _clean_title(item.findtext("title") or "")
            if source_name and title.endswith(f" - {source_name}"):
                title = title[: -(len(source_name) + 3)].strip()
            link = (item.findtext("link") or "").strip()
            pub_raw = (
                item.findtext("pubDate")
                or item.findtext("date")
                or item.findtext("published")
                or item.findtext("updated")
                or ""
            )
            timestamp, published = _parse_date(pub_raw)
            if title:
                entries.append(
                    {
                        "title": title,
                        "url": link,
                        "source": source_label,
                        "source_name": source_name,
                        "published": published,
                        "timestamp": timestamp,
                    }
                )
        return entries

    # Atom fallback (e.g. if a feed changes format)
    for entry in root.findall(".//entry"):
        title = _clean_title(entry.findtext("title") or "")
        link = ""
        link_el = entry.find("link")
        if link_el is not None:
            link = (link_el.get("href") or link_el.text or "").strip()
        pub_raw = entry.findtext("published") or entry.findtext("updated") or ""
        timestamp, published = _parse_date(pub_raw)
        if title:
            entries.append(
                {
                    "title": title,
                    "url": link,
                    "source": source_label,
                    "source_name": "",
                    "published": published,
                    "timestamp": timestamp,
                }
            )
    return entries


# ---------------------------------------------------------------------------
# Feed fetchers
# ---------------------------------------------------------------------------
def fetch_google_trends() -> list[dict[str, Any]]:
    """Get daily trending searches for India from Google Trends RSS."""
    response = utils.http_get(config.GOOGLE_TRENDS_RSS)
    return _parse_rss(response.text, "Google Trends India")


def fetch_google_news_india() -> list[dict[str, Any]]:
    """Get latest India headlines from Google News RSS (English + Hindi)."""
    entries: list[dict[str, Any]] = []
    feeds = [
        (config.GOOGLE_NEWS_RSS_EN, "Google News India (English)"),
        (config.GOOGLE_NEWS_RSS_HI, "Google News India (Hindi)"),
    ]
    for url, label in feeds:
        try:
            response = utils.http_get(url)
            entries.extend(_parse_rss(response.text, label))
        except Exception as exc:  # one broken feed should not stop the others
            logger.warning("Could not fetch %s: %s", label, exc)
    return entries


def fetch_google_news_search(keyword: str) -> list[dict[str, Any]]:
    """Search Google News RSS for a niche keyword."""
    params = {
        "q": keyword,
        "hl": "en-IN",
        "gl": "IN",
        "ceid": "IN:en",
    }
    response = utils.http_get(config.GOOGLE_NEWS_SEARCH_URL, params=params)
    entries = _parse_rss(response.text, f"Google News Search: {keyword}")
    for entry in entries:
        entry["niche_keyword"] = keyword
    return entries


def fetch_google_cse() -> list[dict[str, Any]]:
    """Optional Google Custom Search API source (used only if configured)."""
    if not (config.GOOGLE_API_KEY and config.GOOGLE_CX):
        return []
    params = {
        "key": config.GOOGLE_API_KEY,
        "cx": config.GOOGLE_CX,
        "q": "AI tools OR technology OR student career India",
        "num": 10,
        "dateRestrict": "d1",
        "hl": "en",
    }
    response = utils.http_get(config.GOOGLE_CSE_URL, params=params)
    try:
        data = response.json()
    except ValueError as exc:
        raise RuntimeError(f"Invalid JSON from Google Custom Search: {exc}") from exc

    now = datetime.now(timezone.utc)
    entries: list[dict[str, Any]] = []
    for item in (data.get("items") or [])[:10]:
        if not isinstance(item, dict):
            continue
        title = _clean_title(str(item.get("title") or ""))
        if not title:
            continue
        published_raw = ""
        pagemap = item.get("pagemap") or {}
        metatags = pagemap.get("metatags") or []
        if isinstance(metatags, list) and metatags and isinstance(metatags[0], dict):
            published_raw = str(
                metatags[0].get("article:published_time")
                or metatags[0].get("date")
                or ""
            )
        timestamp, published = _parse_date(published_raw)
        if not timestamp:
            timestamp = now.timestamp()
            published = now.isoformat()
        entries.append(
            {
                "title": title,
                "url": str(item.get("link") or ""),
                "source": "Google Custom Search",
                "source_name": str(item.get("displayLink") or ""),
                "published": published,
                "timestamp": timestamp,
            }
        )
    return entries


# ---------------------------------------------------------------------------
# Groq fallback
# ---------------------------------------------------------------------------
def _ask_groq_for_topic(used_topics: list[Any]) -> dict[str, Any]:
    used_titles: list[str] = []
    for entry in used_topics or []:
        if isinstance(entry, dict):
            title = entry.get("title") or entry.get("topic") or ""
        else:
            title = str(entry or "")
        if str(title).strip():
            used_titles.append(str(title).strip())

    system_prompt = (
        "You suggest fresh, useful blog topics for an Indian student audience. "
        "The niche is: AI tools, technology news, gadgets/apps, coding, and "
        "student career tips (jobs, internships, exams, free learning). "
        "Topics must be evergreen or clearly useful, never invented news, fake "
        "statistics, fake schemes, or clickbait. Reply with strict JSON only: "
        '{"title": "..."}'
    )
    lines = [
        "Suggest ONE fresh blog topic idea in this niche for Indian students.",
        "It must be original and different from every already-used topic below.",
        "Keep the title clear and specific, under 110 characters.",
    ]
    if used_titles:
        lines.append("Already used topics (do not repeat or closely paraphrase):")
        lines.extend(f"- {title}" for title in used_titles)
    else:
        lines.append("Already used topics: none yet.")
    user_prompt = "\n".join(lines)

    data = utils.groq_json(
        system_prompt, user_prompt, temperature=0.85, max_tokens=300
    )
    title = _clean_title(str(data.get("title") or ""))
    if not title:
        raise ValueError("Groq did not return a topic title")
    if len(title) > 160:
        title = title[:157].rstrip() + "..."
    now = datetime.now(timezone.utc)
    return {
        "title": title,
        "url": "",
        "source": "Groq suggestion",
        "source_name": "Groq",
        "published": now.isoformat(),
        "timestamp": now.timestamp(),
    }


# ---------------------------------------------------------------------------
# History storage
# ---------------------------------------------------------------------------
def load_used_topics(path: Path | None = None) -> list[dict[str, Any]]:
    """Load used_topics.json history. Returns an empty list if missing/corrupt."""
    file_path = Path(path or config.USED_TOPICS_FILE)
    if not file_path.exists():
        return []
    try:
        data = json.loads(file_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        logger.warning(
            "Could not read %s (%s); starting with empty topic history.",
            file_path,
            exc,
        )
        return []
    if isinstance(data, dict):
        data = data.get("topics", [])
    if not isinstance(data, list):
        logger.warning("%s must contain a JSON list; ignoring invalid content.", file_path)
        return []

    entries: list[dict[str, Any]] = []
    for item in data:
        if isinstance(item, dict) and (item.get("title") or item.get("topic")):
            entry = dict(item)
            if not entry.get("title"):
                entry["title"] = entry["topic"]
            entries.append(entry)
        elif isinstance(item, str) and item.strip():
            entries.append({"title": item.strip()})
    return entries


def save_used_topic(topic: dict[str, Any] | str, path: Path | None = None) -> bool:
    """Append a successfully used topic to used_topics.json.

    Returns True when a new entry was written, False when it was already present.
    """
    file_path = Path(path or config.USED_TOPICS_FILE)
    if isinstance(topic, dict):
        raw_title = topic.get("title") or topic.get("topic") or ""
    else:
        raw_title = topic
    title = _clean_title(str(raw_title))
    if not title:
        raise ValueError("Cannot save an empty topic")

    existing = load_used_topics(file_path)
    if is_topic_used(title, existing):
        logger.info("Topic already in history; not saving duplicate: %s", title)
        return False

    entry: dict[str, Any] = {
        "title": title,
        "normalized": normalize_topic(title),
        "source": str(topic.get("source") or "") if isinstance(topic, dict) else "",
        "url": str(topic.get("url") or "") if isinstance(topic, dict) else "",
        "saved_at": datetime.now(timezone.utc).isoformat(),
    }
    if isinstance(topic, dict) and topic.get("niche_keyword"):
        entry["niche_keyword"] = str(topic["niche_keyword"])
    existing.append(entry)

    file_path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = file_path.with_name(file_path.name + ".tmp")
    temp_path.write_text(
        json.dumps(existing, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    os.replace(temp_path, file_path)
    logger.info("Saved topic to %s: %s", file_path, title)
    return True


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------
def _collect_trending_candidates() -> list[dict[str, Any]]:
    candidates: list[dict[str, Any]] = []
    try:
        candidates.extend(fetch_google_trends())
    except Exception as exc:
        logger.warning("Google Trends RSS unavailable: %s", exc)

    news = fetch_google_news_india()
    logger.info("Fetched %d Google News India entries", len(news))
    candidates.extend(news)

    if config.GOOGLE_API_KEY and config.GOOGLE_CX:
        try:
            cse_entries = fetch_google_cse()
            logger.info("Fetched %d Google Custom Search entries", len(cse_entries))
            candidates.extend(cse_entries)
        except Exception as exc:
            logger.warning("Google Custom Search unavailable: %s", exc)

    logger.info("Total trending candidates: %d", len(candidates))
    return candidates


def find_topic(used_topics: list[Any] | None = None) -> dict[str, Any]:
    """Pick one fresh niche topic. Raises RuntimeError if all sources fail."""
    used = used_topics or []

    # 1) Trending + latest news feeds, filtered to the niche and history.
    candidates = _collect_trending_candidates()
    matched: list[dict[str, Any]] = []
    seen_titles: set[str] = set()
    for entry in candidates:
        title = str(entry.get("title") or "").strip()
        if not title:
            continue
        norm = normalize_topic(title)
        if norm in seen_titles:
            continue
        if not is_niche_relevant(title):
            continue
        if is_topic_used(title, used):
            continue
        seen_titles.add(norm)
        matched.append(entry)

    if matched:
        # Prefer the freshest item; when dates tie, prefer Google Trends.
        matched.sort(
            key=lambda entry: (
                float(entry.get("timestamp") or 0),
                1 if "trends" in str(entry.get("source") or "").lower() else 0,
            ),
            reverse=True,
        )
        chosen = matched[0]
        logger.info(
            "Selected topic from %s: %s", chosen.get("source"), chosen.get("title")
        )
        return chosen

    # 2) Google News RSS search for up to MAX_NEWS_SEARCHES niche keywords.
    logger.info(
        "No unused niche trending topic found; trying Google News RSS search..."
    )
    search_entries: list[dict[str, Any]] = []
    seen_search: set[str] = set()
    for keyword in config.GOOGLE_NEWS_SEARCH_KEYWORDS[: config.MAX_NEWS_SEARCHES]:
        try:
            entries = fetch_google_news_search(keyword)
        except Exception as exc:
            logger.warning("Google News RSS search failed for %r: %s", keyword, exc)
            continue
        logger.info("Google News search %r returned %d entries", keyword, len(entries))
        for entry in entries:
            title = str(entry.get("title") or "").strip()
            if not title:
                continue
            norm = normalize_topic(title)
            if norm in seen_search:
                continue
            if is_topic_used(title, used):
                continue
            seen_search.add(norm)
            search_entries.append(entry)

    if search_entries:
        search_entries.sort(
            key=lambda entry: float(entry.get("timestamp") or 0), reverse=True
        )
        chosen = search_entries[0]
        logger.info(
            "Selected topic from %s: %s", chosen.get("source"), chosen.get("title")
        )
        return chosen

    # 3) Last resort: ask Groq for one fresh niche idea.
    logger.info("No fresh headline found via RSS search; asking Groq for a topic idea...")
    last_error = "no result"
    for attempt in range(1, 3):
        try:
            suggestion = _ask_groq_for_topic(used)
            if is_topic_used(suggestion["title"], used):
                last_error = "Groq suggested an already used topic"
                logger.warning("Attempt %d/2: %s", attempt, last_error)
            else:
                logger.info("Selected Groq-suggested topic: %s", suggestion["title"])
                return suggestion
        except utils.GroqAPIError as exc:
            raise RuntimeError(f"Groq topic fallback failed: {exc}") from exc
        except Exception as exc:
            last_error = str(exc)
            logger.warning("Groq topic suggestion attempt %d/2 failed: %s", attempt, exc)
        if attempt < 2:
            time.sleep(1.0 * attempt)

    raise RuntimeError(
        f"Could not find a fresh niche topic from any source ({last_error})."
    )
