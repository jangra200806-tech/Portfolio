"""Orchestrator for the Hinglish AI blog agent.

Usage:
    python main.py --dry-run    # generate HTML only, save in output/, do NOT post
    python main.py --draft      # publish to Blogger as a draft (isDraft=true)
    python main.py              # publish live to Blogger
"""

from __future__ import annotations

import argparse
import html
import logging
import re
import sys
import unicodedata
from datetime import datetime
from pathlib import Path
from typing import Any

import blog_writer
import blogger_publisher
import config
import image_fetcher
import topic_finder
from utils import setup_logging

logger = logging.getLogger("main")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Hinglish AI blog agent: finds a niche topic, writes a post with "
            "Groq, adds a Pixabay image and publishes to Blogger."
        )
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Do NOT post to Blogger; only generate and save HTML in output/.",
    )
    parser.add_argument(
        "--draft",
        action="store_true",
        help="Publish to Blogger as a draft (isDraft=true). Without flags the post is published live.",
    )
    return parser.parse_args(argv)


def slugify(text: str) -> str:
    """Create a safe ASCII filename slug from the post title."""
    normalized = (
        unicodedata.normalize("NFKD", str(text or ""))
        .encode("ascii", "ignore")
        .decode("ascii")
    )
    slug = re.sub(r"[^a-z0-9]+", "-", normalized.lower()).strip("-")
    return slug[:70].strip("-") or "post"


def build_preview_html(title: str, content_html: str, dry_run: bool) -> str:
    """Wrap the Blogger body HTML in a small standalone preview document."""
    note = ""
    if dry_run:
        note = (
            '<p class="preview-note">Dry-run preview only — this post was NOT '
            "sent to Blogger.</p>\n"
        )
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<style>
  body {{ max-width: 760px; margin: 2rem auto; padding: 0 1rem; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; line-height: 1.65; color: #1f2937; }}
  h1 {{ line-height: 1.25; }}
  h2 {{ margin-top: 1.8rem; }}
  img {{ max-width: 100%; height: auto; border-radius: 8px; }}
  .preview-note {{ background: #fef3c7; border: 1px solid #f59e0b; padding: .75rem 1rem; border-radius: 8px; font-size: .9rem; }}
</style>
</head>
<body>
{note}<h1>{html.escape(title)}</h1>
<article>
{content_html}
</article>
</body>
</html>
"""


def save_output(title: str, content_html: str, dry_run: bool) -> Path:
    """Save a standalone HTML copy in output/ and return its path."""
    config.OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    base_name = f"{stamp}-{slugify(title)}"
    path = config.OUTPUT_DIR / f"{base_name}.html"
    counter = 1
    while path.exists():
        path = config.OUTPUT_DIR / f"{base_name}-{counter}.html"
        counter += 1
    path.write_text(
        build_preview_html(title, content_html, dry_run), encoding="utf-8"
    )
    logger.info("Saved generated HTML to %s", path)
    return path


def _compose_image_html(image: dict[str, Any] | None) -> str:
    if not image:
        return ""
    image_html = str(image.get("html") or "").strip()
    return image_html + "\n" if image_html else ""


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    setup_logging()
    logger.info(
        "Blog agent started (dry_run=%s, draft=%s)", args.dry_run, args.draft
    )
    if args.dry_run and args.draft:
        logger.info("Both --dry-run and --draft were set; dry-run wins and nothing will be posted.")

    try:
        # 1) Topic
        used_topics = topic_finder.load_used_topics()
        logger.info("Loaded %d used topic(s) from history.", len(used_topics))
        topic = topic_finder.find_topic(used_topics)
        logger.info(
            "Chosen topic: %s (source: %s)",
            topic.get("title"),
            topic.get("source"),
        )

        # 2) Blog content
        blog = blog_writer.write_blog(topic)
        logger.info(
            "Generated title: %s | labels: %s | image keyword: %s",
            blog["title"],
            ", ".join(blog["labels"]),
            blog["image_keyword"],
        )

        # 3) Top image (optional; never blocks the post)
        image = None
        try:
            image = image_fetcher.fetch_image(blog["image_keyword"], blog["title"])
        except Exception as exc:
            logger.warning(
                "Image fetch failed (%s); continuing without an image.", exc
            )
        if image:
            logger.info(
                "Image inserted at the top (credit: %s).",
                image.get("credit") or "Image from Pixabay",
            )
        else:
            logger.info("No image added; continuing with text only.")

        content_html = _compose_image_html(image) + blog["content"]

        # 4) Local output copy (always saved, even on --dry-run or post failure)
        output_path = save_output(blog["title"], content_html, args.dry_run)

        # 5) Dry-run stops here; nothing is sent to Blogger.
        if args.dry_run:
            logger.info("Dry run complete: nothing was posted to Blogger.")
            print(f"Dry run HTML saved: {output_path}")
            return 0

        # 6) Publish live or as a draft, then remember the topic only on success.
        result = blogger_publisher.publish_post(
            blog["title"],
            content_html,
            blog["labels"],
            draft=args.draft,
        )
        try:
            topic_finder.save_used_topic(topic)
        except Exception as exc:
            logger.error(
                "Post was created, but updating used_topics.json failed: %s", exc
            )
        logger.info(
            "Success! Blogger %s URL: %s",
            "draft" if args.draft else "post",
            result["url"],
        )
        print(f"Post URL: {result['url']}")
        return 0

    except KeyboardInterrupt:
        logger.warning("Cancelled by user.")
        return 130
    except Exception as exc:
        logger.error("Run failed: %s", exc)
        logger.debug("Traceback:", exc_info=True)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
