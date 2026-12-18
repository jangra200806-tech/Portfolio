"""Article generation pipeline (same modules as the Streamlit app)."""

from __future__ import annotations

import re
from typing import Any

import ai_client
import content_html as ch
from automation import config


class StageError(RuntimeError):
    def __init__(self, stage: str, message: str):
        super().__init__(message)
        self.stage = stage


def slugify(value: str) -> str:
    clean = "".join(ch.lower() if ch.isalnum() else "-" for ch in str(value or ""))
    parts = [part for part in clean.split("-") if part]
    return "-".join(parts)[:80]


def _brief(topic: dict[str, Any]) -> dict[str, str]:
    return {
        "focus_keyword": " ".join(str(topic.get("keyword", "")).split()),
        "experience_notes": "\n".join(config.NOTES),
        "target_reader": str(topic.get("reader") or config.TARGET_READER).strip(),
        "language": config.LANGUAGE,
    }


def _outline_text(outline: dict[str, Any]) -> str:
    lines: list[str] = []
    for item in outline.get("outline", []) or []:
        if isinstance(item, dict):
            if item.get("h2"):
                lines.append(f"H2: {item['h2']}")
            for sub in item.get("h3", []) or []:
                lines.append(f"  H3: {sub}")
    for theme in outline.get("faq_plan", []) or []:
        lines.append(f"FAQ theme: {theme}")
    return "\n".join(lines)


def _check_outline(outline: dict[str, Any]) -> None:
    sections = [s for s in (outline.get("outline") or []) if isinstance(s, dict) and s.get("h2")]
    if len(sections) < 4:
        raise StageError("outline", f"Only {len(sections)} outline sections returned.")
    if len(sections) > 9:
        raise StageError("outline", f"Too many outline sections ({len(sections)}).")
    if len(outline.get("faq_plan") or []) < 2:
        raise StageError("outline", "Outline has no FAQ plan.")


def _clean_faqs(*groups: list[Any]) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    seen: set[str] = set()
    for group in groups:
        for item in group or []:
            if not isinstance(item, dict):
                continue
            question = str(item.get("q", "")).strip()
            answer = str(item.get("a", "")).strip()
            if not question or not answer:
                continue
            key = question.lower()
            if key in seen:
                continue
            seen.add(key)
            out.append({"q": question[:220], "a": answer[:900]})
    return out[:5]


def generate_article(topic: dict[str, Any], existing_titles: list[str],
                     existing_tags: list[str],
                     internal_links: list[dict[str, str]] | None = None) -> dict[str, Any]:
    internal_links = internal_links or []
    brief = _brief(topic)
    if not (2 <= len(brief["focus_keyword"].split()) <= 5):
        raise StageError("brief", "Focus keyword must be 2-5 words.")

    try:
        outline = ai_client.generate_outline(brief, internal_links, existing_titles)
    except ai_client.AIError:
        raise
    except Exception as exc:  # noqa: BLE001
        raise StageError("outline", f"Outline failed: {str(exc)[:200]}") from exc
    _check_outline(outline)

    try:
        written = ai_client.write_full_blog(
            brief, outline, _outline_text(outline), internal_links, existing_tags
        )
    except ai_client.AIError:
        raise
    except Exception as exc:  # noqa: BLE001
        raise StageError("write", f"Full blog failed: {str(exc)[:200]}") from exc

    title = str(written.get("title", "")).strip()
    body = ch.normalise_body(written.get("content_html", ""))
    if not title or ch.word_count(body) < 250:
        raise StageError("write", "Claude returned an empty or very short article.")

    allowed_links = [
        str(item.get("url", "")) for item in internal_links
        if isinstance(item, dict) and item.get("url")
    ]
    used_links = [url for url in ch.extract_links(body) if url in allowed_links]

    try:
        seo = ai_client.fill_seo(
            brief,
            {"title": title, "content_html": body, "excerpt": written.get("excerpt", ""),
             "category": topic.get("category", "")},
            existing_titles,
            existing_tags,
        )
    except ai_client.AIError:
        raise
    except Exception as exc:  # noqa: BLE001
        raise StageError("seo", f"SEO fields failed: {str(exc)[:200]}") from exc

    tags: list[str] = []
    for item in (seo.get("tags") or []) + (written.get("tags") or []):
        tag = " ".join(str(item).split()).strip().lower()
        if tag and tag not in tags:
            tags.append(tag)

    facts: list[str] = []
    for item in written.get("facts_to_check") or []:
        fact = " ".join(str(item).split()).strip()
        if len(fact) >= 3 and fact.lower() not in {f.lower() for f in facts}:
            facts.append(fact)

    blog = {
        "focus_keyword": brief["focus_keyword"],
        "experience_notes": brief["experience_notes"],
        "target_reader": brief["target_reader"],
        "language": brief["language"],
        "title": title,
        "slug": slugify(str(seo.get("slug") or title)),
        "meta_title": str(seo.get("meta_title") or "")[:60].strip(),
        "meta_description": str(seo.get("meta_description") or "")[:160].strip(),
        "excerpt": str(seo.get("excerpt") or written.get("excerpt") or "")[:200].strip(),
        "category": str(topic.get("category") or "Blogging & SEO"),
        "tags": tags[:6],
        "cover_image_url": "",
        "alt_text": str(seo.get("alt_text") or written.get("alt_text") or "").strip(),
        "content_html": body,
        "faqs": _clean_faqs(seo.get("faqs"), written.get("faqs")),
        "internal_links": used_links,
    }
    return {"brief": brief, "outline": outline, "written": written, "seo": seo,
            "blog": blog, "facts": facts[:15]}


def build_html(blog: dict[str, Any], image_url: str = "",
               attribution_html: str = "") -> str:
    html = ch.build_full_content(
        blog.get("content_html", ""),
        image_url=image_url,
        alt_text=blog.get("alt_text", ""),
        faqs=blog.get("faqs") or [],
    )
    if attribution_html:
        html = html + "\n" + attribution_html
    return html
