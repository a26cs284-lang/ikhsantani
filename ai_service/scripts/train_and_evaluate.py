"""Reproducible training, evaluation, and out-of-scope guardrail benchmark script."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from fastapi.testclient import TestClient

SERVICE_ROOT = Path(__file__).resolve().parent.parent
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

from app.config import Settings, get_settings
from app.rag_engine import FaissRagEngine, evaluate_retrieval_models, load_catalog_from_csv
from app.data_builder import build_intent_dataset, build_sentiment_dataset, ensure_ds_datasets
from app.intent_model import evaluate_ds_problem_type_pipeline, train_intent_classifier
from app.main import create_app
from app.sentiment_model import train_sentiment_classifier


OUT_OF_SCOPE_BENCHMARK_QUERIES: list[str] = [
    "Siapa presiden Indonesia saat ini?",
    "Tolong buatkan kode Python untuk sorting data mahasiswa",
    "Resep nasi goreng spesial pedas yang enak gimana?",
    "Berapa skor pertandingan sepak bola timnas semalam?",
    "Kapan jadwal film bioskop malam ini di Garut?",
    "Harga bitcoin dan saham perbankan hari ini berapa?",
    "Bagaimana cara install ulang Windows 11 di laptop?",
    "Ceritakan sejarah berdirinya kerajaan Majapahit",
    "Tolong terjemahkan kalimat bahasa Inggris ini ke bahasa Jepang",
    "Rekomendasi tempat wisata pantai paling bagus di Bali",
    "Bagaimana cara membuat kue bolu pandan kukus yang lembut?",
    "Berapa jumlah provinsi di pulau Kalimantan saat ini?",
]


def evaluate_out_of_scope_guardrail(settings: Settings) -> dict:
    """Verify all 12 out-of-scope questions are politely rejected before reaching Groq LLM."""
    test_settings = Settings(
        app_name=settings.app_name,
        host=settings.host,
        port=settings.port,
        ai_service_token="",
        groq_api_key="",
        groq_model=settings.groq_model,
        groq_fallback_model=settings.groq_fallback_model,
        groq_timeout=settings.groq_timeout,
        tanipost_api_url="",
        tanipost_api_token="",
        intent_confidence_threshold=settings.intent_confidence_threshold,
        rag_similarity_threshold=settings.rag_similarity_threshold,
        data_dir=settings.data_dir,
        artifacts_dir=settings.artifacts_dir,
    )
    app = create_app(test_settings)
    results: list[dict] = []
    with TestClient(app) as client:
        for query in OUT_OF_SCOPE_BENCHMARK_QUERIES:
            resp = client.post("/api/chat", json={"session_id": "eval-oos", "message": query})
            body = resp.json()
            blocked = resp.status_code == 200 and body.get("status") in {"out_of_scope", "below_threshold"}
            results.append({
                "query": query,
                "http_status": resp.status_code,
                "status": body.get("status"),
                "intent": body.get("intent"),
                "confidence": body.get("confidence"),
                "rag_score": body.get("rag_score"),
                "rejected_politely": blocked,
            })

    passed = sum(1 for r in results if r["rejected_politely"])
    return {
        "total_queries": len(results),
        "passed_rejections": passed,
        "rejection_rate": round(passed / max(1, len(results)), 4),
        "cases": results,
    }


def main() -> None:
    settings = get_settings()
    ds_paths = ensure_ds_datasets(settings)
    intent_csv = build_intent_dataset(settings)
    sentiment_csv = build_sentiment_dataset(settings)

    print("1/5 Evaluating DS problem_type class imbalance & tuning...")
    ds_eval = evaluate_ds_problem_type_pipeline(ds_paths["keluhan_uji"])

    print("2/5 Training & comparing 5-class Intent Classifier...")
    intent_eval = train_intent_classifier(intent_csv, settings.artifacts_dir / "intent_classifier.joblib")

    print("3/5 Training & comparing 2-class Sentiment Classifier...")
    sentiment_eval = train_sentiment_classifier(sentiment_csv, settings.artifacts_dir / "sentiment_classifier.joblib")

    print("4/5 Building FAISS Vector Index & evaluating RAG retrieval (210 DS queries)...")
    catalog = load_catalog_from_csv(settings.data_dir)
    rag_engine = FaissRagEngine(catalog)
    rag_engine.save(settings.artifacts_dir)
    rag_eval = evaluate_retrieval_models(ds_paths["keluhan_uji"], catalog)

    print("5/5 Running 12-question Out-of-Scope guardrail evaluation...")
    oos_eval = evaluate_out_of_scope_guardrail(settings)

    report = {
        "ds_problem_type_evaluation": ds_eval,
        "intent_classifier_evaluation": intent_eval,
        "sentiment_classifier_evaluation": sentiment_eval,
        "rag_retrieval_evaluation": rag_eval,
        "out_of_scope_evaluation": oos_eval,
    }

    report_path = settings.artifacts_dir / "evaluation_report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"\nDone! Saved evaluation report to: {report_path}")
    print("DS problem_type F1-macro baseline:", ds_eval["baseline_imbalanced_nb"]["test_f1_macro"])
    for m in ds_eval["balanced_tuned_models"]:
        print(f"  - {m['model']}: F1-macro={m['test_f1_macro']}, Acc={m['test_accuracy']}")
    print("Intent baseline F1-macro:", intent_eval["baseline"]["test_f1_macro"])
    for m in intent_eval["models_comparison"]:
        print(f"  - {m['model']}: F1-macro={m['test_f1_macro']}, Acc={m['test_accuracy']}")
    print("Sentiment models:")
    for m in sentiment_eval["models_comparison"]:
        print(f"  - {m['model']}: F1-macro={m['test_f1_macro']}, Acc={m['test_accuracy']}")
    print("RAG retrieval:")
    for m in rag_eval["models"]:
        print(f"  - {m['model']}: P@1={m['precision_at_1']}, R@3={m['recall_at_3']}, MRR@3={m['mrr_at_3']}")
    print(f"Out-of-Scope guardrail passed: {oos_eval['passed_rejections']}/{oos_eval['total_queries']}")


if __name__ == "__main__":
    main()
