"""Configuration loader for IkhsanTani FastAPI AI Service."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BASE_DIR.parent

load_dotenv(BASE_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    app_name: str
    host: str
    port: int
    ai_service_token: str
    groq_api_key: str
    groq_model: str
    groq_fallback_model: str
    groq_timeout: int
    tanipost_api_url: str
    tanipost_api_token: str
    intent_confidence_threshold: float
    rag_similarity_threshold: float
    data_dir: Path
    artifacts_dir: Path


def get_settings() -> Settings:
    return Settings(
        app_name=os.getenv("APP_NAME", "IkhsanTani AI Service"),
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", "8001")),
        ai_service_token=os.getenv("AI_SERVICE_TOKEN", "").strip(),
        groq_api_key=os.getenv("GROQ_API_KEY", "").strip(),
        groq_model=os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b").strip(),
        groq_fallback_model=os.getenv("GROQ_FALLBACK_MODEL", "openai/gpt-oss-20b").strip(),
        groq_timeout=max(5, int(os.getenv("GROQ_TIMEOUT", "25"))),
        tanipost_api_url=os.getenv("TANIPOST_API_URL", "").strip().rstrip("/"),
        tanipost_api_token=os.getenv("TANIPOST_API_TOKEN", "").strip(),
        intent_confidence_threshold=float(os.getenv("INTENT_CONFIDENCE_THRESHOLD", "0.42")),
        rag_similarity_threshold=float(os.getenv("RAG_SIMILARITY_THRESHOLD", "0.22")),
        data_dir=BASE_DIR / "data",
        artifacts_dir=BASE_DIR / "artifacts",
    )
