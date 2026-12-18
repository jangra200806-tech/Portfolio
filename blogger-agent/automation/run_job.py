"""Automated Blogger agent (GitHub Actions friendly).

Safe by default: every run creates a draft. Live publishing requires
AUTOMATION_MODE=live AND ALLOW_LIVE_PUBLISH=true AND all gates green.
"""

from __future__ import annotations

import argparse
import os
import sys
from datetime import datetime
from typing import Any

import ai_client
import blogger_client
import store
from automation import config, media, notify, pipeline, publish, state, topics, verify


def redact(value: Any) -> str:
    text = str(value)
    for name, secret in os.environ.items():
        upper = name.upper()
        if not any(part in upper for part in ("KEY", "SECRET", "TOKEN", "PASSWORD")):
            continue
        if secret and len(secret) >= 8:
            text = text.replace(secret, "[redacted]")
    return text


def _context() -> tuple[list[dict], list[str], list[str], list[str], list[dict]]:
    live = blogger_client.list_live_posts(100)
    titles = [str(post.get("title", "")) for post in live]
    try:
        titles += [draft["title"] for draft in publish.list_drafts()]
    except Exception:  # noqa: BLE001
        pass
    titles += state.recent_titles()
    titles = list(dict.fromkeys(title for title in titles if title))

    keywords = list(dict.fromkeys(store.all_keywords() + state.recent_keywords()))
    tags = sorted({
        str(tag).strip().lower()
        for post in live
        for tag in (post.get("labels") or [])
        if str(tag).strip()
    } | set(store.known_tags()))

    links = [dict(item) for item in config.PORTFOLIO_LINKS]
    links += [
        {"title": post.get("title", ""), "url": post.get("url", "")}
        for post in live if post.get("url")
    ]
    links = links[:40]
    return live, titles, keywords, tags, links


def _github_summary(record: dict[str, Any]) -> None:
    path = os.getenv("GITHUB_STEP_SUMMARY", "").strip()
    if not path:
        return
    lines = [
        f"## Blogger agent - {record.get('run_key', '')}",
        "",
        f"- status: **{record.get('status', '')}**",
        f"- mode: {record.get('mode', '')}",
        f"- title: {record.get('title', '')}",
        f"- keyword: {record.get('keyword', '')}",
        f"- checks: {record.get('checks_passed', 0)}/{record.get('checks_total', 0)}",
    ]
    if record.get("post_id"):
        lines.append(f"- post id: {record['post_id']}")
    if record.get("url"):
        lines.append(f"- url: {record['url']}")
    if record.get("meta_description"):
        lines.append(
            "- search description (paste manually in Blogger post settings): "
            + str(record["meta_description"])
        )
    if record.get("labels"):
        lines.append("- labels: " + ", ".join(str(x) for x in record["labels"]))
    if record.get("error"):
        lines.append(f"- error: {record['error']}")
    if record.get("publish_reasons"):
        lines.append("- publish blocked: " + "; ".join(record["publish_reasons"][:6]))
    try:
        with open(path, "a", encoding="utf-8") as handle:
            handle.write("\n".join(lines) + "\n")
    except OSError:
        pass


def _finish(record: dict[str, Any], slot: str, day: str) -> int:
    state.append_run(record)
    status = record.get("status", "")

    if status == "failed":
        notify.failure(record)
    elif status == "held":
        notify.hold(record)
    elif status == "published" and config.NOTIFY_ON_SUCCESS:
        notify.published(record)

    if status in {"published", "held"} and slot == "evening":
        try:
            notify.summary(day, state.runs_on(day))
        except Exception:  # noqa: BLE001
            pass

    _github_summary(record)
    print("\n--- run summary ---")
    for key in ("run_key", "status", "mode", "title", "keyword", "post_id", "url",
                "checks_passed", "checks_total", "duplicate", "plagiarism", "error"):
        if record.get(key) not in (None, ""):
            print(f"{key}: {record[key]}")
    if record.get("publish_reasons"):
        print("publish blocked: " + "; ".join(record["publish_reasons"][:8]))
    return 0 if status != "failed" else 1


