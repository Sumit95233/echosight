"""Sentiment inference and analytics aggregation powered by scikit-learn."""

from __future__ import annotations

import pickle
from collections import defaultdict
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.config import get_settings
from app.ml.preprocess import clean_text, extract_corpus_keywords, extract_keywords

SENTIMENT_LABELS = ("positive", "neutral", "negative")


class SentimentAnalyzer:
    """Lazy-loading wrapper around the TF-IDF vectorizer and classifier artifacts."""

    def __init__(
        self,
        vectorizer_path: Path | None = None,
        classifier_path: Path | None = None,
    ) -> None:
        settings = get_settings()
        self.vectorizer_path = vectorizer_path or settings.vectorizer_path
        self.classifier_path = classifier_path or settings.classifier_path
        self.vectorizer: Any = None
        self.classifier: Any = None
        self._load_artifacts()

    @property
    def is_loaded(self) -> bool:
        return self.vectorizer is not None and self.classifier is not None

    def _load_artifacts(self) -> None:
        if not self.vectorizer_path.exists() or not self.classifier_path.exists():
            self.vectorizer = None
            self.classifier = None
            return
        with self.vectorizer_path.open("rb") as f:
            self.vectorizer = pickle.load(f)
        with self.classifier_path.open("rb") as f:
            self.classifier = pickle.load(f)

    def ensure_loaded(self) -> None:
        """Load trained artifacts, training from sample data if missing."""
        if self.is_loaded:
            return
        self._load_artifacts()
        if not self.is_loaded:
            from app.ml.train import train_model

            train_model()
            self._load_artifacts()

    def reload(self) -> None:
        """Reload model artifacts from disk after retraining."""
        self._load_artifacts()

    def predict_one(self, text: str) -> dict[str, Any]:
        """Predict sentiment label, confidence, probabilities, and keywords for text."""
        self.ensure_loaded()
        cleaned = clean_text(text)
        if not cleaned:
            return {
                "text": text,
                "cleaned_text": "",
                "sentiment": "neutral",
                "confidence": 0.34,
                "probabilities": {"positive": 0.33, "neutral": 0.34, "negative": 0.33},
                "keywords": [],
            }

        features = self.vectorizer.transform([cleaned])
        probs_arr = self.classifier.predict_proba(features)[0]
        classes = [str(c) for c in self.classifier.classes_]
        probabilities = {
            label: round(float(prob), 4) for label, prob in zip(classes, probs_arr)
        }
        for label in SENTIMENT_LABELS:
            probabilities.setdefault(label, 0.0)

        sentiment = max(probabilities, key=probabilities.get)
        confidence = float(probabilities[sentiment])
        return {
            "text": text,
            "cleaned_text": cleaned,
            "sentiment": sentiment,
            "confidence": round(confidence, 4),
            "probabilities": probabilities,
            "keywords": extract_keywords(text, top_n=5),
        }

    def analyze_items(self, raw_items: list[dict[str, Any]]) -> dict[str, Any]:
        """Run batch inference and compute KPI, distribution, trend, and keyword analytics."""
        self.ensure_loaded()
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

        analyzed_reviews: list[dict[str, Any]] = []
        texts = [str(item.get("text", "")).strip() for item in raw_items]
        cleaned_texts = [clean_text(t) for t in texts]

        non_empty_indices = [idx for idx, c in enumerate(cleaned_texts) if c]
        predictions: dict[int, tuple[str, float]] = {}

        if non_empty_indices:
            vec = self.vectorizer.transform([cleaned_texts[i] for i in non_empty_indices])
            probs_matrix = self.classifier.predict_proba(vec)
            classes = [str(c) for c in self.classifier.classes_]
            for idx, probs in zip(non_empty_indices, probs_matrix):
                best_pos = int(probs.argmax())
                predictions[idx] = (classes[best_pos], round(float(probs[best_pos]), 4))

        for idx, item in enumerate(raw_items):
            text = texts[idx]
            if not text:
                continue
            sentiment, confidence = predictions.get(idx, ("neutral", 0.34))
            raw_date = str(item.get("date") or today)[:10]
            analyzed_reviews.append(
                {
                    "text": text,
                    "author": str(item.get("author") or "Anonymous")[:120],
                    "rating": item.get("rating"),
                    "source": str(item.get("source") or "unknown")[:80],
                    "date": raw_date if len(raw_date) == 10 else today,
                    "sentiment": sentiment,
                    "confidence": confidence,
                    "keywords": extract_keywords(text, top_n=4),
                }
            )

        kpis = compute_kpis(analyzed_reviews)
        distribution = compute_distribution(kpis)
        trend = compute_trend(analyzed_reviews)
        top_keywords = extract_corpus_keywords(
            [(r["text"], r["sentiment"]) for r in analyzed_reviews],
            top_n=12,
        )

        return {
            "kpis": kpis,
            "distribution": distribution,
            "trend": trend,
            "top_keywords": top_keywords,
            "reviews": analyzed_reviews,
        }


