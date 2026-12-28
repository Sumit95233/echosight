"""Social media post scraper supporting public Reddit JSON + topic-aware demo fallback."""

from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone
from typing import Any

import requests

from app.config import settings

_SOCIAL_HANDLES = (
    "@dev_arjun", "@priya_builds", "@tech_lucas", "@sarah_ui", "@rohan_data",
    "@maya_writes", "@alex_shipit", "@nina_cloud", "@vikram_ai", "@ethan_ops",
    "@kavya_ux", "@daniel_pm", "@ananya_ml", "@chloe_dev", "@sid_stack",
    "@omar_notes", "@riya_product", "@marco_eng",
)


def _date_from_unix(timestamp: Any) -> str:
    try:
        return datetime.fromtimestamp(float(timestamp), tz=timezone.utc).strftime("%Y-%m-%d")
    except (TypeError, ValueError, OSError):
        return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def _fetch_reddit_live(query: str, max_items: int) -> list[dict[str, Any]]:
    """Query public Reddit JSON search API for discussions matching query."""
    url = "https://www.reddit.com/search.json"
    params = {
        "q": query,
        "limit": min(max(max_items, 10), 50),
        "sort": "relevance",
        "type": "link",
    }
    headers = {"User-Agent": settings.REDDIT_USER_AGENT}
    resp = requests.get(url, params=params, headers=headers, timeout=settings.SCRAPE_TIMEOUT)
    resp.raise_for_status()
    children = resp.json().get("data", {}).get("children", [])

    items: list[dict[str, Any]] = []
    seen: set[str] = set()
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
        f"Shoutout to the team behind {topic}â€”fast support, transparent updates, and reliable results every day.",
        f"Hot take: {topic} actually delivers on what everyone promised. Impressed with the quality so far.",
        f"After trying {topic} for ten days straight, I am genuinely happy and recommending it to my whole team.",
        f"The latest update to {topic} fixed almost every annoyance. Performance feels blazing fast now!",
        f"Incredible momentum around {topic} right now. Seeing real-world results that speak for themselves.",
        f"Big fan of the attention to detail in {topic}. Simple, intuitive, and zero unnecessary friction.",
        f"Anyone else really enjoying {topic} lately? The community feedback and polish are next level.",
        f"Reading mixed threads about {topic} todayâ€”some cool features, though nothing revolutionary yet.",
        f"Does anyone have a solid comparison guide for {topic} vs competitors? Curious before jumping in.",
        f"Tested {topic} briefly today. Works fine for basic needs, still watching how it scales long-term.",
        f"Pricing around {topic} looks fairly standard for the market right now. Might wait for a seasonal deal.",
        f"Just noticed {topic} trending again. Pretty average specs on paper, waiting for independent reviews.",
        f"Neutral take on {topic}: solid baseline option, neither life-changing nor terrible so far.",
        f"Frustrated with {topic} after the recent patchâ€”kept crashing right when I needed it most.",
        f"Customer support for {topic} has been painfully slow all week. Still waiting on a basic reply!",
        f"Really disappointed by {topic}. Overpriced hype with constant bugs and unreliable performance.",
        f"Is {topic} down for anyone else? Getting random timeouts and terrible lag since this morning.",
        f"Regret jumping early on {topic}. Great marketing, awful execution, and zero accountability so far.",
        f"Not worth the frustration right nowâ€”{topic} drains resources and freezes constantly during peak hours.",
        f"Another broken update for {topic}. Honestly considering canceling and switching back tomorrow.",
        f"Terrible onboarding experience with {topic}. Confusing errors and unhelpful docs wasted an entire hour.",
    ]

    rng.shuffle(templates)
    count = max(12, min(max_items, 40))
    posts: list[dict[str, Any]] = []
    for idx in range(count):
        text = templates[idx % len(templates)]
        if idx >= len(templates):
            tag = rng.choice([" #tech", " #review", " #feedback", " #community"])
            text = f"{text}{tag}"
        days_ago = idx % 14
        item_date = (now - timedelta(days=days_ago)).strftime("%Y-%m-%d")
        handle = _SOCIAL_HANDLES[idx % len(_SOCIAL_HANDLES)]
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
    max_items: int = 30,
    use_demo_fallback: bool = True,
) -> tuple[list[dict[str, Any]], str]:
    """Fetch public Reddit discussions or generate topic-specific fallback posts."""
    cleaned = query.strip()
    plat = (platform or "reddit").strip().lower()

    if plat == "reddit":
        try:
            items = _fetch_reddit_live(cleaned, max_items)
            if len(items) >= 3:
                return items[:max_items], "live"
        except requests.RequestException:
            pass

    if use_demo_fallback:
        return _generate_demo_social_posts(cleaned, plat, max_items), "fallback_demo"

    return [], "live"
