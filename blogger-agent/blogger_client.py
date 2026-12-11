"""
Blogger API v3 wrapper.

Rules enforced here:
  * a new post is ALWAYS created as a draft (isDraft=True)
  * publishing only happens through publish_post(), which the UI calls
    from the explicit Publish button
  * credentials are built from the refresh token in the environment and
    are never printed or written anywhere
"""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any

from google.auth.exceptions import RefreshError, TransportError
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

SCOPE = "https://www.googleapis.com/auth/blogger"
TOKEN_URI = "https://oauth2.googleapis.com/token"

_service = None
_credentials = None


class BloggerError(RuntimeError):
    """Error with a ``kind`` the UI can react to."""

    def __init__(self, kind: str, message: str):
        super().__init__(message)
        self.kind = kind
        self.message = message


# ------------------------------------------------------------------ #
# Configuration / connection
# ------------------------------------------------------------------ #


def env_status() -> dict[str, bool]:
    return {
        "GOOGLE_CLIENT_ID": bool(os.getenv("GOOGLE_CLIENT_ID", "").strip()),
        "GOOGLE_CLIENT_SECRET": bool(os.getenv("GOOGLE_CLIENT_SECRET", "").strip()),
        "GOOGLE_REFRESH_TOKEN": bool(os.getenv("GOOGLE_REFRESH_TOKEN", "").strip()),
        "BLOGGER_BLOG_ID": bool(os.getenv("BLOGGER_BLOG_ID", "").strip()),
        "CLOUDINARY_URL": bool(os.getenv("CLOUDINARY_URL", "").strip()),
    }


def is_configured() -> bool:
    s = env_status()
    return all(s[k] for k in (
        "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET",
        "GOOGLE_REFRESH_TOKEN", "BLOGGER_BLOG_ID",
    ))


def blog_id() -> str:
    value = os.getenv("BLOGGER_BLOG_ID", "").strip()
    if not value:
        raise BloggerError("config", "BLOGGER_BLOG_ID missing in .env")
    return value


def _build_credentials() -> Credentials:
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    refresh_token = os.getenv("GOOGLE_REFRESH_TOKEN", "").strip()

    missing = [
        name for name, value in (
            ("GOOGLE_CLIENT_ID", client_id),
            ("GOOGLE_CLIENT_SECRET", client_secret),
            ("GOOGLE_REFRESH_TOKEN", refresh_token),
        ) if not value
    ]
    if missing:
        raise BloggerError("config", "Missing Google credential(s): " + ", ".join(missing))

    creds = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri=TOKEN_URI,
        client_id=client_id,
        client_secret=client_secret,
        scopes=[SCOPE],
    )
    try:
        creds.refresh(Request())
    except RefreshError as exc:
        raise BloggerError(
            "auth",
            "Google refresh token is invalid or expired. "
            "Run `python get_refresh_token.py` again and update GOOGLE_REFRESH_TOKEN.",
        ) from exc
    except TransportError as exc:
        raise BloggerError("network", "Could not reach Google. Check your internet connection.") from exc
    return creds


def get_service():
    """Cached Blogger service built from the refresh token."""
    global _service, _credentials
    if _service is None:
        _credentials = _build_credentials()
        _service = build("blogger", "v3", credentials=_credentials,
                         cache_discovery=False)
    return _service


def reset() -> None:
    """Drop cached creds/service (used after .env changes)."""
    global _service, _credentials
    _service = None
    _credentials = None


def _http_error(exc: HttpError, what: str) -> BloggerError:
    status = getattr(getattr(exc, "resp", None), "status", None)
    reason = ""
    try:
        payload = exc.error_details  # list[dict] when available
        if payload:
            reason = str(payload[0].get("reason", ""))
    except Exception:  # noqa: BLE001
        reason = ""

    if status == 401:
        return BloggerError(
            "auth", f"{what}: Google token expired (401). Re-run get_refresh_token.py."
        )
    if status == 403:
        if "quota" in reason.lower() or "dailyLimit" in str(exc):
            return BloggerError("quota", f"{what}: Blogger API daily quota reached (403). Try tomorrow.")
        return BloggerError(
            "permission",
            f"{what}: permission denied (403). Is the blog id correct and the account an author?",
        )
    if status == 404:
        return BloggerError(
            "notfound", f"{what}: blog or post not found (404). Check BLOGGER_BLOG_ID."
        )
    if status == 429:
        return BloggerError("quota", f"{what}: too many requests (429). Wait and retry.")
    if status and status >= 500:
        return BloggerError("server", f"{what}: Blogger server error ({status}). Try again later.")
    return BloggerError("unknown", f"{what} failed ({status}): {str(exc)[:300]}")


def _execute(request, what: str) -> dict[str, Any]:
    try:
        return request.execute()
    except HttpError as exc:
        raise _http_error(exc, what) from exc
    except (TimeoutError, OSError) as exc:
        raise BloggerError("network", f"{what}: network problem ({exc}).") from exc


# ------------------------------------------------------------------ #
# Read
# ------------------------------------------------------------------ #


def get_blog_info() -> dict[str, Any]:
    data = _execute(get_service().blogs().get(blogId=blog_id()), "Blog info")
    return {
        "id": data.get("id", ""),
        "name": data.get("name", ""),
        "url": data.get("url", ""),
    }


