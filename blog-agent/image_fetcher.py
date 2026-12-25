"""Fetch one relevant landscape photo from Pixabay and build its HTML block.

If no key is configured, no photo is found, or the API fails, the caller gets
None and the post continues without an image.
"""

from __future__ import annotations

import html
import logging
import re
from typing import Any

import config
import utils

logger = logging.getLogger(__name__)

CREDIT_TEXT = "Image from Pixabay"


def _build_alt_text(keyword: str, title: str, tags: list[str]) -> str:
    """Create a short, descriptive alt text (no keyword stuffing)."""
    if tags:
        alt = "Photo showing " + ", ".join(tags[:4])
    elif title:
        alt = f"Photo for {title}"
    else:
        alt = f"Photo related to {keyword}"
    alt = re.sub(r"\s+", " ", alt).strip()
    if len(alt) > 160:
        alt = alt[:157].rstrip() + "..."
    return alt


def fetch_image(keyword: str, title: str = "") -> dict[str, Any] | None:
    """Return {url, alt, credit, html, ...} for one horizontal Pixabay photo."""
    query = re.sub(r"\s+", " ", str(keyword or "")).strip()
    if not query:
        logger.warning("No image keyword available; continuing without image.")
        return None
    if not config.PIXABAY_API_KEY:
        logger.warning(
            "PIXABAY_API_KEY is missing; continuing without an image."
        )
        return None

    params = {
        "key": config.PIXABAY_API_KEY,
        "q": query,
        "image_type": "photo",
        "orientation": "horizontal",
        "per_page": 5,
        "safesearch": "true",
    }
    try:
        response = utils.http_get(config.PIXABAY_URL, params=params)
    except Exception as exc:
        logger.warning("Pixabay request failed (%s); continuing without image.", exc)
        return None

    try:
        data = response.json()
    except ValueError as exc:
        logger.warning("Pixabay returned invalid JSON (%s); continuing without image.", exc)
        return None

    hits = data.get("hits") if isinstance(data, dict) else None
    if not isinstance(hits, list) or not hits:
        logger.info("No Pixabay image found for %r; continuing without image.", query)
        return None

    hit: dict[str, Any] | None = None
    for candidate in hits:
        if isinstance(candidate, dict) and (
            candidate.get("largeImageURL") or candidate.get("webformatURL")
        ):
            hit = candidate
            break
    if hit is None:
        logger.info("Pixabay results had no usable image URL; continuing without image.")
        return None

    image_url = str(hit.get("largeImageURL") or hit.get("webformatURL") or "").strip()
    if not image_url:
        return None

    tags_raw = hit.get("tags")
    if isinstance(tags_raw, str):
        tags = [part.strip() for part in tags_raw.split(",") if part.strip()]
    elif isinstance(tags_raw, list):
        tags = [str(part).strip() for part in tags_raw if str(part).strip()]
    else:
        tags = []

    alt = _build_alt_text(query, title, tags)
    image_html = (
        f'<p><img src="{html.escape(image_url, quote=True)}" '
        f'alt="{html.escape(alt, quote=True)}" /></p>\n'
        f"<p><em>{CREDIT_TEXT}</em></p>"
    )
    logger.info("Pixabay image selected for %r (tags: %s)", query, tags[:4])
    return {
        "url": image_url,
        "alt": alt,
        "credit": CREDIT_TEXT,
        "html": image_html,
        "width": hit.get("imageWidth"),
        "height": hit.get("imageHeight"),
        "tags": tags,
    }
