"""Intent classification (5 intents) + DS problem-type imbalance handling & evaluation."""

from __future__ import annotations

import random
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.naive_bayes import ComplementNB, MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

from .preprocessing import preprocess_text


SYNONYM_REPLACEMENTS: dict[str, list[str]] = {
    "daun": ["helai daun", "dedaunan"],
    "bercak": ["totol", "bintik"],
    "busuk": ["membusuk", "lonyoh"],
    "ulat": ["hama ulat", "larva ulat"],
    "obat": ["pestisida", "produk"],
    "harga": ["biaya", "nominal"],
    "stok": ["ketersediaan", "persediaan"],
    "kentang": ["tanaman kentang"],
    "tomat": ["tanaman tomat"],
    "cabai": ["tanaman cabai"],
    "layu": ["melayu", "lemas"],
    "gulma": ["rumput liar"],
}


def augment_training_samples(
    texts: list[str],
    labels: list[str],
    target_per_class: int | None = None,
    seed: int = 42,
) -> tuple[list[str], list[str], dict[str, int], dict[str, int]]:
    """
    Balance minority classes strictly inside the training fold using controlled synonym/word-order augmentation.
    Never called on held-out test samples to avoid data leakage.
    """
    rng = random.Random(seed)
    counts_before: dict[str, int] = {}
    grouped: dict[str, list[str]] = {}
    for text, label in zip(texts, labels):
        counts_before[label] = counts_before.get(label, 0) + 1
        grouped.setdefault(label, []).append(text)

    max_count = target_per_class or max(counts_before.values())
    aug_texts = list(texts)
    aug_labels = list(labels)

    for label, samples in grouped.items():
        needed = max_count - len(samples)
        idx = 0
        while needed > 0:
            base = samples[idx % len(samples)]
            words = base.split()
            mutated = list(words)
            replaced = False
            for i, word in enumerate(mutated):
                clean_w = word.lower().strip(".,?!")
                if clean_w in SYNONYM_REPLACEMENTS:
                    mutated[i] = rng.choice(SYNONYM_REPLACEMENTS[clean_w])
                    replaced = True
                    break
            if not replaced and len(mutated) > 3:
                # Light word-dropout perturbation when no synonym keyword matched
                drop_idx = rng.randrange(len(mutated))
                mutated.pop(drop_idx)
            aug_texts.append(" ".join(mutated))
            aug_labels.append(label)
            idx += 1
            needed -= 1

    counts_after: dict[str, int] = {}
    for label in aug_labels:
        counts_after[label] = counts_after.get(label, 0) + 1

    return aug_texts, aug_labels, counts_before, counts_after


def evaluate_ds_problem_type_pipeline(keluhan_csv: Path) -> dict[str, Any]:
    """
    Examine class imbalance on raw DS dataset (keluhan_petani_uji.csv: 6 classes of problem_type),
    compare baseline vs balanced+tuned models on held-out stratified test split.
    """
    df = pd.read_csv(keluhan_csv)
    raw_texts = df["kalimat_keluhan"].astype(str).tolist()
    raw_labels = df["problem_type"].astype(str).tolist()

    raw_distribution = pd.Series(raw_labels).value_counts().to_dict()

    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        raw_texts, raw_labels, test_size=0.25, random_state=42, stratify=raw_labels
    )

    X_train_prep = [preprocess_text(t) for t in X_train_raw]
    X_test_prep = [preprocess_text(t) for t in X_test_raw]

    # 1. Baseline imbalanced MultinomialNB (default hyperparameters, no balancing)
    baseline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 1))),
        ("clf", MultinomialNB()),
    ])
    baseline.fit(X_train_prep, y_train)
    base_pred = baseline.predict(X_test_prep)
    baseline_f1 = float(f1_score(y_test, base_pred, average="macro", zero_division=0))
    baseline_acc = float(accuracy_score(y_test, base_pred))

    # 2. Balanced training fold (augmentation ONLY on train fold) + class_weight + hyperparameter tuning
    X_aug_raw, y_aug, train_before, train_after = augment_training_samples(X_train_raw, y_train, seed=42)
    X_aug_prep = [preprocess_text(t) for t in X_aug_raw]

    cv = StratifiedKFold(n_splits=4, shuffle=True, random_state=42)
    candidates: list[dict[str, Any]] = []

    lr_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=2000, class_weight="balanced", random_state=42)),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "tfidf__min_df": [1, 2],
            "clf__C": [1.0, 3.0, 8.0],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    lr_grid.fit(X_aug_prep, y_aug)
    lr_pred = lr_grid.best_estimator_.predict(X_test_prep)
    candidates.append({
        "model": "TF-IDF + LogisticRegression (Balanced + Tuned)",
        "best_params": lr_grid.best_params_,
        "cv_f1_macro": round(float(lr_grid.best_score_), 4),
        "test_f1_macro": round(float(f1_score(y_test, lr_pred, average="macro", zero_division=0)), 4),
        "test_accuracy": round(float(accuracy_score(y_test, lr_pred)), 4),
    })

    svc_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", LinearSVC(class_weight="balanced", random_state=42)),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__C": [0.5, 1.0, 2.5],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    svc_grid.fit(X_aug_prep, y_aug)
    svc_pred = svc_grid.best_estimator_.predict(X_test_prep)
    candidates.append({
        "model": "TF-IDF + LinearSVC (Balanced + Tuned)",
        "best_params": svc_grid.best_params_,
        "cv_f1_macro": round(float(svc_grid.best_score_), 4),
        "test_f1_macro": round(float(f1_score(y_test, svc_pred, average="macro", zero_division=0)), 4),
        "test_accuracy": round(float(accuracy_score(y_test, svc_pred)), 4),
    })

    cnb_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", ComplementNB()),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__alpha": [0.1, 0.5, 1.0],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    cnb_grid.fit(X_aug_prep, y_aug)
    cnb_pred = cnb_grid.best_estimator_.predict(X_test_prep)
    candidates.append({
        "model": "TF-IDF + ComplementNB (Balanced + Tuned)",
        "best_params": cnb_grid.best_params_,
        "cv_f1_macro": round(float(cnb_grid.best_score_), 4),
        "test_f1_macro": round(float(f1_score(y_test, cnb_pred, average="macro", zero_division=0)), 4),
        "test_accuracy": round(float(accuracy_score(y_test, cnb_pred)), 4),
    })

    return {
        "dataset": "keluhan_petani_uji.csv (6 classes: problem_type)",
        "total_samples": len(df),
        "raw_class_distribution": raw_distribution,
        "train_distribution_before_balancing": train_before,
        "train_distribution_after_balancing": train_after,
        "baseline_imbalanced_nb": {
            "test_f1_macro": round(baseline_f1, 4),
            "test_accuracy": round(baseline_acc, 4),
        },
        "balanced_tuned_models": candidates,
    }


