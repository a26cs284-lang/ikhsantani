"""FastAPI REST API server for IkhsanTani Gen AI Chatbot, RAG, Intent Routing, and Sentiment."""

from __future__ import annotations

import hmac
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .config import Settings, get_settings
from .rag_engine import FaissRagEngine, load_catalog_with_laravel_sync
from .groq_client import AiServiceError, GroqLlmClient
from .intent_model import IntentClassifierService
from .prompt_builder import (
    build_rag_user_prompt,
    contains_dosage_request,
    has_domain_anchor,
    is_greeting_only,
    matches_explicit_out_of_scope,
    sanitize_follow_ups,
)
from .schemas import (
    AnalysisMetadata,
    ChatRequest,
    ChatResponse,
    ErrorResponse,
    HealthResponse,
    RecommendedProductItem,
    SentimentRequest,
    SentimentResponse,
    SentimentSummaryResponse,
    SourceReference,
)
from .sentiment_model import SentimentClassifierService


class ServiceContainer:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.intent_service: IntentClassifierService | None = None
        self.sentiment_service: SentimentClassifierService | None = None
        self.rag_engine: FaissRagEngine | None = None
        self.groq_client = GroqLlmClient(settings)

    def load_artifacts(self) -> None:
        intent_path = self.settings.artifacts_dir / "intent_classifier.joblib"
        sentiment_path = self.settings.artifacts_dir / "sentiment_classifier.joblib"
        sentiment_csv = self.settings.data_dir / "ulasan_pelanggan.csv"
        rag_meta_path = self.settings.artifacts_dir / "rag_metadata.joblib"
        rag_faiss_path = self.settings.artifacts_dir / "rag_index.faiss"

        if not intent_path.exists():
            from .data_builder import build_intent_dataset
            from .intent_model import train_intent_classifier

            intent_csv = self.settings.data_dir / "intent_dataset.csv"
            if not intent_csv.exists():
                intent_csv = build_intent_dataset(self.settings)
            train_intent_classifier(intent_csv, intent_path)

        if not sentiment_path.exists():
            from .data_builder import build_sentiment_dataset
            from .sentiment_model import train_sentiment_classifier

            if not sentiment_csv.exists():
                sentiment_csv = build_sentiment_dataset(self.settings)
            train_sentiment_classifier(sentiment_csv, sentiment_path)

        if intent_path.exists():
            self.intent_service = IntentClassifierService(intent_path)
        if sentiment_path.exists() and sentiment_csv.exists():
            self.sentiment_service = SentimentClassifierService(sentiment_path, sentiment_csv)
        if rag_meta_path.exists() and rag_faiss_path.exists():
            self.rag_engine = FaissRagEngine.load(self.settings.artifacts_dir)
        else:
            catalog = load_catalog_with_laravel_sync(self.settings)
            self.rag_engine = FaissRagEngine(catalog)
            self.rag_engine.save(self.settings.artifacts_dir)

    def refresh_catalog(self) -> dict[str, Any]:
        catalog = load_catalog_with_laravel_sync(self.settings)
        self.rag_engine = FaissRagEngine(catalog)
        self.rag_engine.save(self.settings.artifacts_dir)
        return {
            "source": catalog.source,
            "products": len(catalog.products),
            "advisories": len(catalog.advisories),
        }


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    settings = custom_settings or get_settings()
    container = ServiceContainer(settings)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        container.load_artifacts()
        yield

    app = FastAPI(
        title="IkhsanTani AI Service (FastAPI + FAISS RAG + Groq)",
        description=(
            "Layanan AI Generatif IkhsanTani Cikajang: Klasifikasi Intent (5 kelas), "
            "FAISS Vector RAG atas katalog produk & penyakit tanaman, Prompt Terstruktur & Guardrail "
            "via Groq LLM, serta Analisis Sentimen Pelanggan."
        ),
        version="1.0.0",
        lifespan=lifespan,
    )
    app.state.container = container

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
        first_err = exc.errors()[0] if exc.errors() else {}
        msg = str(first_err.get("msg", "Input permintaan tidak valid."))
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=ErrorResponse(code="VALIDATION_ERROR", message=msg).model_dump(),
        )

    @app.exception_handler(AiServiceError)
    async def ai_error_handler(_request: Request, exc: AiServiceError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=ErrorResponse(code=exc.code, message=exc.message).model_dump(),
        )

    def verify_bearer_token(
        authorization: str | None = Header(default=None),
        x_ai_token: str | None = Header(default=None, alias="X-AI-Token"),
    ) -> None:
        expected = settings.ai_service_token
        if not expected:
            return

        provided = ""
        if authorization and authorization.lower().startswith("bearer "):
            provided = authorization[7:].strip()
        elif x_ai_token:
            provided = x_ai_token.strip()

        if not provided or not hmac.compare_digest(expected, provided):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unauthorized.",
            )

    @app.get("/health", response_model=HealthResponse, tags=["Monitoring"])
    def health() -> HealthResponse:
        rag = container.rag_engine
        return HealthResponse(
            status="ok",
            service=settings.app_name,
            models_loaded=container.intent_service is not None and rag is not None,
            catalog_source=rag.catalog.source if rag else "unloaded",
            catalog_products_count=len(rag.catalog.products) if rag else 0,
            catalog_advisories_count=len(rag.catalog.advisories) if rag else 0,
            groq_configured=container.groq_client.is_configured(),
        )

    @app.post(
        "/api/chat",
        response_model=ChatResponse,
        responses={
            401: {"model": ErrorResponse},
            422: {"model": ErrorResponse},
            429: {"model": ErrorResponse},
            503: {"model": ErrorResponse},
        },
        tags=["Chatbot AI"],
        dependencies=[Depends(verify_bearer_token)],
    )
    def chat(payload: ChatRequest) -> ChatResponse:
        if container.intent_service is None or container.rag_engine is None:
            raise AiServiceError(
                code="MODELS_NOT_READY",
                message="Artefak model AI belum dimuat. Jalankan script training terlebih dahulu.",
                status_code=503,
            )

        query_text = f"{payload.crop} {payload.message}".strip() if payload.crop else payload.message

        # 1. Greeting shortcut
        if is_greeting_only(payload.message):
            return ChatResponse(
                status="needs_input",
                intent="sapaan",
                confidence=1.0,
                rag_score=0.0,
                session_id=payload.session_id,
                answer=(
                    "Sampurasun! Saya asisten Solusi Hama IkhsanTani Cikajang.\n\n"
                    "Silakan ceritakan jenis tanaman dan gejala yang terlihat di lahan "
                    "(misalnya bercak daun, layu, kutu kebul, ulat, atau tanya stok/harga produk)."
                ),
                follow_up_questions=[
                    "Daun tomat menguning dan bercak coklat",
                    "Cabai ada serangan ulat grayak",
                    "Cek stok dan harga Antracol 70 WP",
                ],
                needs_human_consultation=False,
            )

        # 2. Intent classification + FAISS retrieval
        prediction = container.intent_service.predict(query_text)
        advisory_hits = container.rag_engine.search(query_text, top_k=3, doc_type_filter="advisory")
        product_hits = container.rag_engine.search(query_text, top_k=4, doc_type_filter="product")
        top_rag_score = max(
            advisory_hits[0]["score"] if advisory_hits else 0.0,
            product_hits[0]["score"] if product_hits else 0.0,
        )

        # 3. Out-of-scope guardrail (explicit pattern OR ML out_of_scope/low-RAG without agricultural anchor)
        explicit_oos = matches_explicit_out_of_scope(payload.message)
        domain_present = has_domain_anchor(query_text)
        if explicit_oos or (
            not domain_present
            and (
                prediction.intent == "out_of_scope"
                or top_rag_score < max(0.45, settings.rag_similarity_threshold)
            )
        ):
            return ChatResponse(
                status="out_of_scope",
                intent="out_of_scope",
                confidence=prediction.confidence if prediction.intent == "out_of_scope" else 0.95,
                rag_score=round(top_rag_score, 4),
                session_id=payload.session_id,
                answer=(
                    "Mohon maaf, saya adalah asisten khusus **Toko Obat Tanaman & Pupuk IkhsanTani**.\n\n"
                    "Saya hanya dapat membantu konsultasi kendala hama/penyakit tanaman, rekomendasi produk "
                    "kemasan pertanian, pengecekan stok/harga toko, atau menyampaikan keluhan layanan toko."
                ),
                follow_up_questions=[
                    "Tomat daun bercak coklat obatnya apa?",
                    "Cek stok Antracol 70 WP",
                ],
                needs_human_consultation=False,
            )

        # 4. Intent routing: keluhan -> direct escalation to store owner (Pak Usman)
        if prediction.intent == "keluhan" and prediction.confidence >= settings.intent_confidence_threshold:
            return ChatResponse(
                status="matched",
                intent="keluhan",
                confidence=prediction.confidence,
                rag_score=round(top_rag_score, 4),
                session_id=payload.session_id,
                answer=(
                    "Mohon maaf atas ketidaknyamanannya. Keluhan terkait kemasan, transaksi, nota bon, atau "
                    "kondisi barang akan ditangani langsung oleh pemilik toko (**Bapak Usman Nasution**).\n\n"
                    "Silakan klik tombol WhatsApp Pak Usman di bawah ini sambil menyertakan nomor nota atau foto kondisi barang."
                ),
                follow_up_questions=[],
                needs_human_consultation=True,
            )

        # 5. Low confidence / below RAG threshold check
        if not domain_present and top_rag_score < settings.rag_similarity_threshold:
            return ChatResponse(
                status="below_threshold",
                intent=prediction.intent,
                confidence=prediction.confidence,
                rag_score=round(top_rag_score, 4),
                session_id=payload.session_id,
                answer=(
                    "Maaf, informasi yang diberikan belum cukup spesifik untuk dicocokkan dengan data hama atau katalog produk kami.\n\n"
                    "Coba sebutkan **nama tanaman** beserta **gejala utamanya** (misalnya bercak, layu, ulat, atau gulma), "
                    "atau konsultasikan langsung dengan Pak Usman."
                ),
                follow_up_questions=[
                    "Kentang daun busuk basah setelah hujan",
                    "Cabai daun keriting kena thrips atau kutu",
                ],
                needs_human_consultation=True,
            )

        # 6. Prepare candidate products & advisories for RAG + Groq LLM
        asks_dosage = contains_dosage_request(payload.message)
        relevant_advisories = [hit for hit in advisory_hits if hit["score"] >= settings.rag_similarity_threshold]
        candidate_products = container.rag_engine.recommend_products(
            query_text,
            matched_advisories=relevant_advisories,
            max_items=3,
        )

        # 7. Call Groq LLM with structured prompt + retrieved context
        history_dicts = [{"role": item.role, "content": item.content} for item in payload.history]
        user_prompt = build_rag_user_prompt(
            message=payload.message,
            crop=payload.crop,
            intent=prediction.intent,
            history=history_dicts,
            advisory_hits=relevant_advisories[:2],
            candidate_products=candidate_products,
            asks_dosage=asks_dosage,
        )
        llm_output = container.groq_client.generate_structured_reply(user_prompt)

        # 8. Sanitize & ground LLM product recommendations strictly against candidate catalog
        allowed_by_id = {int(p["product_id"]): p for p in candidate_products}
        allowed_by_sku = {str(p["sku"]).lower(): p for p in candidate_products}

        raw_recs = llm_output.get("recommended_products")
        final_products: list[RecommendedProductItem] = []
        seen_pids: set[int] = set()
        for raw_rec in raw_recs or []:
            if not isinstance(raw_rec, dict):
                continue
            matched = None
            raw_pid = raw_rec.get("product_id")
            if isinstance(raw_pid, int) and raw_pid in allowed_by_id:
                matched = allowed_by_id[raw_pid]
            elif isinstance(raw_rec.get("sku"), str):
                matched = allowed_by_sku.get(raw_rec["sku"].strip().lower())

            if matched and int(matched["product_id"]) not in seen_pids:
                seen_pids.add(int(matched["product_id"]))
                final_products.append(
                    RecommendedProductItem(
                        product_id=int(matched["product_id"]),
                        sku=str(matched["sku"]),
                        name=str(matched["name"]),
                        selling_price=int(matched["selling_price"]),
                        stock=int(matched["stock"]),
                        reason=str(raw_rec.get("reason") or matched["reason"]).strip(),
                    )
                )

        if raw_recs is None and candidate_products and not asks_dosage:
            for item in candidate_products:
                final_products.append(
                    RecommendedProductItem(
                        product_id=int(item["product_id"]),
                        sku=str(item["sku"]),
                        name=str(item["name"]),
                        selling_price=int(item["selling_price"]),
                        stock=int(item["stock"]),
                        reason=str(item["reason"]),
                    )
                )

        top_adv = relevant_advisories[0]["payload"] if relevant_advisories else {}
        llm_detected_problem = llm_output.get("detected_problem")
        detected_crop_norm = str(llm_output.get("detected_crop") or payload.crop or "").strip().lower()
        has_advisory_grounding = bool(final_products) or bool(llm_detected_problem)
        recommended_pid_set = {p.product_id for p in final_products}

        sources: list[SourceReference] = []
        seen_titles: set[str] = set()
        if has_advisory_grounding:
            for adv_hit in relevant_advisories[:2]:
                adv = adv_hit["payload"]
                adv_crop_norm = str(adv.get("crop_name") or "").strip().lower()
                adv_pids = {int(pid) for pid in (adv.get("recommended_product_ids") or [])}
                crop_matches = bool(detected_crop_norm and (detected_crop_norm in adv_crop_norm or adv_crop_norm in detected_crop_norm))
                product_matches = bool(recommended_pid_set & adv_pids)
                if detected_crop_norm and not crop_matches and not product_matches:
                    continue

                names = adv.get("source_name") or []
                urls = adv.get("source_url") or []
                for idx in range(max(len(names), len(urls))):
                    url = urls[idx] if idx < len(urls) else None
                    title = (
                        names[idx]
                        if idx < len(names) and str(names[idx]).strip()
                        else (f"Referensi {idx + 1}" if url else "")
                    )
                    if title and title not in seen_titles:
                        seen_titles.add(title)
                        sources.append(SourceReference(title=title, url=url))

        analysis = AnalysisMetadata(
            detected_crop=llm_output.get("detected_crop") or payload.crop or (top_adv.get("crop_name") if has_advisory_grounding else None),
            detected_problem=llm_detected_problem or (top_adv.get("problem_name") if has_advisory_grounding else None),
            problem_type=llm_output.get("problem_type") or (top_adv.get("problem_type") if has_advisory_grounding else None),
        )

        follow_ups = sanitize_follow_ups(
            llm_output.get("follow_up_questions") or [],
            crop=analysis.detected_crop,
            has_products=bool(final_products),
        )

        has_in_stock = any((p.stock or 0) > 0 for p in final_products)
        needs_human = bool(llm_output.get("needs_human_consultation", False)) or asks_dosage or (
            bool(final_products) and not has_in_stock
        )

        answer_text = str(llm_output["answer"]).strip()
        if asks_dosage and "label kemasan" not in answer_text.lower():
            answer_text += "\n\nCatatan: Untuk aturan pakai & takaran, silakan ikuti petunjuk pada label kemasan resmi atau konsultasikan langsung dengan Pak Usman."

        return ChatResponse(
            status="matched" if (relevant_advisories or final_products) else "not_matched",
            intent=prediction.intent,
            confidence=prediction.confidence,
            rag_score=round(top_rag_score, 4),
            session_id=payload.session_id,
            answer=answer_text,
            analysis=analysis,
            recommended_products=final_products,
            sources=sources[:3],
            follow_up_questions=follow_ups,
            needs_human_consultation=needs_human,
        )

    @app.post(
        "/api/sentiment",
        response_model=SentimentResponse,
        tags=["Analisis Sentimen (Model Tambahan)"],
        dependencies=[Depends(verify_bearer_token)],
    )
    def predict_sentiment(payload: SentimentRequest) -> SentimentResponse:
        if container.sentiment_service is None:
            raise AiServiceError(
                code="MODEL_NOT_READY",
                message="Model sentimen belum dimuat.",
                status_code=503,
            )
        result = container.sentiment_service.predict(payload.text)
        return SentimentResponse(
            sentiment=result.sentiment,  # type: ignore[arg-type]
            confidence=result.confidence,
            probabilities=result.probabilities,
        )

    @app.get(
        "/api/sentiment/summary",
        response_model=SentimentSummaryResponse,
        tags=["Analisis Sentimen (Model Tambahan)"],
        dependencies=[Depends(verify_bearer_token)],
    )
    def sentiment_summary() -> SentimentSummaryResponse:
        if container.sentiment_service is None:
            raise AiServiceError(
                code="MODEL_NOT_READY",
                message="Model sentimen belum dimuat.",
                status_code=503,
            )
        return SentimentSummaryResponse(**container.sentiment_service.summarize_reviews())

    @app.post(
        "/api/catalog/refresh",
        tags=["Katalog & RAG"],
        dependencies=[Depends(verify_bearer_token)],
    )
    def refresh_catalog() -> dict[str, Any]:
        info = container.refresh_catalog()
        return {"status": "ok", **info}

    return app


app = create_app()
