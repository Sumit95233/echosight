"""Public social discussion scraper using Reddit JSON and Hacker News Algolia APIs."""

from __future__ import annotations

import html
import re
from datetime import datetime, timezone
from typing import Any

import requests

from app.config import get_settings

_TAG_RE = re.compile(r"<[^>]+>")


def _strip_html(raw: str) -> str:
    return " ".join(_TAG_RE.sub(" ", html.unescape(raw or "")).split())


def _from_unix(ts: Any) -> str:
    try:
        return datetime.fromtimestamp(float(ts), tz=timezone.utc).strftime("%Y-%m-%d")
    except (TypeError, ValueError, OSError):
        return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def _fetch_hacker_news(query: str, max_items: int, timeout: int) -> list[dict[str, Any]]:
    """Query public Hacker News Algolia API for comments matching topic."""
    url = "https://hn.algolia.com/api/v1/search"
    params = {"query": query, "tags": "comment", "hitsPerPage": min(max_items, 50)}
    resp = requests.get(url, params=params, timeout=timeout)
    resp.raise_for_status()
    hits = resp.json().get("hits", [])

    items: list[dict[str, Any]] = []
    for hit in hits:
        body = _strip_html(hit.get("comment_text") or "")
        if len(body) < 20:
            continue
        items.append(
            {
                "text": body[:1200],
                "author": str(hit.get("author") or "hn_user")[:80],
                "rating": None,
                "source": "hacker_news",
                "date": str(hit.get("created_at") or "")[:10]
                or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            }
        )
    return items


def _fetch_reddit(query: str, max_items: int, timeout: int, user_agent: str) -> list[dict[str, Any]]:
    """Query public Reddit JSON search endpoint for discussions matching topic."""
    url = "https://www.reddit.com/search.json"
    params = {"q": query, "sort": "relevance", "limit": min(max_items, 50), "type": "link"}
    headers = {"User-Agent": user_agent}
    resp = requests.get(url, params=params, headers=headers, timeout=timeout)
    resp.raise_for_status()
    children = resp.json().get("data", {}).get("children", [])

    items: list[dict[str, Any]] = []
    for child in children:
        data = child.get("data", {})
        title = (data.get("title") or "").strip()
        selftext = (data.get("selftext") or "").strip()
        text = f"{title}. {selftext}".strip() if selftext else title
        text = " ".join(text.split())
        if len(text) < 20:
            continue
        items.append(
            {
                "text": text[:1200],
                "author": f"u/{data.get('author') or 'redditor'}"[:80],
                "rating": None,
                "source": f"r/{data.get('subreddit') or 'reddit'}"[:80],
                "date": _from_unix(data.get("created_utc")),
            }
        )
    return items


def scrape_social_posts(query: str, max_items: int = 30) -> tuple[list[dict[str, Any]], str | None]:
    """Collect public social posts/comments for a brand, product, or topic."""
    settings = get_settings()
    cleaned_query = query.strip()
    if not cleaned_query:
        return [], "Topic query cannot be empty."

    collected: list[dict[str, Any]] = []
    errors: list[str] = []

    half = max(10, max_items // 2 + 5)
    try:
        collected.extend(_fetch_hacker_news(cleaned_query, half, settings.scrape_timeout))
    except requests.RequestException as exc:
        errors.append(f"Hacker News unavailable ({exc.__class__.__name__})")

    try:
        collected.extend(
            _fetch_reddit(cleaned_query, half, settings.scrape_timeout, settings.user_agent)
        )
    except requests.RequestException as exc:
        errors.append(f"Reddit unavailable ({exc.__class__.__name__})")

    # Deduplicate by lowercased prefix.
    unique: list[dict[str, Any]] = []
    seen: set[str] = set()
    for item in collected:
        key = item["text"][:100].lower()
        if key not in seen:
            seen.add(key)
            unique.append(item)

    if not unique:
        reason = "; ".join(errors) if errors else "No matching public discussions found."
        return [], reason

    # Sort newest first and cap at max_items.
    unique.sort(key=lambda r: r.get("date", ""), reverse=True)
    return unique[:max_items], None
