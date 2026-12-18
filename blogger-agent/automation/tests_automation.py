"""Offline tests for the automation package.

Run from blogger-agent/:
    .venv\\Scripts\\python.exe automation\\tests_automation.py

No network, no API keys, no Blogger writes.
"""

from __future__ import annotations

import os
import tempfile
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

# Isolate the run log before importing the package config.
_TMP = tempfile.mkdtemp(prefix="blogger-agent-test-")
os.environ["AUTOMATION_STATE_DIR"] = _TMP

from automation import config, media, notify, pipeline, publish, state, topics, verify  # noqa: E402

FAILS: list[str] = []


def ok(condition: bool, message: str) -> None:
    print(("  PASS  " if condition else "  FAIL  ") + message)
    if not condition:
        FAILS.append(message)


def test_timezone_and_slots() -> None:
    print("timezone / slots")
    ok(datetime(2026, 12, 11, 9, 0, tzinfo=config.IST).utcoffset()
       == timedelta(hours=5, minutes=30), "IST is UTC+05:30")
    ok(config.slot_for_time(datetime(2026, 12, 11, 8, 0, tzinfo=config.IST)) == "morning",
       "08:00 maps to morning")
    ok(config.slot_for_time(datetime(2026, 12, 11, 17, 0, tzinfo=config.IST)) == "evening",
       "17:00 maps to evening")
    ok(config.run_key("morning", datetime(2026, 12, 11, 9, 0, tzinfo=config.IST))
       == "2026-12-11-morning", "run key uses IST date")


def test_state() -> None:
    print("state")
    state.append_run({"run_key": "2026-12-11-morning", "status": "draft_created",
                      "title": "Test", "keyword": "test keyword"})
    state.append_run({"run_key": "2026-12-11-evening", "status": "failed"})
    ok(state.find_run("2026-12-11-morning") is not None, "find_run works")
    ok(state.daily_counts("2026-12-11")["draft_created"] == 1, "daily draft count")
    ok("test keyword" in state.recent_keywords(), "recent keyword tracked")
    config.STATE_FILE.write_text(config.STATE_FILE.read_text(encoding="utf-8") + "not-json\n",
                                 encoding="utf-8")
    ok(len(state.load_runs()) == 2, "corrupt line ignored")


def test_topics() -> None:
    print("topics")
    ok(topics.normalize("Portfolio  Website!") == "portfolio website", "normalize")
    ok(topics.jaccard("portfolio website tips", "portfolio website tips") == 1.0, "jaccard identical")
    ok(topics.is_duplicate("Blog SEO checklist", "blog seo checklist",
                           ["Old post"], ["blog seo checklist"]) is not None,
       "duplicate keyword rejected")
    ok(topics.is_duplicate("A brand new topic about hosting", "brand new hosting topic",
                           ["Blog SEO checklist"], []) is None,
       "unique topic accepted")

    fake = [{"title": "Content calendar for solo bloggers", "keyword": "content calendar bloggers",
             "category": "Blogging & SEO", "reader": "bloggers", "source": "evergreen"}]
    with patch("automation.topics.fetch_trends", return_value=[]), \
         patch("automation.topics.load_evergreen", return_value=fake):
        picked = topics.pick_topic(["content calendar for solo bloggers"],
                                   ["content calendar bloggers"])
        ok(picked is None, "exhausted backlog returns None")
        picked = topics.pick_topic([], [])
        ok(bool(picked) and picked["keyword"] == "content calendar bloggers", "topic picked")


def test_verify() -> None:
    print("verify")
    body = "<p>" + " ".join(f"word{i}" for i in range(40)) + "</p>"
    ok(verify.similarity(body, body) == 1.0, "identical content similarity 1.0")
    ok(verify.similarity(body, "<p>completely different words here</p>") == 0.0,
       "different content similarity 0.0")
    hold, _ = verify.fact_policy(["₹499 price"], "<p>costs ₹499</p>")
    ok(hold, "facts force a strict hold")
    hold, _ = verify.fact_policy([], "<p>no numbers here</p>")
    ok(not hold, "clean body without facts passes")


