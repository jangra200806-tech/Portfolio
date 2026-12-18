"""
SEO / quality checklist.

Every check returns a small dict so the UI can paint a green/red panel.
The Publish button is enabled only when ``all_ok()`` is True.
"""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import urlparse

import content_html as ch
import store
from config import (
    CONTENT_MIN_WORDS,
    EXCERPT_MAX,
    EXTERNAL_LINK_MAX,
    EXTERNAL_LINK_MIN,
    EXTERNAL_REFERENCE_DOMAINS,
    FAQ_MAX,
    FAQ_MIN,
    H2_MAX,
    H2_MIN,
    INTERNAL_LINK_MAX,
    INTERNAL_LINK_MIN,
    META_DESC_MAX,
    META_DESC_MIN,
    META_TITLE_MAX,
    SITE_URL,
    SLUG_MAX_WORDS,
    SLUG_MIN_WORDS,
    STOP_WORDS,
    TAG_MAX,
    TAG_MIN,
    TITLE_MAX,
    TITLE_MIN,
)

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DIGIT_RE = re.compile(r"\d")


def _norm(text: str) -> str:
    return " ".join(str(text or "").lower().split())


def has_keyword(text: str, keyword: str) -> bool:
    kw = _norm(keyword)
    return bool(kw) and kw in _norm(text)


def keyword_is_latin(keyword: str) -> bool:
    return bool(keyword) and all(ord(ch) < 128 for ch in keyword)


def check(group: str, label: str, ok: bool, detail: str = "") -> dict[str, Any]:
    return {"group": group, "label": label, "ok": bool(ok), "detail": detail}


# ------------------------------------------------------------------ #
# Individual groups
# ------------------------------------------------------------------ #


def _keyword_checks(blog: dict) -> list[dict]:
    keyword = (blog.get("focus_keyword") or "").strip()
    title = blog.get("title") or ""
    slug = blog.get("slug") or ""
    body = blog.get("content_html") or ""
    meta_desc = blog.get("meta_description") or ""
    first = ch.first_paragraph_text(body)

    headings = [h["text"] for h in ch.extract_headings(body) if h["level"] == 2]
    in_h2 = any(has_keyword(h, keyword) for h in headings)

    return [
        check("Keyword", "Keyword in title", has_keyword(title, keyword),
              "Add the focus keyword to the title."),
        check("Keyword", "Keyword in slug",
              has_keyword(slug.replace("-", " "), keyword) if keyword_is_latin(keyword)
              else bool(slug),
              "Slug must contain the keyword (transliterate Hindi keywords)."),
        check("Keyword", "Keyword in first 2-3 lines", has_keyword(first, keyword),
              "Use the keyword naturally in the opening paragraph."),
        check("Keyword", "Keyword in one H2", in_h2,
              "One H2 must contain the focus keyword."),
        check("Keyword", "Keyword in meta description", has_keyword(meta_desc, keyword),
              "Mention the keyword once in the meta description."),
    ]


def _meta_checks(blog: dict) -> list[dict]:
    title = (blog.get("title") or "").strip()
    meta_title = (blog.get("meta_title") or "").strip()
    meta_desc = (blog.get("meta_description") or "").strip()
    excerpt = (blog.get("excerpt") or "").strip()

    title_len = len(title)
    meta_len = len(meta_title)
    desc_len = len(meta_desc)

    return [
        check("Meta", f"Title length {TITLE_MIN}-{TITLE_MAX}",
              TITLE_MIN <= title_len <= TITLE_MAX, f"Now {title_len} chars."),
        check("Meta", f"Meta title <= {META_TITLE_MAX}",
              meta_len <= META_TITLE_MAX and meta_len > 0, f"Now {meta_len} chars."),
        check("Meta", f"Meta description {META_DESC_MIN}-{META_DESC_MAX}",
              META_DESC_MIN <= desc_len <= META_DESC_MAX, f"Now {desc_len} chars."),
        check("Meta", f"Excerpt <= {EXCERPT_MAX}",
              len(excerpt) <= EXCERPT_MAX and bool(excerpt), f"Now {len(excerpt)} chars."),
        check("Meta", "Category selected", bool(blog.get("category"))) ,
        check("Meta", f"Tags {TAG_MIN}-{TAG_MAX}",
              TAG_MIN <= len(blog.get("tags") or []) <= TAG_MAX,
              f"Now {len(blog.get('tags') or [])} tags."),
    ]


