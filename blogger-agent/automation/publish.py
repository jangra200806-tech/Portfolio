"""Blogger write helpers with retries and duplicate protection."""

from __future__ import annotations

import time
from datetime import datetime
from typing import Any, Callable, TypeVar

import blogger_client
from automation import config, topics

T = TypeVar("T")


def with_retry(fn: Callable[[], T], attempts: int = 3, base_delay: float = 2.0,
               label: str = "task") -> T:
    last: Exception | None = None
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except Exception as exc:  # noqa: BLE001
            last = exc
            if attempt < attempts:
                delay = base_delay * (2 ** (attempt - 1))
                print(
                    f"[retry] {label} attempt {attempt} failed "
                    f"({type(exc).__name__}); retrying in {delay:.0f}s"
                )
                time.sleep(delay)
    assert last is not None
    raise last


def list_drafts(max_results: int = 50) -> list[dict[str, str]]:
    service = blogger_client.get_service()
    items = service.posts().list(
        blogId=blogger_client.blog_id(),
        status="DRAFT",
        maxResults=max_results,
        fields="items(id,title,url,published)",
    ).execute().get("items", []) or []
    return [
        {
            "id": str(item.get("id", "")),
            "title": str(item.get("title", "")),
            "url": str(item.get("url", "")),
        }
        for item in items
    ]


def published_today_ist() -> int:
    today = datetime.now(config.IST).date()
    count = 0
    for post in blogger_client.list_live_posts(100):
        stamp = str(post.get("published", "")).strip()
        if not stamp:
            continue
        try:
            when = datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone(config.IST)
        except ValueError:
            continue
        if when.date() == today:
            count += 1
    return count


def similar_title_exists(title: str, extra_titles: list[str] | None = None) -> str | None:
    candidates = list(extra_titles or [])
    try:
        candidates += [post.get("title", "") for post in blogger_client.list_live_posts(100)]
        candidates += [draft.get("title", "") for draft in list_drafts()]
    except Exception:  # noqa: BLE001
        pass
    for old in candidates:
        if old and topics.jaccard(title, old) >= 0.8:
            return old
    return None


def create_draft(blog: dict[str, Any], html: str) -> dict[str, Any]:
    return blogger_client.create_draft(
        str(blog.get("title", "")),
        html,
        list(blog.get("tags") or []),
        publish_date=None,
    )


def create_draft_with_retry(blog: dict[str, Any], html: str) -> dict[str, Any]:
    return with_retry(lambda: create_draft(blog, html), attempts=3, label="create draft")


def publish_with_retry(post_id: str) -> dict[str, Any]:
    return with_retry(
        lambda: blogger_client.publish_post(post_id, publish_date=None),
        attempts=3, label="publish",
    )


def post_status(post_id: str) -> str:
    try:
        return str(blogger_client.get_post(post_id).get("status", "")).lower()
    except Exception:  # noqa: BLE001
        return ""
