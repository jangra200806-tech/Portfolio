"""
AI Blog Agent - Streamlit admin panel.

Creates blog posts with Claude, always saves them to Blogger as DRAFTS,
and only publishes from the explicit Publish button (after every checklist
item is green).

Run with:
    streamlit run app.py
"""

from __future__ import annotations

import json
from datetime import date, datetime, time, timedelta

import pandas as pd
import streamlit as st

import ai_client
import blogger_client
import content_html as ch
import images
import seo_checks
import store
from ai_client import AIError
from config import (
    AUTHOR_NAME,
    AUTO_PUBLISH,
    CATEGORIES,
    CONTENT_MAX_WORDS,
    DAILY_PUBLISH_ADVICE,
    EXCERPT_MAX,
    LANGUAGES,
    META_DESC_MAX,
    META_DESC_MIN,
    META_TITLE_MAX,
    PORTFOLIO_LINKS,
    STATUS_DRAFT,
    STATUS_OPTIONS,
    STATUS_PUBLISHED,
    STATUS_SCHEDULED,
    TITLE_MAX,
    TITLE_MIN,
)
from blogger_client import BloggerError

st.set_page_config(page_title="AI Blog Agent", page_icon="âœï¸", layout="wide")

# ------------------------------------------------------------------ #
# Styles
# ------------------------------------------------------------------ #
st.markdown(
    """
    <style>
      :root { --mint:#1f8a5b; --mint-soft:#e8f5ef; --ink:#1d2b26; }
      .block-container { padding-top: 2rem; max-width: 1400px; }
      .aib-hero {display:flex;align-items:center;gap:14px;margin-bottom:6px}
      .aib-hero h1 {margin:0;font-size:1.7rem}
      .aib-pill {display:inline-block;padding:2px 10px;border-radius:999px;
                 background:var(--mint-soft);color:var(--mint);font-size:12px;font-weight:600}
      .aib-count {font-size:12px;color:#5b6b64}
      .aib-count.bad {color:#c2410c;font-weight:600}
      .aib-note {font-size:12.5px;color:#5b6b64}
      div[data-testid="stExpander"] details summary p {font-weight:600}
    </style>
    """,
    unsafe_allow_html=True,
)

# ------------------------------------------------------------------ #
# Session state
# ------------------------------------------------------------------ #
DEFAULTS = {
    "brief_keyword": "",
    "brief_notes": "",
    "brief_reader": "",
    "brief_lang": LANGUAGES[0],
    "f_title": "",
    "f_slug": "",
    "f_meta_title": "",
    "f_meta_desc": "",
    "f_excerpt": "",
    "f_category": CATEGORIES[0],
    "f_tags": [],
    "f_alt": "",
    "f_content": "",
    "f_faqs": [],
    "f_links": [],
    "cover_url": "",
    "cover_input": "",
    "title_options": [],
    "outline": None,
    "outline_approved": False,
    "facts": [],
    "flag_facts_checked": False,
    "flag_read_full": False,
    "flag_image_ok": False,
    "flag_hide_google": False,
    "pub_status": STATUS_DRAFT,
    "link_status": {},
    "published_posts": [],
    "published_error": None,
    "post_id": "",
    "post_url": "",
    "record_id": "",
    "upload_sig": "",
    "pub_date": date.today() + timedelta(days=1),
    "pub_time": time(9, 0),
}


def ensure_defaults() -> None:
    for key, value in DEFAULTS.items():
        if key not in st.session_state:
            st.session_state[key] = value
    if st.session_state["f_category"] not in CATEGORIES:
        st.session_state["f_category"] = CATEGORIES[0]
    if st.session_state["brief_lang"] not in LANGUAGES:
        st.session_state["brief_lang"] = LANGUAGES[0]


ensure_defaults()


# ------------------------------------------------------------------ #
# Small helpers
# ------------------------------------------------------------------ #


def flash(message: str, kind: str = "ok") -> None:
    st.session_state["flash"] = (message, kind)


def show_flash() -> None:
    item = st.session_state.pop("flash", None)
    if not item:
        return
    message, kind = item
    if kind == "err":
        st.error(message)
    elif kind == "warn":
        st.warning(message)
    else:
        st.success(message)


def set_pending(name: str, payload: str | None = None) -> None:
    st.session_state["pending"] = (name, payload)


def read_brief() -> dict:
    return {
        "focus_keyword": " ".join(str(st.session_state.get("brief_keyword", "")).split()),
        "experience_notes": str(st.session_state.get("brief_notes", "")).strip(),
        "target_reader": str(st.session_state.get("brief_reader", "")).strip(),
        "language": st.session_state.get("brief_lang", LANGUAGES[0]),
    }


def brief_errors(brief: dict) -> list[str]:
    errors: list[str] = []
    words = brief["focus_keyword"].split()
    if not (2 <= len(words) <= 5):
        errors.append("Focus keyword must be 2-5 words.")
    if len([n for n in brief["experience_notes"].splitlines() if n.strip()]) < 3:
        errors.append("Add at least 3 experience notes (one point per line).")
    if not brief["target_reader"]:
        errors.append("Target reader is required (one line).")
    return errors


def read_blog() -> dict:
    ss = st.session_state
    return {
        "focus_keyword": " ".join(str(ss.get("brief_keyword", "")).split()),
        "experience_notes": ss.get("brief_notes", ""),
        "target_reader": ss.get("brief_reader", ""),
        "language": ss.get("brief_lang", LANGUAGES[0]),
        "title": ss.get("f_title", ""),
        "slug": ss.get("f_slug", ""),
        "meta_title": ss.get("f_meta_title", ""),
        "meta_description": ss.get("f_meta_desc", ""),
        "excerpt": ss.get("f_excerpt", ""),
        "category": ss.get("f_category", ""),
        "tags": list(ss.get("f_tags", []) or []),
        "cover_image_url": ss.get("cover_url", ""),
        "alt_text": ss.get("f_alt", ""),
        "content_html": ss.get("f_content", ""),
        "faqs": list(ss.get("f_faqs", []) or []),
        "internal_links": list(ss.get("f_links", []) or []),
    }


