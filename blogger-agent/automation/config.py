"""Automation configuration.

Everything is env-driven so GitHub Actions can override it without code
changes. Defaults are intentionally safe: draft mode, live publish blocked.
"""

from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

PKG_DIR = Path(__file__).resolve().parent
TOOL_DIR = PKG_DIR.parent

try:
    IST = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:  # Windows without tzdata
    IST = timezone(timedelta(hours=5, minutes=30), "IST")


def _bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _int(name: str, default: int) -> int:
    try:
        return int(str(os.getenv(name, default)).strip())
    except (TypeError, ValueError):
        return default


def _float(name: str, default: float) -> float:
    try:
        return float(str(os.getenv(name, default)).strip())
    except (TypeError, ValueError):
        return default


MODE = (os.getenv("AUTOMATION_MODE", "draft").strip().lower() or "draft")
ALLOW_LIVE_PUBLISH = _bool("ALLOW_LIVE_PUBLISH", False)
DAILY_TARGET = max(1, _int("DAILY_TARGET", 2))
FACTS_POLICY = (os.getenv("FACTS_POLICY", "hold").strip().lower() or "hold")
PLAGIARISM_MAX = max(0.0, min(1.0, _float("PLAGIARISM_MAX", 0.06)))
LANGUAGE = os.getenv("AUTOMATION_LANGUAGE", "English").strip() or "English"
TARGET_READER = (
    os.getenv("AUTOMATION_READER", "Indian beginners and small business owners").strip()
    or "Indian beginners and small business owners"
)
NOTIFY_ON_SUCCESS = _bool("NOTIFY_ON_SUCCESS", False)

SLOTS = {"morning": (9, 0), "evening": (18, 0)}

STATE_DIR = Path(os.getenv("AUTOMATION_STATE_DIR", "").strip() or (PKG_DIR / "state"))
STATE_FILE = STATE_DIR / "runs.jsonl"

DEFAULT_NOTES = [
    "The steps follow official documentation and public help pages",
    "Examples are kept simple for beginners",
    "The guide avoids paid tools wherever possible",
]

_env_notes = [line.strip() for line in os.getenv("AUTOMATION_NOTES", "").splitlines() if line.strip()]
CUSTOM_NOTES = len(_env_notes) >= 3
NOTES = _env_notes if CUSTOM_NOTES else list(DEFAULT_NOTES)


def slot_for_time(now: datetime | None = None) -> str:
    """Closest scheduled slot for a given IST moment."""
    now = (now or datetime.now(IST)).astimezone(IST)
    minutes = now.hour * 60 + now.minute
    morning = SLOTS["morning"][0] * 60 + SLOTS["morning"][1]
    evening = SLOTS["evening"][0] * 60 + SLOTS["evening"][1]
    return "morning" if abs(minutes - morning) <= abs(minutes - evening) else "evening"


def run_key(slot: str, now: datetime | None = None) -> str:
    now = (now or datetime.now(IST)).astimezone(IST)
    return f"{now.date().isoformat()}-{slot}"
