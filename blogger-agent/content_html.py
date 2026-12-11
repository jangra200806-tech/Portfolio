"""
Content -> Blogger-friendly HTML.

Produces one clean HTML string with:
  * reading-time line
  * cover image (alt + onerror fallback)
  * body (H2/H3, lists, links)
  * FAQ section + FAQPage JSON-LD
  * author box
"""

from __future__ import annotations

import html as html_lib
import json
import re
from datetime import datetime

import bleach

from config import (
    AUTHOR_BIO,
    AUTHOR_LOCATION,
    AUTHOR_NAME,
    AUTHOR_ROLE,
    WORDS_PER_MINUTE,
)
from images import placeholder_data_uri

ALLOWED_TAGS = [
    "p", "br", "h2", "h3", "h4", "ul", "ol", "li",
    "strong", "em", "b", "i", "a", "blockquote",
    "figure", "figcaption", "img", "table", "thead", "tbody", "tr", "th", "td",
]

ALLOWED_ATTRS = {
    "a": ["href", "title", "rel", "target"],
    "img": ["src", "alt", "title", "width", "height", "loading"],
    "*": ["class"],
}

ALLOWED_PROTOCOLS = ["http", "https"]

_TAG_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")
_H1_RE = re.compile(r"<h1\b", re.I)
_HEADING_RE = re.compile(r"<h([1-4])\b[^>]*>(.*?)</h\1>", re.I | re.S)
_IMG_RE = re.compile(r"<img\b[^>]*>", re.I)
_ALT_RE = re.compile(r"\balt\s*=\s*(\"([^\"]*)\"|'([^']*)')", re.I)
_HREF_RE = re.compile(r"<a\b[^>]*\bhref\s*=\s*(\"([^\"]*)\"|'([^']*)')", re.I)


# ------------------------------------------------------------------ #
# Text utilities
# ------------------------------------------------------------------ #


def strip_html(value: str) -> str:
    text = _TAG_RE.sub(" ", value or "")
    return _WS_RE.sub(" ", html_lib.unescape(text)).strip()


def word_count(value: str) -> int:
    return len([w for w in strip_html(value).split(" ") if w.strip()])


def reading_time_minutes(value: str) -> int:
    return max(1, round(word_count(value) / WORDS_PER_MINUTE))


def reading_time_label(value: str) -> str:
    return f"{reading_time_minutes(value)} min read"


def first_paragraph_text(body_html: str) -> str:
    match = re.search(r"<p\b[^>]*>(.*?)</p>", body_html or "", re.I | re.S)
    if not match:
        return strip_html(body_html)[:400]
    return strip_html(match.group(1))


def extract_headings(body_html: str) -> list[dict]:
    out = []
    for level, inner in _HEADING_RE.findall(body_html or ""):
        out.append({"level": int(level), "text": strip_html(inner)})
    return out


def has_h1(body_html: str) -> bool:
    return bool(_H1_RE.search(body_html or ""))


def image_tags(body_html: str) -> list[str]:
    return _IMG_RE.findall(body_html or "")


def img_alt(tag: str) -> str:
    match = _ALT_RE.search(tag or "")
    if not match:
        return ""
    return (match.group(2) if match.group(2) is not None else match.group(3) or "").strip()


def extract_links(value: str) -> list[str]:
    """All href values in a chunk of HTML, in order, de-duplicated."""
    found: list[str] = []
    for match in _HREF_RE.finditer(value or ""):
        url = (match.group(2) if match.group(2) is not None else match.group(3) or "").strip()
        if url and url not in found:
            found.append(url)
    return found


# ------------------------------------------------------------------ #
# Sanitiser
# ------------------------------------------------------------------ #


def sanitize_html(value: str) -> str:
    """Keep only tags Blogger/blog readers handle safely."""
    cleaned = bleach.clean(
        value or "",
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRS,
        protocols=ALLOWED_PROTOCOLS,
        strip=True,
        strip_comments=True,
    )
    # empty paragraphs look messy in Blogger
    cleaned = re.sub(r"<p>\s*(&nbsp;|\s)*</p>", "", cleaned, flags=re.I)
    return cleaned.strip()


def normalise_body(value: str) -> str:
    """Turn loose markdown-ish output into HTML, then sanitise."""
    text = (value or "").strip()
    if not text:
        return ""

    if "<p" in text.lower() or "<h2" in text.lower():
        return sanitize_html(text)

    # Fallback: treat as markdown-lite.
    lines = text.splitlines()
    out: list[str] = []
    buffer: list[str] = []

    def flush_paragraph() -> None:
        if buffer:
            out.append("<p>" + " ".join(buffer).strip() + "</p>")
            buffer.clear()

    for raw in lines:
        line = raw.strip()
        if not line:
            flush_paragraph()
            continue
        if line.startswith("### "):
            flush_paragraph()
            out.append(f"<h3>{line[4:].strip()}</h3>")
        elif line.startswith("## "):
            flush_paragraph()
            out.append(f"<h2>{line[3:].strip()}</h2>")
        elif line.startswith(("- ", "* ")):
            flush_paragraph()
            out.append(f"<li>{line[2:].strip()}</li>")
        else:
            buffer.append(line)
    flush_paragraph()

    joined = "\n".join(out)
    # wrap any run of <li> in a <ul>
    joined = re.sub(r"(?:<li>.*?</li>\s*)+", lambda m: "<ul>" + m.group(0) + "</ul>",
                    joined, flags=re.S)
    return sanitize_html(joined)


