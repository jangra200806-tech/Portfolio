"""
Thin, defensive wrapper around the Claude API.

* One place reads ANTHROPIC_API_KEY (from the environment only).
* Every call asks for strict JSON and repairs a broken response once.
* Errors are converted into short, friendly messages for the UI.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any

import anthropic

from config import AI_MAX_TOKENS, AI_MODEL, AI_TIMEOUT_SECONDS
import prompts


class AIError(RuntimeError):
    """Friendly error that is safe to show in the UI."""


# ------------------------------------------------------------------ #
# Client
# ------------------------------------------------------------------ #


def is_configured() -> bool:
    return bool(os.getenv("ANTHROPIC_API_KEY", "").strip())


def _client() -> anthropic.Anthropic:
    key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    if not key:
        raise AIError("ANTHROPIC_API_KEY missing. Add it to blogger-agent/.env and restart.")
    return anthropic.Anthropic(api_key=key, timeout=AI_TIMEOUT_SECONDS, max_retries=1)


def _friendly(exc: Exception) -> AIError:
    text = str(exc)
    low = text.lower()
    if "authentication" in low or "invalid x-api-key" in low or "401" in low:
        return AIError("Anthropic rejected the API key. Check ANTHROPIC_API_KEY in .env.")
    if "model" in low and ("not found" in low or "404" in low):
        return AIError(
            f"Model '{AI_MODEL}' is not available for this API key. "
            "Set AI_MODEL in .env to a model your account can use."
        )
    if "rate" in low and "limit" in low:
        return AIError("Anthropic rate limit hit. Wait a minute and try again.")
    if "credit" in low or "billing" in low or "quota" in low:
        return AIError("Anthropic account has no credit left. Check billing.")
    if "overloaded" in low:
        return AIError("Claude is overloaded right now. Try again in a few seconds.")
    if "timeout" in low or "timed out" in low:
        return AIError("Claude took too long. Try again with a shorter brief.")
    return AIError(f"AI call failed: {text[:300]}")


# ------------------------------------------------------------------ #
# JSON helpers
# ------------------------------------------------------------------ #

_FENCE = re.compile(r"```(?:json)?\s*(.*?)```", re.S)


def _extract_json(text: str) -> Any:
    text = (text or "").strip()
    if not text:
        raise ValueError("empty response")

    fence = _FENCE.search(text)
    if fence:
        text = fence.group(1).strip()

    try:
        return json.loads(text)
    except ValueError:
        pass

    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end > start:
        candidate = text[start:end + 1]
        try:
            return json.loads(candidate)
        except ValueError:
            # common small fixes
            fixed = candidate.replace("\u201c", '"').replace("\u201d", '"')
            fixed = re.sub(r",\s*([}\]])", r"\1", fixed)
            return json.loads(fixed)

    raise ValueError("no JSON object found")


def _ask_json(system: str, user: str, max_tokens: int = AI_MAX_TOKENS) -> dict:
    client = _client()
    messages = [{"role": "user", "content": user}]

    try:
        first = client.messages.create(
            model=AI_MODEL,
            max_tokens=max_tokens,
            system=system,
            messages=messages,
        )
    except Exception as exc:  # noqa: BLE001 - mapped below
        raise _friendly(exc) from exc

    text = "".join(
        block.text for block in getattr(first, "content", []) if getattr(block, "type", "") == "text"
    )
    try:
        data = _extract_json(text)
        if isinstance(data, dict):
            return data
        return {"value": data}
    except ValueError:
        pass

    # One repair attempt: tell the model exactly what went wrong.
    repair_messages = [
        {"role": "user", "content": user},
        {"role": "assistant", "content": text[:6000] or "(empty)"},
        {
            "role": "user",
            "content": (
                "Your previous reply was not valid JSON. Reply again with ONE valid JSON "
                "object only. No markdown, no explanation, no trailing text."
            ),
        },
    ]
    try:
        second = client.messages.create(
            model=AI_MODEL,
            max_tokens=max_tokens,
            system=system,
            messages=repair_messages,
        )
    except Exception as exc:  # noqa: BLE001
        raise _friendly(exc) from exc

    text2 = "".join(
        block.text for block in getattr(second, "content", []) if getattr(block, "type", "") == "text"
    )
    try:
        data = _extract_json(text2)
    except ValueError as exc:
        raise AIError(
            "Claude returned text that is not valid JSON. Try again or regenerate the field."
        ) from exc
    return data if isinstance(data, dict) else {"value": data}


# ------------------------------------------------------------------ #
# Public tasks
# ------------------------------------------------------------------ #


def generate_outline(brief: dict, internal_links: list[dict],
                     existing_titles: list[str]) -> dict:
    data = _ask_json(
        prompts.SYSTEM_PROMPT,
        prompts.outline_prompt(brief, internal_links, existing_titles),
        max_tokens=2000,
    )
    data.setdefault("outline", [])
    data.setdefault("faq_plan", [])
    data.setdefault("notes_usage", [])
    data.setdefault("internal_link_plan", [])
    return data


def write_full_blog(brief: dict, outline: dict, approved_outline_text: str,
                    internal_links: list[dict], existing_tags: list[str]) -> dict:
    data = _ask_json(
        prompts.SYSTEM_PROMPT,
        prompts.full_blog_prompt(brief, outline, approved_outline_text,
                                 internal_links, existing_tags),
        max_tokens=AI_MAX_TOKENS,
    )
    data.setdefault("content_html", "")
    data.setdefault("faqs", [])
    data.setdefault("tags", [])
    data.setdefault("facts_to_check", [])
    data.setdefault("used_notes", [])
    return data


def fill_seo(brief: dict, blog: dict, existing_titles: list[str],
             existing_tags: list[str]) -> dict:
    data = _ask_json(
        prompts.SYSTEM_PROMPT,
        prompts.seo_prompt(brief, blog, existing_titles, existing_tags),
        max_tokens=2500,
    )
    data.setdefault("titles", [])
    data.setdefault("tags", [])
    data.setdefault("faqs", [])
    return data


def regenerate(field: str, brief: dict, blog: dict, existing_titles: list[str],
               extra: str = "") -> Any:
    data = _ask_json(
        prompts.SYSTEM_PROMPT,
        prompts.regenerate_prompt(field, brief, blog, existing_titles, extra),
        max_tokens=6000 if field == "content" else 2000,
    )
    return data.get("value")


def review_blog(title: str, keyword: str, content_html: str) -> dict:
    data = _ask_json(
        prompts.SYSTEM_PROMPT,
        prompts.review_prompt(title, keyword, content_html),
        max_tokens=2000,
    )
    data.setdefault("issues", [])
    data.setdefault("strengths", [])
    return data
