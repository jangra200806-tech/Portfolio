"""Local run history (JSONL).

The GitHub Actions workflow copies this file to the ``automation-state``
branch at the end of every run, so history survives ephemeral runners.
No secrets are ever written here.
"""

from __future__ import annotations

import json
from datetime import datetime
from typing import Any

from automation import config


def ensure_dir() -> None:
    config.STATE_DIR.mkdir(parents=True, exist_ok=True)


def load_runs(limit: int | None = None) -> list[dict[str, Any]]:
    if not config.STATE_FILE.exists():
        return []
    rows: list[dict[str, Any]] = []
    try:
        for line in config.STATE_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                row = json.loads(line)
            except ValueError:
                continue
            if isinstance(row, dict):
                rows.append(row)
    except OSError:
        return []
    return rows[-limit:] if limit else rows


def append_run(record: dict[str, Any]) -> dict[str, Any]:
    ensure_dir()
    row = dict(record)
    row.setdefault("recorded_at", datetime.now(config.IST).isoformat(timespec="seconds"))
    with config.STATE_FILE.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(row, ensure_ascii=False) + "\n")
    return row


def find_run(key: str) -> dict[str, Any] | None:
    for row in reversed(load_runs()):
        if row.get("run_key") == key:
            return row
    return None


def runs_on(day: str) -> list[dict[str, Any]]:
    return [row for row in load_runs() if str(row.get("run_key", "")).startswith(day)]


def daily_counts(day: str) -> dict[str, int]:
    counts = {"draft_created": 0, "published": 0, "failed": 0, "held": 0, "dry_run": 0}
    for row in runs_on(day):
        status = str(row.get("status", ""))
        if status in counts:
            counts[status] += 1
    return counts


def recent_keywords(limit: int = 200) -> list[str]:
    seen: list[str] = []
    for row in load_runs(limit):
        keyword = str(row.get("keyword", "")).strip()
        if keyword and keyword.lower() not in {s.lower() for s in seen}:
            seen.append(keyword)
    return seen


def recent_titles(limit: int = 200) -> list[str]:
    seen: list[str] = []
    for row in load_runs(limit):
        title = str(row.get("title", "")).strip()
        if title and title.lower() not in {s.lower() for s in seen}:
            seen.append(title)
    return seen
