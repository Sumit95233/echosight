"""Head-to-head Product / Topic comparison engine built on Buyer Verdict outputs."""

from __future__ import annotations

from typing import Any

from app.ml.recommendation import _extract_subject_name


def _display_name(dashboard: dict[str, Any], override: str | None = None) -> str:
    if override and override.strip():
        return override.strip()[:80]
    src_type = str(dashboard.get("source_type") or "")
    src_label = str(dashboard.get("source_label") or "").strip()
    if src_type in {"product_url", "social_query"}:
        name = _extract_subject_name(src_type, src_label)
        if name and name not in {"this product", "this topic", "this subject"}:
            for wrong, right in (
                ("Iphone", "iPhone"),
                ("Ipad", "iPad"),
                ("Macbook", "MacBook"),
                ("Airpods", "AirPods"),
                ("Oneplus", "OnePlus"),
                ("Xm5", "XM5"),
                ("Xm4", "XM4"),
                ("Qc ", "QC "),
            ):
                name = name.replace(wrong, right)
            return name
    return src_label[:64] if src_label else "Untitled"


def _metric_row(
    *,
    key: str,
    label: str,
    unit: str,
    left_val: float | None,
    right_val: float | None,
    higher_is_better: bool = True,
    tie_eps: float = 0.05,
    decimals: int = 1,
) -> dict[str, Any]:
    if left_val is None or right_val is None:
        return {
            "key": key,
            "label": label,
            "unit": unit,
            "left_value": round(left_val, decimals) if left_val is not None else None,
            "right_value": round(right_val, decimals) if right_val is not None else None,
            "delta": None,
            "winner": "tie",
            "higher_is_better": higher_is_better,
        }

    lv = round(float(left_val), decimals)
    rv = round(float(right_val), decimals)
    diff = round(lv - rv, decimals)
    if abs(diff) <= tie_eps:
        winner = "tie"
    elif higher_is_better:
        winner = "left" if lv > rv else "right"
    else:
        winner = "left" if lv < rv else "right"

    return {
        "key": key,
        "label": label,
        "unit": unit,
        "left_value": lv,
        "right_value": rv,
        "delta": diff,
        "winner": winner,
        "higher_is_better": higher_is_better,
    }


