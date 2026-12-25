"""Publish to Blogger with API v3 and OAuth 2.0 Desktop app flow.

First run:
- Reads ``client_secret.json`` (OAuth Desktop app client from Google Cloud).
- Opens the browser for Google consent and saves ``token.json``.
Later runs:
- Reuses ``token.json``, refreshes the access token automatically, and only
  opens the browser again if the saved token cannot be refreshed.
"""

from __future__ import annotations

import logging
import os
import re
import time
from typing import Any

from google.auth.exceptions import RefreshError, TransportError
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

import config

logger = logging.getLogger(__name__)


def _save_token(credentials: Credentials) -> None:
    config.TOKEN_FILE.parent.mkdir(parents=True, exist_ok=True)
    config.TOKEN_FILE.write_text(credentials.to_json(), encoding="utf-8")
    if os.name != "nt":
        try:
            os.chmod(config.TOKEN_FILE, 0o600)
        except OSError:
            pass
    logger.info("Google OAuth token saved to %s", config.TOKEN_FILE)


def _run_browser_flow() -> Credentials:
    if not config.CLIENT_SECRET_FILE.exists():
        raise RuntimeError(
            f"client_secret.json not found at {config.CLIENT_SECRET_FILE}. "
            "In Google Cloud Console enable Blogger API v3, create an OAuth "
            "client ID of type 'Desktop app', download the JSON and save it "
            "as client_secret.json next to this file."
        )
    logger.info("Starting Google OAuth browser flow using %s", config.CLIENT_SECRET_FILE.name)
    try:
        flow = InstalledAppFlow.from_client_secrets_file(
            str(config.CLIENT_SECRET_FILE), config.BLOGGER_SCOPES
        )
        credentials = flow.run_local_server(
            port=0,
            open_browser=True,
            timeout_seconds=300,
            access_type="offline",
            prompt="consent",
        )
    except Exception as exc:
        raise RuntimeError(
            "Google OAuth login failed. Check that client_secret.json is an "
            "OAuth 'Desktop app' client, that your Google account can access "
            f"the blog, and try again. Details: {exc}"
        ) from exc

    if not credentials or not credentials.valid:
        raise RuntimeError("Google OAuth login did not return valid credentials.")
    _save_token(credentials)
    logger.info("Google OAuth login complete.")
    return credentials


def get_credentials() -> Credentials:
    """Load token.json, refresh it if expired, or start the browser flow."""
    credentials: Credentials | None = None

    if config.TOKEN_FILE.exists():
        try:
            credentials = Credentials.from_authorized_user_file(
                str(config.TOKEN_FILE), config.BLOGGER_SCOPES
            )
        except Exception as exc:
            logger.warning(
                "Could not read token.json (%s). Starting a fresh Google login.", exc
            )
            credentials = None

    if credentials is not None:
        if credentials.valid:
            logger.info("Using saved Google OAuth token from %s", config.TOKEN_FILE)
            return credentials
        if credentials.expired and credentials.refresh_token:
            try:
                credentials.refresh(Request())
                _save_token(credentials)
                logger.info("Refreshed Google OAuth token automatically.")
                return credentials
            except RefreshError as exc:
                logger.warning(
                    "Saved Google token could not be refreshed (%s). "
                    "Starting browser login again.",
                    exc,
                )
            except Exception as exc:
                logger.warning(
                    "Token refresh failed (%s). Starting browser login again.", exc
                )

    return _run_browser_flow()


def get_blogger_service():
    """Return an authenticated Blogger API v3 service object."""
    credentials = get_credentials()
    return build("blogger", "v3", credentials=credentials, cache_discovery=False)


def _http_status(error: HttpError) -> int:
    status = getattr(error, "status_code", None)
    if status is None:
        response = getattr(error, "resp", None)
        status = getattr(response, "status", None)
    try:
        return int(status or 0)
    except (TypeError, ValueError):
        return 0


def _error_detail(error: HttpError) -> str:
    content: Any = getattr(error, "content", b"")
    if isinstance(content, bytes):
        content = content.decode("utf-8", errors="replace")
    return re.sub(r"\s+", " ", str(content or "")).strip()[:500]