def test_retry() -> None:
    print("retry")
    calls = {"n": 0}

    def flaky() -> str:
        calls["n"] += 1
        if calls["n"] < 3:
            raise RuntimeError("boom")
        return "done"

    ok(publish.with_retry(flaky, attempts=3, base_delay=0) == "done", "retry succeeds on third try")
    ok(calls["n"] == 3, "retry used three attempts")

    def always_fail() -> None:
        raise RuntimeError("nope")

    try:
        publish.with_retry(always_fail, attempts=2, base_delay=0)
        ok(False, "retry re-raises after last attempt")
    except RuntimeError:
        ok(True, "retry re-raises after last attempt")


def test_notify() -> None:
    print("notify")
    cleared = {key: "" for key in ("SMTP_HOST", "SMTP_PORT", "SMTP_USER",
                                   "SMTP_PASSWORD", "ALERT_EMAIL_TO")}
    with patch.dict(os.environ, cleared, clear=False):
        ok(notify.smtp_configured() is False, "SMTP detected as missing")
        ok(notify.send("test", "body") is False, "send is a safe no-op without SMTP")


def test_media() -> None:
    print("media")
    credit = media.attribution_html({
        "creator": "Jane <Doe>", "license": "by", "title": "Photo",
        "foreign_landing_url": "https://example.com/p",
    })
    ok("Jane &lt;Doe&gt;" in credit, "attribution is HTML-escaped")
    ok("(BY)" in credit, "license shown")
    ok("https://example.com/p" in credit, "source link present")


def test_pipeline_with_mocks() -> None:
    print("pipeline")
    outline = {
        "outline": [{"h2": f"Section {i} about portfolio website tips"} for i in range(5)],
        "faq_plan": ["question one", "question two", "question three"],
    }
    written = {
        "title": "Portfolio Website Tips for Beginners in India",
        "content_html": "<p>portfolio website tips for beginners</p>" + "<p>helpful words here</p>" * 120,
        "faqs": [{"q": "Why?", "a": "Because this answer has enough words in it."}],
        "tags": ["portfolio", "seo"],
        "facts_to_check": ["free hosting limit"],
        "alt_text": "a laptop showing a simple portfolio website",
    }
    seo = {
        "slug": "portfolio-website-tips-beginners",
        "meta_title": "Portfolio Website Tips | Naina Jangra",
        "meta_description": "portfolio website tips " + "x" * 130,
        "excerpt": "Short excerpt for the card.",
        "tags": ["portfolio", "seo", "career"],
        "alt_text": "a laptop showing a simple portfolio website",
        "faqs": [{"q": "Why?", "a": "Because this answer has enough words in it."}],
    }
    topic = {"title": "Portfolio website tips", "keyword": "portfolio website tips",
             "category": "Web Development", "reader": "new freelancers"}
    with patch("automation.pipeline.ai_client.generate_outline", return_value=outline), \
         patch("automation.pipeline.ai_client.write_full_blog", return_value=written), \
         patch("automation.pipeline.ai_client.fill_seo", return_value=seo):
        article = pipeline.generate_article(topic, [], [])
    blog = article["blog"]
    ok(blog["title"] == written["title"], "title merged")
    ok(blog["focus_keyword"] == "portfolio website tips", "keyword kept")
    ok(blog["slug"] == "portfolio-website-tips-beginners", "slug generated")
    ok(article["facts"] == ["free hosting limit"], "facts extracted")
    ok(bool(pipeline.build_html(blog, "https://example.com/i.jpg")), "html built")


def test_workflow_file() -> None:
    print("workflow")
    root = Path(__file__).resolve().parent.parent.parent
    path = root / ".github" / "workflows" / "blogger-agent.yml"
    ok(path.exists(), "workflow file exists")
    if path.exists():
        text = path.read_text(encoding="utf-8")
        ok("30 3 * * *" in text, "morning cron (09:00 IST)")
        ok("30 12 * * *" in text, "evening cron (18:00 IST)")
        ok("workflow_dispatch" in text, "manual dispatch enabled")
        ok("AUTOMATION_MODE" in text, "mode comes from variables")


def main() -> int:
    for test in (test_timezone_and_slots, test_state, test_topics, test_verify,
                 test_retry, test_notify, test_media, test_pipeline_with_mocks,
                 test_workflow_file):
        test()
        print()
    if FAILS:
        print(f"{len(FAILS)} FAILED")
        for item in FAILS:
            print(" -", item)
        return 1
    print("ALL AUTOMATION TESTS PASSED")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