def _slug_checks(blog: dict, own_id: str | None) -> list[dict]:
    slug = (blog.get("slug") or "").strip()
    words = [w for w in slug.split("-") if w]
    small = [w for w in words if w in STOP_WORDS]

    checks = [
        check("Slug", "Slug has 3-6 words", SLUG_MIN_WORDS <= len(words) <= SLUG_MAX_WORDS,
              f"Now {len(words)} words."),
        check("Slug", "Lowercase, hyphens only", bool(SLUG_RE.match(slug)) and slug == slug.lower(),
              "Use only a-z, 0-9 and single hyphens."),
        check("Slug", "No small words (a/the/of/...)", not small,
              ("Remove: " + ", ".join(small)) if small else ""),
        check("Slug", "Slug is unique", bool(slug) and not store.slug_exists(slug, exclude_id=own_id),
              "This slug was already used (blogs.json)."),
    ]
    return checks


def _content_checks(blog: dict) -> list[dict]:
    body = blog.get("content_html") or ""
    words = ch.word_count(body)
    return [
        check("Content", f"Content >= {CONTENT_MIN_WORDS} words", words >= CONTENT_MIN_WORDS,
              f"Now {words} words (aim 800-1500)."),
        check("Content", "Cover image added", bool((blog.get("cover_image_url") or "").strip())),
        check("Content", "Image alt text (5-15 words)",
              5 <= len((blog.get("alt_text") or "").split()) <= 15,
              f"Now {len((blog.get('alt_text') or '').split())} words."),
        check("Content", "Experience notes used", _notes_used(blog),
              "At least 2 of your experience notes must appear in the blog."),
    ]


def _heading_checks(blog: dict) -> list[dict]:
    body = blog.get("content_html") or ""
    headings = ch.extract_headings(body)
    h2s = [h for h in headings if h["level"] == 2]

    # order: no H1, start at H2, never skip a level
    order_ok = not ch.has_h1(body)
    previous = 1
    for heading in headings:
        level = heading["level"]
        if level > previous + 1:
            order_ok = False
        previous = level

    return [
        check("Headings", "No H1 inside content", not ch.has_h1(body),
              "The Blogger post title is the only H1."),
        check("Headings", "H2 -> H3 order (no skipping)", order_ok,
              "Never jump from H2 to H4."),
        check("Headings", f"{H2_MIN}-{H2_MAX} H2 sections", H2_MIN <= len(h2s) <= H2_MAX,
              f"Now {len(h2s)} H2s."),
    ]


def _image_checks(blog: dict) -> list[dict]:
    body = blog.get("content_html") or ""
    tags = ch.image_tags(body)
    missing = [tag[:80] for tag in tags if not ch.img_alt(tag)]
    return [
        check("Images", "Every image has alt text", not missing,
              f"{len(missing)} image(s) missing alt text." if missing else ""),
    ]


def _is_owned_link(url: str) -> bool:
    """Blogger post or portfolio URL (counts as an internal link)."""
    if not url:
        return False
    host = urlparse(url).netloc.lower()
    if host == urlparse(SITE_URL).netloc.lower():
        return True
    return (
        host == "blogspot.com"
        or host.endswith(".blogspot.com")
        or host in {"blogger.com", "www.blogger.com"}
    )


def _is_allowed_external(url: str) -> bool:
    host = urlparse(url).netloc.lower()
    for domain in EXTERNAL_REFERENCE_DOMAINS:
        if host == domain or host.endswith("." + domain):
            return True
    return False


def external_links(html_value: str) -> list[str]:
    """Outbound reference links in the body that are not blog/portfolio links."""
    found: list[str] = []
    for url in ch.extract_links(html_value or ""):
        if url.startswith(("http://", "https://")) and not _is_owned_link(url) and url not in found:
            found.append(url)
    return found


def _link_checks(blog: dict, link_status: dict[str, int]) -> list[dict]:
    links = [url for url in (blog.get("internal_links") or []) if url]
    count_ok = INTERNAL_LINK_MIN <= len(links) <= INTERNAL_LINK_MAX

    statuses = {url: link_status.get(url) for url in links}
    unchecked = [url for url, code in statuses.items() if code is None]
    broken = {url: code for url, code in statuses.items() if code is not None and code != 200}

    if not links:
        detail = "Add 2-3 links: portfolio pages or your published posts."
    elif unchecked:
        detail = f"{len(unchecked)} link(s) not checked yet - click 'Check links'."
    elif broken:
        detail = "; ".join(f"{url} -> {code}" for url, code in broken.items())
    else:
        detail = ""

    return [
        check("Links", f"{INTERNAL_LINK_MIN}-{INTERNAL_LINK_MAX} internal links",
              count_ok, f"Now {len(links)} links."),
        check("Links", "All internal links return HTTP 200",
              bool(links) and not unchecked and not broken, detail),
        check("Links", "Links come from your blog or portfolio",
              all(_is_owned_link(url) for url in links) if links else False,
              "Only use URLs from the provided list (published posts + portfolio)."),
    ]


