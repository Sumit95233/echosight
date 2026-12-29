"""Resilient, SSRF-safe product review scraper with URL-aware demo fallback."""

from __future__ import annotations

import ipaddress
import hashlib
import json
import random
import re
import socket
import time
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import unquote, urljoin, urlparse

import requests
from bs4 import BeautifulSoup

from app.config import settings

REVIEW_SELECTORS = (
    '[data-hook="review-body"]',
    '[itemprop="reviewBody"]',
    ".review-text",
    ".review-content",
    ".review-body",
    "._11pzQk",
    ".t-ZTKy",
    ".user-review",
    ".comment-body",
)

_RATING_RE = re.compile(r"(\d(?:\.\d)?)\s*(?:out of\s*5|/5|stars?)?", re.IGNORECASE)
_DATE_RE = re.compile(r"(\d{4}-\d{2}-\d{2})")
_SLUG_NOISE = frozenset(
    {"dp", "gp", "product", "products", "item", "items", "p", "buy", "shop", "ref", "html", "htm", "en", "us", "in"}
)

_DEMO_AUTHORS = (
    "Aarav M.", "Priya K.", "Lucas T.", "Sarah J.", "Rohan D.", "Emily W.",
    "Vikram S.", "Hannah B.", "Ananya V.", "Daniel P.", "Meera N.", "Noah C.",
    "Kavya R.", "Ethan G.", "Neha L.", "Chloe H.", "Siddharth K.", "Maya R.",
    "Kabir P.", "Olivia S.", "Arjun B.", "Grace L.", "Ishaan T.", "Sophia D.",
    "Tanvi G.", "Liam R.", "Diya C.", "Mason K.", "Riya A.", "Zoe M.",
    "Aditya N.", "Clara V.", "Devansh S.", "Ella F.", "Karan J.", "Mia H.",
)


def validate_public_url(url: str) -> str:
    """Validate URL format and reject private, loopback, or reserved network hosts."""
    raw = url.strip()
    if not raw.startswith(("http://", "https://")):
        raw = f"https://{raw}"
    parsed = urlparse(raw)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("Please provide a valid http:// or https:// product URL.")

    hostname = parsed.hostname.lower()
    if hostname in {"localhost", "127.0.0.1", "::1"}:
        raise ValueError("Localhost and internal URLs are not permitted.")

    try:
        addr_infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise ValueError(f"Unable to resolve hostname: {hostname}") from exc

    for info in addr_infos:
        ip_obj = ipaddress.ip_address(info[4][0])
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_reserved
        ):
            raise ValueError("Product URL resolves to a restricted network address.")
    return raw


def _extract_product_name(url: str) -> str:
    """Derive a clean human-readable product title from a URL path slug."""
    parsed = urlparse(url)
    segments = [seg for seg in unquote(parsed.path).split("/") if seg]
    candidates: list[str] = []
    for seg in segments:
        tokens = [
            tok
            for tok in re.split(r"[-_+.]+", seg)
            if tok and tok.lower() not in _SLUG_NOISE and not tok.isdigit() and len(tok) > 1
        ]
        if len(tokens) == 1 and len(tokens[0]) >= 9 and re.search(r"\d", tokens[0]):
            continue
        if tokens:
            candidates.append(" ".join(tokens[:6]))
    if candidates:
        return max(candidates, key=len).title()[:60]
    host = (parsed.hostname or "Featured Product").replace("www.", "").split(".")[0]
    return f"{host.title()} Product"


def _parse_rating(raw: Any) -> float | None:
    if raw is None:
        return None
    try:
        val = float(raw)
        if 1.0 <= val <= 5.0:
            return round(val, 1)
    except (TypeError, ValueError):
        pass
    match = _RATING_RE.search(str(raw))
    if match:
        val = float(match.group(1))
        if 1.0 <= val <= 5.0:
            return round(val, 1)
    return None


def _parse_date(raw: Any) -> str:
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if not raw:
        return today
    match = _DATE_RE.search(str(raw))
    return match.group(1) if match else today