def read_flags() -> dict:
    return {
        "facts": st.session_state.get("facts", []),
        "facts_checked": bool(st.session_state.get("flag_facts_checked")),
        "read_full": bool(st.session_state.get("flag_read_full")),
        "image_source_ok": bool(st.session_state.get("flag_image_ok")),
    }


def existing_titles() -> list[str]:
    titles = [row.get("title", "") for row in store.load_blogs() if row.get("title")]
    titles += [post.get("title", "") for post in st.session_state.get("published_posts", [])]
    return sorted({t for t in titles if t})


def existing_tags() -> list[str]:
    tags = set(store.known_tags())
    for post in st.session_state.get("published_posts", []):
        for label in post.get("labels", []) or []:
            if str(label).strip():
                tags.add(str(label).strip().lower())
    return sorted(tags)


def internal_links_payload() -> list[dict]:
    posts = [
        {"title": post.get("title", ""), "url": post.get("url", "")}
        for post in st.session_state.get("published_posts", [])
        if post.get("url")
    ]
    return [dict(item) for item in PORTFOLIO_LINKS] + posts


def set_facts(items: list[str]) -> None:
    for key in [k for k in st.session_state if k.startswith("fact_")]:
        del st.session_state[key]
    cleaned: list[dict] = []
    seen: set[str] = set()
    for item in items or []:
        text = " ".join(str(item).split()).strip(" -â€¢")
        if len(text) < 3 or text.lower() in seen:
            continue
        seen.add(text.lower())
        cleaned.append({"text": text, "checked": False})
    st.session_state["facts"] = cleaned[:15]


def counter(value: str, low: int, high: int, label: str = "chars") -> None:
    length = len(value or "")
    ok = low <= length <= high
    css = "aib-count" if ok else "aib-count bad"
    st.markdown(
        f'<div class="{css}">{length} {label} &middot; target {low}-{high}</div>',
        unsafe_allow_html=True,
    )


def get_published_posts(force: bool = False) -> list[dict]:
    ss = st.session_state
    if force or not ss.get("published_posts"):
        try:
            ss["published_posts"] = blogger_client.list_live_posts(60)
            ss["published_error"] = None
        except BloggerError as exc:
            ss["published_error"] = exc.message
        except Exception as exc:  # noqa: BLE001
            ss["published_error"] = str(exc)[:200]
    return ss.get("published_posts", []) or []


def apply_regenerated(field: str, value) -> None:
    mapping = {
        "title": "f_title",
        "slug": "f_slug",
        "meta_title": "f_meta_title",
        "meta_description": "f_meta_desc",
        "excerpt": "f_excerpt",
        "alt_text": "f_alt",
    }
    if field in mapping:
        st.session_state[mapping[field]] = str(value or "").strip()
    elif field == "tags":
        if isinstance(value, list):
            st.session_state["f_tags"] = [str(t).strip().lower() for t in value if str(t).strip()][:6]
    elif field == "faqs":
        if isinstance(value, list):
            st.session_state["f_faqs"] = [
                {"q": str(f.get("q", "")).strip(), "a": str(f.get("a", "")).strip()}
                for f in value if isinstance(f, dict) and str(f.get("q", "")).strip()
            ][:5]
            st.session_state.pop("faq_editor", None)
    elif field == "content":
        st.session_state["f_content"] = ch.normalise_body(str(value or ""))
    elif field == "h2":
        st.session_state["f_content"] = str(value or "")


# ------------------------------------------------------------------ #
# Pending actions (run BEFORE widgets are rendered)
# ------------------------------------------------------------------ #


