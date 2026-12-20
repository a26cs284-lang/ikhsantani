"""Automated test suite for IkhsanTani FastAPI AI Service."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import groq
import httpx
from fastapi.testclient import TestClient

SERVICE_ROOT = Path(__file__).resolve().parent.parent
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

from app.config import Settings, get_settings
from app.main import create_app


def make_test_settings(**overrides) -> Settings:
    base = get_settings()
    params = {
        "app_name": base.app_name,
        "host": base.host,
        "port": base.port,
        "ai_service_token": "test-secret-token",
        "groq_api_key": "gsk-test-fake-key",
        "groq_model": "qwen/qwen3.8-27b",
        "groq_fallback_model": "openai/gpt-oss-20b",
        "groq_timeout": 15,
        "tanipost_api_url": "",
        "tanipost_api_token": "",
        "intent_confidence_threshold": 0.42,
        "rag_similarity_threshold": 0.22,
        "data_dir": base.data_dir,
        "artifacts_dir": base.artifacts_dir,
    }
    params.update(overrides)
    return Settings(**params)


def test_health_and_bearer_auth():
    app = create_app(make_test_settings())
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        body = health.json()
        assert body["status"] == "ok"
        assert body["models_loaded"] is True
        assert body["catalog_products_count"] > 0

        unauth = client.post("/api/chat", json={"message": "Tomat bercak daun"})
        assert unauth.status_code == 401

        wrong = client.post(
            "/api/chat",
            headers={"Authorization": "Bearer wrong-token"},
            json={"message": "Tomat bercak daun"},
        )
        assert wrong.status_code == 401


def test_validation_error_returns_422_structured_json():
    app = create_app(make_test_settings())
    with TestClient(app) as client:
        resp = client.post(
            "/api/chat",
            headers={"Authorization": "Bearer test-secret-token"},
            json={"message": "   "},
        )
        assert resp.status_code == 422
        assert resp.json()["status"] == "error"
        assert resp.json()["code"] == "VALIDATION_ERROR"


def test_out_of_scope_guardrail_blocks_off_topic_queries():
    app = create_app(make_test_settings())
    with TestClient(app) as client:
        resp = client.post(
            "/api/chat",
            headers={"Authorization": "Bearer test-secret-token"},
            json={"message": "Siapa presiden Indonesia sekarang dan berapa harga bitcoin?"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "out_of_scope"
        assert data["intent"] == "out_of_scope"
        assert data["recommended_products"] == []


def test_keluhan_intent_routes_to_pak_usman():
    app = create_app(make_test_settings())
    with TestClient(app) as client:
        resp = client.post(
            "/api/chat",
            headers={"Authorization": "Bearer test-secret-token"},
            json={"message": "Botol pestisida yang saya beli kemarin bocor dan salah kirim ukuran"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["intent"] == "keluhan"
        assert data["needs_human_consultation"] is True
        assert "Usman" in data["answer"]


def test_rag_and_groq_structured_response_for_pest_consultation():
    app = create_app(make_test_settings())
    mock_groq_reply = {
        "answer": "Indikasi mengarah ke Busuk Daun (Penyakit Jamur) pada kentang. Gunakan produk kemasan sesuai label.",
        "detected_crop": "Kentang",
        "detected_problem": "Busuk daun (hawar daun)",
        "problem_type": "Penyakit Jamur",
        "recommended_products": [
            {"product_id": 20, "sku": "FNG-DAC-500G", "reason": "Fungisida kontak klorotalonil untuk busuk daun."},
            {"product_id": 999999, "sku": "FAKE-SKU", "reason": "Hallucinated product must be filtered out."},
        ],
        "follow_up_questions": ["Apakah sudah menyebar ke batang?"],
        "needs_human_consultation": False,
    }

    with TestClient(app) as client:
        with patch.object(
            app.state.container.groq_client,
            "generate_structured_reply",
            return_value=mock_groq_reply,
        ):
            resp = client.post(
                "/api/chat",
                headers={"Authorization": "Bearer test-secret-token"},
                json={
                    "session_id": "test-rag-1",
                    "crop": "Kentang",
                    "message": "Daun kentang bercak basah cokelat setelah hujan",
                },
            )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "matched"
        assert data["analysis"]["detected_crop"] == "Kentang"
        product_ids = [item["product_id"] for item in data["recommended_products"]]
        assert 20 in product_ids
        assert 999999 not in product_ids


def test_groq_quota_rate_limit_returns_429_gracefully():
    app = create_app(make_test_settings())
    fake_req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
    fake_resp = httpx.Response(429, request=fake_req)
    rate_err = groq.RateLimitError("Rate limit exceeded", response=fake_resp, body=None)

    with TestClient(app) as client:
        with patch("app.groq_client.Groq") as mock_groq_cls:
            mock_groq_cls.return_value.chat.completions.create.side_effect = rate_err
            resp = client.post(
                "/api/chat",
                headers={"Authorization": "Bearer test-secret-token"},
                json={"message": "Daun tomat bercak coklat dan kuning"},
            )
        assert resp.status_code == 429
        body = resp.json()
        assert body["status"] == "error"
        assert body["code"] == "AI_QUOTA_EXCEEDED"


def test_sentiment_endpoints_return_2class_predictions_and_summary():
    app = create_app(make_test_settings())
    with TestClient(app) as client:
        pos = client.post(
            "/api/sentiment",
            headers={"Authorization": "Bearer test-secret-token"},
            json={"text": "Pelayanan ramah dan obat hawar daun manjur sekali"},
        )
        assert pos.status_code == 200
        assert pos.json()["sentiment"] in {"positif", "negatif"}

        summary = client.get(
            "/api/sentiment/summary",
            headers={"Authorization": "Bearer test-secret-token"},
        )
        assert summary.status_code == 200
        assert summary.json()["total_reviews"] == 120


def test_groq_not_found_model_falls_back_gracefully():
    app = create_app(make_test_settings())
    fake_req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
    fake_resp = httpx.Response(404, request=fake_req)
    not_found_err = groq.NotFoundError("Model not found", response=fake_resp, body=None)
    fallback_payload = {
        "answer": "Indikasi mengarah ke bercak daun pada tomat.",
        "detected_crop": "Tomat",
        "detected_problem": "Bercak daun",
        "problem_type": "Penyakit Jamur",
        "recommended_products": [],
        "follow_up_questions": [],
        "needs_human_consultation": True,
    }
    fallback_completion = SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(fallback_payload)))]
    )

    with TestClient(app) as client:
        with patch("app.groq_client.Groq") as mock_groq_cls:
            mock_groq_cls.return_value.chat.completions.create.side_effect = [
                not_found_err,
                fallback_completion,
            ]
            resp = client.post(
                "/api/chat",
                headers={"Authorization": "Bearer test-secret-token"},
                json={"message": "Daun tomat bercak coklat dan kuning"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "matched"
        assert "bercak daun" in data["answer"].lower()
        assert mock_groq_cls.return_value.chat.completions.create.call_count == 2


def test_unmatched_crop_keeps_empty_recommendations_when_llm_declines():
    app = create_app(make_test_settings())
    mock_groq_reply = {
        "answer": "Belum ada data penyakit khusus Lidah Buaya di katalog kami. Sebutkan gejalanya atau hubungi Pak Usman.",
        "detected_crop": "Lidah Buaya",
        "detected_problem": None,
        "problem_type": None,
        "recommended_products": [],
        "follow_up_questions": ["Apakah daun busuk atau bercak?"],
        "needs_human_consultation": True,
    }

    with TestClient(app) as client:
        with patch.object(
            app.state.container.groq_client,
            "generate_structured_reply",
            return_value=mock_groq_reply,
        ):
            resp = client.post(
                "/api/chat",
                headers={"Authorization": "Bearer test-secret-token"},
                json={"message": "obat untuk penyakit tumbuhan lidah buaya ?"},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert data["recommended_products"] == []
        assert data["sources"] == []
        assert data["analysis"]["detected_crop"] == "Lidah Buaya"
        assert data["analysis"]["detected_problem"] is None
        assert data["needs_human_consultation"] is True
        assert len(data["follow_up_questions"]) >= 2
        assert all(not q.lower().startswith("apakah daun") for q in data["follow_up_questions"])

    from app.prompt_builder import sanitize_follow_ups

    filtered = sanitize_follow_ups(
        [
            "Apakah ada hama serangga (ulat/kutu) yang terlihat di daun?",
            "Apakah daunnya menguning atau langsung layu/mati?",
            "Apakah stok Antracol masih ada?",
        ],
        crop="Jagung",
        has_products=False,
    )
    assert filtered == ["Apakah stok Antracol masih ada?"]