def _extract_json_ld(soup: BeautifulSoup) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw = script.string or ""
        if not raw.strip():
            continue
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            continue
        nodes = payload if isinstance(payload, list) else [payload]
        for node in nodes:
            if not isinstance(node, dict):
                continue
            graph = node.get("@graph")
            if isinstance(graph, list):
                nodes.extend(item for item in graph if isinstance(item, dict))
            rev_list = node.get("review") or node.get("reviews")
            if isinstance(rev_list, dict):
                rev_list = [rev_list]
            if not isinstance(rev_list, list):
                continue
            for entry in rev_list:
                if not isinstance(entry, dict):
                    continue
                body = " ".join(
                    str(entry.get("reviewBody") or entry.get("description") or "").split()
                )
                if len(body) < 18:
                    continue
                author_obj = entry.get("author")
                author = (
                    author_obj.get("name", "Verified Buyer")
                    if isinstance(author_obj, dict)
                    else str(author_obj or "Verified Buyer")
                )
                rating_obj = entry.get("reviewRating")
                rating_val = (
                    rating_obj.get("ratingValue")
                    if isinstance(rating_obj, dict)
                    else rating_obj
                )
                results.append(
                    {
                        "raw_text": body[:1500],
                        "author": author[:80],
                        "item_date": _parse_date(entry.get("datePublished")),
                        "rating": _parse_rating(rating_val),
                    }
                )
    return results


def _extract_dom_reviews(soup: BeautifulSoup) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    seen: set[str] = set()

    for selector in REVIEW_SELECTORS:
        for el in soup.select(selector):
            text = " ".join(el.get_text(" ", strip=True).split())
            if len(text) < 24 or text in seen:
                continue
            seen.add(text)
            parent = el.parent
            rating = None
            author = "Verified Buyer"
            if parent is not None:
                rating_el = parent.select_one(
                    '[data-hook="review-star-rating"], .star-rating, .rating'
                )
                if rating_el:
                    rating = _parse_rating(rating_el.get_text(" ", strip=True))
                author_el = parent.select_one(".a-profile-name, .reviewer, .review-author")
                if author_el:
                    author = author_el.get_text(" ", strip=True)[:80] or author
            results.append(
                {
                    "raw_text": text[:1500],
                    "author": author,
                    "item_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                    "rating": rating,
                }
            )

    if len(results) < 3:
        for block in soup.select('[class*="review"], [id*="review"]'):
            for p_tag in block.find_all("p"):
                text = " ".join(p_tag.get_text(" ", strip=True).split())
                if len(text) < 35 or len(text) > 1000 or text in seen:
                    continue
                seen.add(text)
                results.append(
                    {
                        "raw_text": text,
                        "author": "Verified Buyer",
                        "item_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                        "rating": None,
                    }
                )
    return results


_TECH_HINTS = (
    "phone", "iphone", "pixel", "samsung", "laptop", "macbook", "tablet", "ipad",
    "headphone", "earbud", "airpod", "watch", "smartwatch", "camera", "speaker",
    "monitor", "keyboard", "mouse", "router", "tv", "console", "gpu", "cpu", "ssd",
)
_APPLIANCE_HINTS = (
    "kettle", "mixer", "grinder", "toaster", "blender", "iron", "vacuum", "purifier",
    "heater", "fan", "cooker", "microwave", "oven", "fridge", "bottle", "flask", "fryer",
)


