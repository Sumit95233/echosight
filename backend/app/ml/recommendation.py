"""Evidence-grounded buyer verdict, pros/cons, and customer guidance engine."""

from __future__ import annotations

import re
from collections import Counter
from typing import Any

# Each aspect maps a human-friendly theme to trigger terms and customer-focused framing.
_ASPECT_DEFINITIONS: tuple[dict[str, Any], ...] = (
    {
        "key": "battery",
        "title": "Battery & Charging",
        "terms": {
            "battery", "charge", "charging", "charger", "backup", "lasts", "drain",
            "drains", "draining", "power", "warm", "overheat", "overheats", "heat", "heating",
        },
        "pro_detail": "Buyers consistently praise battery endurance or fast charging.",
        "con_detail": "Multiple users report fast battery drain, charging issues, or warmth.",
        "buy_for": "Users who need dependable all-day battery life and quick top-ups.",
        "skip_if": "Heavy mobile users sensitive to battery drain or charging heat.",
        "tip": "Check real-world screen-on time tests and charger wattage before ordering.",
    },
    {
        "key": "build",
        "title": "Build & Design",
        "terms": {
            "build", "design", "finish", "sleek", "sturdy", "premium", "material",
            "comfortable", "lightweight", "heavy", "cheaply", "flimsy", "plastic",
            "scratch", "scratches", "scratched", "looks", "look", "feel", "feels",
        },
        "pro_detail": "Design, finish, and physical feel earn strong praise from buyers.",
        "con_detail": "Feedback flags flimsy materials, cosmetic scratches, or weak finish.",
        "buy_for": "Shoppers prioritizing clean design, comfort, and sturdy everyday feel.",
        "skip_if": "Buyers expecting rugged metal build quality if reviews note cheap materials.",
        "tip": "Inspect unboxing photos and check for cosmetic damage within the return window.",
    },
    {
        "key": "performance",
        "title": "Performance & Speed",
        "terms": {
            "performance", "fast", "smooth", "speed", "quick", "responsive", "efficient",
            "lag", "lags", "laggy", "slow", "freeze", "freezes", "frozen", "crash",
            "crashes", "crashing", "glitch", "glitchy", "bug", "bugs", "buggy", "boil",
            "boils", "heating", "quiet", "dependable", "reliable", "reliability",
        },
        "pro_detail": "Smooth speed, responsiveness, and steady day-to-day execution stand out.",
        "con_detail": "Users encounter lag, crashes, freezes, or software bugs during regular use.",
        "buy_for": "People who want snappy, reliable performance for daily workloads.",
        "skip_if": "Power users who cannot tolerate stutter, crashes, or unstable updates.",
        "tip": "Verify the latest firmware or software patch notes address reported bugs.",
    },
    {
        "key": "value",
        "title": "Value & Pricing",
        "terms": {
            "value", "price", "pricing", "priced", "worth", "penny", "affordable",
            "deal", "discount", "sale", "overpriced", "expensive", "cost", "budget",
            "money", "cheap", "upgrade",
        },
        "pro_detail": "Reviewers feel the features justify the cost and deliver strong value.",
        "con_detail": "Several buyers consider it overpriced compared to competing alternatives.",
        "buy_for": "Value-focused buyers looking for a worthwhile everyday upgrade.",
        "skip_if": "Strict budget shoppers unless you catch a verified seasonal discount.",
        "tip": "Compare current pricing with competing models and recent sale history.",
    },
    {
        "key": "durability",
        "title": "Durability & Quality Control",
        "terms": {
            "quality", "control", "durability", "durable", "lasting", "stopped", "broken",
            "defect", "defective", "dead", "ruined", "unusable", "warranty", "replacement",
            "week", "weeks", "month", "months", "failed", "fails", "fail", "issue", "issues",
        },
        "pro_detail": "Quality control and steady long-term usage are highlighted positively.",
        "con_detail": "Complaints mention early failures or inconsistent quality control.",
        "buy_for": "Buyers who prioritize dependable quality backed by solid ownership reviews.",
        "skip_if": "Anyone needing guaranteed long-term durability without risking a defective unit.",
        "tip": "Confirm official warranty coverage and keep your invoice for easy replacement.",
    },
    {
        "key": "support",
        "title": "Customer Support & Refunds",
        "terms": {
            "support", "customer", "service", "refund", "refunds", "return", "returning",
            "reply", "response", "email", "warranty", "help", "docs", "accountability",
            "team", "answered", "resolved", "ticket", "tickets", "frustrating",
        },
        "pro_detail": "Support responsiveness and issue resolution receive appreciative mentions.",
        "con_detail": "Customers cite slow replies, refund delays, or difficult returns.",
        "buy_for": "Buyers who value quick assistance and transparent brand communication.",
        "skip_if": "Shoppers who rely heavily on hassle-free returns and rapid after-sales care.",
        "tip": "Purchase from a retailer with a clear 7–30 day return or replacement guarantee.",
    },
    {
        "key": "delivery",
        "title": "Delivery & Packaging",
        "terms": {
            "delivery", "shipping", "shipped", "arrived", "arrival", "packaging",
            "package", "box", "schedule", "authentic", "damaged", "late", "delay", "delayed",
        },
        "pro_detail": "Orders arrive on time with authentic, well-protected packaging.",
        "con_detail": "A subset of buyers experienced damaged packaging or delivery delays.",
        "buy_for": "Buyers expecting punctual fulfillment and clean retail packaging.",
        "skip_if": "Urgent buyers if seller shipping reliability looks mixed.",
        "tip": "Record a quick unboxing video to simplify any transit-damage claim.",
    },
    {
        "key": "connectivity",
        "title": "Connectivity & Calls",
        "terms": {
            "connection", "connectivity", "drops", "drop", "wifi", "bluetooth", "signal",
            "network", "call", "calls", "mic", "microphone", "timeout", "timeouts", "down",
            "outage", "server", "sync",
        },
        "pro_detail": "Connection stability and communication quality perform consistently.",
        "con_detail": "Reported dropouts, timeouts, or outages hurt day-to-day reliability.",
        "buy_for": "Remote workers and commuters needing dependable connectivity.",
        "skip_if": "Users who depend on uninterrupted calls or always-on cloud stability.",
        "tip": "Test call/network stability immediately during the first few days of ownership.",
    },
    {
        "key": "media",
        "title": "Display, Audio & Camera",
        "terms": {
            "camera", "screen", "display", "sound", "audio", "speaker", "speakers",
            "brightness", "crystal", "clear", "bass", "clarity", "photo", "photos", "video",
        },
        "pro_detail": "Visual clarity, camera output, or audio fidelity impresses reviewers.",
        "con_detail": "Users note underwhelming screen, speaker, or camera output for the price.",
        "buy_for": "Media lovers and creators who care about crisp visuals or sound.",
        "skip_if": "Enthusiasts expecting flagship camera or studio-grade audio output.",
        "tip": "Review independent sample photos, loudness, and display brightness checks.",
    },
    {
        "key": "usability",
        "title": "Setup & Ease of Use",
        "terms": {
            "setup", "easy", "intuitive", "simple", "minutes", "onboarding", "confusing",
            "interface", "app", "companion", "manual", "docs", "friction", "out", "works",
        },
        "pro_detail": "Quick setup and intuitive everyday controls make onboarding effortless.",
        "con_detail": "Confusing setup steps, rough onboarding, or clunky companion apps frustrate users.",
        "buy_for": "First-time buyers wanting plug-and-play simplicity without tinkering.",
        "skip_if": "Users who expect a polished companion app out of the box.",
        "tip": "Double-check platform compatibility (iOS, Android, Windows, or macOS) beforehand.",
    },
)

