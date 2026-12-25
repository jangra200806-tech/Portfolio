"""Generate an original Hinglish blog post with Groq.

The model is asked for strict JSON:
    {"title": str, "content": html_body, "labels": [str, ...], "image_keyword": str}

Every response is validated (Hinglish Roman script, clean HTML, word count,
4-6 H2 sections, 2-3 FAQ H3 questions, 3-5 labels) and regenerated on failure.
"""

from __future__ import annotations

import html
import logging
import re
import time
from html.parser import HTMLParser
from typing import Any

import config
import utils

logger = logging.getLogger(__name__)

DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
MARKDOWN_HEADING_RE = re.compile(r"(?m)^\s{0,3}#{1,6}\s")
WORD_RE = re.compile(r"[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)?")

SYSTEM_PROMPT = """You are a friendly Indian student blogger who writes in Hinglish for Naina Jangra's blog.

HINGLISH STYLE
- Hinglish means Hindi words written in Roman/English letters mixed naturally with English, the way young Indians chat or write on social media. Example tone: "Aaj ke time mein AI tools ne students ki life kaafi easy bana di hai."
- NEVER use Devanagari characters. Roman script only.
- Keep the tone friendly, simple, conversational and practical for Indian students.
- Original content only. Use the news reference only as inspiration; do not copy sentences or paraphrase an article closely.
- Do NOT invent facts, numbers, dates, studies, quotes, salaries, exam dates, scheme names or statistics. If you are unsure about a detail, keep it general and safe.

REQUIRED STRUCTURE (HTML body for Blogger)
- Start with an opening intro paragraph, <p>.
- Include 4 to 6 <h2> sections TOTAL, exactly in this plan:
  1-2. A few main sections with practical tips, steps or examples (3-4 main <h2> sections in total).
  3. One FAQ section <h2> containing 2 or 3 questions marked with <h3> and short answers in <p>. Use <h3> ONLY for FAQ questions.
  4. One conclusion <h2> ending with a short, friendly call to action.
- Include at least one practical bullet list using <ul><li>...</li></ul>.
- Use clean HTML only: <p>, <h2>, <h3>, <ul>, <li>, <strong>, <em>, <a href="...">.
- Do NOT include <h1>; the title is stored separately. Do NOT repeat the title as a heading inside the body.
- No Markdown, no code fences, no <html>/<head>/<body>, no scripts/styles, no images.

LENGTH
- Total body text must be 700 to 1000 words. Aim for about 850 words and count carefully.
- Keep paragraphs short (1-3 sentences) so the post is easy to read on mobile.

TITLE
- Catchy, clear Hinglish title, 55-95 characters, no clickbait and no false claims.

LABELS AND IMAGE KEYWORD
- labels: 3 to 5 short, relevant labels in English/Roman script.
- image_keyword: 1-2 simple English words for a Pixabay landscape image (e.g. "laptop study" or "ai tools").

OUTPUT
- Return ONLY one valid JSON object, no extra text, with exactly these keys:
{"title": "string", "content": "<p>...</p>", "labels": ["label1", "label2", "label3"], "image_keyword": "string"}
- Remember: valid JSON requires escaping every double quote inside the HTML and using \\n between HTML blocks if needed."""