def _generate_demo_product_reviews(url: str, max_items: int) -> list[dict[str, Any]]:
    """Create realistic domain-aware fallback reviews across 14-30 days."""
    product = _extract_product_name(url)
    lower_prod = product.lower()
    seed = int(hashlib.sha256(url.strip().lower().encode("utf-8")).hexdigest()[:8], 16)
    rng = random.Random(seed)
    now = datetime.now(timezone.utc)

    if any(tok in lower_prod for tok in _APPLIANCE_HINTS):
        templates: list[tuple[str, float]] = [
            (f"Absolutely love the {product}! Build quality feels sturdy, heats quickly, and works smoothly every morning.", 5.0),
            (f"Very efficient and quiet operation on the {product}. Saves plenty of time during busy weekdays.", 5.0),
            (f"Best kitchen upgrade this year. The {product} looks sleek, is easy to clean, and delivers great value.", 5.0),
            (f"Really impressed with the {product} safety shutoff and dependable performance. Highly recommend it.", 5.0),
            (f"Comfortable handle grip and sturdy finish. Customer support answered my warranty question about the {product} quickly.", 5.0),
            (f"Exceeded expectations! The {product} works brilliantly straight out of the box with zero odors.", 5.0),
            (f"Fast delivery and authentic packaging. The {product} feels solid, thoughtfully designed, and worth every penny.", 4.5),
            (f"Great everyday performance from the {product}. Compact, easy to store, and better than my older model.", 4.5),
            (f"So glad I purchased the {product}. Family loves how fast and consistent it runs daily.", 5.0),
            (f"Solid everyday appliance with reliable auto-shutoff and clean design. Five stars for the {product}!", 5.0),
            (f"The {product} works fine for basic daily use. Nothing fancy, just acceptable overall.", 3.0),
            (f"Delivery for the {product} arrived on schedule in standard packaging. Matches the product listing.", 3.0),
            (f"Performance on the {product} is pretty average—great on discount, fair at full retail price.", 3.0),
            (f"Design looks okay on the counter and setup was simple. Waiting another month to judge durability.", 3.0),
            (f"Mixed feelings about the {product}: solid core function, though the power cord feels slightly short.", 3.0),
            (f"Standard build quality for this price tier. Neither remarkable nor terrible so far.", 3.0),
            (f"The {product} stopped heating properly after two weeks! Really disappointed by the quality control.", 1.5),
            (f"Outer body gets noticeably hot during use and the lid feels loose on the {product}.", 1.5),
            (f"Customer support has not answered my refund email about the {product}. Very frustrating wait!", 1.0),
            (f"Overpriced for what you get. The {product} takes longer than advertised and feels flimsy.", 1.5),
            (f"Arrived with minor scratches on the box and a dent on the rim. Returning my {product} tomorrow.", 1.0),
            (f"Weak durability and inconsistent switch ruined an otherwise decent {product}. Not happy at all.", 1.0),
            (f"Terrible leakage around the base makes the {product} unsafe for regular kitchen use.", 1.0),
            (f"Feels cheaply made compared to earlier versions of the {product}. Huge disappointment.", 2.0),
        ]
    else:
        templates = [
            (f"Absolutely love the {product}! Build quality feels premium and performance is super smooth every single day.", 5.0),
            (f"Battery life on the {product} easily lasts all day and fast charging saved me multiple times this week.", 5.0),
            (f"Best upgrade I made this year. The {product} looks sleek, sets up in minutes, and delivers great value.", 5.0),
            (f"Really impressed with the {product} reliability and responsiveness. Highly recommend to anyone considering it.", 5.0),
            (f"Super comfortable to use and crystal clear quality. Customer support answered my question about the {product} quickly.", 5.0),
            (f"Exceeded expectations! The {product} performs brilliantly straight out of the box with zero bugs.", 5.0),
            (f"Fast delivery and authentic packaging. The {product} feels sturdy, thoughtfully engineered, and worth every penny.", 4.5),
            (f"Great everyday performance from the {product}. Quiet, dependable, and noticeably better than my previous model.", 4.5),
            (f"So glad I purchased the {product}. Friends asked where I got it because the finish looks amazing.", 5.0),
            (f"Solid upgrade with smooth software and dependable hardware. Five stars for the {product}!", 5.0),
            (f"The {product} works fine for basic daily tasks. Nothing groundbreaking, just acceptable overall.", 3.0),
            (f"Delivery for the {product} arrived on schedule in standard packaging. Matches the listing description.", 3.0),
            (f"Performance on the {product} is pretty average—decent if you catch it on discount, fair at retail.", 3.0),
            (f"Design looks okay in person and setup was manageable. Waiting another month to judge long-term durability.", 3.0),
            (f"Mixed feelings about the {product}: solid core features, though the companion app feels fairly basic.", 3.0),
            (f"Standard build quality for this price tier. Neither amazing nor terrible so far.", 3.0),
            (f"The {product} stopped working smoothly after two weeks! Really disappointed by the quality control.", 1.5),
            (f"Battery drains way too fast on the {product} and the charger gets noticeably warm during normal use.", 1.5),
            (f"Customer support has not answered my refund email about the {product}. Very frustrating wait!", 1.0),
            (f"Overpriced for what you get. The {product} lags constantly and the latest update introduced annoying bugs.", 1.5),
            (f"Arrived with minor scratches on the box and a glitchy setup process. Returning my {product} tomorrow.", 1.0),
            (f"Weak durability and awful software freezes ruined an otherwise decent {product}. Not happy at all.", 1.0),
            (f"Terrible connection drops every ten minutes make the {product} unusable for daily work calls.", 1.0),
            (f"Feels cheaply made compared to earlier versions of the {product}. Huge disappointment.", 2.0),
        ]

    contexts = (
        "Tested heavily over the past week.",
        "Verified purchase for home office use.",
        "Used regularly over the past week.",
        "Ordered during the seasonal sale.",
        "Replaced my two-year-old unit with this one.",
        "Using it alongside my regular daily setup.",
        "Delivery took two days in protective packaging.",
        "Shared this experience with family after a month.",
        "Checked carefully right after unboxing.",
        "Comparing directly against a pricier brand.",
    )
    followups = (
        "Would update this review if anything changes.",
        "Packaging and manuals were straightforward.",
        "Posting after roughly three weeks of ownership.",
        "Overall impression has stayed consistent.",
        "Support team sent a helpful quick-start guide.",
        "Noticed the same behavior across multiple sessions.",
        "Definitely read other buyer photos before ordering.",
        "Easy enough to recommend with realistic expectations.",
    )

    pos_pool = [t for t in templates if t[1] >= 4.0]
    neu_pool = [t for t in templates if 2.5 < t[1] < 4.0]
    neg_pool = [t for t in templates if t[1] <= 2.5]
    rng.shuffle(pos_pool)
    rng.shuffle(neu_pool)
    rng.shuffle(neg_pool)

    # Deterministic per-URL distribution so fallback demos stay stable across cold starts
    # and Compare Mode matchups produce realistic, distinct Buy Scores.
    pos_ratio = rng.uniform(0.30, 0.78)
    neu_ratio = rng.uniform(0.14, 0.24)
    neg_ratio = max(0.12, 1.0 - pos_ratio - neu_ratio)
    total_w = pos_ratio + neu_ratio + neg_ratio
    pos_ratio /= total_w
    neu_ratio /= total_w

    cap = max(1, min(int(max_items), settings.MAX_SCRAPE_ITEMS))
    span_days = 14 if cap <= 50 else (21 if cap <= 120 else 30)
    items: list[dict[str, Any]] = []
    pos_i = neu_i = neg_i = 0
    for idx in range(cap):
        pick = rng.random()
        if pick < pos_ratio:
            text, rating = pos_pool[pos_i % len(pos_pool)]
            cycle = pos_i // len(pos_pool)
            pos_i += 1
        elif pick < pos_ratio + neu_ratio:
            text, rating = neu_pool[neu_i % len(neu_pool)]
            cycle = neu_i // len(neu_pool)
            neu_i += 1
        else:
            text, rating = neg_pool[neg_i % len(neg_pool)]
            cycle = neg_i // len(neg_pool)
            neg_i += 1

        if cycle == 1:
            text = f"{text} {contexts[(idx + rng.randint(0, 2)) % len(contexts)]}"
        elif cycle >= 2:
            ctx = contexts[(idx + cycle) % len(contexts)]
            note = followups[(idx + cycle * 3) % len(followups)]
            text = f"{text} {ctx} {note}"
        days_ago = idx % span_days
        item_date = (now - timedelta(days=days_ago)).strftime("%Y-%m-%d")
        items.append(
            {
                "raw_text": text,
                "author": _DEMO_AUTHORS[(idx + cycle * 5) % len(_DEMO_AUTHORS)],
                "item_date": item_date,
                "rating": rating,
            }
        )
    return items


