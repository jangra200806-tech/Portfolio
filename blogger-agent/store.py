"""
Local store for saved blogs (blogs.json).

Only metadata is stored here - never API keys, never image files.
Used for:
  * duplicate keyword / slug checks
  * duplicate-publish warnings
  * a quick history panel in the UI
"""

from __future__ import annotations

import json
import os
import tempfile
from datetime import datetime, timedelta, timezone
from typing import Any

from config import DATA_FILE

# ------------------------------------------------------------------ #
# Low level read / write
# ------------------------------------------------------------------ #


def load_blogs() -> list[dict[str, Any]]:
    if not DATA_FILE.exists():
        return []
    try:
        raw = DATA_FILE.read_text(encoding="utf-8")
        data = json.loads(raw) if raw.strip() else []
        if isinstance(data, dict):  # tolerate {"posts": [...]}
            data = data.get("posts", [])
        return [row for row in data if isinstance(row, dict)]
    except (OSError, ValueError):
        return []


def save_blogs(rows: list[dict[str, Any]]) -> None:
    """Atomic write so a crash mid-write cannot corrupt the file."""
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(rows, ensure_ascii=False, indent=2)
    fd, tmp = tempfile.mkstemp(dir=str(DATA_FILE.parent), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(payload)
        os.replace(tmp, DATA_FILE)
    finally:
        if os.path.exists(tmp):
            try:
                os.remove(tmp)
            except OSError:
                pass


# ------------------------------------------------------------------ #
# Normalisation helpers
# ------------------------------------------------------------------ #


def norm_keyword(text: str) -> str:
    return " ".join(
        "".join(ch.lower() if ch.isalnum() else " " for ch in (text or "")).split()
    )


def norm_slug(text: str) -> str:
    return (text or "").strip().lower()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


# ------------------------------------------------------------------ #
# Lookups
# ------------------------------------------------------------------ #


def find_keyword(keyword: str, exclude_id: str | None = None) -> dict | None:
    needle = norm_keyword(keyword)
    if not needle:
        return None
    for row in load_blogs():
        if exclude_id and row.get("id") == exclude_id:
            continue
        if norm_keyword(row.get("keyword", "")) == needle:
            return row
    return None


def find_slug(slug: str, exclude_id: str | None = None) -> dict | None:
    needle = norm_slug(slug)
    if not needle:
        return None
    for row in load_blogs():
        if exclude_id and row.get("id") == exclude_id:
            continue
        if norm_slug(row.get("slug", "")) == needle:
            return row
    return None


def keyword_exists(keyword: str, exclude_id: str | None = None) -> bool:
    return find_keyword(keyword, exclude_id) is not None


def slug_exists(slug: str, exclude_id: str | None = None) -> bool:
    return find_slug(slug, exclude_id) is not None


def all_keywords() -> list[str]:
    return sorted({row.get("keyword", "") for row in load_blogs() if row.get("keyword")})


def all_slugs() -> list[str]:
    return sorted({row.get("slug", "") for row in load_blogs() if row.get("slug")})


def known_tags() -> list[str]:
    tags: set[str] = set()
    for row in load_blogs():
        for tag in row.get("tags", []) or []:
            if isinstance(tag, str) and tag.strip():
                tags.add(tag.strip().lower())
    return sorted(tags)


# ------------------------------------------------------------------ #
# Writes
# ------------------------------------------------------------------ #


def upsert_blog(record: dict[str, Any]) -> dict[str, Any]:
    """Insert or update a record identified by its local ``id``."""
    rows = load_blogs()
    record = dict(record)
    record.setdefault("id", _now_iso() + "-" + str(len(rows)))
    record["updated_at"] = _now_iso()

    for idx, row in enumerate(rows):
        if row.get("id") == record["id"]:
            rows[idx] = {**row, **record}
            save_blogs(rows)
            return rows[idx]

    record.setdefault("created_at", _now_iso())
    rows.append(record)
    save_blogs(rows)
    return record


def set_status(record_id: str, status: str, url: str | None = None,
               post_id: str | None = None) -> None:
    rows = load_blogs()
    for row in rows:
        if row.get("id") == record_id:
            row["status"] = status
            if url:
                row["url"] = url
            if post_id:
                row["post_id"] = post_id
            row["updated_at"] = _now_iso()
            if status.lower() == "published" and not row.get("published_at"):
                row["published_at"] = _now_iso()
            break
    save_blogs(rows)


# ------------------------------------------------------------------ #
# Daily publishing advice
# ------------------------------------------------------------------ #


def published_today_count() -> int:
    today = datetime.now(timezone.utc).date()
    count = 0
    for row in load_blogs():
        if str(row.get("status", "")).lower() != "published":
            continue
        stamp = row.get("published_at") or row.get("updated_at") or ""
        try:
            day = datetime.fromisoformat(str(stamp).replace("Z", "+00:00")).date()
        except ValueError:
            continue
        if day == today:
            count += 1
    return count


def last_published() -> dict | None:
    published = [
        row for row in load_blogs()
        if str(row.get("status", "")).lower() == "published"
    ]
    if not published:
        return None
    published.sort(key=lambda r: r.get("published_at") or "", reverse=True)
    return published[0]


def published_in_last_24h() -> list[dict]:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    out = []
    for row in load_blogs():
        if str(row.get("status", "")).lower() != "published":
            continue
        stamp = row.get("published_at") or row.get("updated_at") or ""
        try:
            when = datetime.fromisoformat(str(stamp).replace("Z", "+00:00"))
        except ValueError:
            continue
        if when >= cutoff:
            out.append(row)
    return out
