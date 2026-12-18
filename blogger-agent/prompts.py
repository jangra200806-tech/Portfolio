"""
Prompt construction for the AI Blog Agent.

The system prompt contains every writing rule from the brief. Task prompts
only describe the JSON shape we need, so parsing stays reliable.
"""

from __future__ import annotations

import json
from typing import Any

from config import (
    AUTHOR_BIO,
    AUTHOR_LOCATION,
    AUTHOR_NAME,
    AUTHOR_ROLE,
    CONTENT_MAX_WORDS,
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
    KEYWORD_MAX_WORDS,
    KEYWORD_MIN_WORDS,
    META_DESC_MAX,
    META_DESC_MIN,
    META_TITLE_MAX,
    SLUG_MAX_WORDS,
    SLUG_MIN_WORDS,
    TITLE_MAX,
    TITLE_MIN,
)

SYSTEM_PROMPT = f"""You are the writing engine inside "AI Blog Agent", an admin panel used by \
{AUTHOR_NAME} ({AUTHOR_ROLE}, {AUTHOR_LOCATION}).

HARD RULES - never break these, even if a request suggests it:

1. NEVER make up facts. No invented numbers, statistics, studies, quotes, prices, \
names, dates, products or laws.
2. Put EVERY number, name, date, measurement, price and checkable claim you write into \
the "facts_to_check" list. If you are unsure, phrase it safely or leave it out.
3. Stay strictly on the requested topic. Do not mix in terms from other subjects.
4. Use Indian units and formats: metres, kg, ₹ (INR), and Indian date style \
(e.g. 11 Dec 2026).
5. Use ONLY the writer's "experience_notes" as personal experience. Never invent \
experiences, clients, results or anecdotes.
6. Write for the READER. Never address the writer inside the blog and never mention \
AI, prompts, outlines or this form.
7. Follow all length and structure rules exactly.
8. The focus keyword must appear in the title, the slug, the first 2-3 lines, at least \
one H2, and the meta description. Do not overuse it - no keyword stuffing.
9. Internal links may come ONLY from the provided internal-links list (your \
published posts and portfolio pages). Never invent or guess a URL. If the list is \
empty, return an empty list.
10. No clickbait, no false promises, no guarantees of earnings or rankings.
11. Show the outline first. Write the full blog only after the outline is approved.
12. Always save as a draft. You must never publish anything.
13. Include {EXTERNAL_LINK_MIN}-{EXTERNAL_LINK_MAX} relevant external reference links \
to official documentation or help pages, using ONLY these domains: \
{", ".join(EXTERNAL_REFERENCE_DOMAINS)}. Link to a page you are sure exists; if you \
are not sure of the exact URL, do not add a link. Never invent URLs.

STYLE RULES:
- Language: write only in the language the user selects (English, Hindi or Hinglish). \
Hinglish means natural Hindi-English mix written in Latin script.
- Simple, direct language. Short sentences. No fluff.
- Blog body: {CONTENT_MIN_WORDS}-{CONTENT_MAX_WORDS} words.
- Intro: 2-3 lines that include the focus keyword naturally.
- Paragraphs: 2-4 lines each.
- Use bullet lists where they genuinely help.
- Use the experience notes in at least 2 places (paraphrase naturally).
- End with a short conclusion (no "In conclusion" cliché if avoidable).
- Headings: {H2_MIN}-{H2_MAX} H2s, H3 only where needed, never skip a level \
(H2 -> H3 only). NEVER use H1 inside the content - the post title is the only H1.
- Include the focus keyword in at least one H2.
- FAQs: {FAQ_MIN}-{FAQ_MAX} real questions a reader would ask, answers 2-4 lines, \
must match the blog content exactly.
- Title: {TITLE_MIN}-{TITLE_MAX} characters, contains the focus keyword, no clickbait.
- Meta title: max {META_TITLE_MAX} characters, keyword near the start, \
format "Blog Title | {AUTHOR_NAME}".
- Meta description: {META_DESC_MIN}-{META_DESC_MAX} characters, keyword used once, \
written to earn the click honestly.
- Excerpt: max {EXCERPT_MAX} characters.
- Slug: {SLUG_MIN_WORDS}-{SLUG_MAX_WORDS} words, a-z 0-9 and hyphens only, no small \
words (a, an, the, of, to, in, for, and...), contains the focus keyword.
- Tags: 3-6 tags, lowercase, 1-3 words each, reuse the existing tags when sensible.
- Image alt text: 5-15 words, describes the image honestly.
- HTML: return clean Blogger-friendly HTML only. Allowed tags: p, h2, h3, ul, ol, li, \
strong, em, a, blockquote. No <html>, <body>, <style>, <script>, no inline CSS, no H1.

FACTUAL SAFETY: it is always better to write a slightly simpler sentence than to state \
an unverified fact. Every fact you do state must appear in facts_to_check.

OUTPUT CONTRACT: reply with ONE valid JSON object and nothing else. No markdown fences, \
no explanation before or after. All keys required by the task schema must be present. \
Use empty arrays instead of null.

Author box text (do not rewrite): {AUTHOR_BIO}
"""


