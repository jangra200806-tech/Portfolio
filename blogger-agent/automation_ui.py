"""Streamlit panel for the automated agent: schedule, runs, status.

Rendered inside the existing app as a collapsed expander so the current
tabs and design stay untouched.
"""

from __future__ import annotations

import subprocess
from datetime import datetime
from pathlib import Path

import pandas as pd
import streamlit as st

from automation import config, state

ROOT = Path(__file__).resolve().parent.parent


def _sync_state() -> tuple[bool, str]:
    try:
        subprocess.run(
            ["git", "fetch", "origin", "automation-state"],
            cwd=str(ROOT), check=True, capture_output=True, text=True, timeout=40,
        )
        shown = subprocess.run(
            ["git", "show", "origin/automation-state:runs.jsonl"],
            cwd=str(ROOT), check=True, capture_output=True, text=True, timeout=40,
        )
        config.STATE_DIR.mkdir(parents=True, exist_ok=True)
        config.STATE_FILE.write_text(shown.stdout, encoding="utf-8")
        return True, f"{len(shown.stdout.splitlines())} run record(s)"
    except Exception as exc:  # noqa: BLE001
        return False, str(exc)[:200]


def _refresh_blogger_count() -> None:
    try:
        from automation import publish
        st.session_state["auto_live_today"] = publish.published_today_ist()
    except Exception as exc:  # noqa: BLE001
        st.session_state["auto_live_error"] = str(exc)[:200]


def render_automation_panel() -> None:
    with st.expander("Automation · schedule, runs, status", expanded=False):
        _render()


def _render() -> None:
    day = datetime.now(config.IST).date().isoformat()

    st.markdown("#### Automation status")
    cols = st.columns(4)
    cols[0].metric("Mode", config.MODE.upper())
    cols[1].metric("Live publish", "allowed" if config.ALLOW_LIVE_PUBLISH else "blocked")
    cols[2].metric("Daily target", str(config.DAILY_TARGET))
    live_today = st.session_state.get("auto_live_today")
    cols[3].metric(
        "Published today (IST)",
        str(live_today if live_today is not None else state.daily_counts(day)["published"]),
        help="From the run log, or refreshed from Blogger.",
    )

    left, right = st.columns(2)
    with left:
        if st.button("Sync run history", key="auto_sync"):
            ok, info = _sync_state()
            if ok:
                st.success(f"Synced: {info}")
            else:
                st.warning(f"Sync failed: {info}")
    with right:
        if st.button("Refresh from Blogger", key="auto_refresh"):
            with st.spinner("Reading Blogger..."):
                _refresh_blogger_count()
            if st.session_state.get("auto_live_error"):
                st.warning(st.session_state.pop("auto_live_error"))
            else:
                st.success("Live post count updated.")

    st.caption("Schedule (Asia/Kolkata): 09:00 morning · 18:00 evening. "
               "Scheduled runs stay drafts unless mode=live and live publishing is allowed.")
    st.dataframe(
        pd.DataFrame([
            {"slot": "morning", "IST": "09:00", "UTC cron": "30 3 * * *"},
            {"slot": "evening", "IST": "18:00", "UTC cron": "30 12 * * *"},
        ]),
        width="stretch", hide_index=True,
    )

    rows = state.load_runs(40)
    if not rows:
        st.info("No automated runs recorded yet. "
                "Trigger one from GitHub → Actions → Blogger Agent → Run workflow (mode=draft).")
    else:
        frame = pd.DataFrame(rows)
        wanted = [c for c in ("run_key", "slot", "status", "title", "checks_passed",
                              "plagiarism", "url") if c in frame]
        st.dataframe(frame[wanted], width="stretch", hide_index=True)

        attention = [row for row in rows if row.get("status") in ("failed", "held")]
        if attention:
            st.warning(f"{len(attention)} run(s) need attention")
            for row in attention[-5:]:
                reasons = row.get("publish_reasons") or []
                detail = row.get("error") or "; ".join(str(r) for r in reasons)
                st.write(f"**{row.get('run_key', '')}** · {row.get('status', '')} · {str(detail)[:180]}")

    warnings: list[str] = []
    if not config.CUSTOM_NOTES:
        warnings.append("AUTOMATION_NOTES not set — live publishing stays blocked.")
    if config.MODE == "live" and not config.ALLOW_LIVE_PUBLISH:
        warnings.append("AUTOMATION_MODE=live but ALLOW_LIVE_PUBLISH=false.")
    if not config.STATE_FILE.exists():
        warnings.append("No local run log yet (expected on a fresh checkout).")
    if warnings:
        for item in warnings:
            st.caption("⚠ " + item)