_TOKEN_RE = re.compile(r"[a-z]{3,}")
_QUOTE_STOP = frozenset({"tested", "heavily", "verified", "purchase", "bought", "gift", "ordered"})


def _shorten_quote(text: str, limit: int = 122) -> str:
    clean = " ".join(str(text or "").split())
    if len(clean) <= limit:
        return clean
    clipped = clean[:limit].rsplit(" ", 1)[0].rstrip(" ,.;:-")
    return f"{clipped}..."


def _extract_subject_name(source_type: str, source_label: str) -> str:
    label = str(source_label or "").strip()
    if source_type == "product_url":
        # Derive readable title from URL slug when possible
        parts = [p for p in re.split(r"[/=?&#]+", label) if p]
        slug = ""
        for part in reversed(parts):
            if "-" in part and len(part) >= 6 and not part.startswith("www."):
                slug = part
                break
        if slug:
            words = [w for w in re.split(r"[-_]+", slug) if w and w.lower() not in {"buy", "shop", "dp", "gp", "p", "in", "en", "us"}]
            if words:
                return " ".join(words[:5]).title()
        return "this product"
    if source_type == "social_query":
        cleaned = re.sub(r"\s*\([^)]+\)\s*$", "", label).strip()
        return cleaned or "this topic"
    return "this subject"


