"""Email notifications (SMTP). Silent no-op when SMTP is not configured."""

from __future__ import annotations

import os
import smtplib
from email.message import EmailMessage
from typing import Any

from automation import config

PREFIX = "[Blog Agent]"


def smtp_configured() -> bool:
    return all(
        os.getenv(name, "").strip()
        for name in ("SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "ALERT_EMAIL_TO")
    )


def send(subject: str, text: str, html_body: str | None = None) -> bool:
    if not smtp_configured():
        print("[notify] SMTP not configured; email skipped")
        return False

    sender = os.getenv("ALERT_EMAIL_FROM", "").strip() or os.getenv("SMTP_USER", "").strip()
    recipient = os.getenv("ALERT_EMAIL_TO", "").strip()
    host = os.getenv("SMTP_HOST", "").strip()
    try:
        port = int(os.getenv("SMTP_PORT", "587").strip() or "587")
    except ValueError:
        port = 587
    user = os.getenv("SMTP_USER", "").strip()
    password = os.getenv("SMTP_PASSWORD", "").strip()

    message = EmailMessage()
    message["Subject"] = f"{PREFIX} {subject}"
    message["From"] = sender
    message["To"] = recipient
    message.set_content(text)
    if html_body:
        message.add_alternative(html_body, subtype="html")

    try:
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=25) as server:
                server.login(user, password)
                server.send_message(message)
        else:
            with smtplib.SMTP(host, port, timeout=25) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(user, password)
                server.send_message(message)
    except Exception as exc:  # noqa: BLE001
        print(f"[notify] email failed: {type(exc).__name__}: {str(exc)[:160]}")
        return False
    print(f"[notify] email sent to {recipient}")
    return True


def _lines(record: dict[str, Any]) -> list[str]:
    lines = [
        f"Run: {record.get('run_key', '')}",
        f"Slot: {record.get('slot', '')}",
        f"Mode: {record.get('mode', '')}",
        f"Status: {record.get('status', '')}",
    ]
    if record.get("title"):
        lines.append(f"Title: {record['title']}")
    if record.get("keyword"):
        lines.append(f"Keyword: {record['keyword']}")
    if record.get("post_id"):
        lines.append(f"Post id: {record['post_id']}")
    if record.get("url"):
        lines.append(f"URL: {record['url']}")
    if record.get("checks_total"):
        lines.append(f"Checks: {record.get('checks_passed')}/{record.get('checks_total')}")
    if record.get("duplicate"):
        lines.append(f"Duplicate: {record['duplicate']}")
    if record.get("plagiarism") is not None:
        lines.append(f"Content similarity: {float(record.get('plagiarism') or 0):.1%}")
    if record.get("error"):
        lines.append(f"Error: {record['error']}")
    reasons = record.get("publish_reasons") or []
    if reasons:
        lines.append("")
        lines.append("Publish blocked because:")
        lines += [f"- {reason}" for reason in reasons[:10]]
    return lines


def failure(record: dict[str, Any]) -> bool:
    body = "\n".join(["The automated run failed.", ""] + _lines(record))
    return send(f"{record.get('run_key', '')} FAILED at {record.get('stage', 'run')}", body)


def hold(record: dict[str, Any]) -> bool:
    body = "\n".join(
        ["A draft was saved in Blogger and needs your review.", ""] + _lines(record)
    )
    return send(f"{record.get('run_key', '')} needs review", body)


def published(record: dict[str, Any]) -> bool:
    body = "\n".join(["A post was published automatically.", ""] + _lines(record))
    return send(f"{record.get('run_key', '')} published", body)


def summary(day: str, runs: list[dict[str, Any]]) -> bool:
    counts: dict[str, int] = {}
    for row in runs:
        status = str(row.get("status", "unknown"))
        counts[status] = counts.get(status, 0) + 1
    lines = [f"Daily summary for {day} ({config.DAILY_TARGET} target)", ""]
    for status, count in sorted(counts.items()):
        lines.append(f"{status}: {count}")
    lines += ["", "Recent runs:"]
    for row in runs[-6:]:
        lines.append(
            f"- {row.get('slot', '')}: {row.get('status', '')} "
            f"{row.get('title', '')[:70]}"
        )
    return send(f"daily summary {day}", "\n".join(lines))