def compute_kpis(reviews: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute aggregate counts, percentages, mean confidence, and net score."""
    total = len(reviews)
    if total == 0:
        return {
            "total_reviews": 0,
            "positive_count": 0,
            "neutral_count": 0,
            "negative_count": 0,
            "positive_pct": 0.0,
            "neutral_pct": 0.0,
            "negative_pct": 0.0,
            "avg_confidence": 0.0,
            "sentiment_score": 0.0,
        }

    counts = {"positive": 0, "neutral": 0, "negative": 0}
    conf_sum = 0.0
    for review in reviews:
        label = review["sentiment"]
        counts[label] = counts.get(label, 0) + 1
        conf_sum += float(review["confidence"])

    pos_pct = round(counts["positive"] * 100.0 / total, 1)
    neu_pct = round(counts["neutral"] * 100.0 / total, 1)
    neg_pct = round(counts["negative"] * 100.0 / total, 1)
    sentiment_score = round((counts["positive"] - counts["negative"]) * 100.0 / total, 1)

    return {
        "total_reviews": total,
        "positive_count": counts["positive"],
        "neutral_count": counts["neutral"],
        "negative_count": counts["negative"],
        "positive_pct": pos_pct,
        "neutral_pct": neu_pct,
        "negative_pct": neg_pct,
        "avg_confidence": round(conf_sum / total, 4),
        "sentiment_score": sentiment_score,
    }


def compute_distribution(kpis: dict[str, Any]) -> list[dict[str, Any]]:
    """Build donut/pie chart distribution series from KPI totals."""
    return [
        {
            "name": "Positive",
            "sentiment": "positive",
            "value": kpis["positive_count"],
            "percentage": kpis["positive_pct"],
        },
        {
            "name": "Neutral",
            "sentiment": "neutral",
            "value": kpis["neutral_count"],
            "percentage": kpis["neutral_pct"],
        },
        {
            "name": "Negative",
            "sentiment": "negative",
            "value": kpis["negative_count"],
            "percentage": kpis["negative_pct"],
        },
    ]


def compute_trend(reviews: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Group analyzed reviews by date for time-series chart rendering."""
    buckets: dict[str, dict[str, int]] = defaultdict(
        lambda: {"positive": 0, "neutral": 0, "negative": 0}
    )
    for review in reviews:
        day = review["date"]
        label = review["sentiment"]
        if label in buckets[day]:
            buckets[day][label] += 1

    points: list[dict[str, Any]] = []
    for day in sorted(buckets.keys()):
        counts = buckets[day]
        total = counts["positive"] + counts["neutral"] + counts["negative"]
        points.append(
            {
                "date": day,
                "positive": counts["positive"],
                "neutral": counts["neutral"],
                "negative": counts["negative"],
                "total": total,
            }
        )
    return points


@lru_cache(maxsize=1)
def get_analyzer() -> SentimentAnalyzer:
    """Return cached SentimentAnalyzer singleton."""
    return SentimentAnalyzer()
