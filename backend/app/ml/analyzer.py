"""Hybrid NLTK VADER + scikit-learn TF-IDF/LogReg sentiment analyzer."""

from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
from nltk.sentiment.vader import SentimentIntensityAnalyzer

from app.config import settings
from app.ml.preprocess import clean_text, ensure_nltk_resources, extract_keywords
from app.ml.recommendation import build_recommendation

CLASSES = ("Negative", "Neutral", "Positive")
EMOTION_ORDER = ("Joy", "Trust", "Neutral", "Frustration", "Disappointment", "Anger")

_FRUSTRATION_TERMS = frozenset(
    {
        "slow", "lag", "laggy", "crash", "crashes", "crashing", "freeze", "freezes",
        "bug", "buggy", "error", "wait", "waiting", "delay", "delayed", "refund",
        "support", "stuck", "disconnect", "disconnects", "issue", "broken", "fail",
        "fails", "failed", "unresponsive", "glitch", "flicker", "drain", "drains",
        "overheat", "overheats", "annoying", "frustrating", "nightmare", "down",
    }
)


class SentimentAnalyzer:
    """Hybrid ensemble blending 62% TF-IDF LogisticRegression + 38% VADER."""

    def __init__(self) -> None:
        ensure_nltk_resources()
        self.vader: SentimentIntensityAnalyzer | None = self._init_vader()
        self.vectorizer: Any = None
        self.classifier: Any = None
        self.ensure_loaded()

    _DOMAIN_VADER_LEXICON = {
        "glitchy": -1.8,
        "glitch": -1.6,
        "scratches": -1.4,
        "scratched": -1.5,
        "overheats": -2.2,
        "overheating": -2.2,
        "laggy": -1.8,
        "lags": -1.6,
        "crashes": -2.0,
        "crashing": -2.0,
        "freezes": -1.8,
        "frozen": -1.4,
        "drains": -2.2,
        "draining": -2.0,
        "flimsy": -1.9,
        "leakage": -2.1,
        "leaks": -1.9,
        "unresponsive": -1.9,
        "outage": -2.0,
        "timeouts": -1.6,
        "unusable": -2.4,
        "dent": -1.4,
        "cracked": -2.0,
        "defective": -2.2,
        "refund": -1.1,
        "overpriced": -1.8,
        "resolved": 1.2,
        "flawlessly": 2.2,
        "fixed": 0.9,
    }

    @classmethod
    def _init_vader(cls) -> SentimentIntensityAnalyzer | None:
        try:
            sia = SentimentIntensityAnalyzer()
            sia.lexicon.update(cls._DOMAIN_VADER_LEXICON)
            return sia
        except Exception:
            return None

    @property
    def is_ready(self) -> bool:
        return self.vectorizer is not None and self.classifier is not None

    @staticmethod
    def _resolve_artifact_paths() -> tuple[Path, Path]:
        w_vec = settings.writable_model_directory / "tfidf_vectorizer.pkl"
        w_clf = settings.writable_model_directory / "sentiment_classifier.pkl"
        if w_vec.exists() and w_clf.exists():
            return w_vec, w_clf
        return settings.vectorizer_path, settings.classifier_path

    def ensure_loaded(self) -> None:
        """Load joblib model artifacts, auto-training if they do not exist yet."""
        vec_path, clf_path = self._resolve_artifact_paths()
        if not vec_path.exists() or not clf_path.exists():
            from app.ml.train import train_and_save_model

            train_and_save_model()
            vec_path, clf_path = self._resolve_artifact_paths()
        self.vectorizer = joblib.load(vec_path)
        self.classifier = joblib.load(clf_path)
        if self.vader is None:
            self.vader = self._init_vader()

    def reload(self) -> None:
        """Reload model artifacts from disk after retraining."""
        vec_path, clf_path = self._resolve_artifact_paths()
        self.vectorizer = joblib.load(vec_path)
        self.classifier = joblib.load(clf_path)
        if self.vader is None:
            self.vader = self._init_vader()

    @staticmethod
    def _vader_to_probs(compound: float) -> dict[str, float]:
        """Map VADER compound [-1, 1] into smooth Negative/Neutral/Positive probabilities."""
        c = max(-1.0, min(1.0, float(compound)))
        if c >= 0.05:
            pos = 0.45 + 0.50 * c
            neu = max(0.03, 0.50 * (1.0 - c))
            neg = max(0.02, 1.0 - pos - neu)
        elif c <= -0.05:
            strength = abs(c)
            neg = 0.45 + 0.50 * strength
            neu = max(0.03, 0.50 * (1.0 - strength))
            pos = max(0.02, 1.0 - neg - neu)
        else:
            neu = 0.72
            pos = 0.14 + max(0.0, c) * 0.5
            neg = 1.0 - neu - pos
        total = neg + neu + pos
        return {"Negative": neg / total, "Neutral": neu / total, "Positive": pos / total}

    @staticmethod
    def _assign_emotion(sentiment: str, compound: float, cleaned_text: str) -> str:
        """Map polarity, intensity, and lexical cues to a granular emotion tag."""
        if sentiment == "Positive":
            return "Joy" if compound >= 0.6 else "Trust"
        if sentiment == "Neutral":
            return "Neutral"
        if compound <= -0.6:
            return "Anger"
        tokens = set(cleaned_text.split())
        if tokens & _FRUSTRATION_TERMS:
            return "Frustration"
        return "Disappointment"

    def _compute_vader_compound(self, raw_text: str) -> float:
        if self.vader is None:
            return 0.0
        try:
            return float(self.vader.polarity_scores(raw_text).get("compound", 0.0))
        except Exception:
            return 0.0

    def analyze_single(
        self,
        text: str,
        author: str = "Anonymous",
        item_date: str | None = None,
        rating: float | None = None,
    ) -> dict[str, Any]:
        """Classify a single review or social post using hybrid VADER + TF-IDF."""
        raw = str(text or "").strip()
        cleaned = clean_text(raw)
        compound = self._compute_vader_compound(raw)
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        norm_date = str(item_date or today)[:10]
        if len(norm_date) != 10:
            norm_date = today

        ml_probs = {"Negative": 0.33, "Neutral": 0.34, "Positive": 0.33}
        if cleaned and self.is_ready:
            features = self.vectorizer.transform([cleaned])
            raw_probs = self.classifier.predict_proba(features)[0]
            classes = [str(c) for c in self.classifier.classes_]
            ml_probs = {label: float(prob) for label, prob in zip(classes, raw_probs)}
            for label in CLASSES:
                ml_probs.setdefault(label, 0.0)

        vader_probs = self._vader_to_probs(compound)

        blended = {
            label: (0.62 * ml_probs[label]) + (0.38 * vader_probs[label])
            for label in CLASSES
        }
        sentiment = max(blended, key=blended.get)
        confidence = round(max(0.50, min(0.99, float(blended[sentiment]))), 4)
        ml_probability = round(float(ml_probs[sentiment]), 4)
        emotion_tag = self._assign_emotion(sentiment, compound, cleaned)
        keywords = extract_keywords(cleaned, top_n=5)

        safe_rating: float | None = None
        if rating is not None:
            try:
                num = float(rating)
                if 1.0 <= num <= 5.0:
                    safe_rating = round(num, 1)
            except (TypeError, ValueError):
                safe_rating = None

        return {
            "author": str(author or "Anonymous")[:120],
            "raw_text": raw,
            "cleaned_text": cleaned,
            "sentiment": sentiment,
            "confidence": confidence,
            "vader_compound": round(compound, 4),
            "ml_probability": ml_probability,
            "emotion_tag": emotion_tag,
            "item_date": norm_date,
            "rating": safe_rating,
            "keywords": keywords,
        }

    def analyze_batch(
        self,
        raw_items: list[dict[str, Any]],
        *,
        source_type: str = "product_url",
        source_label: str = "",
    ) -> dict[str, Any]:
        """Run vectorized hybrid batch inference and aggregate dashboard analytics."""
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        prepared: list[tuple[str, str, str, str, float | None]] = []
        for entry in raw_items:
            raw = str(entry.get("raw_text") or entry.get("text") or "").strip()
            if not raw:
                continue
            cleaned = clean_text(raw)
            author = str(entry.get("author") or "Anonymous")[:120]
            item_date = str(entry.get("item_date") or entry.get("date") or today)[:10]
            if len(item_date) != 10:
                item_date = today
            safe_rating: float | None = None
            raw_rating = entry.get("rating")
            if raw_rating is not None:
                try:
                    num = float(raw_rating)
                    if 1.0 <= num <= 5.0:
                        safe_rating = round(num, 1)
                except (TypeError, ValueError):
                    safe_rating = None
            prepared.append((raw, cleaned, author, item_date, safe_rating))

        if not prepared:
            return aggregate_analytics([], source_type=source_type, source_label=source_label)

        # Vectorized TF-IDF + LogisticRegression inference in a single matrix call (much faster).
        ml_prob_rows: list[dict[str, float]] = [
            {"Negative": 0.33, "Neutral": 0.34, "Positive": 0.33} for _ in prepared
        ]
        if self.is_ready:
            non_empty_indices = [idx for idx, row in enumerate(prepared) if row[1]]
            if non_empty_indices:
                corpus = [prepared[idx][1] for idx in non_empty_indices]
                matrix = self.vectorizer.transform(corpus)
                probs_matrix = self.classifier.predict_proba(matrix)
                classes = [str(c) for c in self.classifier.classes_]
                for pos_i, orig_idx in enumerate(non_empty_indices):
                    row_probs = {label: float(prob) for label, prob in zip(classes, probs_matrix[pos_i])}
                    for label in CLASSES:
                        row_probs.setdefault(label, 0.0)
                    ml_prob_rows[orig_idx] = row_probs

        analyzed_items: list[dict[str, Any]] = []
        for idx, (raw, cleaned, author, norm_date, safe_rating) in enumerate(prepared):
            compound = self._compute_vader_compound(raw)
            ml_probs = ml_prob_rows[idx]
            vader_probs = self._vader_to_probs(compound)
            blended = {
                label: (0.62 * ml_probs[label]) + (0.38 * vader_probs[label])
                for label in CLASSES
            }
            sentiment = max(blended, key=blended.get)
            confidence = round(max(0.50, min(0.99, float(blended[sentiment]))), 4)
            ml_probability = round(float(ml_probs[sentiment]), 4)
            emotion_tag = self._assign_emotion(sentiment, compound, cleaned)
            keywords = extract_keywords(cleaned, top_n=5)
            analyzed_items.append(
                {
                    "author": author,
                    "raw_text": raw,
                    "cleaned_text": cleaned,
                    "sentiment": sentiment,
                    "confidence": confidence,
                    "vader_compound": round(compound, 4),
                    "ml_probability": ml_probability,
                    "emotion_tag": emotion_tag,
                    "item_date": norm_date,
                    "rating": safe_rating,
                    "keywords": keywords,
                }
            )
        return aggregate_analytics(
            analyzed_items,
            source_type=source_type,
            source_label=source_label,
        )


