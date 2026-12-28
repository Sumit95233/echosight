"""Train the TF-IDF vectorizer and Logistic Regression sentiment classifier."""

from __future__ import annotations

import inspect
import pickle
from pathlib import Path
from typing import Any

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split

from app.config import get_settings
from app.ml.preprocess import clean_text

VALID_LABELS = {"positive", "neutral", "negative"}


def train_model(
    dataset_path: Path | None = None,
    model_dir: Path | None = None,
    test_size: float = 0.2,
    random_state: int = 42,
) -> dict[str, Any]:
    """Train, evaluate, and persist the EchoSight sentiment model artifacts."""
    settings = get_settings()
    csv_path = dataset_path or settings.sample_dataset_path
    out_dir = model_dir or settings.resolved_model_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    if not csv_path.exists():
        raise FileNotFoundError(f"Training dataset not found: {csv_path}")

    df = pd.read_csv(csv_path)
    if "text" not in df.columns or "sentiment" not in df.columns:
        raise ValueError("Dataset CSV must contain 'text' and 'sentiment' columns.")

    df = df.dropna(subset=["text", "sentiment"]).copy()
    df["sentiment"] = df["sentiment"].astype(str).str.strip().str.lower()
    df = df[df["sentiment"].isin(VALID_LABELS)]
    df["cleaned"] = df["text"].astype(str).apply(clean_text)
    df = df[df["cleaned"].str.len() > 0]

    X_train, X_test, y_train, y_test = train_test_split(
        df["cleaned"],
        df["sentiment"],
        test_size=test_size,
        random_state=random_state,
        stratify=df["sentiment"],
    )

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        sublinear_tf=True,
        min_df=1,
    )
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    lr_kwargs: dict[str, Any] = {
        "max_iter": 1000,
        "class_weight": "balanced",
        "random_state": random_state,
    }
    if "alpha" in inspect.signature(LogisticRegression.__init__).parameters:
        lr_kwargs["alpha"] = 0.25
    else:
        lr_kwargs["C"] = 4.0
    classifier = LogisticRegression(**lr_kwargs)
    classifier.fit(X_train_vec, y_train)

    y_pred = classifier.predict(X_test_vec)
    accuracy = float(accuracy_score(y_test, y_pred))
    report = classification_report(y_test, y_pred, zero_division=0)

    # Fit final artifacts on the full cleaned corpus for strongest inference coverage.
    X_full_vec = vectorizer.fit_transform(df["cleaned"])
    classifier.fit(X_full_vec, df["sentiment"])

    vectorizer_path = out_dir / "tfidf_vectorizer.pkl"
    classifier_path = out_dir / "sentiment_classifier.pkl"

    with vectorizer_path.open("wb") as f:
        pickle.dump(vectorizer, f)
    with classifier_path.open("wb") as f:
        pickle.dump(classifier, f)

    return {
        "samples": int(len(df)),
        "vocab_size": int(len(vectorizer.vocabulary_)),
        "eval_accuracy": round(accuracy, 4),
        "report": report,
        "vectorizer_path": str(vectorizer_path),
        "classifier_path": str(classifier_path),
    }


if __name__ == "__main__":
    metrics = train_model()
    print(f"Trained EchoSight model on {metrics['samples']} samples.")
    print(f"Vocabulary size: {metrics['vocab_size']}")
    print(f"Hold-out accuracy: {metrics['eval_accuracy'] * 100:.2f}%")
    print("\nClassification Report:\n" + metrics["report"])
    print(f"Saved vectorizer -> {metrics['vectorizer_path']}")
    print(f"Saved classifier -> {metrics['classifier_path']}")
