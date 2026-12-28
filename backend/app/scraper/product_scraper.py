"""SSRF-safe product review scraper supporting JSON-LD and common review DOM selectors."""

from __future__ import annotations

import ipaddress
import json
import re
import socket
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup

from app.config import get_settings

REVIEW_SELECTORS = (
    "[data-hook='review-body']",
    "[itemprop='reviewBody']",
    ".review-text",
    ".review-body",
    ".review-content",
    ".user-review",
    ".comment-body",
    ".customer-review-text",
)

_RATING_RE = re.compile(r"(\d(?:\.\d)?)\s*(?:out of\s*5|/5|stars?)?", re.IGNORECASE)
_DATE_RE = re.compile(r"(\d{4}-\d{2}-\d{2})")


def validate_public_url(url: str) -> str:
    """Ensure target URL uses http/https and does not resolve to a private/local IP."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("Only valid http:// or https:// product URLs are supported.")

    hostname = parsed.hostname
    if hostname.lower() in {"localhost", "127.0.0.1", "::1"}:
        raise ValueError("Localhost and internal URLs are not allowed.")

    try:
        infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise ValueError(f"Could not resolve host: {hostname}") from exc

    for info in infos:
        ip_str = info[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_reserved
        ):
            raise ValueError("Target URL resolves to a restricted network address.")
    return url.strip()


def _parse_rating(value: Any) -> float | None:
    if value is None:
        return None
    try:
        num = float(value)
        if 0.0 <= num <= 5.0:
            return round(num, 1)
    except (TypeError, ValueError):
        pass
    match = _RATING_RE.search(str(value))
    if match:
        num = float(match.group(1))
        if 0.0 <= num <= 5.0:
            return round(num, 1)
    return None


def _parse_date(value: Any) -> str:
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if not value:
        return today
    raw = str(value)
    match = _DATE_RE.search(raw)
    if match:
        return match.group(1)
    return today


def _extract_json_ld_reviews(soup: BeautifulSoup, domain: str) -> list[dict[str, Any]]:
    reviews: list[dict[str, Any]] = []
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
            raw_reviews = node.get("review") or node.get("reviews")
            if isinstance(raw_reviews, dict):
                raw_reviews = [raw_reviews]
            if not isinstance(raw_reviews, list):
                continue
            for entry in raw_reviews:
                if not isinstance(entry, dict):
                    continue
                body = (entry.get("reviewBody") or entry.get("description") or "").strip()
                if len(body) < 15:
                    continue
                author_obj = entry.get("author")
                author = (
                    author_obj.get("name", "Anonymous")
                    if isinstance(author_obj, dict)
                    else str(author_obj or "Anonymous")
                )
                rating_obj = entry.get("reviewRating")
                rating_val = (
                    rating_obj.get("ratingValue")
                    if isinstance(rating_obj, dict)
                    else rating_obj
                )
                reviews.append(
                    {
                        "text": body[:1500],
                        "author": author[:80],
                        "rating": _parse_rating(rating_val),
                        "source": domain,
                        "date": _parse_date(entry.get("datePublished")),
                    }
                )
    return reviews


def _extract_dom_reviews(soup: BeautifulSoup, domain: str) -> list[dict[str, Any]]:
    reviews: list[dict[str, Any]] = []
    seen: set[str] = set()
    for selector in REVIEW_SELECTORS:
        for el in soup.select(selector):
            text = " ".join(el.get_text(" ", strip=True).split())
            if len(text) < 20 or text in seen:
                continue
            seen.add(text)
            parent = el.parent
            rating = None
            if parent is not None:
                rating_el = parent.select_one("[data-hook='review-star-rating'], .star-rating, .rating")
                if rating_el:
                    rating = _parse_rating(rating_el.get_text(" ", strip=True))
            reviews.append(
                {
                    "text": text[:1500],
                    "author": "Verified Reviewer",
                    "rating": rating,
                    "source": domain,
                    "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                }
            )
    return reviews


def scrape_product_reviews(url: str, max_items: int = 30) -> tuple[list[dict[str, Any]], str | None]:
    """Fetch and parse reviews from a public product URL.

    Returns (reviews, error_message). Never raises on remote site blocks or timeouts.
    """
    settings = get_settings()
    try:
        safe_url = validate_public_url(url)
    except ValueError as exc:
        return [], str(exc)

    domain = urlparse(safe_url).hostname or "product"
    headers = {
        "User-Agent": settings.user_agent,
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
    }

    try:
        resp = requests.get(
            safe_url,
            headers=headers,
            timeout=settings.scrape_timeout,
            allow_redirects=False,
        )
        if resp.status_code in {301, 302, 303, 307, 308}:
            location = resp.headers.get("Location", "")
            return [], f"Redirect blocked for safety ({resp.status_code} -> {location[:80]})."
        resp.raise_for_status()
    except requests.RequestException as exc:
        return [], f"Could not fetch product page ({exc.__class__.__name__}: {exc})."

    soup = BeautifulSoup(resp.text, "lxml")
    reviews = _extract_json_ld_reviews(soup, domain)
    if len(reviews) < max_items:
        existing_texts = {r["text"] for r in reviews}
        for item in _extract_dom_reviews(soup, domain):
            if item["text"] not in existing_texts:
                reviews.append(item)
                existing_texts.add(item["text"])

    if not reviews:
        return [], (
            "No structured customer reviews were accessible on that page "
            "(site may render reviews via JavaScript or block bots)."
        )
    return reviews[:max_items], None
