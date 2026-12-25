"""Small shared helpers: logging, retrying HTTP GET and Groq chat calls."""

from __future__ import annotations

import json
import logging
import re
import time
from typing import Any

import requests

import config

logger = logging.getLogger(__name__)


class GroqAPIError(RuntimeError):
    """Raised when the Groq API cannot return a usable response."""


def setup_logging(level: int = logging.INFO) -> None:
    """Configure clear, timestamped logging for all modules."""
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        force=True,
    )


def http_get(
    url: str,
    *,
    params: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
    timeout: int | None = None,
    retries: int | None = None,
) -> requests.Response:
    """GET a URL with retries on network errors, HTTP 429 and HTTP 5xx."""
    timeout = timeout or config.REQUEST_TIMEOUT
    retries = retries or config.MAX_RETRIES
    merged_headers = {
        "User-Agent": config.USER_AGENT,
        "Accept": "*/*",
    }
    if headers:
        merged_headers.update(headers)

    last_error = "unknown error"
    for attempt in range(1, retries + 1):
        try:
            response = requests.get(
                url, params=params, headers=merged_headers, timeout=timeout
            )
        except requests.RequestException as exc:
            last_error = str(exc)
            logger.warning(
                "GET %s failed: %s (attempt %d/%d)", url, exc, attempt, retries
            )
        else:
            status = response.status_code
            if status == 429 or 500 <= status < 600:
                last_error = f"HTTP {status}"
                logger.warning(
                    "GET %s failed with HTTP %s (attempt %d/%d)",
                    url,
                    status,
                    attempt,
                    retries,
                )
            elif status >= 400:
                snippet = re.sub(r"\s+", " ", response.text or "")[:300]
                raise RuntimeError(
                    f"GET {url} failed with HTTP {status}: {snippet}".strip()
                )
            else:
                return response
        if attempt < retries:
            time.sleep(0.8 * attempt)

    raise RuntimeError(
        f"GET {url} failed after {retries} attempts: {last_error}"
    )


def strip_code_fences(text: str) -> str:
    """Remove surrounding ```json ... ``` fences often added by LLMs."""
    value = (text or "").strip()
    match = re.search(r"```(?:json)?\s*(.*?)```", value, flags=re.IGNORECASE | re.DOTALL)
    if match:
        return match.group(1).strip()
    return value


def parse_json_object(text: str) -> dict[str, Any]:
    """Parse a JSON object from raw model output, tolerating minor wrappers."""
    cleaned = strip_code_fences(text)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start == -1 or end <= start:
            snippet = re.sub(r"\s+", " ", cleaned)[:300]
            raise ValueError(f"Model response did not contain a JSON object: {snippet}")
        try:
            data = json.loads(cleaned[start : end + 1])
        except json.JSONDecodeError as exc:
            snippet = re.sub(r"\s+", " ", cleaned[start : end + 1])[:300]
            raise ValueError(f"Invalid JSON from model ({exc}): {snippet}") from exc

    if not isinstance(data, dict):
        raise ValueError("Model returned JSON that is not an object")
    return data


def _to_text(value: Any) -> str:
    """Flatten Groq/OpenAI message content that may be a string or parts list."""
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        parts: list[str] = []
        for item in value:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                parts.append(str(item.get("text") or item.get("content") or ""))
        return "".join(parts)
    if value is None:
        return ""
    return str(value)


def groq_chat(
    system_prompt: str,
    user_prompt: str,
    *,
    temperature: float = 0.7,
    max_tokens: int = 4096,
    retries: int | None = None,
) -> str:
    """Call Groq's OpenAI-compatible chat completions endpoint.

    Network errors, HTTP 429 and HTTP 5xx are retried with a short backoff.
    Other API errors raise ``GroqAPIError`` immediately with a helpful message.
    """
    if not config.GROQ_API_KEY:
        raise GroqAPIError(
            "GROQ_API_KEY is missing. Add it to .env (get a free key from "
            "https://console.groq.com/keys)."
        )

    retries = retries or config.MAX_RETRIES
    payload: dict[str, Any] = {
        "model": config.GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    if "gpt-oss" in config.GROQ_MODEL.lower():
        # Keeps reasoning concise so max_tokens stays available for the JSON output.
        payload["reasoning_effort"] = "low"

    headers = {
        "Authorization": f"Bearer {config.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    last_error = "unknown error"
    for attempt in range(1, retries + 1):
        status: int | None = None
        response: requests.Response | None = None
        try:
            response = requests.post(
                config.GROQ_URL, headers=headers, json=payload, timeout=90
            )
        except requests.RequestException as exc:
            last_error = str(exc)
            logger.warning(
                "Groq request failed: %s (attempt %d/%d)", exc, attempt, retries
            )
        else:
            status = response.status_code
            if status == 429 or 500 <= status < 600:
                last_error = f"HTTP {status}"
                logger.warning(
                    "Groq API returned HTTP %s (attempt %d/%d)",
                    status,
                    attempt,
                    retries,
                )
            elif status >= 400:
                detail = ""
                try:
                    error_body = response.json()
                    error = error_body.get("error") if isinstance(error_body, dict) else None
                    if isinstance(error, dict):
                        detail = str(error.get("message") or error)
                    else:
                        detail = str(error or error_body)
                except ValueError:
                    detail = re.sub(r"\s+", " ", response.text or "")[:300]
                if status in (401, 403):
                    raise GroqAPIError(
                        f"Groq API rejected the API key (HTTP {status}): {detail}. "
                        "Check GROQ_API_KEY in .env."
                    )
                if status == 404:
                    raise GroqAPIError(
                        f"Groq model {config.GROQ_MODEL!r} was not found (HTTP 404): "
                        f"{detail}. Set a valid GROQ_MODEL in .env."
                    )
                raise GroqAPIError(f"Groq API error HTTP {status}: {detail}")
            else:
                try:
                    data = response.json()
                    message = data["choices"][0]["message"]
                except (ValueError, KeyError, IndexError, TypeError) as exc:
                    last_error = f"unexpected response shape: {exc}"
                    logger.warning(
                        "Groq returned an unexpected response: %s (attempt %d/%d)",
                        exc,
                        attempt,
                        retries,
                    )
                else:
                    content = _to_text(message.get("content")).strip()
                    if not content:
                        # Some reasoning models expose text only in reasoning fields.
                        content = (
                            _to_text(message.get("reasoning_content")).strip()
                            or _to_text(message.get("reasoning")).strip()
                        )
                    if content:
                        return content
                    last_error = "empty response content"
                    logger.warning(
                        "Groq returned empty content (attempt %d/%d)",
                        attempt,
                        retries,
                    )
        if attempt < retries:
            delay = 1.5 * attempt
            if status == 429 and response is not None:
                retry_after = response.headers.get("retry-after")
                if retry_after:
                    try:
                        delay = max(delay, min(float(retry_after), 30.0))
                    except ValueError:
                        pass
            time.sleep(delay)

    raise GroqAPIError(
        f"Groq request failed after {retries} attempts: {last_error}"
    )


def groq_json(
    system_prompt: str,
    user_prompt: str,
    *,
    temperature: float = 0.7,
    max_tokens: int = 4096,
) -> dict[str, Any]:
    """Ask Groq for strict JSON and parse it into a dictionary."""
    raw = groq_chat(
        system_prompt,
        user_prompt,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return parse_json_object(raw)
