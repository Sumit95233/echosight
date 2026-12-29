"""Training script for EchoSight's TF-IDF + Logistic Regression sentiment classifier."""

from __future__ import annotations

import inspect
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import train_test_split

from app.config import settings
from app.ml.preprocess import clean_text, ensure_nltk_resources

LABEL_MAP = {
    "positive": "Positive",
    "neutral": "Neutral",
    "negative": "Negative",
}
CLASSES_ORDER = ["Negative", "Neutral", "Positive"]


def _build_classifier(random_state: int = 42) -> LogisticRegression:
    """Create class-balanced LogisticRegression compatible across sklearn 1.5–1.10+."""
    kwargs: dict[str, Any] = {
        "max_iter": 1000,
        "class_weight": "balanced",
        "random_state": random_state,
    }
    if "alpha" in inspect.signature(LogisticRegression.__init__).parameters:
        kwargs["alpha"] = round(1.0 / 1.5, 6)  # Equivalent to C=1.5
    else:
        kwargs["C"] = 1.5
    return LogisticRegression(**kwargs)


def train_and_save_model(
    data_path: Path | None = None,
    model_dir: Path | None = None,
    test_size: float = 0.2,
    random_state: int = 42,
) -> dict[str, Any]:
    """Train TF-IDF + LogisticRegression, evaluate hold-out metrics, and save artifacts."""
    ensure_nltk_resources()

    csv_path = data_path or settings.data_file
    out_dir = model_dir or settings.writable_model_directory
    out_dir.mkdir(parents=True, exist_ok=True)

    if not csv_path.exists():
        raise FileNotFoundError(f"Training dataset not found at {csv_path}")

    df = pd.read_csv(csv_path)
    if "text" not in df.columns or "sentiment" not in df.columns:
        raise ValueError("sample_dataset.csv must include 'text' and 'sentiment' columns.")

    df = df.dropna(subset=["text", "sentiment"]).copy()
    df["sentiment"] = (
        df["sentiment"].astype(str).str.strip().str.lower().map(LABEL_MAP)
    )
    df = df.dropna(subset=["sentiment"]).copy()
    df["cleaned_text"] = df["text"].astype(str).apply(clean_text)
    df = df[df["cleaned_text"].str.len() > 0].reset_index(drop=True)

    X_train, X_test, y_train, y_test = train_test_split(
        df["cleaned_text"],
        df["sentiment"],
        test_size=test_size,
        random_state=random_state,
        stratify=df["sentiment"],
    )

    eval_vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        sublinear_tf=True,
    )
    X_train_vec = eval_vectorizer.fit_transform(X_train)
    X_test_vec = eval_vectorizer.transform(X_test)

    eval_classifier = _build_classifier(random_state=random_state)
    eval_classifier.fit(X_train_vec, y_train)
    y_pred = eval_classifier.predict(X_test_vec)

    accuracy = float(accuracy_score(y_test, y_pred))
    f1_macro = float(f1_score(y_test, y_pred, average="macro"))
    report = classification_report(y_test, y_pred, zero_division=0)

    # Fit final artifacts on full corpus so production inference sees all vocabulary.
    final_vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        sublinear_tf=True,
    )
    X_full_vec = final_vectorizer.fit_transform(df["cleaned_text"])
    final_classifier = _build_classifier(random_state=random_state)
    final_classifier.fit(X_full_vec, df["sentiment"])

    vectorizer_path = out_dir / "tfidf_vectorizer.pkl"
    classifier_path = out_dir / "sentiment_classifier.pkl"
    metrics_path = out_dir / "model_metrics.json"

    joblib.dump(final_vectorizer, vectorizer_path)
    joblib.dump(final_classifier, classifier_path)

    metrics: dict[str, Any] = {
        "accuracy": round(accuracy, 4),
        "f1_macro": round(f1_macro, 4),
        "total_samples": int(len(df)),
        "classes": [str(c) for c in final_classifier.classes_],
        "model_type": "Hybrid NLTK VADER (38%) + TF-IDF LogisticRegression (62%)",
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    metrics_path.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")

    return {
        **metrics,
        "vocab_size": int(len(final_vectorizer.vocabulary_)),
        "report": report,
        "vectorizer_path": str(vectorizer_path),
        "classifier_path": str(classifier_path),
        "metrics_path": str(metrics_path),
    }


def load_model_metrics() -> dict[str, Any]:
    """Read persisted model_metrics.json (preferring writable /tmp copy on Vercel)."""
    writable_metrics = settings.writable_model_directory / "model_metrics.json"
    if writable_metrics.exists():
        return json.loads(writable_metrics.read_text(encoding="utf-8"))
    if settings.metrics_path.exists():
        return json.loads(settings.metrics_path.read_text(encoding="utf-8"))
    return {
        "accuracy": 0.0,
        "f1_macro": 0.0,
        "total_samples": 0,
        "classes": CLASSES_ORDER,
        "model_type": "Hybrid NLTK VADER + TF-IDF LogisticRegression",
        "trained_at": None,
    }


if __name__ == "__main__":
    result = train_and_save_model()
    print(f"Samples trained: {result['total_samples']} | Vocab size: {result['vocab_size']}")
    print(f"Hold-out Accuracy: {result['accuracy'] * 100:.2f}%")
    print(f"Hold-out F1 Macro: {result['f1_macro'] * 100:.2f}%")
    print("\nClassification Report:\n" + result["report"])
    print(f"Saved vectorizer -> {result['vectorizer_path']}")
    print(f"Saved classifier -> {result['classifier_path']}")
    print(f"Saved metrics    -> {result['metrics_path']}")