def _mine_aspects(
    items: list[dict[str, Any]],
    polarity: str,
    total_count: int,
) -> list[dict[str, Any]]:
    subset = [item for item in items if item.get("sentiment") == polarity]
    if not subset:
        return []

    raw_matches: list[tuple[int, dict[str, Any], list[dict[str, Any]]]] = []
    for aspect in _ASPECT_DEFINITIONS:
        matched: list[dict[str, Any]] = []
        for item in subset:
            tokens = set(_TOKEN_RE.findall(str(item.get("raw_text") or "").lower()))
            if tokens & aspect["terms"]:
                matched.append(item)
        if not matched:
            continue
        ranked = sorted(
            matched,
            key=lambda x: (
                abs(float(x.get("vader_compound") or 0.0)) * 0.6
                + float(x.get("confidence") or 0.0) * 0.4
            ),
            reverse=True,
        )
        raw_matches.append((len(matched), aspect, ranked))

    raw_matches.sort(key=lambda entry: (-entry[0], entry[1]["title"]))
    used_quotes: set[str] = set()
    results: list[dict[str, Any]] = []
    for mentions, aspect, ranked in raw_matches[:4]:
        # Prefer a distinct customer quote per aspect so cards never repeat verbatim text.
        best_item = next(
            (it for it in ranked if _shorten_quote(it.get("raw_text") or "") not in used_quotes),
            ranked[0],
        )
        quote = _shorten_quote(best_item.get("raw_text") or "")
        used_quotes.add(quote)
        share_pct = round((mentions / max(1, total_count)) * 100.0, 1)
        detail = aspect["pro_detail"] if polarity == "Positive" else aspect["con_detail"]
        results.append(
            {
                "title": aspect["title"],
                "detail": detail,
                "mentions": mentions,
                "share_pct": share_pct,
                "quote": quote,
                "_key": aspect["key"],
            }
        )

    # Fallback: if no preset aspect matched (niche dataset), derive top real keywords
    if not results:
        kw_counter: Counter[str] = Counter()
        kw_quote: dict[str, str] = {}
        for item in subset:
            for kw in item.get("keywords") or []:
                token = str(kw).strip().lower()
                if len(token) >= 3 and token not in _QUOTE_STOP:
                    kw_counter[token] += 1
                    kw_quote.setdefault(token, _shorten_quote(item.get("raw_text") or ""))
        for kw, cnt in kw_counter.most_common(3):
            results.append(
                {
                    "title": kw.title(),
                    "detail": (
                        f'Frequently highlighted in positive feedback ({cnt} mention{"s" if cnt != 1 else ""}).'
                        if polarity == "Positive"
                        else f'Recurring concern inside negative feedback ({cnt} mention{"s" if cnt != 1 else ""}).'
                    ),
                    "mentions": int(cnt),
                    "share_pct": round((cnt / max(1, total_count)) * 100.0, 1),
                    "quote": kw_quote[kw],
                    "_key": f"kw_{kw}",
                }
            )
    return results


def _aspect_lookup(key: str) -> dict[str, Any] | None:
    return next((a for a in _ASPECT_DEFINITIONS if a["key"] == key), None)