def build_comparison(
    left_dashboard: dict[str, Any],
    right_dashboard: dict[str, Any],
    *,
    left_label: str | None = None,
    right_label: str | None = None,
) -> dict[str, Any]:
    """Compare two analyzed DashboardResponseSchema dicts and declare an honest winner."""
    lk = left_dashboard.get("kpis") or {}
    rk = right_dashboard.get("kpis") or {}
    lr = left_dashboard.get("recommendation") or {}
    rr = right_dashboard.get("recommendation") or {}

    name_l = _display_name(left_dashboard, left_label)
    name_r = _display_name(right_dashboard, right_label)

    score_l = int(lr.get("decision_score") or 50)
    score_r = int(rr.get("decision_score") or 50)
    net_l = float(lk.get("net_sentiment_score") or 0.0)
    net_r = float(rk.get("net_sentiment_score") or 0.0)
    pos_l = float(lk.get("positive_pct") or 0.0)
    pos_r = float(rk.get("positive_pct") or 0.0)
    neg_l = float(lk.get("negative_pct") or 0.0)
    neg_r = float(rk.get("negative_pct") or 0.0)
    comp_l = float(lk.get("avg_compound") or 0.0)
    comp_r = float(rk.get("avg_compound") or 0.0)
    rating_l = lr.get("avg_rating")
    rating_r = rr.get("avg_rating")

    total_l = int(lk.get("total_items") or 0)
    total_r = int(rk.get("total_items") or 0)

    metrics = [
        _metric_row(
            key="decision_score",
            label="Buy / Signal Score",
            unit="/100",
            left_val=float(score_l),
            right_val=float(score_r),
            higher_is_better=True,
            tie_eps=1.0,
            decimals=0,
        ),
        _metric_row(
            key="net_sentiment",
            label="Net Sentiment Score",
            unit="pts",
            left_val=net_l,
            right_val=net_r,
            higher_is_better=True,
            tie_eps=1.5,
            decimals=1,
        ),
        _metric_row(
            key="positive_pct",
            label="Positive Share",
            unit="%",
            left_val=pos_l,
            right_val=pos_r,
            higher_is_better=True,
            tie_eps=1.0,
            decimals=1,
        ),
        _metric_row(
            key="negative_pct",
            label="Negative Risk",
            unit="%",
            left_val=neg_l,
            right_val=neg_r,
            higher_is_better=False,
            tie_eps=1.0,
            decimals=1,
        ),
        _metric_row(
            key="avg_compound",
            label="Avg VADER Compound",
            unit="",
            left_val=comp_l,
            right_val=comp_r,
            higher_is_better=True,
            tie_eps=0.02,
            decimals=2,
        ),
    ]
    if rating_l is not None or rating_r is not None:
        metrics.append(
            _metric_row(
                key="avg_rating",
                label="Avg Star Rating",
                unit="★",
                left_val=float(rating_l) if rating_l is not None else None,
                right_val=float(rating_r) if rating_r is not None else None,
                higher_is_better=True,
                tie_eps=0.1,
                decimals=1,
            )
        )

    margin = abs(score_l - score_r)
    if margin <= 3:
        if abs(net_l - net_r) >= 8:
            winner = "left" if net_l > net_r else "right"
        else:
            winner = "tie"
    else:
        winner = "left" if score_l > score_r else "right"

    winner_label = name_l if winner == "left" else (name_r if winner == "right" else "Dead Heat")

    # Strengths & risks aspect diff
    l_pros = {a["title"]: a for a in (lr.get("advantages") or []) if a.get("title")}
    r_pros = {a["title"]: a for a in (rr.get("advantages") or []) if a.get("title")}
    l_cons = {a["title"]: a for a in (lr.get("disadvantages") or []) if a.get("title")}
    r_cons = {a["title"]: a for a in (rr.get("disadvantages") or []) if a.get("title")}

    shared_strengths = sorted(set(l_pros) & set(r_pros))[:4]
    shared_risks = sorted(set(l_cons) & set(r_cons))[:4]

    left_edge: list[str] = []
    right_edge: list[str] = []

    if pos_l - pos_r >= 3:
        left_edge.append(f"+{pos_l - pos_r:.1f}% higher positive share")
    elif pos_r - pos_l >= 3:
        right_edge.append(f"+{pos_r - pos_l:.1f}% higher positive share")

    if neg_r - neg_l >= 3:
        left_edge.append(f"{neg_r - neg_l:.1f}% fewer negative complaints")
    elif neg_l - neg_r >= 3:
        right_edge.append(f"{neg_l - neg_r:.1f}% fewer negative complaints")

    if rating_l is not None and rating_r is not None:
        if float(rating_l) - float(rating_r) >= 0.2:
            left_edge.append(f"Higher rating ({float(rating_l):.1f}★ vs {float(rating_r):.1f}★)")
        elif float(rating_r) - float(rating_l) >= 0.2:
            right_edge.append(f"Higher rating ({float(rating_r):.1f}★ vs {float(rating_l):.1f}★)")

    for title in sorted(set(l_pros) - set(r_pros)):
        left_edge.append(f"Unique praise: {title}")
    for title in sorted(set(r_pros) - set(l_pros)):
        right_edge.append(f"Unique praise: {title}")

    for title in shared_strengths:
        ls = float(l_pros[title].get("share_pct") or 0)
        rs = float(r_pros[title].get("share_pct") or 0)
        if ls - rs >= 8:
            left_edge.append(f"Stronger {title.lower()} ({ls:.0f}% vs {rs:.0f}%)")
        elif rs - ls >= 8:
            right_edge.append(f"Stronger {title.lower()} ({rs:.0f}% vs {ls:.0f}%)")

    # Unique positive keyword drivers
    l_kws = {str(k["keyword"]).lower(): int(k["count"]) for k in (left_dashboard.get("top_positive_keywords") or [])}
    r_kws = {str(k["keyword"]).lower(): int(k["count"]) for k in (right_dashboard.get("top_positive_keywords") or [])}
    left_unique_kw = [k for k, _ in sorted(l_kws.items(), key=lambda x: -x[1]) if k not in r_kws][:6]
    right_unique_kw = [k for k, _ in sorted(r_kws.items(), key=lambda x: -x[1]) if k not in l_kws][:6]

    # Sample reliability note
    min_total = min(total_l, total_r)
    max_total = max(total_l, total_r)
    if min_total < 15:
        confidence_note = (
            f"Early signal: smaller sample ({min_total} items) — analyze 30+ items per side for higher reliability."
        )
    elif max_total > 0 and (max_total / max(1, min_total)) > 2.5:
        confidence_note = (
            f"Uneven sample sizes ({total_l} vs {total_r} items) — treat narrow deltas carefully."
        )
    else:
        confidence_note = (
            f"Balanced comparison across {total_l} vs {total_r} analyzed items."
        )

    # Human headline, summary, and choose-if advice
    if winner == "tie":
        headline = f"Close call between {name_l} and {name_r} — pick by your top priority."
        summary = (
            f"Both contenders score nearly identically ({score_l}/100 vs {score_r}/100, "
            f"net sentiment {net_l:+.1f} vs {net_r:+.1f}). Review each contender's unique pros and cons below before deciding."
        )
    else:
        win_score, lose_score = (score_l, score_r) if winner == "left" else (score_r, score_l)
        win_net, lose_net = (net_l, net_r) if winner == "left" else (net_r, net_l)
        win_pos, win_neg = (pos_l, neg_l) if winner == "left" else (pos_r, neg_r)
        loser_label = name_r if winner == "left" else name_l
        lead_text = f"+{margin} pts ahead" if margin > 0 else f"net {win_net - lose_net:+.1f} ahead"
        headline = f"{winner_label} wins ({win_score} vs {lose_score}) — {lead_text}."
        summary = (
            f"{winner_label} outperforms {loser_label} with {win_pos:.1f}% positive sentiment, "
            f"{win_neg:.1f}% negative risk, and a {win_net:+.1f} net score (vs {lose_net:+.1f})."
        )

    top_l_pro = next(iter(l_pros), None)
    top_r_pro = next(iter(r_pros), None)
    top_l_con = next((c for c in l_cons if c != top_l_pro), None)
    top_r_con = next((c for c in r_cons if c != top_r_pro), None)

    choose_left_if = (
        f"You prioritize {top_l_pro.lower()}"
        + (f" and don't mind occasional notes on {top_l_con.lower()}." if top_l_con else " (though opinions vary on it).")
        if top_l_pro
        else f"You prefer the overall sentiment profile of {name_l} ({pos_l:.0f}% positive)."
    )
    choose_right_if = (
        f"You prioritize {top_r_pro.lower()}"
        + (f" and don't mind occasional notes on {top_r_con.lower()}." if top_r_con else " (though opinions vary on it).")
        if top_r_pro
        else f"You prefer the overall sentiment profile of {name_r} ({pos_r:.0f}% positive)."
    )

    return {
        "winner": winner,
        "winner_label": winner_label,
        "margin_points": int(margin),
        "headline": headline,
        "summary": summary,
        "confidence_note": confidence_note,
        "left_edge": left_edge[:4],
        "right_edge": right_edge[:4],
        "shared_strengths": shared_strengths,
        "shared_risks": shared_risks,
        "choose_left_if": choose_left_if,
        "choose_right_if": choose_right_if,
        "metrics": metrics,
        "left_unique_keywords": left_unique_kw,
        "right_unique_keywords": right_unique_kw,
    }