class _BlogHTMLSanitizer(HTMLParser):
    """Allow only a small safe set of formatting tags and plain text."""

    ALLOWED = {
        "p",
        "h2",
        "h3",
        "ul",
        "ol",
        "li",
        "strong",
        "em",
        "b",
        "i",
        "a",
        "br",
        "blockquote",
    }
    SKIP = {
        "script",
        "style",
        "noscript",
        "iframe",
        "object",
        "embed",
        "svg",
        "form",
        "input",
        "button",
        "textarea",
        "select",
        "option",
        "canvas",
        "video",
        "audio",
    }
    VOID = {"br"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.stack: list[str] = []
        self.skip_stack: list[str] = []

    @staticmethod
    def _norm(tag: str) -> str:
        tag = (tag or "").lower()
        return "h2" if tag == "h1" else tag

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = self._norm(tag)
        if tag in self.SKIP:
            self.skip_stack.append(tag)
            return
        if self.skip_stack or tag not in self.ALLOWED:
            return
        if tag == "br":
            self.parts.append("<br>")
            return
        if tag == "a":
            href = ""
            for key, value in attrs:
                if (key or "").lower() == "href" and value:
                    href = str(value).strip()
                    break
            if href.lower().startswith(("http://", "https://")):
                self.parts.append(
                    f'<a href="{html.escape(href, quote=True)}" rel="noopener">'
                )
            else:
                self.parts.append("<a>")
            self.stack.append("a")
            return
        self.parts.append(f"<{tag}>")
        self.stack.append(tag)

    def handle_startendtag(
        self, tag: str, attrs: list[tuple[str, str | None]]
    ) -> None:
        tag = self._norm(tag)
        if tag in self.SKIP:
            return
        if self.skip_stack:
            return
        if tag == "br":
            self.parts.append("<br>")
        elif tag in self.ALLOWED:
            self.handle_starttag(tag, attrs)
            self.handle_endtag(tag)

    def handle_endtag(self, tag: str) -> None:
        tag = self._norm(tag)
        if tag in self.SKIP:
            if tag in self.skip_stack:
                while self.skip_stack:
                    if self.skip_stack.pop() == tag:
                        break
            return
        if self.skip_stack or tag == "br" or tag not in self.ALLOWED:
            return
        if tag in self.stack:
            while self.stack:
                opened = self.stack.pop()
                self.parts.append(f"</{opened}>")
                if opened == tag:
                    break

    def handle_data(self, data: str) -> None:
        if self.skip_stack:
            return
        self.parts.append(html.escape(data, quote=False))

    def close(self) -> None:
        super().close()
        while self.stack:
            self.parts.append(f"</{self.stack.pop()}>")

    def result(self) -> str:
        return "".join(self.parts).strip()


def sanitize_html(raw_html: str) -> str:
    """Clean model HTML with an allow-list; maps h1 to h2, strips scripts/styles."""
    parser = _BlogHTMLSanitizer()
    parser.feed(raw_html or "")
    parser.close()
    return parser.result()


def count_words(html_body: str) -> int:
    """Count visible words in an HTML fragment."""
    text = re.sub(r"<[^>]+>", " ", html_body or "")
    return len(WORD_RE.findall(html.unescape(text)))


def _clean_plain_text(value: str) -> str:
    text = html.unescape(str(value or ""))
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _strip_outer_fence(text: str) -> str:
    value = (text or "").strip()
    if value.startswith("```"):
        value = re.sub(r"^```[A-Za-z0-9_-]*\s*", "", value, count=1)
        value = re.sub(r"\s*```$", "", value, count=1)
    return value.strip()


def _build_user_prompt(topic: dict[str, Any], feedback: str = "") -> str:
    title = _clean_plain_text(str(topic.get("title") or "Untitled topic"))
    source = _clean_plain_text(str(topic.get("source") or "Trending news"))
    url = str(topic.get("url") or "").strip()
    published = str(topic.get("published") or "").strip()

    lines = [
        "Write one complete, original Hinglish blog post for Indian students.",
        f"Topic headline (inspiration only): {title}",
        f"Source: {source}",
    ]
    if published:
        lines.append(f"Published: {published}")
    if url:
        lines.append(f"Reference URL (do not copy text): {url}")
    lines.extend(
        [
            "",
            "Make it genuinely useful: explain the idea simply, share practical steps/tips/examples, "
            "and add a short FAQ and a friendly conclusion CTA.",
            "Do not state unverified news details, dates, numbers or statistics; keep uncertain details general.",
            "",
            "Structure checklist:",
            "- HTML body begins with an intro <p> (do not put the title inside the content).",
            "- 4-6 <h2> sections total: 3-4 main sections + one FAQ + one conclusion with a call to action.",
            "- FAQ: 2-3 questions as <h3> with short answers in <p>; use <h3> ONLY for FAQ questions.",
            "- At least one <ul><li>...</li></ul> practical bullet list.",
            "- 700-1000 words total, aim ~850 words.",
            "- 3-5 short labels in English/Roman script.",
            "- image_keyword: 1-2 simple English words for Pixabay.",
            "- No Devanagari characters anywhere; no Markdown; no code fences; no images.",
            "",
            'Strict JSON only with keys: "title", "content", "labels", "image_keyword".',
        ]
    )
    if feedback:
        lines.extend(
            [
                "",
                "YOUR PREVIOUS ATTEMPT WAS REJECTED. Fix this exact problem:",
                feedback,
                "Return the full corrected JSON object from scratch. No extra commentary.",
            ]
        )
    return "\n".join(lines)


def _validate_and_normalize(data: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(data, dict):
        raise ValueError("Model response must be a JSON object")

    # --- Title ---
    raw_title = data.get("title")
    if not isinstance(raw_title, str) or not raw_title.strip():
        raise ValueError("Missing 'title' string")
    title = _clean_plain_text(raw_title)
    title = re.sub(r"^#+\s*", "", title).strip()
    if DEVANAGARI_RE.search(title):
        raise ValueError("Title contains Devanagari characters; use Roman-script Hinglish only")
    if not 15 <= len(title) <= 130:
        raise ValueError(f"Title must be 15-130 characters (got {len(title)})")

    # --- Content ---
    raw_content = data.get("content")
    if not isinstance(raw_content, str) or not raw_content.strip():
        raise ValueError("Missing 'content' HTML string")
    raw_content = _strip_outer_fence(raw_content)
    if DEVANAGARI_RE.search(raw_content):
        raise ValueError("Content contains Devanagari characters; write Hindi in Roman script only")
    if "```" in raw_content or "**" in raw_content or MARKDOWN_HEADING_RE.search(raw_content):
        raise ValueError("Content contains Markdown formatting; use clean HTML only")
    if re.search(r"<h1\b", raw_content, flags=re.IGNORECASE):
        # The sanitizer maps h1 to h2, but ask for a cleaner retry.
        raise ValueError("Content must not contain <h1>; start with intro <p> and use <h2> for sections")

    content = sanitize_html(raw_content)
    if not content:
        raise ValueError("Content became empty after HTML cleaning")
    if DEVANAGARI_RE.search(content):
        raise ValueError("Sanitized content contains Devanagari characters")

    h2_count = len(re.findall(r"<h2>", content))
    h3_count = len(re.findall(r"<h3>", content))
    p_count = len(re.findall(r"<p>", content))
    li_count = len(re.findall(r"<li>", content))
    if not 4 <= h2_count <= 6:
        raise ValueError(f"Use 4-6 <h2> sections in total (found {h2_count})")
    if not config.FAQ_MIN <= h3_count <= config.FAQ_MAX:
        raise ValueError(
            f"FAQ must have {config.FAQ_MIN}-{config.FAQ_MAX} questions as <h3> "
            f"(found {h3_count}); use <h3> only for FAQ questions"
        )
    if p_count < 4:
        raise ValueError(f"Add short <p> paragraphs for readable sections (found {p_count})")
    if li_count < 1:
        raise ValueError("Add at least one practical bullet list using <ul><li>...</li></ul>")

    words = count_words(content)
    if not config.POST_MIN_WORDS <= words <= config.POST_MAX_WORDS:
        raise ValueError(
            f"Content has {words} words; it must be {config.POST_MIN_WORDS}-"
            f"{config.POST_MAX_WORDS} words. Expand or tighten it with useful details "
            "without inventing facts or statistics"
        )

    # --- Labels ---
    raw_labels = data.get("labels")
    if isinstance(raw_labels, str):
        labels_input = [part.strip() for part in re.split(r"[,;\n]+", raw_labels) if part.strip()]
    elif isinstance(raw_labels, list):
        labels_input = [str(part).strip() for part in raw_labels if str(part).strip()]
    else:
        labels_input = []
    if not labels_input:
        raise ValueError("Missing 'labels'; provide 3-5 short labels")
    if DEVANAGARI_RE.search(" ".join(labels_input)):
        raise ValueError("Labels must be in English/Roman script, not Devanagari")

    labels: list[str] = []
    seen_labels: set[str] = set()
    for label in labels_input:
        cleaned = _clean_plain_text(label).lstrip("#").strip()
        if not cleaned:
            continue
        cleaned = cleaned[:30].strip()
        key = cleaned.lower()
        if key not in seen_labels:
            seen_labels.add(key)
            labels.append(cleaned)

    # Keep within 3-5; pad with safe niche labels only if the model returned too few.
    for fallback in ("AI Tools", "Technology", "Student Tips", "India"):
        if len(labels) >= config.LABELS_MIN:
            break
        if fallback.lower() not in seen_labels:
            labels.append(fallback)
            seen_labels.add(fallback.lower())
    labels = labels[: config.LABELS_MAX]

    # --- Image keyword ---
    raw_keyword = data.get("image_keyword")
    if not isinstance(raw_keyword, str) or not raw_keyword.strip():
        raise ValueError("Missing 'image_keyword' string for Pixabay")
    if DEVANAGARI_RE.search(raw_keyword):
        raise ValueError("image_keyword must be in English, not Devanagari")
    keyword = _clean_plain_text(raw_keyword)
    keyword = re.sub(r"[^\w\s-]", " ", keyword, flags=re.UNICODE)
    keyword_words = keyword.split()
    if not keyword_words:
        raise ValueError("image_keyword is empty after cleaning")
    image_keyword = " ".join(keyword_words[:4])

    return {
        "title": title,
        "content": content,
        "labels": labels,
        "image_keyword": image_keyword,
    }


def write_blog(topic: dict[str, Any], max_attempts: int = 3) -> dict[str, Any]:
    """Generate and validate a blog post. Retries on bad JSON or failed checks."""
    if not config.GROQ_API_KEY:
        raise RuntimeError(
            "GROQ_API_KEY is missing. Add it to .env (free key: "
            "https://console.groq.com/keys)."
        )

    feedback = ""
    last_error = "unknown error"
    for attempt in range(1, max_attempts + 1):
        logger.info(
            "Writing blog with Groq model %s (attempt %d/%d)",
            config.GROQ_MODEL,
            attempt,
            max_attempts,
        )
        try:
            data = utils.groq_json(
                SYSTEM_PROMPT,
                _build_user_prompt(topic, feedback),
                temperature=0.7,
                max_tokens=4096,
            )
            blog = _validate_and_normalize(data)
            logger.info(
                "Blog ready: title=%r, words=%d, labels=%s, image_keyword=%r",
                blog["title"],
                count_words(blog["content"]),
                blog["labels"],
                blog["image_keyword"],
            )
            return blog
        except utils.GroqAPIError as exc:
            logger.error("Groq API error while writing blog: %s", exc)
            raise RuntimeError(f"Groq API error: {exc}") from exc
        except Exception as exc:
            last_error = str(exc)
            feedback = (
                f"Your previous output was rejected: {last_error}. "
                "Fix that exact issue and return a complete corrected JSON object."
            )
            logger.warning(
                "Blog generation attempt %d/%d failed validation: %s",
                attempt,
                max_attempts,
                exc,
            )
            if attempt < max_attempts:
                time.sleep(1.2 * attempt)

    raise RuntimeError(
        f"Could not generate a valid blog after {max_attempts} attempts: {last_error}"
    )
