"""Social media post scraper supporting public Reddit JSON + topic-aware demo fallback."""

from __future__ import annotations

import random
import time
from datetime import datetime, timedelta, timezone
from typing import Any

import requests

from app.config import settings

_SOCIAL_HANDLES = (
    "@dev_arjun", "@priya_builds", "@tech_lucas", "@sarah_ui", "@rohan_data",
    "@maya_writes", "@alex_shipit", "@nina_cloud", "@vikram_ai", "@ethan_ops",
    "@kavya_ux", "@daniel_pm", "@ananya_ml", "@chloe_dev", "@sid_stack",
    "@omar_notes", "@riya_product", "@marco_eng", "@kabir_ml", "@olivia_prod",
    "@arjun_codes", "@grace_data", "@ishaan_lab", "@sophia_dev", "@tanvi_ai",
    "@liam_stack", "@diya_ux", "@mason_ops", "@neha_ship", "@zoe_notes",
    "@aditya_eng", "@clara_pm", "@devansh_ui", "@ella_tech", "@karan_cloud",
    "@mia_builds",
)


def _date_from_unix(timestamp: Any) -> str:
    try:
        return datetime.fromtimestamp(float(timestamp), tz=timezone.utc).strftime("%Y-%m-%d")
    except (TypeError, ValueError, OSError):
        return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def _fetch_reddit_live(query: str, max_items: int) -> list[dict[str, Any]]:
    """Query public Reddit JSON search API with cursor pagination up to max_items."""
    url = "https://www.reddit.com/search.json"
    headers = {"User-Agent": settings.REDDIT_USER_AGENT}
    cap = max(1, min(int(max_items), settings.MAX_SCRAPE_ITEMS))

    items: list[dict[str, Any]] = []
    seen: set[str] = set()
    after_token: str | None = None
    deadline = time.monotonic() + 20.0
    max_pages = 3

    for page_idx in range(max_pages):
        remaining = cap - len(items)
        if remaining <= 0 or time.monotonic() >= deadline:
            break
        params: dict[str, Any] = {
            "q": query,
            "limit": min(max(remaining, 10), 100),
            "sort": "relevance",
            "type": "link",
        }
        if after_token:
            params["after"] = after_token

        try:
            resp = requests.get(
                url,
                params=params,
                headers=headers,
                timeout=min(settings.SCRAPE_TIMEOUT, 12),
            )
            if resp.status_code != 200:
                if page_idx == 0:
                    resp.raise_for_status()
                break
            payload = resp.json().get("data", {})
        except (requests.RequestException, ValueError):
            if page_idx == 0:
                raise
            break

        children = payload.get("children", [])
        if not children:
            break

        added_this_page = 0
        for child in children:
            data = child.get("data", {})
            title = " ".join(str(data.get("title") or "").split())
            selftext = " ".join(str(data.get("selftext") or "").split())
            raw_text = f"{title}. {selftext}".strip() if selftext else title
            if len(raw_text) < 20:
                continue
            dedupe_key = raw_text[:100].lower()
            if dedupe_key in seen:
                continue
            seen.add(dedupe_key)
            author = str(data.get("author") or "redditor")
            sub = str(data.get("subreddit") or "reddit")
            items.append(
                {
                    "raw_text": raw_text[:1400],
                    "author": f"u/{author} (r/{sub})"[:80],
                    "item_date": _date_from_unix(data.get("created_utc")),
                    "rating": None,
                }
            )
            added_this_page += 1
            if len(items) >= cap:
                break

        after_token = payload.get("after")
        if not after_token or added_this_page == 0:
            break

    return items


