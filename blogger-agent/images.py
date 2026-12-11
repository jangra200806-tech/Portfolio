"""
Image pipeline.

Rules from the brief:
  * never store image files locally - only the URL is saved
  * uploads go to Cloudinary, resized and compressed under 300 KB
  * only JPG / PNG / WEBP are accepted
  * pasted links must be real https images (validated, not downloaded/stored)
"""

from __future__ import annotations

import io
import os
from urllib.parse import urlparse

import requests

MAX_UPLOAD_BYTES = 10 * 1024 * 1024       # refuse anything bigger than 10 MB
TARGET_BYTES = 300 * 1024                 # must end up under 300 KB
MAX_WIDTH = 1200
MAX_HEIGHT = 1200
ALLOWED_FORMATS = {"JPEG": ("image/jpeg", "jpg"),
                   "PNG": ("image/png", "png"),
                   "WEBP": ("image/webp", "webp")}

_MAGIC = {
    b"\xff\xd8\xff": "image/jpeg",
    b"\x89PNG\r\n\x1a\n": "image/png",
}

IMAGE_HOSTS_NOTE = "Upload to Cloudinary or paste a direct https image link."


class ImageError(RuntimeError):
    pass


def _pillow():
    from PIL import Image  # imported lazily so the app still boots without Pillow
    return Image


def cloudinary_configured() -> bool:
    return bool(os.getenv("CLOUDINARY_URL", "").strip())


# ------------------------------------------------------------------ #
# Validation / compression (in memory only)
# ------------------------------------------------------------------ #


