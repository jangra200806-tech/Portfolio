"""
Offline smoke test - no network, no API keys, no Streamlit.

Run:
    python smoke_test.py

It checks the parts that are easy to break:
  * content -> HTML conversion (cover, alt, onerror, FAQ JSON-LD, author box)
  * sanitising (no scripts / no H1 inside content)
  * the SEO checklist (needs a passing blog + a failing blog)
  * duplicate keyword / slug checks in blogs.json
  * prompt builders (no AI call)
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

import content_html as ch
import prompts
import seo_checks
import store
from images import placeholder_data_uri

FAILS: list[str] = []


def ok(condition: bool, message: str) -> None:
    if condition:
        print(f"  PASS  {message}")
    else:
        print(f"  FAIL  {message}")
        FAILS.append(message)


# ------------------------------------------------------------------ #
# Fixtures
# ------------------------------------------------------------------ #

KEYWORD = "blogger seo checklist"
NOTE_ONE = "I rebuilt my blog layout last month"
NOTE_TWO = "I lost traffic when I skipped internal links"

FILLER = (
    "A simple checklist keeps the work predictable, and predictable work keeps "
    "a small blog moving forward without burnout or guesswork for the writer. "
)


def good_content() -> str:
    parts = [
        f"<p>This {KEYWORD} is built for new writers who publish alone and want "
        "clean, honest results without paid tools.</p>",
        f"<p>{NOTE_ONE}, so I tested every step below on a real blog.</p>",
        f"<h2>{KEYWORD.title()} step by step</h2>",
    ]
    parts.append("<p>" + FILLER * 6 + "</p>")
    parts.append("<h3>Start with one keyword</h3>")
    parts.append("<p>" + FILLER * 6 + "</p>")
    parts.append("<h2>Write the first draft</h2>")
    parts.append("<p>" + FILLER * 6 + "</p>")
    parts.append("<h2>Fix headings</h2>")
    parts.append("<p>" + FILLER * 6 + "</p>")
    parts.append("<h2>Add internal links</h2>")
    parts.append(f"<p>{NOTE_TWO}. A guide like <a href=\"https://example.blogspot.com/p/start\">"
                 "this starter post</a> explains the first step.</p>")
    parts.append("<p>Another useful read is <a href=\"https://example.blogspot.com/p/more\">"
                 "this follow-up</a> with practical examples.</p>")
    parts.append("<p>For official steps, see <a href=\"https://support.google.com/blogger/\">"
                 "Blogger Help</a> before changing settings.</p>")
    parts.append("<h2>Check on mobile</h2>")
    parts.append("<p>" + FILLER * 6 + "</p>")
    parts.append("<h2>Publish and review</h2>")
    parts.append("<p>" + FILLER * 6 + "</p>")
    parts.append('<p><img src="https://images.example.com/cover.jpg" alt="'
                 'blogger seo checklist on a laptop screen" /></p>')
    return "\n".join(parts)


def good_blog() -> dict:
    desc = (
        "Use this practical blogger seo checklist to plan keywords, headings and "
        "internal links so a small blog can grow steadily without paid tools or hype."
    )
    return {
        "focus_keyword": KEYWORD,
        "experience_notes": NOTE_ONE + "\n" + NOTE_TWO + "\nI check my site speed weekly",
        "target_reader": "new bloggers in small Indian cities",
        "language": "English",
        "title": "Blogger SEO Checklist for New Bloggers in 2026",
        "slug": "blogger-seo-checklist-beginners",
        "meta_title": "Blogger SEO Checklist for Beginners | Naina Jangra",
        "meta_description": desc,
        "excerpt": "A short, practical checklist for new bloggers.",
        "category": "Blogging & SEO",
        "tags": ["blogger", "seo", "checklist", "beginners"],
        "cover_image_url": "https://images.example.com/cover.jpg",
        "alt_text": "blogger seo checklist on a laptop screen",
        "content_html": good_content(),
        "faqs": [
            {"q": "How long should a blog post be?",
             "a": "Aim for 800 to 1500 useful words. Short posts are fine when the answer is short."},
            {"q": "Do internal links matter?",
             "a": "Yes. Two or three relevant links help readers and search engines understand the topic."},
            {"q": "How often should I publish?",
             "a": "Two to four good posts a month beat ten rushed ones, especially for a new blog."},
        ],
        "internal_links": [
            "https://example.blogspot.com/p/start",
            "https://example.blogspot.com/p/more",
        ],
    }


def good_flags() -> dict:
    return {
        "facts": [{"text": "800 to 1500 word range", "checked": True},
                  {"text": "two to four posts a month", "checked": True}],
        "facts_checked": True,
        "read_full": True,
        "image_source_ok": True,
    }


# ------------------------------------------------------------------ #
# Tests
# ------------------------------------------------------------------ #


def test_content_html() -> None:
    print("\n[content_html]")
    blog = good_blog()
    full = ch.build_full_content(
        blog["content_html"],
        image_url=blog["cover_image_url"],
        alt_text=blog["alt_text"],
        faqs=blog["faqs"],
    )
    ok(blog["alt_text"] in full, "cover image keeps alt text")
    ok("onerror=" in full, "cover image has an onerror fallback")
    ok("min read" in full, "reading time line present")
    ok("FAQPage" in full, "FAQPage JSON-LD present")
    ok("Written by" in full, "author box present")
    ok("application/ld+json" in full, "JSON-LD script tag present")
    ok(full.count("<h1") == 0, "no H1 inside generated content")
    ok(ch.word_count(blog["content_html"]) >= 800, "sample content is 800+ words")

    reading = ch.reading_time_label(blog["content_html"])
    ok(reading.endswith("min read"), f"reading time label -> {reading}")

    messy = "## First heading\nSome text\n- one\n- two\n### Sub heading\nMore text"
    converted = ch.normalise_body(messy)
    ok("<h2>" in converted and "<h3>" in converted, "markdown-lite converted to headings")
    ok("<ul>" in converted and "<li>" in converted, "markdown-lite list converted to <ul>")

    dirty = '<p>ok</p><script>alert(1)</script><h1>bad</h1><img src="x" onerror="evil()">'
    cleaned = ch.sanitize_html(dirty)
    ok("<script" not in cleaned, "script tags stripped")
    ok("<h1" not in cleaned, "H1 stripped from content")
    ok("evil()" not in cleaned, "inline onerror stripped from hand-written HTML")

    ok(placeholder_data_uri().startswith("data:image/svg+xml"), "placeholder is an inline SVG")


def test_seo_checks() -> None:
    print("\n[seo_checks]")
    import config

    tmp = tempfile.mkdtemp()
    store.DATA_FILE = Path(tmp) / "blogs.json"
    blog = good_blog()
    external = seo_checks.external_links(blog["content_html"])
    status = {url: 200 for url in list(blog["internal_links"]) + external}
    checks = seo_checks.run_checks(blog, good_flags(), status)
    failed = seo_checks.failures(checks)
    for item in failed:
        print(f"    red: {item['group']} -> {item['label']} ({item['detail']})")
    ok(seo_checks.all_ok(checks), f"a complete blog passes all {len(checks)} checks")

    broken = dict(blog)
    broken["meta_description"] = "too short"
    broken["slug"] = "a-of-the"
    broken["title"] = "Short"
    bad_checks = seo_checks.run_checks(broken, good_flags(), status)
    ok(not seo_checks.all_ok(bad_checks), "a broken blog fails the checklist")

    labels = {f"{c['group']}|{c['label']}" for c in seo_checks.failures(bad_checks)}
    ok(any("Meta description" in l for l in labels), "short meta description flagged")
    ok(any("Slug" in l for l in labels), "bad slug flagged")
    ok(any("Title length" in l for l in labels), "short title flagged")

    no_links = dict(blog)
    no_links["internal_links"] = []
    ok(not seo_checks.all_ok(seo_checks.run_checks(no_links, good_flags(), {})),
       "missing internal links blocked")

    unticked = good_flags()
    unticked["facts"] = [{"text": "something", "checked": False}]
    ok(not seo_checks.all_ok(seo_checks.run_checks(blog, unticked, status)),
       "unticked fact blocks publish")

    order = dict(blog)
    order["content_html"] = "<h2>One</h2><h4>Skipped</h4>" + blog["content_html"]
    order_checks = seo_checks.run_checks(order, good_flags(), status)
    ok(any(c["label"].startswith("H2 -> H3") and not c["ok"]
           for c in order_checks), "H2 -> H4 skip is flagged")
    store.DATA_FILE = config.DATA_FILE


def test_store() -> None:
    print("\n[store]")
    with tempfile.TemporaryDirectory() as tmp:
        store.DATA_FILE = Path(tmp) / "blogs.json"
        store.save_blogs([])
        ok(store.load_blogs() == [], "empty store loads")

        saved = store.upsert_blog({
            "title": "Blogger SEO Checklist", "slug": "blogger-seo-checklist",
            "keyword": "Blogger SEO Checklist", "status": "draft", "url": "https://x",
        })
        ok(bool(saved.get("id")), "upsert returns an id")
        ok(store.keyword_exists("blogger seo checklist"), "keyword duplicate detected")
        ok(store.slug_exists("blogger-seo-checklist"), "slug duplicate detected")
        ok(not store.keyword_exists("another keyword"), "different keyword is free")
        ok(store.keyword_exists("blogger seo checklist", exclude_id=saved["id"]) is False,
           "own record can be excluded")

        store.set_status(saved["id"], "published", url="https://blogspot.com/post")
        rows = store.load_blogs()
        ok(rows[0]["status"] == "published" and rows[0]["url"].endswith("/post"),
           "status + url updated")
        ok(store.published_today_count() == 1, "published-today counter works")
        ok(store.last_published() is not None, "last published lookup works")

    # restore default path for other tests
    import config
    store.DATA_FILE = config.DATA_FILE


def test_prompts() -> None:
    print("\n[prompts]")
    brief = {"focus_keyword": KEYWORD, "experience_notes": NOTE_ONE,
             "target_reader": "new bloggers", "language": "English"}
    blog = good_blog()

    sys_prompt = prompts.SYSTEM_PROMPT
    ok("NEVER make up facts" in sys_prompt, "system prompt forbids invented facts")
    ok("facts_to_check" in sys_prompt, "system prompt requires the facts list")
    ok("Always save as a draft" in sys_prompt, "system prompt forbids publishing")
    ok("Never address the writer" in sys_prompt, "system prompt has the reader rule")

    for name, text in {
        "outline": prompts.outline_prompt(brief, [], []),
        "full": prompts.full_blog_prompt(brief, {"outline": []}, "H2: x", [], []),
        "seo": prompts.seo_prompt(brief, blog, [], []),
        "regen": prompts.regenerate_prompt("slug", brief, blog, []),
        "review": prompts.review_prompt("t", "k", "<p>x</p>"),
    }.items():
        ok(KEYWORD in text or "TASK:" in text, f"{name} prompt built")

    ok(json.loads('{"ok": true}')["ok"] is True, "json sanity")


def main() -> int:
    print("AI Blog Agent - offline smoke test")
    test_content_html()
    test_seo_checks()
    test_store()
    test_prompts()

    print("\n" + "=" * 50)
    if FAILS:
        print(f"{len(FAILS)} check(s) failed:")
        for item in FAILS:
            print(" -", item)
        return 1
    print("All smoke checks passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