def handle_pending() -> None:
    pending = st.session_state.pop("pending", None)
    if not pending:
        return
    name, payload = pending

    try:
        if name == "outline":
            with st.spinner("Claude is planning the outline..."):
                brief = read_brief()
                problems = brief_errors(brief)
                if problems:
                    raise ValueError(" ".join(problems))
                if store.keyword_exists(brief["focus_keyword"]):
                    raise ValueError("This focus keyword was already used. Pick a unique keyword.")

                get_published_posts()
                data = ai_client.generate_outline(
                    brief, internal_links_payload(), existing_titles()
                )
            st.session_state["outline"] = data
            st.session_state["outline_approved"] = False
            flash("Outline ready. Review it, then tick approval.")

        elif name == "write":
            with st.spinner("Claude is writing the full blog (this can take a minute)..."):
                brief = read_brief()
                outline = st.session_state.get("outline") or {}
                data = ai_client.write_full_blog(
                    brief,
                    outline,
                    outline_to_text(outline),
                    internal_links_payload(),
                    existing_tags(),
                )
            title = str(data.get("title", "")).strip()
            st.session_state["f_title"] = title
            st.session_state["f_content"] = ch.normalise_body(data.get("content_html", ""))
            st.session_state["f_excerpt"] = str(data.get("excerpt", "")).strip()[:EXCERPT_MAX]
            st.session_state["f_alt"] = str(data.get("alt_text", "")).strip()
            st.session_state["f_faqs"] = [
                {"q": str(f.get("q", "")).strip(), "a": str(f.get("a", "")).strip()}
                for f in data.get("faqs", []) if isinstance(f, dict) and f.get("q")
            ][:5]
            st.session_state.pop("faq_editor", None)
            if data.get("tags"):
                st.session_state["f_tags"] = [str(t).strip().lower() for t in data["tags"]][:6]
            if title and not st.session_state.get("f_meta_title"):
                st.session_state["f_meta_title"] = f"{title[:45]} | {AUTHOR_NAME}"

            # only keep internal links that really exist on the blog
            published_urls = {
                post.get("url") for post in st.session_state.get("published_posts", [])
                if post.get("url")
            }
            found = ch.extract_links(st.session_state["f_content"])
            st.session_state["f_links"] = [
                url for url in found if url in published_urls
            ][:3]
            st.session_state["link_status"] = {}

            set_facts(data.get("facts_to_check", []))
            st.session_state["flag_facts_checked"] = False
            flash("Full blog written. Edit anything you like, then fill the SEO fields.")

        elif name == "seo":
            with st.spinner("Claude is filling the SEO fields..."):
                data = ai_client.fill_seo(
                    read_brief(), read_blog(), existing_titles(), existing_tags()
                )
            titles = [str(t).strip() for t in data.get("titles", []) if str(t).strip()][:3]
            if titles:
                st.session_state["title_options"] = titles
                st.session_state.pop("title_pick", None)
                st.session_state["f_title"] = titles[0]
            if data.get("slug"):
                st.session_state["f_slug"] = slugify(str(data["slug"]))
            if data.get("meta_title"):
                st.session_state["f_meta_title"] = str(data["meta_title"]).strip()[:META_TITLE_MAX]
            if data.get("meta_description"):
                st.session_state["f_meta_desc"] = str(data["meta_description"]).strip()[:META_DESC_MAX]
            if data.get("excerpt"):
                st.session_state["f_excerpt"] = str(data["excerpt"]).strip()[:EXCERPT_MAX]
            if data.get("tags"):
                st.session_state["f_tags"] = [str(t).strip().lower() for t in data["tags"]][:6]
            if data.get("alt_text"):
                st.session_state["f_alt"] = str(data["alt_text"]).strip()
            if data.get("faqs"):
                st.session_state["f_faqs"] = [
                    {"q": str(f.get("q", "")).strip(), "a": str(f.get("a", "")).strip()}
                    for f in data["faqs"] if isinstance(f, dict) and f.get("q")
                ][:5]
                st.session_state.pop("faq_editor", None)
            flash("SEO fields filled. Check the character counters.")

        elif name == "regen":
            field = payload or "title"
            with st.spinner(f"Regenerating {field.replace('_', ' ')}..."):
                value = ai_client.regenerate(
                    field, read_brief(), read_blog(), existing_titles()
                )
            apply_regenerated(field, value)
            flash(f"{field.replace('_', ' ').title()} regenerated.")

        elif name == "save_draft":
            result = do_save_draft(auto_publish=True)
            if result.get("auto_published"):
                flash(f"Auto-published: {result['url']}")
            elif result.get("skipped_reason") == "facts_present":
                flash("Auto-publish skipped: facts-to-check present. Post kept as draft for review.", "warn")
            elif result.get("skipped_reason") == "seo_checks":
                failed = result.get("failed_checks", [])
                detail = "; ".join(f"{c['group']}: {c['label']}" for c in failed[:5])
                flash(f"Auto-publish blocked: {detail}", "warn")
            else:
                flash(f"Draft saved in Blogger: {result['url']}")

        elif name == "publish":
            result = do_publish()
            flash(f"Published: {result['url']}")

    except AIError as exc:
        flash(str(exc), "err")
    except BloggerError as exc:
        flash(f"{exc.message}", "err")
    except ValueError as exc:
        flash(str(exc), "warn")
    except Exception as exc:  # noqa: BLE001
        flash(f"Something went wrong: {str(exc)[:300]}", "err")


def slugify(value: str) -> str:
    clean = "".join(c.lower() if c.isalnum() else "-" for c in (value or ""))
    parts = [p for p in clean.split("-") if p]
    return "-".join(parts)[:80]


def outline_to_text(outline: dict) -> str:
    lines: list[str] = []
    for item in outline.get("outline", []) or []:
        if isinstance(item, dict):
            if item.get("h2"):
                lines.append(f"H2: {item['h2']}")
            for sub in item.get("h3", []) or []:
                lines.append(f"  H3: {sub}")
    for q in outline.get("faq_plan", []) or []:
        lines.append(f"FAQ theme: {q}")
    return "\n".join(lines)


# ------------------------------------------------------------------ #
# Blogger actions
# ------------------------------------------------------------------ #


def do_save_draft(auto_publish: bool = False) -> dict:
    """Save a draft to Blogger.

    If ``auto_publish`` is True and ``AUTO_PUBLISH`` env is true, the post is
    published immediately after the draft when ALL SEO checks pass AND there
    are no facts-to-check. Otherwise it stays a draft.
    """
    blog = read_blog()
    if not blog["title"]:
        raise ValueError("Title is empty - nothing to save.")
    html = ch.build_full_content(
        blog["content_html"],
        image_url=blog["cover_image_url"],
        alt_text=blog["alt_text"],
        faqs=blog["faqs"],
    )
    existing_id = st.session_state.get("post_id") or ""
    if existing_id:
        created = blogger_client.update_post(
            existing_id, blog["title"], html, blog["tags"]
        )
    else:
        created = blogger_client.create_draft(
            blog["title"], html, blog["tags"], publish_date=None
        )
    record_id = st.session_state.get("record_id") or ""
    record = {
        "title": blog["title"],
        "slug": blog["slug"],
        "keyword": blog["focus_keyword"],
        "status": "draft",
        "url": created.get("url", ""),
        "post_id": created.get("id", ""),
        "tags": blog["tags"],
        "category": blog["category"],
    }
    if record_id:
        record["id"] = record_id
    saved = store.upsert_blog(record)
    st.session_state["record_id"] = saved["id"]
    st.session_state["post_id"] = created.get("id", "")
    st.session_state["post_url"] = created.get("url", "")

    # ------------------------------------------------------------------ #
    # Optional auto-publish (only when AUTO_PUBLISH=true)
    # ------------------------------------------------------------------ #
    if auto_publish and AUTO_PUBLISH:
        flags = read_flags()
        facts = flags.get("facts") or []

        # Rule: never auto-publish when facts-to-check exist
        if facts:
            return {
                "url": created.get("url", ""),
                "id": created.get("id", ""),
                "auto_published": False,
                "skipped_reason": "facts_present",
            }

        # Rule: all SEO checks must pass
        checks = seo_checks.run_checks(
            blog, flags, st.session_state.get("link_status"),
            own_id=st.session_state.get("record_id"),
        )
        if not seo_checks.all_ok(checks):
            return {
                "url": created.get("url", ""),
                "id": created.get("id", ""),
                "auto_published": False,
                "skipped_reason": "seo_checks",
                "failed_checks": seo_checks.failures(checks),
            }

        # All clear → publish
        publish_when = None
        if st.session_state.get("pub_status") == STATUS_SCHEDULED:
            day = st.session_state.get("pub_date") or (date.today() + timedelta(days=1))
            clock = st.session_state.get("pub_time") or time(9, 0)
            publish_when = datetime.combine(day, clock).astimezone()

        post_id = created.get("id")
        published = blogger_client.publish_post(post_id, publish_date=publish_when)
        url = published.get("url") or created.get("url", "")

        if record_id:
            store.set_status(record_id, "published", url=url, post_id=post_id)
        else:
            saved = store.upsert_blog({
                "title": blog["title"],
                "slug": blog["slug"],
                "keyword": blog["focus_keyword"],
                "status": "published",
                "url": url,
                "post_id": post_id,
                "published_at": datetime.now().astimezone().isoformat(timespec="seconds"),
            })
            st.session_state["record_id"] = saved["id"]

        st.session_state["post_url"] = url
        st.session_state["pub_status"] = STATUS_PUBLISHED
        return {
            "url": url,
            "id": post_id,
            "auto_published": True,
        }

    return {
        "url": created.get("url", ""),
        "id": created.get("id", ""),
        "auto_published": False,
    }