def inspect_image(data: bytes) -> dict:
    """Validate format and size without touching disk."""
    if not data:
        raise ImageError("File is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise ImageError("File is larger than 10 MB. Please choose a smaller image.")

    Image = _pillow()
    try:
        probe = Image.open(io.BytesIO(data))
        fmt = (probe.format or "").upper()
    except Exception as exc:  # noqa: BLE001
        raise ImageError("This file is not a readable image.") from exc

    if fmt not in ALLOWED_FORMATS:
        raise ImageError(f"{fmt or 'Unknown'} is not allowed. Use JPG, PNG or WEBP.")

    mime, ext = ALLOWED_FORMATS[fmt]
    return {"format": fmt, "mime": mime, "ext": ext, "bytes": len(data)}


def compress_under_300kb(data: bytes) -> tuple[bytes, str, str]:
    """Resize + re-encode in memory until the file is under 300 KB."""
    info = inspect_image(data)
    Image = _pillow()

    img = Image.open(io.BytesIO(data))
    if img.mode not in ("RGB", "L"):
        background = Image.new("RGB", img.size, (255, 255, 255))
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
            background.paste(img, mask=img.split()[-1])
            img = background
        else:
            img = img.convert("RGB")

    img.thumbnail((MAX_WIDTH, MAX_HEIGHT), Image.LANCZOS)

    fmt = info["format"]

    def encode(as_format: str, quality: int) -> bytes:
        buf = io.BytesIO()
        save_img = img
        if as_format in ("JPEG", "WEBP") and img.mode != "RGB":
            save_img = img.convert("RGB")
        kwargs = {"optimize": True}
        if as_format == "JPEG":
            kwargs.update(quality=quality, progressive=True, subsampling="4:2:0")
        elif as_format == "WEBP":
            kwargs.update(quality=quality, method=4)
        else:  # PNG
            kwargs.update(compress_level=9)
        save_img.save(buf, format=as_format, **kwargs)
        return buf.getvalue()

    # 1) try the original format at decreasing quality
    qualities = [88, 82, 76, 70, 64, 58, 52, 46, 40]
    if fmt == "PNG":
        # PNG has no quality knob; try lossless first, then WEBP fallback below
        out = encode("PNG", 100)
        if len(out) <= TARGET_BYTES:
            return out, "image/png", "png"
    else:
        for quality in qualities:
            out = encode(fmt, quality)
            if len(out) <= TARGET_BYTES:
                mime, ext = ALLOWED_FORMATS[fmt]
                return out, mime, ext

    # 2) final fallback: WEBP (allowed format, much smaller at same quality)
    for quality in [82, 74, 66, 58, 50]:
        out = encode("WEBP", quality)
        if len(out) <= TARGET_BYTES:
            return out, "image/webp", "webp"

    raise ImageError(
        "Could not compress this image under 300 KB. Try a smaller or simpler image."
    )


# ------------------------------------------------------------------ #
# Cloudinary upload
# ------------------------------------------------------------------ #


def upload_to_cloudinary(data: bytes, public_id_hint: str = "") -> str:
    if not cloudinary_configured():
        raise ImageError(
            "CLOUDINARY_URL is not set. Add it to .env, or paste an image link instead."
        )

    import cloudinary
    import cloudinary.uploader

    cloudinary.config()  # reads CLOUDINARY_URL from the environment

    compressed, _, _ = compress_under_300kb(data)
    safe_hint = "".join(ch for ch in (public_id_hint or "cover") if ch.isalnum() or ch in "-_")[:60]

    try:
        result = cloudinary.uploader.upload(
            io.BytesIO(compressed),
            folder="blog-covers",
            public_id=f"{safe_hint}-{int(__import__('time').time())}" if safe_hint else None,
            resource_type="image",
            overwrite=False,
            transformation=[{"width": MAX_WIDTH, "crop": "limit", "quality": "auto:good"}],
        )
    except Exception as exc:  # noqa: BLE001
        raise ImageError(f"Cloudinary upload failed: {str(exc)[:200]}") from exc

    url = (result or {}).get("secure_url") or (result or {}).get("url")
    if not url:
        raise ImageError("Cloudinary did not return an image URL.")
    return url


# ------------------------------------------------------------------ #
# Remote URL validation (no download, no storage)
# ------------------------------------------------------------------ #


def _sniff_mime(head_bytes: bytes) -> str:
    if not head_bytes:
        return ""
    for magic, mime in _MAGIC.items():
        if head_bytes.startswith(magic):
            return mime
    if head_bytes[:4] == b"RIFF" and head_bytes[8:12] == b"WEBP":
        return "image/webp"
    if head_bytes[4:12] == b"ftypavif":
        return "image/avif"
    if head_bytes[:6] in (b"GIF87a", b"GIF89a"):
        return "image/gif"
    return ""


def validate_remote_image(url: str, timeout: int = 10) -> dict:
    """Confirm the link is an https image. Only headers / 64 bytes are read."""
    url = (url or "").strip()
    if not url:
        raise ImageError("Paste an image URL first.")

    parsed = urlparse(url)
    if parsed.scheme != "https":
        raise ImageError("Only https:// image links are accepted.")
    if not parsed.netloc:
        raise ImageError("That does not look like a valid URL.")

    headers = {"User-Agent": "Mozilla/5.0 (compatible; AIBlogAgent/1.0)"}
    ctype = ""
    status = None

    try:
        head = requests.head(url, headers=headers, timeout=timeout, allow_redirects=True)
        status = head.status_code
        if 200 <= status < 300:
            ctype = (head.headers.get("Content-Type") or "").split(";")[0].strip().lower()
    except requests.RequestException:
        status = None

    if ctype.startswith("image/"):
        return {"url": url, "content_type": ctype}

    # HEAD was blocked or gave no type: read the first bytes instead (never stored).
    try:
        probe = requests.get(
            url, headers={**headers, "Range": "bytes=0-63"},
            timeout=timeout, stream=True, allow_redirects=True,
        )
        head_bytes = next(probe.iter_content(64), b"") or b""
        probe.close()
    except requests.RequestException as exc:
        raise ImageError(f"Could not reach the image link ({str(exc)[:120]}).") from exc

    sniffed = _sniff_mime(head_bytes)
    if not sniffed:
        if status and status >= 400:
            raise ImageError(f"The image link returned HTTP {status}.")
        raise ImageError("That link is not a real image file (JPG, PNG or WEBP).")

    if sniffed == "image/gif":
        raise ImageError("GIF is not supported here. Use JPG, PNG or WEBP.")

    return {"url": url, "content_type": sniffed}


def placeholder_data_uri() -> str:
    """Inline SVG used as the <img onerror> fallback - no external request."""
    from urllib.parse import quote

    svg = (
        "<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='630'>"
        "<rect width='1200' height='630' fill='#e8f5ef'/>"
        "<text x='600' y='315' font-family='Arial,sans-serif' font-size='42' "
        "fill='#2f7a5d' text-anchor='middle'>Image unavailable</text></svg>"
    )
    return "data:image/svg+xml;charset=utf-8," + quote(svg, safe="")