def train_intent_classifier(intent_csv: Path, artifact_path: Path) -> dict[str, Any]:
    """Train, compare, tune, and persist the 5-class intent classifier used for chatbot routing."""
    df = pd.read_csv(intent_csv)
    raw_texts = df["text"].astype(str).tolist()
    raw_labels = df["intent"].astype(str).tolist()

    raw_distribution = pd.Series(raw_labels).value_counts().to_dict()

    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        raw_texts, raw_labels, test_size=0.2, random_state=42, stratify=raw_labels
    )
    X_test_prep = [preprocess_text(t) for t in X_test_raw]

    # Balance training fold only
    X_aug_raw, y_aug, train_before, train_after = augment_training_samples(X_train_raw, y_train, seed=42)
    X_aug_prep = [preprocess_text(t) for t in X_aug_raw]

    # Baseline (unbalanced, default TF-IDF + MultinomialNB)
    baseline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 1))),
        ("clf", MultinomialNB()),
    ])
    baseline.fit([preprocess_text(t) for t in X_train_raw], y_train)
    base_pred = baseline.predict(X_test_prep)
    baseline_metrics = {
        "model": "Baseline TF-IDF + MultinomialNB (Unbalanced, unigram)",
        "test_accuracy": round(float(accuracy_score(y_test, base_pred)), 4),
        "test_f1_macro": round(float(f1_score(y_test, base_pred, average="macro", zero_division=0)), 4),
        "test_f1_weighted": round(float(f1_score(y_test, base_pred, average="weighted", zero_division=0)), 4),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    comparisons: list[dict[str, Any]] = []
    fitted_estimators: dict[str, tuple[Any, float]] = {}

    # Candidate 1: Tuned LogisticRegression (supports calibrated probabilities for confidence threshold!)
    lr_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=2000, class_weight="balanced", random_state=42)),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "tfidf__min_df": [1, 2],
            "clf__C": [1.0, 4.0, 10.0],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    lr_grid.fit(X_aug_prep, y_aug)
    lr_pred = lr_grid.best_estimator_.predict(X_test_prep)
    lr_f1 = float(f1_score(y_test, lr_pred, average="macro", zero_division=0))
    comparisons.append({
        "model": "TF-IDF + LogisticRegression (Balanced + Tuned)",
        "best_params": lr_grid.best_params_,
        "cv_f1_macro": round(float(lr_grid.best_score_), 4),
        "test_accuracy": round(float(accuracy_score(y_test, lr_pred)), 4),
        "test_f1_macro": round(lr_f1, 4),
        "test_f1_weighted": round(float(f1_score(y_test, lr_pred, average="weighted", zero_division=0)), 4),
    })
    fitted_estimators["logistic_regression"] = (lr_grid.best_estimator_, lr_f1)

    # Candidate 2: Tuned LinearSVC + CalibratedClassifierCV for calibrated predict_proba()
    svc_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", LinearSVC(class_weight="balanced", random_state=42)),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__C": [0.5, 1.5, 5.0],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    svc_grid.fit(X_aug_prep, y_aug)
    calibrated_svc = Pipeline([
        ("tfidf", svc_grid.best_estimator_.named_steps["tfidf"]),
        ("clf", CalibratedClassifierCV(svc_grid.best_estimator_.named_steps["clf"], cv="prefit")),
    ])
    # Refit calibrated LinearSVC cleanly via 3-fold CV on augmented training data
    calibrated_svc = Pipeline([
        ("tfidf", TfidfVectorizer(
            sublinear_tf=True,
            ngram_range=svc_grid.best_params_["tfidf__ngram_range"],
        )),
        ("clf", CalibratedClassifierCV(
            LinearSVC(C=svc_grid.best_params_["clf__C"], class_weight="balanced", random_state=42),
            cv=3,
        )),
    ])
    calibrated_svc.fit(X_aug_prep, y_aug)
    svc_pred = calibrated_svc.predict(X_test_prep)
    svc_f1 = float(f1_score(y_test, svc_pred, average="macro", zero_division=0))
    comparisons.append({
        "model": "TF-IDF + LinearSVC Calibrated (Balanced + Tuned)",
        "best_params": svc_grid.best_params_,
        "cv_f1_macro": round(float(svc_grid.best_score_), 4),
        "test_accuracy": round(float(accuracy_score(y_test, svc_pred)), 4),
        "test_f1_macro": round(svc_f1, 4),
        "test_f1_weighted": round(float(f1_score(y_test, svc_pred, average="weighted", zero_division=0)), 4),
    })
    fitted_estimators["TF-IDF + LinearSVC Calibrated (Balanced + Tuned)"] = (calibrated_svc, svc_f1)

    # Candidate 3: Tuned ComplementNB
    cnb_grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", ComplementNB()),
        ]),
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__alpha": [0.1, 0.5, 1.0],
        },
        scoring="f1_macro",
        cv=cv,
        n_jobs=1,
    )
    cnb_grid.fit(X_aug_prep, y_aug)
    cnb_pred = cnb_grid.best_estimator_.predict(X_test_prep)
    cnb_f1 = float(f1_score(y_test, cnb_pred, average="macro", zero_division=0))
    comparisons.append({
        "model": "TF-IDF + ComplementNB (Balanced + Tuned)",
        "best_params": cnb_grid.best_params_,
        "cv_f1_macro": round(float(cnb_grid.best_score_), 4),
        "test_accuracy": round(float(accuracy_score(y_test, cnb_pred)), 4),
        "test_f1_macro": round(cnb_f1, 4),
        "test_f1_weighted": round(float(f1_score(y_test, cnb_pred, average="weighted", zero_division=0)), 4),
    })
    fitted_estimators["complement_nb"] = (cnb_grid.best_estimator_, cnb_f1)

    # Prefer LogisticRegression if tied/within 0.01 because it exposes native calibrated predict_proba() for confidence threshold
    best_name = max(fitted_estimators, key=lambda name: fitted_estimators[name][1])
    lr_model, lr_score = fitted_estimators["logistic_regression"]
    best_model, best_score = fitted_estimators[best_name]
    if lr_score >= best_score - 0.015:
        selected_name = "TF-IDF + LogisticRegression (Balanced + Tuned)"
        selected_model = lr_model
        selected_pred = lr_pred
    else:
        selected_name = best_name
        selected_model = best_model
        selected_pred = selected_model.predict(X_test_prep)

    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(selected_model, artifact_path)

    report = classification_report(y_test, selected_pred, output_dict=True, zero_division=0)

    return {
        "dataset": "intent_dataset.csv (5 intents)",
        "total_samples": len(df),
        "test_samples": len(y_test),
        "raw_class_distribution": raw_distribution,
        "train_distribution_before_balancing": train_before,
        "train_distribution_after_balancing": train_after,
        "baseline": baseline_metrics,
        "models_comparison": comparisons,
        "selected_model": selected_name,
        "classification_report": report,
    }


@dataclass(frozen=True)
class IntentPrediction:
    intent: str
    confidence: float
    probabilities: dict[str, float]


class IntentClassifierService:
    """Runtime wrapper around trained 5-class intent classifier artifact."""

    def __init__(self, artifact_path: Path) -> None:
        self.artifact_path = artifact_path
        self.pipeline: Pipeline = joblib.load(artifact_path)

    def predict(self, message: str) -> IntentPrediction:
        processed = preprocess_text(message)
        if not processed:
            return IntentPrediction(intent="out_of_scope", confidence=0.0, probabilities={})

        if hasattr(self.pipeline, "predict_proba"):
            probs = self.pipeline.predict_proba([processed])[0]
            classes = list(self.pipeline.classes_)
            prob_map = {str(cls): round(float(p), 4) for cls, p in zip(classes, probs)}
            best_idx = int(np.argmax(probs))
            return IntentPrediction(
                intent=str(classes[best_idx]),
                confidence=round(float(probs[best_idx]), 4),
                probabilities=prob_map,
            )

        pred = str(self.pipeline.predict([processed])[0])
        return IntentPrediction(intent=pred, confidence=1.0, probabilities={pred: 1.0})