def _friendly_error(error: HttpError) -> str:
    status = _http_status(error)
    detail = _error_detail(error)
    lower = detail.lower()

    if status == 401:
        message = (
            "Google OAuth token is invalid or expired. Delete token.json and run "
            "again to sign in with the blog owner Google account."
        )
    elif status == 403:
        if "quota" in lower or "ratelimitexceeded" in lower or "rate limit" in lower:
            message = (
                "Blogger API quota or rate limit exceeded. Wait a while and try "
                "again, or check the Blogger API quota in Google Cloud Console."
            )
        else:
            message = (
                "Blogger API permission denied. Check BLOG_ID and make sure the "
                "signed-in Google account is an owner/author of that blog."
            )
    elif status == 404:
        message = "Blogger blog was not found. Check BLOG_ID in .env."
    elif status == 400:
        message = (
            "Blogger rejected the post data (HTTP 400). Check the title, labels "
            "and HTML content."
        )
    else:
        message = f"Blogger API error HTTP {status or 'unknown'}."
    return f"{message} {detail}".strip()


def publish_post(
    title: str,
    content_html: str,
    labels: list[str] | None = None,
    *,
    draft: bool = False,
    blog_id: str | None = None,
) -> dict[str, Any]:
    """Create a Blogger post (or draft when *draft* is True).

    Returns {"id", "url", "status", "draft"}; raises RuntimeError with a
    helpful message on failure. Retries network errors, HTTP 429 and HTTP 5xx.
    """
    target_blog_id = (blog_id or config.BLOG_ID or "").strip()
    if not target_blog_id:
        raise RuntimeError(
            "BLOG_ID is missing. Add BLOG_ID to .env (the number in your "
            "Blogger dashboard URL)."
        )
    if not str(title or "").strip():
        raise ValueError("Post title cannot be empty")
    if not str(content_html or "").strip():
        raise ValueError("Post content cannot be empty")

    clean_labels: list[str] = []
    seen: set[str] = set()
    for label in labels or []:
        text = str(label).strip()
        if not text:
            continue
        key = text.lower()
        if key not in seen:
            seen.add(key)
            clean_labels.append(text)
    clean_labels = clean_labels[:20]

    service = get_blogger_service()
    body = {
        "title": title.strip(),
        "content": content_html,
        "labels": clean_labels,
    }

    last_error = "unknown error"
    for attempt in range(1, config.MAX_RETRIES + 1):
        try:
            response = (
                service.posts()
                .insert(
                    blogId=target_blog_id,
                    isDraft=bool(draft),
                    body=body,
                )
                .execute()
            )
        except HttpError as exc:
            status = _http_status(exc)
            last_error = _friendly_error(exc)
            retryable = status in (0, 429, 500, 502, 503, 504)
            if retryable and attempt < config.MAX_RETRIES:
                logger.warning(
                    "Blogger API request failed (HTTP %s, attempt %d/%d). Retrying...",
                    status or "unknown",
                    attempt,
                    config.MAX_RETRIES,
                )
                time.sleep(1.5 * attempt)
                continue
            raise RuntimeError(last_error) from exc
        except (OSError, TransportError) as exc:
            last_error = str(exc)
            if attempt < config.MAX_RETRIES:
                logger.warning(
                    "Network error calling Blogger API (attempt %d/%d): %s. Retrying...",
                    attempt,
                    config.MAX_RETRIES,
                    exc,
                )
                time.sleep(1.5 * attempt)
                continue
            raise RuntimeError(
                f"Network error while publishing to Blogger: {exc}"
            ) from exc

        post_id = str(response.get("id") or "")
        url = str(response.get("url") or "")
        if not url and post_id:
            # Blogger usually returns a URL; for drafts fall back to the editor link.
            url = f"https://www.blogger.com/blog/post/edit/{target_blog_id}/{post_id}"
        if not post_id and not url:
            raise RuntimeError(
                "Blogger API returned neither a post id nor a URL; the post may not have been created."
            )

        status_value = str(response.get("status") or ("DRAFT" if draft else "LIVE"))
        logger.info(
            "Blogger %s created: id=%s, status=%s, url=%s",
            "draft" if draft else "post",
            post_id,
            status_value,
            url,
        )
        return {
            "id": post_id,
            "url": url,
            "status": status_value,
            "draft": bool(draft),
        }

    raise RuntimeError(
        f"Could not publish to Blogger after {config.MAX_RETRIES} attempts: {last_error}"
    )