def aggregate_analytics(
    items: list[dict[str, Any]],
    *,
    source_type: str = "product_url",
    source_label: str = "",
) -> dict[str, Any]:
    """Build KPIs, chronological trends, keyword drivers, and emotion counts."""
    total = len(items)
    pos_count = sum(1 for i in items if i["sentiment"] == "Positive")
    neu_count = sum(1 for i in items if i["sentiment"] == "Neutral")
    neg_count = sum(1 for i in items if i["sentiment"] == "Negative")

    avg_compound = (
        round(sum(float(i["vader_compound"]) for i in items) / total, 4) if total else 0.0
    )
    net_score = round(((pos_count - neg_count) / total) * 100.0, 1) if total else 0.0

    kpis = {
        "total_items": total,
        "positive_count": pos_count,
        "neutral_count": neu_count,
        "negative_count": neg_count,
        "positive_pct": round((pos_count / total) * 100.0, 1) if total else 0.0,
        "neutral_pct": round((neu_count / total) * 100.0, 1) if total else 0.0,
        "negative_pct": round((neg_count / total) * 100.0, 1) if total else 0.0,
        "avg_compound": avg_compound,
        "net_sentiment_score": net_score,
    }

    buckets: dict[str, dict[str, Any]] = defaultdict(
        lambda: {"positive": 0, "neutral": 0, "negative": 0, "score_sum": 0.0, "total": 0}
    )
    pos_kw: Counter[str] = Counter()
    neg_kw: Counter[str] = Counter()
    emotion_counts: dict[str, int] = {label: 0 for label in EMOTION_ORDER}

    for item in items:
        day = item["item_date"]
        label = item["sentiment"]
        buckets[day][label.lower()] += 1
        buckets[day]["score_sum"] += float(item["vader_compound"])
        buckets[day]["total"] += 1

        emo = item.get("emotion_tag") or "Neutral"
        emotion_counts[emo] = emotion_counts.get(emo, 0) + 1

        unique_kws = set(item.get("keywords") or [])
        if label == "Positive":
            for kw in unique_kws:
                pos_kw[kw] += 1
        elif label == "Negative":
            for kw in unique_kws:
                neg_kw[kw] += 1

    trends: list[dict[str, Any]] = []
    for day in sorted(buckets.keys()):
        b = buckets[day]
        day_total = b["total"]
        trends.append(
            {
                "date": day,
                "positive": b["positive"],
                "neutral": b["neutral"],
                "negative": b["negative"],
                "avg_score": round(b["score_sum"] / day_total, 4) if day_total else 0.0,
                "total": day_total,
            }
        )

    return {
        "kpis": kpis,
        "trends": trends,
        "top_positive_keywords": [
            {"keyword": kw, "count": int(cnt), "sentiment": "Positive"}
            for kw, cnt in pos_kw.most_common(10)
        ],
        "top_negative_keywords": [
            {"keyword": kw, "count": int(cnt), "sentiment": "Negative"}
            for kw, cnt in neg_kw.most_common(10)
        ],
        "emotion_breakdown": emotion_counts,
        "recommendation": build_recommendation(
            items=items,
            kpis=kpis,
            source_type=source_type,
            source_label=source_label,
        )
        if items
        else None,
        "items": items,
    }


def reconstruct_dashboard_from_job(job: dict[str, Any]) -> dict[str, Any]:
    """Rebuild a full DashboardResponseSchema dict from a persisted SQLite job."""
    agg = aggregate_analytics(
        job.get("items", []),
        source_type=job["source_type"],
        source_label=job["source_label"],
    )
    return {
        "job_id": job["id"],
        "source_type": job["source_type"],
        "source_label": job["source_label"],
        "created_at": job["created_at"],
        "scrape_mode": job.get("scrape_mode", "direct"),
        "kpis": agg["kpis"],
        "trends": agg["trends"],
        "top_positive_keywords": agg["top_positive_keywords"],
        "top_negative_keywords": agg["top_negative_keywords"],
        "emotion_breakdown": agg["emotion_breakdown"],
        "recommendation": agg["recommendation"],
        "items": agg["items"],
    }


_ANALYZER_INSTANCE: SentimentAnalyzer | None = None


def get_analyzer() -> SentimentAnalyzer:
    """Return process-wide SentimentAnalyzer singleton."""
    global _ANALYZER_INSTANCE
    if _ANALYZER_INSTANCE is None:
        _ANALYZER_INSTANCE = SentimentAnalyzer()
    return _ANALYZER_INSTANCE