def list_live_posts(max_results: int = 100) -> list[dict[str, Any]]:
    """Published posts, newest first. Used for internal links and tag reuse."""
    service = get_service()
    posts: list[dict[str, Any]] = []
    page_token = None

    while len(posts) < max_results:
        kwargs = dict(
            blogId=blog_id(),
            status="LIVE",
            maxResults=min(100, max_results - len(posts)),
            fetchBodies=False,
            fields="nextPageToken,items(id,title,url,labels,published)",
        )
        if page_token:
            kwargs["pageToken"] = page_token
        try:
            response = service.posts().list(**kwargs).execute()
        except HttpError as exc:
            raise _http_error(exc, "Fetch published posts") from exc

        for item in response.get("items", []) or []:
            posts.append({
                "id": item.get("id", ""),
                "title": item.get("title", ""),
                "url": item.get("url", ""),
                "labels": item.get("labels", []) or [],
                "published": item.get("published", ""),
            })
        page_token = response.get("nextPageToken")
        if not page_token:
            break
    return posts


def list_label_names(max_results: int = 100) -> list[str]:
    tags: set[str] = set()
    for post in list_live_posts(max_results=max_results):
        for label in post.get("labels", []):
            if label and label.strip():
                tags.add(label.strip().lower())
    return sorted(tags)


def get_post(post_id: str) -> dict[str, Any]:
    data = _execute(
        get_service().posts().get(blogId=blog_id(), postId=post_id, fields="id,title,url,status,published,content"),
        "Fetch post",
    )
    return data


# ------------------------------------------------------------------ #
# Write
# ------------------------------------------------------------------ #


def _clean_labels(labels: list[str]) -> list[str]:
    out: list[str] = []
    for label in labels or []:
        clean = " ".join(str(label or "").split()).strip()
        if clean and clean.lower() not in {x.lower() for x in out}:
            out.append(clean[:200])
    return out[:20]  # Blogger allows max 20 labels


def _rfc3339(value: datetime | str | None) -> str | None:
    if not value:
        return None
    if isinstance(value, str):
        return value
    if value.tzinfo is None:
        value = value.astimezone()
    return value.replace(microsecond=0).isoformat()


def create_draft(title: str, content_html: str, labels: list[str],
                 publish_date: datetime | str | None = None) -> dict[str, Any]:
    """ALWAYS creates a draft. Never publishes."""
    body: dict[str, Any] = {
        "title": str(title or "").strip(),
        "content": str(content_html or ""),
        "labels": _clean_labels(labels),
    }
    when = _rfc3339(publish_date)
    if when:
        body["published"] = when

    request = get_service().posts().insert(
        blogId=blog_id(),
        body=body,
        isDraft=True,
        fetchBody=False,
    )
    data = _execute(request, "Create draft")
    return {
        "id": data.get("id", ""),
        "url": data.get("url", ""),
        "title": data.get("title", title),
        "status": data.get("status", "DRAFT"),
        "published": data.get("published", ""),
    }


def update_post(post_id: str, title: str, content_html: str,
                labels: list[str]) -> dict[str, Any]:
    """Update an existing draft so we never create duplicates."""
    if not post_id:
        raise BloggerError("config", "No post id to update.")
    body = {
        "title": str(title or "").strip(),
        "content": str(content_html or ""),
        "labels": _clean_labels(labels),
    }
    data = _execute(
        get_service().posts().patch(blogId=blog_id(), postId=post_id, body=body),
        "Update draft",
    )
    return {
        "id": data.get("id", post_id),
        "url": data.get("url", ""),
        "title": data.get("title", title),
        "status": data.get("status", "DRAFT"),
    }


def publish_post(post_id: str, publish_date: datetime | str | None = None) -> dict[str, Any]:
    """Publish an existing post. Only the explicit Publish button calls this."""
    if not post_id:
        raise BloggerError("config", "No post id - save the draft first.")
    service = get_service()

    when = _rfc3339(publish_date)
    if when:
        # Blogger honours a future publishDate as a scheduled post.
        patch = service.posts().patch(
            blogId=blog_id(),
            postId=post_id,
            body={"published": when},
        )
        _execute(patch, "Set publish date")

    data = _execute(
        service.posts().publish(blogId=blog_id(), postId=post_id),
        "Publish post",
    )
    return {
        "id": data.get("id", post_id),
        "url": data.get("url", ""),
        "status": data.get("status", "LIVE"),
        "published": data.get("published", ""),
    }


def delete_post(post_id: str) -> None:
    _execute(
        get_service().posts().delete(blogId=blog_id(), postId=post_id),
        "Delete post",
    )


# ------------------------------------------------------------------ #
# Helpers
# ------------------------------------------------------------------ #


def verify_link(url: str, timeout: int = 10) -> int:
    """Return the HTTP status for an internal link (0 on network failure)."""
    import requests

    if not url:
        return 0
    headers = {"User-Agent": "AIBlogAgent/1.0 (+internal-link-check)"}
    for method in ("head", "get"):
        try:
            response = getattr(requests, method)(
                url, headers=headers, timeout=timeout,
                allow_redirects=True, stream=(method == "get"),
            )
            if method == "get":
                response.close()
            if response.status_code == 405 and method == "head":
                continue
            return int(response.status_code)
        except requests.RequestException:
            continue
    return 0


def today_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")