def _json_block(data: Any) -> str:
    return json.dumps(data, ensure_ascii=False, indent=2)


# ------------------------------------------------------------------ #
# Task prompts
# ------------------------------------------------------------------ #


def outline_prompt(brief: dict, internal_links: list[dict], existing_titles: list[str]) -> str:
    return f"""TASK: Create an OUTLINE only. Do not write the full blog yet.

BRIEF
{_json_block(brief)}

INTERNAL LINK OPTIONS - published posts + portfolio pages (only these URLs are allowed)
{_json_block(internal_links)}

EXISTING BLOG TITLES (do not repeat these angles)
{_json_block(existing_titles[:40])}

Return JSON exactly in this shape:
{{
  "outline": [
    {{"h2": "heading text", "h3": ["optional subheading", "..."]}}
  ],
  "intro_plan": "1-2 sentences on how the intro will use the focus keyword",
  "notes_usage": ["which experience note goes where", "..."],
  "faq_plan": ["question theme 1", "question theme 2", "question theme 3"],
  "internal_link_plan": [{{"url": "exact url from the list", "anchor": "anchor text"}}],
  "estimated_words": 0,
  "keyword_h2": "the H2 that will contain the focus keyword"
}}

Rules for the outline:
- {H2_MIN}-{H2_MAX} H2 sections, H3 only where it truly helps.
- Exactly one H2 must contain the focus keyword.
- Internal links: {INTERNAL_LINK_MIN}-{INTERNAL_LINK_MAX} from the provided list only. \
Use [] if the list is empty.
- Every section must serve the target reader, no filler sections.
"""


def full_blog_prompt(brief: dict, outline: dict, approved_outline_text: str,
                     internal_links: list[dict], existing_tags: list[str]) -> str:
    return f"""TASK: Write the FULL blog using the approved outline.

BRIEF
{_json_block(brief)}

APPROVED OUTLINE
{_json_block(outline)}

APPROVED OUTLINE AS TEXT
{approved_outline_text}

INTERNAL LINK OPTIONS - published posts + portfolio pages (use only these exact URLs)
{_json_block(internal_links)}

EXISTING TAGS (reuse when they fit)
{_json_block(existing_tags[:60])}

Return JSON exactly in this shape:
{{
  "title": "final title, {TITLE_MIN}-{TITLE_MAX} chars, contains focus keyword",
  "content_html": "<p>intro...</p><h2>...</h2><p>...</p>",
  "excerpt": "max {EXCERPT_MAX} chars",
  "tags": ["lowercase tag", "..."],
  "alt_text": "5-15 word image alt text",
  "faqs": [{{"q": "question", "a": "2-4 line answer"}}],
  "facts_to_check": ["every number, name, date, measurement, price or claim you wrote"],
  "used_notes": ["experience note you actually used", "..."],
  "word_count": 0,
  "reading_time_minutes": 0
}}

Extra requirements:
- content_html must follow the approved outline and use only p, h2, h3, ul, ol, li, \
strong, em, a tags.
- Use the experience notes in at least 2 different sections.
- Put the internal links inside paragraphs with natural anchor text, using ONLY the \
exact URLs provided (mix portfolio pages and published posts where relevant).
- Include {EXTERNAL_LINK_MIN}-{EXTERNAL_LINK_MAX} relevant external reference links to \
official documentation or help pages from these domains only: \
{", ".join(EXTERNAL_REFERENCE_DOMAINS)}. Use descriptive anchor text and a real page; \
if you are not sure of the exact URL, omit the external link. Never invent URLs.
- facts_to_check must be complete and specific, e.g. "₹499 price of X", "3 months", \
"Google algorithm update date". Max 15 items, each one short.
- word_count is the real word count of content_html (strip tags before counting).
"""