def run(args: argparse.Namespace) -> int:
    now = datetime.now(config.IST)
    day = now.date().isoformat()
    slot = args.slot if args.slot in config.SLOTS else config.slot_for_time(now)
    run_key = config.run_key(slot, now)
    mode = (args.mode or config.MODE).strip().lower()
    if mode not in {"draft", "live"}:
        mode = "draft"
    dry = bool(args.dry_run)

    print(f"[run] key={run_key} slot={slot} mode={mode} dry_run={dry}")

    if not dry and not args.force:
        previous = state.find_run(run_key)
        if previous and previous.get("status") in {"draft_created", "held", "published", "dry_run"}:
            print(f"[skip] {run_key} already ran with status={previous.get('status')}")
            return 0

    try:
        published_today = publish.published_today_ist()
    except Exception as exc:  # noqa: BLE001
        print("[warn] could not read live posts, using local state:", redact(exc))
        published_today = state.daily_counts(day)["published"]

    if not dry and published_today >= config.DAILY_TARGET and not args.force:
        state.append_run({
            "run_key": run_key, "slot": slot, "mode": mode, "status": "skipped",
            "reason": f"daily target reached ({published_today}/{config.DAILY_TARGET})",
        })
        print(f"[skip] daily target reached ({published_today}/{config.DAILY_TARGET})")
        return 0

    try:
        _live, titles, keywords, _tags, links = _context()
    except Exception as exc:  # noqa: BLE001
        record = {
            "run_key": run_key, "slot": slot, "mode": mode, "status": "failed",
            "stage": "context", "error": redact(exc)[:500],
        }
        return _finish(record, slot, day)

    topic = topics.pick_topic(titles, keywords)
    if not topic:
        record = {
            "run_key": run_key, "slot": slot, "mode": mode, "status": "failed",
            "stage": "topic", "error": "no unused topic available",
        }
        return _finish(record, slot, day)

    record: dict[str, Any] = {
        "run_key": run_key,
        "slot": slot,
        "mode": mode,
        "dry_run": dry,
        "status": "failed",
        "topic": topic.get("title", ""),
        "topic_source": topic.get("source", ""),
        "topic_score": topic.get("score"),
    }

    try:
        if args.simulate_failure == "generate":
            raise pipeline.StageError("generate", "simulated failure for testing")

        article = publish.with_retry(
            lambda: pipeline.generate_article(topic, titles, _tags, links),
            attempts=2, base_delay=5, label="generate",
        )
        blog = article["blog"]
        facts = article["facts"]
        record.update({
            "title": blog.get("title", ""),
            "keyword": blog.get("focus_keyword", ""),
            "slug": blog.get("slug", ""),
            "category": blog.get("category", ""),
            "meta_description": blog.get("meta_description", ""),
            "labels": blog.get("tags", []),
            "facts": facts,
        })

        if args.simulate_failure == "verify":
            raise pipeline.StageError("verify", "simulated failure for testing")

        image = {"url": "", "attribution_html": ""}
        if not dry:
            try:
                image = media.attach_cover(
                    f"{topic.get('title', '')} {topic.get('keyword', '')}".strip(),
                    public_id_hint=blog.get("slug", "cover"),
                )
            except Exception as exc:  # noqa: BLE001
                print("[media] cover skipped:", redact(exc))
        blog["cover_image_url"] = image.get("url", "")
        if image.get("attribution_html"):
            record["image_credit"] = image.get("attribution_html", "")[:300]

        references = [] if dry else verify.reference_bodies(10)
        report = verify.evaluate(blog, facts, references, titles, bool(blog.get("cover_image_url")))
        record.update({
            "checks_total": report["checks_total"],
            "checks_passed": report["checks_passed"],
            "failures": report["failures"][:12],
            "duplicate": report["duplicate"],
            "plagiarism": report["plagiarism"],
            "facts_hold": report["facts_hold"],
            "publish_reasons": report["publish_reasons"],
            "publish_ok": report["publish_ok"],
        })

        html = pipeline.build_html(blog, image.get("url", ""), image.get("attribution_html", ""))

        if dry:
            record["status"] = "dry_run"
            record["html_bytes"] = len(html)
            return _finish(record, slot, day)

        if args.simulate_failure == "draft":
            raise pipeline.StageError("draft", "simulated failure for testing")

        created = publish.create_draft_with_retry(blog, html)
        record.update({
            "post_id": created.get("id", ""),
            "url": created.get("url", ""),
            "blogger_status": publish.post_status(created.get("id", "")),
        })

        can_publish = (
            mode == "live"
            and config.ALLOW_LIVE_PUBLISH
            and report["publish_ok"]
        )
        if can_publish:
            published = publish.publish_with_retry(created.get("id", ""))
            record.update({
                "status": "published",
                "url": published.get("url") or record.get("url", ""),
                "blogger_status": publish.post_status(created.get("id", "")),
            })
        elif mode == "live":
            record["status"] = "held"
        else:
            record["status"] = "draft_created"

    except Exception as exc:  # noqa: BLE001
        stage = getattr(exc, "stage", None)
        if not stage:
            stage = "ai" if isinstance(exc, ai_client.AIError) else "run"
        record.update({"status": "failed", "stage": stage, "error": redact(exc)[:500]})

    return _finish(record, slot, day)


def main() -> int:
    parser = argparse.ArgumentParser(description="Run one automated Blogger agent slot.")
    parser.add_argument("--slot", default="auto", choices=["auto", *config.SLOTS])
    parser.add_argument("--mode", default=None, choices=["draft", "live"])
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--simulate-failure", default="", choices=["", "generate", "verify", "draft"])
    args = parser.parse_args()
    return run(args)


if __name__ == "__main__":
    sys.exit(main())