def _generate_demo_social_posts(
    query: str,
    platform: str,
    max_items: int,
) -> list[dict[str, Any]]:
    """Create varied, realistic topic-specific social posts across the past 14 days."""
    topic = query.strip()
    plat = platform.strip().lower()
    rng = random.Random(hash(f"{topic}:{plat}") & 0xFFFFFFFF)
    now = datetime.now(timezone.utc)

    templates = [
        f"Honestly blown away by {topic} this week! Super smooth experience and genuinely worth the hype.",
        f"Just switched to {topic} and the productivity boost is insane. Easily my favorite discovery this month!",
        f"Love how responsive {topic} feels compared to older alternatives. Great engineering and clean design.",
        f"Shoutout to the team behind {topic}—fast support, transparent updates, and reliable results every day.",
        f"Hot take: {topic} actually delivers on what everyone promised. Impressed with the quality so far.",
        f"After trying {topic} for ten days straight, I am genuinely happy and recommending it to my whole team.",
        f"The latest update to {topic} fixed almost every annoyance. Performance feels blazing fast now!",
        f"Incredible momentum around {topic} right now. Seeing real-world results that speak for themselves.",
        f"Big fan of the attention to detail in {topic}. Simple, intuitive, and zero unnecessary friction.",
        f"Anyone else really enjoying {topic} lately? The community feedback and polish are next level.",
        f"Reading mixed threads about {topic} today—some cool features, though nothing revolutionary yet.",
        f"Does anyone have a solid comparison guide for {topic} vs competitors? Curious before jumping in.",
        f"Tested {topic} briefly today. Works fine for basic needs, still watching how it scales long-term.",
        f"Pricing around {topic} looks fairly standard for the market right now. Might wait for a seasonal deal.",
        f"Just noticed {topic} trending again. Pretty average specs on paper, waiting for independent reviews.",
        f"Neutral take on {topic}: solid baseline option, neither life-changing nor terrible so far.",
        f"Frustrated with {topic} after the recent patch—kept crashing right when I needed it most.",
        f"Customer support for {topic} has been painfully slow all week. Still waiting on a basic reply!",
        f"Really disappointed by {topic}. Overpriced hype with constant bugs and unreliable performance.",
        f"Is {topic} down for anyone else? Getting random timeouts and terrible lag since this morning.",
        f"Regret jumping early on {topic}. Great marketing, awful execution, and zero accountability so far.",
        f"Not worth the frustration right now—{topic} drains resources and freezes constantly during peak hours.",
        f"Another broken update for {topic}. Honestly considering canceling and switching back tomorrow.",
        f"Terrible onboarding experience with {topic}. Confusing errors and unhelpful docs wasted an entire hour.",
    ]

    followups = (
        "Seeing similar reactions across my feed today.",
        "Curious whether others noticed the same thing.",
        "Sharing after testing this over the past week.",
        "Lots of debate in the comments right now.",
        "Definitely tracking how this evolves next month.",
        "Saved this thread to compare updates later.",
        "Friends in the industry brought this up too.",
        "Still early, but trends are hard to ignore.",
    )
    tags = (" #tech", " #review", " #feedback", " #community", " #update", " #discussion")

    rng.shuffle(templates)
    cap = max(1, min(int(max_items), settings.MAX_SCRAPE_ITEMS))
    span_days = 14 if cap <= 50 else (21 if cap <= 120 else 30)
    posts: list[dict[str, Any]] = []
    for idx in range(cap):
        text = templates[idx % len(templates)]
        cycle = idx // len(templates)
        if cycle == 1:
            text = f"{text} {followups[(idx + cycle) % len(followups)]}"
        elif cycle >= 2:
            note = followups[(idx + cycle * 2) % len(followups)]
            tag = tags[(idx + cycle) % len(tags)]
            text = f"{text} {note}{tag}"
        days_ago = idx % span_days
        item_date = (now - timedelta(days=days_ago)).strftime("%Y-%m-%d")
        handle = _SOCIAL_HANDLES[(idx + cycle * 5) % len(_SOCIAL_HANDLES)]
        author = f"u/{handle.lstrip('@')}" if plat == "reddit" else handle
        posts.append(
            {
                "raw_text": text,
                "author": author,
                "item_date": item_date,
                "rating": None,
            }
        )
    return posts


def scrape_social_posts(
    query: str,
    platform: str = "reddit",
    max_items: int = 50,
    use_demo_fallback: bool = True,
) -> tuple[list[dict[str, Any]], str]:
    """Fetch public Reddit discussions (paginated) or generate topic-specific fallback posts."""
    cleaned = query.strip()
    plat = (platform or "reddit").strip().lower()
    cap = max(1, min(int(max_items), settings.MAX_SCRAPE_ITEMS))
    live_items: list[dict[str, Any]] = []

    if plat == "reddit":
        try:
            live_items = _fetch_reddit_live(cleaned, cap)
            if len(live_items) >= 3:
                return live_items[:cap], "live"
        except requests.RequestException:
            live_items = []

    if use_demo_fallback:
        return _generate_demo_social_posts(cleaned, plat, cap), "fallback_demo"

    return live_items[:cap], "live"