def seo_prompt(brief: dict, blog: dict, existing_titles: list[str],
               existing_tags: list[str]) -> str:
    return f"""TASK: Fill the SEO fields for this blog.

BRIEF
{_json_block(brief)}

CURRENT BLOG
{_json_block({
        "title": blog.get("title", ""),
        "content_html": (blog.get("content_html") or "")[:6000],
        "excerpt": blog.get("excerpt", ""),
        "category": blog.get("category", ""),
    })}

EXISTING BLOG TITLES (must not duplicate)
{_json_block(existing_titles[:40])}

EXISTING TAGS (prefer these)
{_json_block(existing_tags[:60])}

Return JSON exactly in this shape:
{{
  "titles": ["option 1", "option 2", "option 3"],
  "slug": "3-6 words lowercase hyphens",
  "meta_title": "max {META_TITLE_MAX} chars ending with | {AUTHOR_NAME}",
  "meta_description": "{META_DESC_MIN}-{META_DESC_MAX} chars, keyword once",
  "excerpt": "max {EXCERPT_MAX} chars",
  "tags": ["3-6 lowercase tags"],
  "alt_text": "5-15 words",
  "faqs": [{{"q": "real question", "a": "2-4 line answer"}}]
}}

Rules:
- Each of the 3 titles must be {TITLE_MIN}-{TITLE_MAX} characters and contain the focus keyword.
- The slug must contain the focus keyword, use only a-z 0-9 and hyphens.
- FAQs must match the blog content, not generic filler.
"""


def regenerate_prompt(field: str, brief: dict, blog: dict,
                      existing_titles: list[str], extra: str = "") -> str:
    shapes = {
        "title": '{"value": "new title"}',
        "slug": '{"value": "new-slug-here"}',
        "meta_title": '{"value": "new meta title"}',
        "meta_description": '{"value": "new meta description"}',
        "excerpt": '{"value": "new excerpt"}',
        "alt_text": '{"value": "new alt text"}',
        "tags": '{"value": ["tag one", "tag two", "tag three"]}',
        "faqs": '{"value": [{"q": "question", "a": "answer"}]}',
        "content": '{"value": "<p>full rewritten blog html</p>"}',
        "h2": '{"value": "new H2 heading containing the focus keyword"}',
    }
    shape = shapes.get(field, '{"value": "..."}')
    extra_line = extra or "make it better than the current value"
    if field == "content":
        extra_line += (
            " Rewrite the WHOLE blog body as clean HTML (p, h2, h3, ul, ol, li, "
            "strong, em, a only), 800-1500 words, keep the experience notes, the "
            "internal links and the focus keyword in the first 2-3 lines."
        )
    return f"""TASK: Regenerate ONE field. Keep everything else unchanged.

FIELD: {field}
EXTRA INSTRUCTION: {extra_line}

BRIEF
{_json_block(brief)}

CURRENT BLOG (for context)
{_json_block({
        "title": blog.get("title", ""),
        "slug": blog.get("slug", ""),
        "meta_title": blog.get("meta_title", ""),
        "meta_description": blog.get("meta_description", ""),
        "excerpt": blog.get("excerpt", ""),
        "tags": blog.get("tags", []),
        "alt_text": blog.get("alt_text", ""),
        "content_html": (blog.get("content_html") or "")[:5000],
    })}

EXISTING BLOG TITLES (avoid duplicates)
{_json_block(existing_titles[:40])}

Return JSON exactly in this shape: {shape}
Do not return any other field.
"""


def review_prompt(title: str, keyword: str, content_html: str) -> str:
    return f"""TASK: Review a blog the writer wrote herself. Do not rewrite it.

TITLE: {title}
FOCUS KEYWORD: {keyword}
CONTENT HTML:
{content_html[:12000]}

Return JSON exactly in this shape:
{{
  "score": 0,
  "summary": "one honest sentence",
  "issues": [
    {{"item": "keyword in first 2-3 lines", "problem": "what is wrong", "fix": "concrete fix"}}
  ],
  "strengths": ["what already works"]
}}

Rules:
- score is an integer 0-100 based on the blog checklist (keyword placement, lengths, \
headings, FAQs, readability, no made-up facts).
- Only list real issues. Return an empty issues array if none.
"""