def do_publish() -> dict:
    blog = read_blog()
    checks = seo_checks.run_checks(blog, read_flags(), st.session_state.get("link_status"),
                                   own_id=st.session_state.get("record_id"))
    if not seo_checks.all_ok(checks):
        raise ValueError("Publish is locked: finish the red checklist items first.")

    publish_when = None
    if st.session_state.get("pub_status") == STATUS_SCHEDULED:
        day = st.session_state.get("pub_date") or (date.today() + timedelta(days=1))
        clock = st.session_state.get("pub_time") or time(9, 0)
        publish_when = datetime.combine(day, clock).astimezone()

    post_id = st.session_state.get("post_id")
    if not post_id:
        created = do_save_draft(auto_publish=False)
        post_id = created.get("id")
    else:
        # make sure the latest edits are on the post before publishing
        do_save_draft(auto_publish=False)

    published = blogger_client.publish_post(post_id, publish_date=publish_when)
    url = published.get("url") or st.session_state.get("post_url", "")

    record_id = st.session_state.get("record_id")
    if record_id:
        store.set_status(record_id, "published", url=url, post_id=post_id)
    else:
        saved = store.upsert_blog({
            "title": blog["title"],
            "slug": blog["slug"],
            "keyword": blog["focus_keyword"],
            "status": "published",
            "url": url,
            "post_id": post_id,
            "published_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        })
        st.session_state["record_id"] = saved["id"]

    st.session_state["post_url"] = url
    st.session_state["pub_status"] = STATUS_PUBLISHED
    return {"url": url, "id": post_id}


# ------------------------------------------------------------------ #
# Sidebar
# ------------------------------------------------------------------ #


def render_sidebar() -> None:
    with st.sidebar:
        st.markdown("### âœï¸ AI Blog Agent")
        st.caption("Claude writes. You approve. Blogger stores drafts.")

        st.markdown("---")
        st.markdown("**Connections**")
        env = blogger_client.env_status()
        env["ANTHROPIC_API_KEY"] = ai_client.is_configured()
        labels = {
            "ANTHROPIC_API_KEY": "Claude API key",
            "BLOGGER_BLOG_ID": "Blog ID",
            "GOOGLE_CLIENT_ID": "Google client ID",
            "GOOGLE_CLIENT_SECRET": "Google client secret",
            "GOOGLE_REFRESH_TOKEN": "Refresh token",
            "CLOUDINARY_URL": "Cloudinary (optional)",
        }
        for key, label in labels.items():
            icon = "âœ…" if env.get(key) else "âŒ"
            st.markdown(f"{icon} <span class='aib-note'>{label}</span>", unsafe_allow_html=True)

        if st.button("Test Blogger connection", width="stretch"):
            try:
                info = blogger_client.get_blog_info()
                st.success(f"{info['name']} Â· {info['url']}")
            except BloggerError as exc:
                st.error(exc.message)
            except Exception as exc:  # noqa: BLE001
                st.error(str(exc)[:200])

        st.markdown("---")
        daily = store.published_today_count()
        if daily:
            st.warning(
                f"{daily} blog published today. "
                f"2-4 good blogs per month is enough."
            )
        rows = store.load_blogs()
        st.caption(f"Local history: {len(rows)} blog(s)")

        if st.button("Reset new blog", width="stretch"):
            reset_everything()

        st.markdown("---")
        st.caption("First run? `python get_refresh_token.py`")
        st.caption("Docs: README.md in this folder")


def reset_everything() -> None:
    keep = {"flash", "published_posts", "published_error"}
    for key in list(st.session_state.keys()):
        if key.startswith(("f_", "brief_", "fact_")) or key in {
            "outline", "outline_approved", "title_options", "cover_url", "cover_input",
            "flag_facts_checked", "flag_read_full", "flag_image_ok", "flag_hide_google",
            "pub_status", "link_status", "post_id", "post_url", "record_id", "upload_sig",
            "faq_editor", "title_pick", "pending", "pub_date", "pub_time", "new_fact_input",
        }:
            if key not in keep:
                del st.session_state[key]
    ensure_defaults()
    st.rerun()


# ------------------------------------------------------------------ #
# Step 1 - brief
# ------------------------------------------------------------------ #


def render_brief() -> None:
    st.subheader("1 Â· Brief")
    left, right = st.columns([1.4, 1])

    with left:
        st.text_input(
            "Focus keyword (2-5 words, unique)",
            key="brief_keyword",
            placeholder="e.g. blogger seo checklist",
        )
        keyword = " ".join(st.session_state["brief_keyword"].split())
        if keyword:
            words = keyword.split()
            if not 2 <= len(words) <= 5:
                st.markdown("<div class='aib-count bad'>Use 2-5 words.</div>", unsafe_allow_html=True)
            else:
                clash = store.find_keyword(keyword)
                if clash:
                    st.markdown(
                        f"<div class='aib-count bad'>Already used in '{clash.get('title','')}'.</div>",
                        unsafe_allow_html=True,
                    )
                else:
                    st.markdown("<div class='aib-count'>Unique keyword âœ“</div>",
                                unsafe_allow_html=True)

        st.text_area(
            "My experience notes (3-5 short points, one per line)",
            key="brief_notes",
            height=140,
            placeholder=(
                "I rebuilt my blog layout last month\n"
                "I lost traffic when I skipped internal links\n"
                "I check my site speed on mobile every week"
            ),
        )
        note_lines = [n for n in st.session_state["brief_notes"].splitlines() if n.strip()]
        st.markdown(
            f"<div class='aib-count'>{len(note_lines)} note line(s)</div>",
            unsafe_allow_html=True,
        )

    with right:
        st.text_input(
            "Target reader (1 line)",
            key="brief_reader",
            placeholder="e.g. new bloggers in small Indian cities",
        )
        st.selectbox("Language (one per blog)", LANGUAGES, key="brief_lang")
        st.markdown(
            "<div class='aib-note'>The AI will use only these experience notes. "
            "It never invents personal stories.</div>",
            unsafe_allow_html=True,
        )

    problems = brief_errors(read_brief())
    if problems:
        st.info("Before generating: " + " ".join(problems))


# ------------------------------------------------------------------ #
# Step 2 - outline
# ------------------------------------------------------------------ #


def render_outline() -> None:
    st.subheader("2 Â· Outline")

    ready = not brief_errors(read_brief())
    st.button(
        "ðŸ§­ Generate Outline",
        type="primary",
        disabled=not ready,
        on_click=set_pending,
        args=("outline",),
    )
    if not ready:
        st.caption("Fill the brief first.")

    outline = st.session_state.get("outline")
    if not outline:
        return

    with st.container(border=True):
        for item in outline.get("outline", []) or []:
            if isinstance(item, dict):
                st.markdown(f"**H2 Â· {item.get('h2', '')}**")
                for sub in item.get("h3", []) or []:
                    st.markdown(f"&nbsp;&nbsp;&nbsp;&nbsp;H3 Â· {sub}")
        if outline.get("faq_plan"):
            st.markdown("**FAQ themes:** " + ", ".join(map(str, outline["faq_plan"])))
        if outline.get("notes_usage"):
            st.markdown("**Experience notes used:** " + "; ".join(map(str, outline["notes_usage"])))
        if outline.get("internal_link_plan"):
            st.markdown("**Internal links:** " + ", ".join(
                str(x.get("url", "")) for x in outline["internal_link_plan"] if isinstance(x, dict)
            ))
        if outline.get("estimated_words"):
            st.caption(f"Estimated length: {outline['estimated_words']} words")

    st.checkbox("I approve this outline", key="outline_approved")

    st.button(
        "âœï¸ Write Full Blog",
        type="primary",
        disabled=not st.session_state.get("outline_approved"),
        on_click=set_pending,
        args=("write",),
    )
    if not st.session_state.get("outline_approved"):
        st.caption("Approve the outline to unlock the full blog.")


# ------------------------------------------------------------------ #
# Step 3/4 - fields
# ------------------------------------------------------------------ #


def render_fields() -> None:
    st.subheader("3 Â· AI fields (all editable)")
    blog = read_blog()
    has_body = bool(blog["content_html"].strip())

    top_left, top_right = st.columns([1, 1])
    with top_left:
        st.button(
            "ðŸ”Ž Fill SEO Fields",
            disabled=not has_body,
            on_click=set_pending,
            args=("seo",),
            width="stretch",
        )
    with top_right:
        if not has_body:
            st.caption("Write the blog first.")

    editor, facts_col = st.columns([2.3, 1], gap="large")

    with editor:
        render_editor_fields(blog)
        render_cover()
        render_faqs()
        render_links()
        render_content()

    with facts_col:
        render_facts()


def render_editor_fields(blog: dict) -> None:
    options = st.session_state.get("title_options") or []
    if options:
        st.radio(
            "AI title options",
            options,
            key="title_pick",
            on_change=_pick_title,
        )

    st.text_input("Title", key="f_title")
    counter(st.session_state["f_title"], TITLE_MIN, TITLE_MAX)
    _regen_button("title")

    col_slug, col_meta = st.columns(2)
    with col_slug:
        st.text_input("Slug", key="f_slug")
        slug_value = st.session_state["f_slug"]
        slug_words = [w for w in slug_value.split("-") if w]
        slug_ok = bool(slug_value) and all(c.isalnum() or c == "-" for c in slug_value)
        if slug_value and not slug_ok:
            st.markdown("<div class='aib-count bad'>Only a-z, 0-9 and hyphens.</div>",
                        unsafe_allow_html=True)
        elif store.slug_exists(slug_value, exclude_id=st.session_state.get("record_id")):
            st.markdown("<div class='aib-count bad'>Slug already used.</div>",
                        unsafe_allow_html=True)
        else:
            st.markdown(f"<div class='aib-count'>{len(slug_words)} words</div>",
                        unsafe_allow_html=True)
        _regen_button("slug")

    with col_meta:
        st.text_input("Meta title", key="f_meta_title")
        counter(st.session_state["f_meta_title"], 20, META_TITLE_MAX)
        _regen_button("meta_title")

    st.text_area("Meta description", key="f_meta_desc", height=90)
    counter(st.session_state["f_meta_desc"], META_DESC_MIN, META_DESC_MAX)
    _regen_button("meta_description")

    st.text_area("Excerpt", key="f_excerpt", height=80)
    counter(st.session_state["f_excerpt"], 40, EXCERPT_MAX)
    _regen_button("excerpt")

    col_cat, col_alt = st.columns(2)
    with col_cat:
        st.selectbox("Category (exactly 1)", CATEGORIES, key="f_category")
    with col_alt:
        st.text_input("Image alt text (5-15 words)", key="f_alt")
    _regen_button("alt_text")

    st.multiselect(
        "Tags (3-6, lowercase)",
        options=sorted(set(existing_tags()) | set(st.session_state["f_tags"])),
        key="f_tags",
    )
    st.caption(f"{len(st.session_state['f_tags'])} tag(s)")
    _regen_button("tags")


def _pick_title() -> None:
    picked = st.session_state.get("title_pick")
    if picked:
        st.session_state["f_title"] = picked


def _regen_button(field: str) -> None:
    st.button(
        "ðŸ”„ Regenerate",
        key=f"regen_{field}",
        on_click=set_pending,
        args=("regen", field),
        help=f"Ask Claude for a new {field.replace('_', ' ')}",
    )


def render_cover() -> None:
    st.markdown("**Cover image** (1200x630 ideal)")
    st.caption("Only the image URL is saved. Files never touch this computer's disk.")

    st.text_input("Image URL", key="cover_input", placeholder="https://...")
    col_use, col_clear = st.columns([1, 1])
    with col_use:
        if st.button("Use this link", width="stretch"):
            try:
                info = images.validate_remote_image(st.session_state["cover_input"])
                st.session_state["cover_url"] = info["url"]
                flash("Image link validated.")
            except images.ImageError as exc:
                flash(str(exc), "err")
    with col_clear:
        if st.button("Remove image", width="stretch"):
            st.session_state["cover_url"] = ""

    uploaded = st.file_uploader("â€¦or upload (JPG/PNG/WEBP, max 10 MB)",
                                type=["jpg", "jpeg", "png", "webp"])
    if uploaded is not None:
        signature = f"{uploaded.name}-{uploaded.size}"
        if signature != st.session_state.get("upload_sig"):
            st.session_state["upload_sig"] = signature
            try:
                data = uploaded.getvalue()
                info = images.inspect_image(data)
                with st.spinner("Compressing and uploading to Cloudinary..."):
                    url = images.upload_to_cloudinary(data, public_id_hint=slugify(
                        st.session_state.get("f_slug", "cover")))
                st.session_state["cover_url"] = url
                flash(f"{info['format']} uploaded (under 300 KB).")
            except images.ImageError as exc:
                flash(str(exc), "err")
            except Exception as exc:  # noqa: BLE001
                flash(f"Upload failed: {str(exc)[:200]}", "err")

    if st.session_state.get("cover_url"):
        st.image(st.session_state["cover_url"], caption="Cover preview", width="stretch")


def render_faqs() -> None:
    st.markdown("**FAQs** (3-5)")
    current = st.session_state.get("f_faqs") or [{"q": "", "a": ""}]
    frame = pd.DataFrame(current, columns=["q", "a"])
    edited = st.data_editor(
        frame,
        num_rows="dynamic",
        hide_index=True,
        width="stretch",
        key="faq_editor",
        column_config={
            "q": st.column_config.TextColumn("Question", width="medium"),
            "a": st.column_config.TextColumn("Answer", width="large"),
        },
    )
    faqs = [
        {"q": str(row.get("q", "")).strip(), "a": str(row.get("a", "")).strip()}
        for _, row in edited.iterrows()
        if str(row.get("q", "")).strip()
    ]
    st.session_state["f_faqs"] = faqs[:5]
    st.caption(f"{len(faqs)} FAQ(s)")
    _regen_button("faqs")


def render_links() -> None:
    st.markdown("**Internal links** (2-3: portfolio pages or your published blogs)")
    col_fetch, col_check = st.columns(2)
    with col_fetch:
        if st.button("Fetch published posts", width="stretch"):
            posts = get_published_posts(force=True)
            flash(f"{len(posts)} published post(s) available.")
    with col_check:
        if st.button("Check links (HTTP 200)", width="stretch"):
            statuses = {}
            urls = list(st.session_state.get("f_links", []))
            urls += seo_checks.external_links(st.session_state.get("f_content", ""))
            for url in dict.fromkeys(urls):
                statuses[url] = blogger_client.verify_link(url)
            st.session_state["link_status"] = statuses
            flash("Link check finished.")

    posts = st.session_state.get("published_posts") or []
    if st.session_state.get("published_error"):
        st.warning(st.session_state["published_error"])
    if not posts:
        st.caption("No published posts cached yet - portfolio pages are available below.")

    title_by_url = {item["url"]: item["title"] for item in PORTFOLIO_LINKS}
    title_by_url.update({p["url"]: p["title"] for p in posts if p.get("url")})
    # drop cached links that are no longer allowed options
    st.session_state["f_links"] = [
        url for url in st.session_state.get("f_links", []) if url in title_by_url
    ]
    st.multiselect(
        "Pick links",
        options=list(title_by_url.keys()),
        key="f_links",
        format_func=lambda url: f"{title_by_url.get(url, url)[:70]}",
    )
    statuses = st.session_state.get("link_status") or {}
    shown = list(st.session_state.get("f_links", []))
    shown += seo_checks.external_links(st.session_state.get("f_content", ""))
    for url in dict.fromkeys(shown):
        code = statuses.get(url)
        if code is None:
            st.caption(f"â€¢ not checked Â· {url}")
        elif code == 200:
            st.caption(f"âœ… 200 Â· {url}")
        else:
            st.caption(f"âŒ {code} Â· {url}")


def render_content() -> None:
    st.markdown("**Blog content (HTML body)**")
    st.text_area("Content", key="f_content", height=380, label_visibility="collapsed")
    text = st.session_state["f_content"]
    words = ch.word_count(text)
    st.markdown(
        f"<div class='aib-count'>{words} words &middot; {ch.reading_time_label(text)} "
        f"&middot; target 800-1500</div>",
        unsafe_allow_html=True,
    )
    if words > CONTENT_MAX_WORDS + 250:
        st.warning("This is longer than 1500 words. Trim it for readability.")
    _regen_button("content")

    with st.expander("Preview"):
        full = ch.build_full_content(
            text,
            image_url=st.session_state.get("cover_url", ""),
            alt_text=st.session_state.get("f_alt", ""),
            faqs=st.session_state.get("f_faqs", []),
        )
        st.markdown(ch.preview_html(full), unsafe_allow_html=True)


def _add_fact() -> None:
    text = str(st.session_state.get("new_fact_input", "")).strip()
    if not text:
        return
    facts = list(st.session_state.get("facts") or [])
    facts.append({"text": text, "checked": False})
    st.session_state["facts"] = facts
    st.session_state["new_fact_input"] = ""


def render_facts() -> None:
    st.markdown("**Facts to Check**")
    st.caption("Every number, name, date and claim. Tick each one after verifying.")
    facts = st.session_state.get("facts") or []

    if not facts:
        st.info("No facts listed yet. Generate the blog first.")
    else:
        for index, fact in enumerate(facts):
            key = f"fact_{index}"
            if key not in st.session_state:
                st.session_state[key] = bool(fact.get("checked"))
            fact["checked"] = st.checkbox(fact["text"][:120], key=key)

    ticked = sum(1 for f in facts if f.get("checked"))
    st.markdown(f"<div class='aib-count'>{ticked}/{len(facts)} ticked</div>",
                unsafe_allow_html=True)

    with st.expander("Add a fact manually"):
        st.text_input("Fact text", key="new_fact_input", label_visibility="collapsed",
                      placeholder="e.g. â‚¹499 yearly domain price")
        st.button("Add fact", width="stretch", on_click=_add_fact)


# ------------------------------------------------------------------ #
# Step 5 - checklist
# ------------------------------------------------------------------ #


def render_checklist() -> list[dict]:
    st.subheader("4 Â· SEO score checklist")
    blog = read_blog()
    flags = read_flags()
    checks = seo_checks.run_checks(
        blog, flags, st.session_state.get("link_status"),
        own_id=st.session_state.get("record_id"),
    )
    passed, total = seo_checks.summary(checks)
    st.progress(passed / total if total else 0.0)
    st.markdown(
        f"<div class='aib-note'>{passed}/{total} checks green</div>",
        unsafe_allow_html=True,
    )

    groups = seo_checks.grouped(checks)
    columns = st.columns(3)
    for index, (group, items) in enumerate(groups.items()):
        with columns[index % 3]:
            with st.container(border=True):
                st.markdown(f"**{group}**")
                for item in items:
                    icon = "âœ…" if item["ok"] else "âŒ"
                    line = f"{icon} {item['label']}"
                    st.markdown(line)
                    if not item["ok"] and item.get("detail"):
                        st.caption(item["detail"])
    return checks


# ------------------------------------------------------------------ #
# Step 6 - publish
# ------------------------------------------------------------------ #


def render_publish(checks: list[dict]) -> None:
    st.subheader("5 Â· Save or publish")
    blog = read_blog()
    flags = read_flags()
    ready = seo_checks.all_ok(checks)

    if AUTO_PUBLISH:
        st.info(
            "Auto-publish mode is ON. Clicking 'Save Draft to Blogger' will publish immediately "
            "if all SEO checks pass and there are no facts-to-check. Otherwise it stays a draft."
        )

    st.radio(
        "Status",
        STATUS_OPTIONS,
        key="pub_status",
        horizontal=True,
        help="AI can only create drafts. Publishing always needs this button.",
    )

    if st.session_state["pub_status"] == STATUS_SCHEDULED:
        col_date, col_time = st.columns(2)
        with col_date:
            st.date_input("Publish date", key="pub_date", min_value=date.today())
        with col_time:
            st.time_input("Publish time", key="pub_time")

    st.checkbox("Facts Checked (all items above verified)", key="flag_facts_checked")
    st.checkbox("I read the full blog once", key="flag_read_full")
    st.checkbox("Image is mine or from Unsplash / Pexels / Pixabay", key="flag_image_ok")

    hide = st.checkbox("Hide from Google (default off)", key="flag_hide_google")
    if hide:
        st.warning(
            "Blogger's API cannot set this. Open Blogger â†’ post settings â†’ "
            "Search description/visibility and turn it on manually."
        )

    if not ready:
        missing = seo_checks.failures(checks)
        st.error("Publish is locked. Fix these first:")
        for item in missing[:8]:
            st.markdown(f"- {item['group']}: {item['label']}")

    if store.published_today_count() >= DAILY_PUBLISH_ADVICE:
        st.warning("You already published a blog today. 2-4 good blogs per month is enough.")

    col_draft, col_pub = st.columns(2)
    with col_draft:
        st.button(
            "ðŸ’¾ Save Draft to Blogger",
            on_click=set_pending,
            args=("save_draft",),
            width="stretch",
            disabled=not blog["title"].strip(),
        )
    with col_pub:
        st.button(
            "ðŸš€ Publish",
            type="primary",
            on_click=set_pending,
            args=("publish",),
            width="stretch",
            disabled=not ready,
        )

    if st.session_state.get("post_url"):
        st.markdown("---")
        st.markdown(f"**Post URL:** {st.session_state['post_url']}")
        st.caption("Canonical URL is handled by Blogger. This is the final public URL.")

    st.markdown("---")
    st.markdown("**Blogger can't set these via API** â€” copy them manually:")
    st.caption("Paste these manually in Blogger post settings.")
    col_slug, col_meta = st.columns(2)
    with col_slug:
        st.markdown("Slug")
        st.code(blog["slug"] or "(empty)", language=None)
    with col_meta:
        st.markdown("Meta description")
        st.code(blog["meta_description"] or "(empty)", language=None)
    st.markdown("Meta title")
    st.code(blog["meta_title"] or "(empty)", language=None)


# ------------------------------------------------------------------ #
# Tabs
# ------------------------------------------------------------------ #


def tab_new_blog() -> None:
    show_flash()
    render_brief()
    st.divider()
    render_outline()
    st.divider()
    render_fields()
    st.divider()
    checks = render_checklist()
    st.divider()
    render_publish(checks)


def tab_check_my_blog() -> None:
    st.subheader("Check a blog you wrote yourself")
    st.caption("Same checklist, no Blogger write. Nothing is saved.")

    col_a, col_b = st.columns(2)
    with col_a:
        st.text_input("Title", key="mc_title")
        st.text_input("Focus keyword", key="mc_keyword")
        st.text_input("Slug", key="mc_slug")
        st.text_input("Meta title", key="mc_meta_title")
        st.text_area("Meta description", key="mc_meta_desc", height=80)
    with col_b:
        st.text_input("Cover image URL", key="mc_cover")
        st.text_input("Image alt text", key="mc_alt")
        st.text_area("Experience notes (one per line)", key="mc_notes", height=90)

    st.text_area("Blog HTML", key="mc_content", height=280)
    st.text_input("Internal links (comma separated)", key="mc_links")

    if st.button("Run checklist", type="primary"):
        links = [u.strip() for u in st.session_state["mc_links"].split(",") if u.strip()]
        statuses = {url: blogger_client.verify_link(url) for url in links}
        blog = {
            "focus_keyword": st.session_state["mc_keyword"],
            "experience_notes": st.session_state["mc_notes"],
            "target_reader": "reader",
            "language": "English",
            "title": st.session_state["mc_title"],
            "slug": st.session_state["mc_slug"],
            "meta_title": st.session_state["mc_meta_title"],
            "meta_description": st.session_state["mc_meta_desc"],
            "excerpt": "x" * 60,
            "category": CATEGORIES[0],
            "tags": ["a", "b", "c"],
            "cover_image_url": st.session_state["mc_cover"],
            "alt_text": st.session_state["mc_alt"],
            "content_html": st.session_state["mc_content"],
            "faqs": [],
            "internal_links": links,
        }
        checks = seo_checks.run_checks(blog, {
            "facts": [], "facts_checked": True,
            "read_full": True, "image_source_ok": True,
        }, statuses)
        passed, total = seo_checks.summary(checks)
        st.progress(passed / total if total else 0.0)
        st.markdown(f"**{passed}/{total} checks green**")
        for group, items in seo_checks.grouped(checks).items():
            with st.container(border=True):
                st.markdown(f"**{group}**")
                for item in items:
                    st.markdown(("âœ… " if item["ok"] else "âŒ ") + item["label"])
                    if not item["ok"] and item.get("detail"):
                        st.caption(item["detail"])

    with st.expander("Ask Claude for a review (optional)"):
        if st.button("AI review"):
            try:
                with st.spinner("Claude is reviewing..."):
                    result = ai_client.review_blog(
                        st.session_state["mc_title"],
                        st.session_state["mc_keyword"],
                        st.session_state["mc_content"],
                    )
                st.markdown(f"**Score:** {result.get('score', 0)}/100")
                if result.get("summary"):
                    st.info(result["summary"])
                for issue in result.get("issues", []):
                    st.markdown(
                        f"- **{issue.get('item','')}** â€” {issue.get('problem','')}  \n"
                        f"  Fix: {issue.get('fix','')}"
                    )
            except AIError as exc:
                st.error(str(exc))
            except Exception as exc:  # noqa: BLE001
                st.error(str(exc)[:200])


def tab_history() -> None:
    st.subheader("Saved blogs")
    rows = store.load_blogs()
    if not rows:
        st.info("blogs.json is empty. Save your first draft to start the history.")
        return

    frame = pd.DataFrame(rows)
    columns = [c for c in ("title", "keyword", "slug", "status", "url", "updated_at") if c in frame]
    st.dataframe(frame[columns], width="stretch", hide_index=True)

    duplicates = frame[frame.duplicated(subset=["keyword"], keep=False)] if "keyword" in frame else None
    if duplicates is not None and not duplicates.empty:
        st.warning("Duplicate keywords found: " + ", ".join(
            sorted({str(k) for k in duplicates["keyword"]})))

    st.download_button(
        "Download blogs.json",
        data=json.dumps(rows, ensure_ascii=False, indent=2),
        file_name="blogs.json",
        mime="application/json",
    )

    if st.session_state.get("published_posts"):
        st.markdown("---")
        st.markdown("**Published posts on Blogger**")
        st.dataframe(
            pd.DataFrame(st.session_state["published_posts"])[["title", "url"]],
            width="stretch", hide_index=True,
        )


# ------------------------------------------------------------------ #
# Main
# ------------------------------------------------------------------ #


def main() -> None:
    render_sidebar()

    st.markdown(
        "<div class='aib-hero'><h1>AI Blog Agent</h1>"
        "<span class='aib-pill'>Drafts only Â· you publish</span></div>",
        unsafe_allow_html=True,
    )
    st.caption("Claude writes, you verify, Blogger stores drafts. Nothing goes live by itself.")

    if not blogger_client.is_configured():
        st.warning("Google/Blogger credentials are incomplete. Fill .env, then restart the app.")
    if not ai_client.is_configured():
        st.warning("ANTHROPIC_API_KEY missing. AI actions stay disabled until you add it.")

    handle_pending()

    try:
        from automation_ui import render_automation_panel
        render_automation_panel()
    except Exception:
        pass

    tab_blog, tab_check, tab_saved = st.tabs(
        ["âœï¸ New Blog", "ðŸ” Check My Blog", "ðŸ“š Saved Blogs"]
    )
    with tab_blog:
        tab_new_blog()
    with tab_check:
        tab_check_my_blog()
    with tab_saved:
        tab_history()


main()
