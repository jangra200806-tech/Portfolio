"""Free image sourcing (Openverse) + Cloudinary upload.

Only the final https URL and a short attribution line are stored.
"""

from __future__ import annotations

import html as html_lib
from typing import Any

import requests

import images

OPENVERSE_API = "https://api.openverse.org/v1/images/"
USER_AGENT = "AIBlogAgent/1.0 (+automation; contact: site owner)"


class MediaError(RuntimeError):
    pass


def search(query: str, per_page: int = 10, timeout: int = 20) -> list[dict[str, Any]]:
    params = {
        "q": query,
        "license_type": "commercial",
        "page_size": per_page,
        "size": "large",
        "mature": "false",
    }
    try:
        response = requests.get(
            OPENVERSE_API, params=params, timeout=timeout,
            headers={"User-Agent": USER_AGENT},
        )
        response.raise_for_status()
        payload = response.json()
    except Exception as exc:  # noqa: BLE001
        raise MediaError(f"Openverse search failed: {type(exc).__name__}") from exc

    results = payload.get("results") if isinstance(payload, dict) else None
    return [item for item in (results or []) if isinstance(item, dict) and item.get("url")]


def pick(results: list[dict[str, Any]]) -> dict[str, Any] | None:
    for item in results:
        try:
            if int(item.get("width") or 0) >= 1000:
                return item
        except (TypeError, ValueError):
            continue
    return results[0] if results else None


def download(url: str, max_bytes: int = 8 * 1024 * 1024, timeout: int = 25) -> bytes:
    if not url.startswith("https://"):
        raise MediaError("image url is not https")
    try:
        response = requests.get(
            url, timeout=timeout, stream=True, allow_redirects=True,
            headers={"User-Agent": USER_AGENT},
        )
        response.raise_for_status()
    except Exception as exc:  # noqa: BLE001
        raise MediaError(f"image download failed: {type(exc).__name__}") from exc

    chunks: list[bytes] = []
    total = 0
    for chunk in response.iter_content(64 * 1024):
        total += len(chunk)
        if total > max_bytes:
            response.close()
            raise MediaError("image is larger than 8 MB")
        chunks.append(chunk)
    response.close()
    return b"".join(chunks)


def attribution_html(item: dict[str, Any]) -> str:
    creator = html_lib.escape(str(item.get("creator") or "Unknown creator"))
    license_name = html_lib.escape(str(item.get("license") or "").upper() or "CC")
    source = html_lib.escape(str(item.get("foreign_landing_url") or item.get("url") or ""))
    title = html_lib.escape(str(item.get("title") or "image"))
    return (
        '<p class="image-credit" style="font-size:13px;color:#5b6b64">'
        f'<em>Image: <a href="{source}" rel="noopener nofollow">{title}</a> '
        f'by {creator} ({license_name})</em></p>'
    )


def attach_cover(query: str, public_id_hint: str = "cover") -> dict[str, Any]:
    if not images.cloudinary_configured():
        raise MediaError("CLOUDINARY_URL is not configured")

    results = search(query)
    item = pick(results)
    if not item:
        raise MediaError("no suitable image found")

    data = download(str(item["url"]))
    stored_url = images.upload_to_cloudinary(data, public_id_hint=public_id_hint)
    return {
        "url": stored_url,
        "attribution_html": attribution_html(item),
        "license": str(item.get("license") or ""),
        "creator": str(item.get("creator") or ""),
        "source": str(item.get("foreign_landing_url") or item.get("url") or ""),
    }