# ------------------------------------------------------------------ #
# Building blocks
# ------------------------------------------------------------------ #


def _safe_json_for_script(payload: dict) -> str:
    text = json.dumps(payload, ensure_ascii=False)
    return text.replace("</", "<\\/")


def build_reading_line(body_html: str, updated: datetime | None = None) -> str:
    when = (updated or datetime.now()).strftime("%d %b %Y")
    return (
        '<p style="font-size:14px;color:#5b6b64;margin:0 0 18px">'
        f"📖 {reading_time_label(body_html)} &middot; Updated {when}"
        "</p>"
    )


def build_cover(image_url: str, alt_text: str) -> str:
    if not (image_url or "").strip():
        return ""
    src = html_lib.escape(image_url.strip(), quote=True)
    alt = html_lib.escape((alt_text or "Blog cover image").strip(), quote=True)
    fallback = placeholder_data_uri()
    return (
        "<figure style=\"margin:0 0 22px\">"
        f'<img src="{src}" alt="{alt}" width="1200" height="630" loading="lazy" '
        f'onerror="this.onerror=null;this.src=\'{fallback}\'" '
        'style="width:100%;height:auto;border-radius:12px" />'
        "</figure>"
    )


def build_faq_section(faqs: list[dict]) -> str:
    items = [(str(f.get("q", "")).strip(), str(f.get("a", "")).strip())
             for f in (faqs or []) if str(f.get("q", "")).strip()]
    if not items:
        return ""

    parts = ['<h2 id="faqs">FAQs</h2>']
    for question, answer in items:
        parts.append(f"<h3>{html_lib.escape(question)}</h3>")
        parts.append(f"<p>{html_lib.escape(answer)}</p>")
    return "\n".join(parts)


def build_faq_jsonld(faqs: list[dict]) -> str:
    items = []
    for faq in faqs or []:
        question = str(faq.get("q", "")).strip()
        answer = str(faq.get("a", "")).strip()
        if question and answer:
            items.append({
                "@type": "Question",
                "name": question,
                "acceptedAnswer": {"@type": "Answer", "text": answer},
            })
    if not items:
        return ""

    payload = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": items,
    }
    return (
        '<script type="application/ld+json">'
        + _safe_json_for_script(payload)
        + "</script>"
    )


def build_author_box() -> str:
    name = html_lib.escape(AUTHOR_NAME)
    role = html_lib.escape(f"{AUTHOR_ROLE}, {AUTHOR_LOCATION}")
    bio = html_lib.escape(AUTHOR_BIO)
    return (
        '<div class="author-box" style="margin-top:28px;padding:18px 20px;'
        'border:1px solid #d8e9e1;border-radius:12px;background:#f6fbf8">'
        '<p style="margin:0 0 6px;font-weight:700">'
        f"Written by {name}"
        "</p>"
        f'<p style="margin:0 0 8px;font-size:13px;color:#5b6b64">{role}</p>'
        f'<p style="margin:0;font-size:14px;line-height:1.65">{bio}</p>'
        "</div>"
    )


# ------------------------------------------------------------------ #
# Full document
# ------------------------------------------------------------------ #


def build_full_content(
    body_html: str,
    *,
    image_url: str = "",
    alt_text: str = "",
    faqs: list[dict] | None = None,
    updated: datetime | None = None,
    include_reading_line: bool = True,
) -> str:
    body = normalise_body(body_html)
    faqs = faqs or []

    blocks = []
    if include_reading_line:
        blocks.append(build_reading_line(body, updated))
    cover = build_cover(image_url, alt_text)
    if cover:
        blocks.append(cover)
    blocks.append(body)
    faq_html = build_faq_section(faqs)
    if faq_html:
        blocks.append(faq_html)
    blocks.append(build_author_box())
    faq_jsonld = build_faq_jsonld(faqs)
    if faq_jsonld:
        blocks.append(faq_jsonld)

    return "\n".join(block for block in blocks if block.strip())


def preview_html(full_html: str) -> str:
    """Small wrapper so the preview looks like a blog post inside Streamlit."""
    return (
        "<div style=\"max-width:720px;margin:0 auto;font-family:system-ui,sans-serif;"
        "line-height:1.7;color:#1d2b26\">"
        + (full_html or "")
        + "</div>"
    )