def _external_link_checks(blog: dict, link_status: dict[str, int]) -> list[dict]:
    links = external_links(blog.get("content_html") or "")
    count_ok = EXTERNAL_LINK_MIN <= len(links) <= EXTERNAL_LINK_MAX
    allowed_ok = all(_is_allowed_external(url) for url in links)

    statuses = {url: link_status.get(url) for url in links}
    unchecked = [url for url, code in statuses.items() if code is None]
    broken = {url: code for url, code in statuses.items() if code is not None and code != 200}

    if len(links) < EXTERNAL_LINK_MIN:
        detail = "Add 1-2 official reference links (docs/help pages)."
    elif not allowed_ok:
        detail = "Use only: " + ", ".join(EXTERNAL_REFERENCE_DOMAINS)
    elif unchecked:
        detail = f"{len(unchecked)} reference link(s) not checked yet - click 'Check links'."
    elif broken:
        detail = "; ".join(f"{url} -> {code}" for url, code in broken.items())
    else:
        detail = ""

    return [
        check("References", f"{EXTERNAL_LINK_MIN}-{EXTERNAL_LINK_MAX} external reference links",
              count_ok, f"Now {len(links)} links."),
        check("References", "References use official sources",
              bool(links) and allowed_ok,
              "" if allowed_ok else detail),
        check("References", "All reference links return HTTP 200",
              bool(links) and not unchecked and not broken,
              "" if (links and not unchecked and not broken) else
              (detail or "Add reference links first.")),
    ]


def _faq_checks(blog: dict) -> list[dict]:
    faqs = [f for f in (blog.get("faqs") or []) if str(f.get("q", "")).strip()]
    answers_ok = all(len(str(f.get("a", "")).split()) >= 6 for f in faqs)
    return [
        check("FAQ", f"{FAQ_MIN}-{FAQ_MAX} FAQs", FAQ_MIN <= len(faqs) <= FAQ_MAX,
              f"Now {len(faqs)} FAQs."),
        check("FAQ", "Every FAQ has an answer", answers_ok and bool(faqs)),
    ]


def _notes_used(blog: dict) -> bool:
    notes = [n.strip() for n in (blog.get("experience_notes") or "").splitlines() if n.strip()]
    if not notes:
        return False
    body = _norm(ch.strip_html(blog.get("content_html") or ""))

    matched = 0
    for note in notes:
        words = [w for w in re.findall(r"[a-zA-Z\u0900-\u097F]{4,}", note.lower())
                 if w not in STOP_WORDS]
        if not words:
            continue
        hits = sum(1 for w in set(words[:6]) if w in body)
        if hits >= 2:
            matched += 1

    needed = 2 if len(notes) >= 2 else 1
    return matched >= needed


def _fact_checks(blog: dict, flags: dict) -> list[dict]:
    facts = flags.get("facts") or []
    body = blog.get("content_html") or ""
    has_digits = bool(DIGIT_RE.search(ch.strip_html(body)))
    unticked = [f for f in facts if not f.get("checked")]

    if facts:
        facts_detail = f"{len(unticked)} item(s) still unticked."
        facts_ok = not unticked
    else:
        facts_ok = not has_digits
        facts_detail = "No facts listed but the blog contains numbers - list them first."

    return [
        check("Facts", "Facts to Check list is complete", facts_ok, facts_detail),
        check("Facts", "All facts ticked", facts_ok, facts_detail),
        check("Facts", "'Facts Checked' confirmed", bool(flags.get("facts_checked"))),
        check("Facts", "I read the full blog once", bool(flags.get("read_full"))),
        check("Facts", "Image is mine or from Unsplash/Pexels/Pixabay",
              bool(flags.get("image_source_ok"))),
    ]


# ------------------------------------------------------------------ #
# Public API
# ------------------------------------------------------------------ #


def run_checks(blog: dict, flags: dict | None = None,
               link_status: dict[str, int] | None = None,
               own_id: str | None = None) -> list[dict]:
    flags = flags or {}
    link_status = link_status or {}

    checks: list[dict] = []
    checks += _keyword_checks(blog)
    checks += _meta_checks(blog)
    checks += _slug_checks(blog, own_id)
    checks += _content_checks(blog)
    checks += _heading_checks(blog)
    checks += _image_checks(blog)
    checks += _link_checks(blog, link_status)
    checks += _external_link_checks(blog, link_status)
    checks += _faq_checks(blog)
    checks += _fact_checks(blog, flags)
    return checks


def all_ok(checks: list[dict]) -> bool:
    return bool(checks) and all(c["ok"] for c in checks)


def failures(checks: list[dict]) -> list[dict]:
    return [c for c in checks if not c["ok"]]


def summary(checks: list[dict]) -> tuple[int, int]:
    passed = sum(1 for c in checks if c["ok"])
    return passed, len(checks)


def grouped(checks: list[dict]) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    for item in checks:
        out.setdefault(item["group"], []).append(item)
    return out
