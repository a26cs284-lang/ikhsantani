"""Groq LLM client with structured JSON output and explicit quota/timeout handling."""

from __future__ import annotations

import json
import logging
import re
from typing import Any

import groq
from groq import Groq

from .config import Settings
from .prompt_builder import SYSTEM_PROMPT

logger = logging.getLogger(__name__)

_NON_CHAT_MODEL_MARKERS: tuple[str, ...] = (
    "whisper",
    "orpheus",
    "prompt-guard",
    "safeguard",
)
_PREFERRED_DISCOVERY_ORDER: tuple[str, ...] = (
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
)


def _is_chat_model(model_id: str) -> bool:
    lowered = model_id.lower()
    return not any(marker in lowered for marker in _NON_CHAT_MODEL_MARKERS)


def _extract_json_reply(content: str) -> dict[str, Any]:
    cleaned = content.strip()
    if "<think>" in cleaned:
        cleaned = re.sub(r"<think>.*?</think>", "", cleaned, flags=re.DOTALL).strip()
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict) or not str(parsed.get("answer", "")).strip():
        raise AiServiceError(
            code="AI_INVALID_OUTPUT",
            message="Model AI mengembalikan format respons yang tidak valid.",
            status_code=503,
        )
    return parsed


class AiServiceError(RuntimeError):
    """Base error mapped cleanly to HTTP error codes for Laravel gateway."""

    def __init__(self, code: str, message: str, status_code: int = 503) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


class GroqLlmClient:
    """Thin resilient wrapper over Groq Chat Completions API."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def is_configured(self) -> bool:
        return bool(self.settings.groq_api_key)

    def _discover_chat_models(self, client: Groq, excluded: set[str]) -> list[str]:
        try:
            response = client.models.list()
            available = [
                str(model.id)
                for model in getattr(response, "data", [])
                if getattr(model, "id", None)
                and str(model.id) not in excluded
                and _is_chat_model(str(model.id))
            ]
        except Exception:
            return []

        prioritized = [m for m in _PREFERRED_DISCOVERY_ORDER if m in available]
        remaining = [m for m in available if m not in prioritized]
        return (prioritized + remaining)[:2]

    def _invoke_model(self, client: Groq, model_name: str, user_prompt: str) -> dict[str, Any]:
        completion = client.chat.completions.create(
            model=model_name,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.2,
            max_tokens=1600,
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content or ""
        return _extract_json_reply(content)

    def generate_structured_reply(self, user_prompt: str) -> dict[str, Any]:
        if not self.settings.groq_api_key:
            raise AiServiceError(
                code="GROQ_NOT_CONFIGURED",
                message="GROQ_API_KEY belum dikonfigurasi pada service AI FastAPI.",
                status_code=503,
            )

        client = Groq(api_key=self.settings.groq_api_key, timeout=float(self.settings.groq_timeout))
        queue: list[str] = [self.settings.groq_model]
        if self.settings.groq_fallback_model and self.settings.groq_fallback_model != self.settings.groq_model:
            queue.append(self.settings.groq_fallback_model)

        attempted: set[str] = set()
        last_error: Exception | None = None
        all_not_found = True
        discovered_already = False

        while queue:
            model_name = queue.pop(0)
            if not model_name or model_name in attempted:
                continue
            attempted.add(model_name)

            try:
                return self._invoke_model(client, model_name, user_prompt)
            except groq.AuthenticationError as exc:
                raise AiServiceError(
                    code="GROQ_AUTH_ERROR",
                    message="API Key Groq tidak valid. Mohon periksa konfigurasi GROQ_API_KEY.",
                    status_code=503,
                ) from exc
            except groq.PermissionDeniedError as exc:
                logger.warning("Groq access denied on model %s: %s", model_name, exc)
                raise AiServiceError(
                    code="AI_UPSTREAM_ERROR",
                    message="Akses ke layanan Groq AI ditolak oleh policy atau konfigurasi akun.",
                    status_code=503,
                ) from exc
            except groq.NotFoundError as exc:
                logger.warning("Groq model '%s' not found: %s", model_name, exc)
                last_error = exc
            except (groq.RateLimitError, groq.BadRequestError, groq.InternalServerError, groq.APITimeoutError, json.JSONDecodeError) as exc:
                all_not_found = False
                logger.warning("Groq model '%s' failed (%s): %s", model_name, type(exc).__name__, exc)
                last_error = exc
            except groq.APIError as exc:
                all_not_found = False
                logger.warning("Groq model '%s' API error (%s): %s", model_name, type(exc).__name__, exc)
                last_error = exc

            if not queue and all_not_found and not discovered_already:
                discovered_already = True
                queue.extend(self._discover_chat_models(client, attempted))

        if isinstance(last_error, groq.RateLimitError):
            raise AiServiceError(
                code="AI_QUOTA_EXCEEDED",
                message="Kuota gratis atau batas request layanan Groq AI sedang penuh. Silakan coba sesaat lagi atau konsultasikan langsung dengan Pak Usman.",
                status_code=429,
            ) from last_error

        if isinstance(last_error, groq.APITimeoutError):
            raise AiServiceError(
                code="AI_TIMEOUT",
                message="Layanan AI Groq lambat atau melebihi batas waktu. Silakan coba lagi atau konsultasikan langsung ke Pak Usman.",
                status_code=504,
            ) from last_error

        if isinstance(last_error, json.JSONDecodeError):
            raise AiServiceError(
                code="AI_INVALID_JSON",
                message="Respons model AI tidak berbentuk JSON yang valid.",
                status_code=503,
            ) from last_error

        raise AiServiceError(
            code="AI_UPSTREAM_ERROR",
            message="Terjadi gangguan sementara pada layanan Groq AI.",
            status_code=503,
        ) from last_error