def _find_next_page_url(soup: BeautifulSoup, current_url: str, origin_host: str) -> str | None:
    """Extract a safe same-host rel=next pagination link when present."""
    link = soup.select_one('a[rel="next"][href], link[rel="next"][href]')
    if link is None:
        return None
    href = str(link.get("href") or "").strip()
    if not href or href.startswith(("#", "javascript:", "mailto:")):
        return None
    candidate = urljoin(current_url, href)
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"} or (parsed.hostname or "").lower() != origin_host:
        return None
    try:
        return validate_public_url(candidate)
    except ValueError:
        return None


def scrape_product_reviews(
    url: str,
    max_items: int = 50,
    use_demo_fallback: bool = True,
) -> tuple[list[dict[str, Any]], str]:
    """Scrape public product reviews (with bounded same-host pagination) or fallback demo."""
    safe_url = validate_public_url(url)
    cap = max(1, min(int(max_items), settings.MAX_SCRAPE_ITEMS))
    origin_host = (urlparse(safe_url).hostname or "").lower()
    headers = {
        "User-Agent": settings.USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

    reviews: list[dict[str, Any]] = []
    seen: set[str] = set()
    visited_urls: set[str] = set()
    next_url: str | None = safe_url
    deadline = time.monotonic() + 10.0
    max_pages = 3 if cap > 30 else 2

    for _ in range(max_pages):
        if not next_url or next_url in visited_urls or len(reviews) >= cap:
            break
        if time.monotonic() >= deadline:
            break
        visited_urls.add(next_url)
        try:
            response = requests.get(
                next_url,
                headers=headers,
                timeout=min(settings.SCRAPE_TIMEOUT, 6),
                allow_redirects=False,
            )
        except requests.RequestException:
            break
        if response.status_code != 200 or not response.text:
            break

        soup = BeautifulSoup(response.text, "lxml")
        added_this_page = 0
        for item in _extract_json_ld(soup) + _extract_dom_reviews(soup):
            if item["raw_text"] not in seen:
                reviews.append(item)
                seen.add(item["raw_text"])
                added_this_page += 1
                if len(reviews) >= cap:
                    break

        if added_this_page == 0 or len(reviews) >= cap:
            break
        next_url = _find_next_page_url(soup, next_url, origin_host)

    if len(reviews) >= 3:
        return reviews[:cap], "live"

    if use_demo_fallback:
        return _generate_demo_product_reviews(safe_url, cap), "fallback_demo"

    return reviews[:cap], "live"
