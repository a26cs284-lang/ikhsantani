"""Complementary 2-class (positif / negatif) customer review sentiment classifier."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from .preprocessing import preprocess_text


def train_sentiment_classifier(sentiment_csv: Path, artifact_path: Path) -> dict[str, Any]:
    """Train, compare, and persist 2-class sentiment classifier for customer feedback."""
    df = pd.read_csv(sentiment_csv)
    raw_texts = df["review"].astype(str).tolist()
    raw_labels = df["sentiment"].astype(str).tolist()

    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        raw_texts, raw_labels, test_size=0.25, random_state=42, stratify=raw_labels
    )
    X_train_prep = [preprocess_text(t) for t in X_train_raw]
    X_test_prep = [preprocess_text(t) for t in X_test_raw]

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    lr_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=1500, random_state=42)),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__C": [1.0, 5.0, 10.0],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    lr_grid.fit(X_train_prep, y_train)
    lr_pred = lr_grid.best_estimator_.predict(X_test_prep)
    lr_f1 = float(f1_score(y_test, lr_pred, average="macro", zero_division=0))

    nb_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", MultinomialNB()),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__alpha": [0.1, 0.5, 1.0],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    nb_grid.fit(X_train_prep, y_train)
    nb_pred = nb_grid.best_estimator_.predict(X_test_prep)
    nb_f1 = float(f1_score(y_test, nb_pred, average="macro", zero_division=0))

    if lr_f1 >= nb_f1:
        selected_name = "TF-IDF + LogisticRegression"
        selected_model = lr_grid.best_estimator_
        selected_pred = lr_pred
    else:
        selected_name = "TF-IDF + MultinomialNB"
        selected_model = nb_grid.best_estimator_
        selected_pred = nb_pred

    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(selected_model, artifact_path)

    return {
        "dataset": "ulasan_pelanggan.csv (2 classes: positif, negatif)",
        "total_samples": len(df),
        "test_samples": len(y_test),
        "class_distribution": pd.Series(raw_labels).value_counts().to_dict(),
        "models_comparison": [
            {
                "model": "TF-IDF + LogisticRegression",
                "best_params": lr_grid.best_params_,
                "cv_f1_macro": round(float(lr_grid.best_score_), 4),
                "test_accuracy": round(float(accuracy_score(y_test, lr_pred)), 4),
                "test_f1_macro": round(lr_f1, 4),
            },
            {
                "model": "TF-IDF + MultinomialNB",
                "best_params": nb_grid.best_params_,
                "cv_f1_macro": round(float(nb_grid.best_score_), 4),
                "test_accuracy": round(float(accuracy_score(y_test, nb_pred)), 4),
                "test_f1_macro": round(nb_f1, 4),
            },
        ],
        "selected_model": selected_name,
        "classification_report": classification_report(y_test, selected_pred, output_dict=True, zero_division=0),
    }


@dataclass(frozen=True)
class SentimentPrediction:
    sentiment: str
    confidence: float
    probabilities: dict[str, float]


class SentimentClassifierService:
    """Runtime wrapper for 2-class customer review sentiment prediction."""

    def __init__(self, artifact_path: Path, dataset_path: Path) -> None:
        self.pipeline: Pipeline = joblib.load(artifact_path)
        self.dataset_path = dataset_path

    def predict(self, text: str) -> SentimentPrediction:
        processed = preprocess_text(text) or text.lower().strip()
        probs = self.pipeline.predict_proba([processed])[0]
        classes = list(self.pipeline.classes_)
        best_idx = int(np.argmax(probs))
        return SentimentPrediction(
            sentiment=str(classes[best_idx]),
            confidence=round(float(probs[best_idx]), 4),
            probabilities={str(c): round(float(p), 4) for c, p in zip(classes, probs)},
        )

    def summarize_reviews(self) -> dict[str, Any]:
        """Run sentiment summary across the curated store feedback dataset for dashboard display."""
        df = pd.read_csv(self.dataset_path)
        reviews = df["review"].astype(str).tolist()
        results = [self.predict(r) for r in reviews]
        pos_count = sum(1 for item in results if item.sentiment == "positif")
        neg_count = sum(1 for item in results if item.sentiment == "negatif")

        sample_items = [
            {
                "review": review,
                "actual_sentiment": str(row.get("sentiment", "")),
                "predicted_sentiment": pred.sentiment,
                "confidence": pred.confidence,
            }
            for (_, row), review, pred in zip(df.head(12).iterrows(), reviews[:12], results[:12])
        ]

        return {
            "total_reviews": len(reviews),
            "positif_count": pos_count,
            "negatif_count": neg_count,
            "positif_percentage": round((pos_count / max(1, len(reviews))) * 100, 1),
            "samples": sample_items,
        }