def build_recommendation(
    *,
    items: list[dict[str, Any]],
    kpis: dict[str, Any],
    source_type: str = "product_url",
    source_label: str = "",
) -> dict[str, Any]:
    """Generate an honest, customer-first Buy/Skip opinion with real pros & cons."""
    total = int(kpis.get("total_items") or len(items) or 0)
    pos_pct = float(kpis.get("positive_pct") or 0.0)
    neu_pct = float(kpis.get("neutral_pct") or 0.0)
    neg_pct = float(kpis.get("negative_pct") or 0.0)
    net = float(kpis.get("net_sentiment_score") or 0.0)

    ratings = [float(i["rating"]) for i in items if i.get("rating") is not None]
    avg_rating = round(sum(ratings) / len(ratings), 1) if ratings else None

    # Decision score 0-100 blending polarity ratio, net score, and star rating when present.
    sentiment_score = max(0.0, min(100.0, 50.0 + net * 0.48 + (pos_pct - neg_pct) * 0.08))
    if avg_rating is not None:
        rating_score = ((avg_rating - 1.0) / 4.0) * 100.0
        decision_score = round(0.68 * sentiment_score + 0.32 * rating_score)
    else:
        decision_score = round(sentiment_score)
    decision_score = int(max(5, min(98, decision_score)))

    if total >= 50:
        reliability = "High Confidence"
    elif total >= 15:
        reliability = "Moderate Sample"
    else:
        reliability = "Early Signal"

    is_product = source_type == "product_url"
    subject = _extract_subject_name(source_type, source_label)

    # Determine honest verdict tier
    if net >= 28 and pos_pct >= 54 and neg_pct <= 24:
        verdict = "Recommended"
        action_label = "Buy" if is_product else "Strong Positive"
        tone = "positive"
    elif net >= 8 and pos_pct >= 40 and neg_pct <= 34:
        verdict = "Worth Considering"
        action_label = "Consider" if is_product else "Mostly Positive"
        tone = "positive"
    elif net <= -12 or neg_pct >= 45:
        verdict = "Not Recommended"
        action_label = "Skip" if is_product else "Risk Alert"
        tone = "negative"
    else:
        verdict = "Wait & Compare"
        action_label = "Wait" if is_product else "Mixed Signal"
        tone = "neutral"

    pros_raw = _mine_aspects(items, "Positive", total)
    cons_raw = _mine_aspects(items, "Negative", total)

    best_for: list[str] = []
    skip_if: list[str] = []
    tips: list[str] = []

    for pro in pros_raw[:2]:
        spec = _aspect_lookup(pro["_key"])
        if spec:
            best_for.append(spec["buy_for"])
        else:
            best_for.append(f"People who prioritize strong {pro['title'].lower()} based on buyer praise.")

    for con in cons_raw[:2]:
        spec = _aspect_lookup(con["_key"])
        if spec:
            skip_if.append(spec["skip_if"])
            tips.append(spec["tip"])
        else:
            skip_if.append(f"Anyone sensitive to recurring complaints around {con['title'].lower()}.")

    if not best_for:
        best_for.append("Buyers testing options carefully with a flexible return policy.")
    if not skip_if:
        skip_if.append("Shoppers waiting for long-term ownership reports before committing.")
    if not tips:
        tips.append("Compare pricing and warranty terms across at least two retailers before deciding.")
    if total < 20:
        tips.append(f"Sample size is small ({total} items) — cross-check a larger review batch before buying.")
    if is_product and tone in {"neutral", "negative"}:
        tips.append("Consider waiting for a discount or comparing top-rated alternatives in the same price range.")
    elif is_product and tone == "positive" and neg_pct >= 18:
        tips.append(f"Even with positive sentiment, {neg_pct:.0f}% raised concerns — buy from a seller with easy returns.")

    top_pro_name = pros_raw[0]["title"].lower() if pros_raw else "overall experience"
    distinct_con = next(
        (c for c in cons_raw if c["title"].lower() != top_pro_name),
        None,
    )
    top_con_name = (
        distinct_con["title"].lower()
        if distinct_con is not None
        else (cons_raw[0]["title"].lower() if cons_raw else "minor trade-offs")
    )
    same_aspect_debate = distinct_con is None and bool(cons_raw) and cons_raw[0]["title"].lower() == top_pro_name

    if is_product:
        if verdict == "Recommended":
            headline = f"Solid buy — buyers consistently praise {top_pro_name}."
            summary = (
                f"Across {total} analyzed reviews, {pos_pct:.1f}% lean positive versus {neg_pct:.1f}% negative"
                + (f" (avg {avg_rating}/5★)." if avg_rating is not None else ".")
                + f" Strengths in {top_pro_name} outweigh occasional notes about {top_con_name}."
            )
        elif verdict == "Worth Considering":
            headline = f"Worth considering — strong {top_pro_name}, watch {top_con_name}."
            summary = (
                f"Sentiment tilts favorable ({pos_pct:.1f}% positive, {neu_pct:.1f}% neutral, {neg_pct:.1f}% negative)"
                + (f" with a {avg_rating}/5★ average." if avg_rating is not None else ".")
                + (
                    f" Opinions vary on {top_pro_name}, so scan buyer complaints carefully before ordering."
                    if same_aspect_debate
                    else f" It is a reasonable pick if {top_pro_name} matters most, but weigh reported {top_con_name} first."
                )
            )
        elif verdict == "Wait & Compare":
            headline = f"Mixed verdict — compare alternatives before buying {subject}."
            summary = (
                f"Opinions are divided ({pos_pct:.1f}% positive vs {neg_pct:.1f}% negative across {total} reviews)"
                + (f", averaging {avg_rating}/5★." if avg_rating is not None else ".")
                + f" Praise around {top_pro_name} is balanced by recurring complaints on {top_con_name}, so waiting for a sale or alternative is safer."
            )
        else:
            headline = f"Skip for now — frequent complaints around {top_con_name}."
            summary = (
                f"Risk is elevated: {neg_pct:.1f}% of {total} reviews are negative against {pos_pct:.1f}% positive"
                + (f" ({avg_rating}/5★ average)." if avg_rating is not None else ".")
                + f" Until concerns around {top_con_name} improve, consider better-reviewed alternatives."
            )
    else:
        if verdict == "Recommended":
            headline = f"Strong community endorsement around {subject}."
            summary = (
                f"Across {total} entries, {pos_pct:.1f}% express positive sentiment versus {neg_pct:.1f}% negative. "
                f"Audience enthusiasm centers on {top_pro_name} with limited pushback on {top_con_name}."
            )
        elif verdict == "Worth Considering":
            headline = f"Favorable outlook on {subject} with a few watchpoints."
            summary = (
                f"Feedback leans positive ({pos_pct:.1f}% positive, {neg_pct:.1f}% negative across {total} items). "
                + (
                    f"Views are divided around {top_pro_name}, so review both sides closely."
                    if same_aspect_debate
                    else f"Highlights include {top_pro_name}, though some voices raise concerns about {top_con_name}."
                )
            )
        elif verdict == "Wait & Compare":
            headline = f"Polarized sentiment on {subject} — proceed thoughtfully."
            summary = (
                f"Discussion is mixed ({pos_pct:.1f}% positive, {neu_pct:.1f}% neutral, {neg_pct:.1f}% negative across {total} items). "
                f"Monitor reactions around {top_con_name} before making a firm commitment."
            )
        else:
            headline = f"Predominantly critical feedback surrounding {subject}."
            summary = (
                f"Negative voices lead ({neg_pct:.1f}% vs {pos_pct:.1f}% positive across {total} items). "
                f"Key friction points involve {top_con_name}; investigate root causes before adopting."
            )

    def _strip_private(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [{k: v for k, v in r.items() if not k.startswith("_")} for r in rows]

    return {
        "verdict": verdict,
        "action_label": action_label,
        "tone": tone,
        "decision_score": decision_score,
        "reliability": reliability,
        "avg_rating": avg_rating,
        "headline": headline,
        "summary": summary,
        "advantages": _strip_private(pros_raw),
        "disadvantages": _strip_private(cons_raw),
        "best_for": best_for[:2],
        "skip_if": skip_if[:2],
        "buyer_tips": tips[:3],
    }
