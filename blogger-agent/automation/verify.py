"""Quality gates: SEO checks, duplicate content and fact hold policy."""

from __future__ import annotations

import re
from typing import Any

import blogger_client
import content_html as ch
import seo_checks
import store
from automation import config, topics


def shingles(text: str, size: int = 5) -> set[str]:
    words = re.findall(r"[a-z0-9]+", ch.strip_html(text).lower())
    if len(words) < size:
        return set()
    return {" ".join(words[i:i + size]) for i in range(len(words) - size + 1)}


def similarity(left: str, right: str) -> float:
    a, b = shingles(left), shingles(right)
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def reference_bodies(max_posts: int = 12) -> list[dict[str, str]]:
    """Recent live + draft posts, used for plagiarism and duplicate checks."""
    rows: list[dict[str, str]] = []

    try:
        for post in blogger_client.list_live_posts(30)[:max_posts]:
            if not post.get("id"):
                continue
            try:
                full = blogger_client.get_post(post["id"])
            except Exception:  # noqa: BLE001
                continue
            rows.append({"title": full.get("title", ""), "body": full.get("content", "")})
    except Exception:  # noqa: BLE001
        pass

    try:
        service = blogger_client.get_service()
        drafts = service.posts().list(
            blogId=blogger_client.blog_id(), status="DRAFT", maxResults=10,
            fields="items(id,title)",
        ).execute().get("items", []) or []
        for item in drafts[: max(0, max_posts - len(rows))]:
            try:
                full = blogger_client.get_post(item.get("id", ""))
            except Exception:  # noqa: BLE001
                continue
            rows.append({"title": full.get("title", ""), "body": full.get("content", "")})
    except Exception:  # noqa: BLE001
        pass

    return rows[:max_posts]


def fact_policy(facts: list[str], body: str) -> tuple[bool, str]:
    """Strict hold: any fact (or unlisted number) needs a human review."""
    has_digits = bool(re.search(r"\d", ch.strip_html(body)))
    if config.FACTS_POLICY == "warn":
        return False, ""
    if facts:
        return True, f"{len(facts)} fact(s) need review"
    if has_digits:
        return True, "blog contains numbers but no fact list"
    return False, ""


def evaluate(blog: dict[str, Any], facts: list[str],
             references: list[dict[str, str]], live_titles: list[str],
             image_ok: bool) -> dict[str, Any]:
    flags = {
        "facts": [{"text": item, "checked": False} for item in facts],
        "facts_checked": False,
        "read_full": False,
        "image_source_ok": bool(image_ok),
    }
    link_status: dict[str, int] = {}
    urls = list(blog.get("internal_links") or [])
    urls += seo_checks.external_links(blog.get("content_html", ""))
    for url in urls:
        if url and url not in link_status:
            link_status[url] = blogger_client.verify_link(url)
    checks = seo_checks.run_checks(blog, flags, link_status)
    failures = [c for c in checks if not c["ok"]]
    passed = len(checks) - len(failures)

    duplicate = ""
    if store.keyword_exists(blog.get("focus_keyword", "")):
        duplicate = "keyword already used (blogs.json)"
    elif store.slug_exists(blog.get("slug", "")):
        duplicate = "slug already used (blogs.json)"
    else:
        for old in live_titles + [row.get("title", "") for row in references]:
            if old and topics.jaccard(blog.get("title", ""), old) >= 0.8:
                duplicate = f"very similar existing title: {old[:80]}"
                break

    plagiarism = 0.0
    for row in references:
        plagiarism = max(plagiarism, similarity(blog.get("content_html", ""), row.get("body", "")))

    facts_hold, facts_reason = fact_policy(facts, blog.get("content_html", ""))

    # First-post bootstrap: with zero live posts the internal-link checks are
    # impossible, so they are not treated as publish blockers.
    bootstrap = not references
    blockers = [c for c in failures if c["group"] != "Facts"]
    if bootstrap:
        blockers = [c for c in blockers if c["group"] != "Links"]

    reasons: list[str] = []
    if config.MODE != "live":
        reasons.append("automation is in draft mode")
    if not config.ALLOW_LIVE_PUBLISH:
        reasons.append("ALLOW_LIVE_PUBLISH is false")
    if not config.CUSTOM_NOTES:
        reasons.append("custom AUTOMATION_NOTES not set")
    if duplicate:
        reasons.append(duplicate)
    if plagiarism > config.PLAGIARISM_MAX:
        reasons.append(f"content similarity {plagiarism:.1%} > {config.PLAGIARISM_MAX:.1%}")
    if facts_hold:
        reasons.append(facts_reason)
    reasons += [f"{c['group']}: {c['label']}" for c in blockers]

    return {
        "checks_total": len(checks),
        "checks_passed": passed,
        "failures": [
            {"group": c["group"], "label": c["label"], "detail": c["detail"]}
            for c in failures
        ],
        "blockers": [
            {"group": c["group"], "label": c["label"]} for c in blockers
        ],
        "duplicate": duplicate,
        "plagiarism": round(plagiarism, 4),
        "facts_hold": facts_hold,
        "facts_reason": facts_reason,
        "publish_reasons": reasons,
        "publish_ok": not reasons,
    }
