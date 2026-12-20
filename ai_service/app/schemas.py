"""Pydantic request/response schemas with OpenAPI/Swagger metadata for IkhsanTani AI Service."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field, field_validator


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"] = Field(..., description="Peran pengirim pesan sebelumnya.")
    content: str = Field(..., min_length=1, max_length=2000, description="Isi pesan percakapan sebelumnya.")


class ChatRequest(BaseModel):
    session_id: str | None = Field(
        default=None,
        max_length=100,
        description="ID sesi obrolan dari Laravel/frontend.",
        examples=["sess-ikhsantani-001"],
    )
    message: str = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="Pertanyaan atau keluhan tanaman petani.",
        examples=["Daun kentang saya bercak basah cokelat setelah hujan, obatnya apa?"],
    )
    crop: str | None = Field(
        default=None,
        max_length=100,
        description="Nama komoditas tanaman (opsional).",
        examples=["Kentang"],
    )
    history: list[ChatHistoryItem] = Field(
        default_factory=list,
        max_length=20,
        description="Riwayat obrolan sebelumnya (opsional).",
    )

    @field_validator("message")
    @classmethod
    def validate_non_empty_message(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Pesan tidak boleh kosong atau hanya berisi spasi.")
        return trimmed


class AnalysisMetadata(BaseModel):
    detected_crop: str | None = Field(default=None, description="Komoditas tanaman yang terdeteksi.")
    detected_problem: str | None = Field(default=None, description="Nama hama/penyakit yang teridentifikasi.")
    problem_type: str | None = Field(default=None, description="Kategori masalah (Penyakit Jamur, Hama, dll).")


class RecommendedProductItem(BaseModel):
    product_id: int = Field(..., description="ID produk di tabel products Laravel.")
    sku: str = Field(..., description="Kode SKU produk.")
    name: str | None = Field(default=None, description="Nama produk.")
    selling_price: int | None = Field(default=None, description="Harga jual (Rupiah).")
    stock: int | None = Field(default=None, description="Stok saat indeks terakhir dimuat.")
    reason: str = Field(..., description="Alasan singkat rekomendasi produk.")


class SourceReference(BaseModel):
    title: str = Field(..., description="Judul/institusi sumber rujukan.")
    url: str | None = Field(default=None, description="Tautan sumber referensi resmi jika ada.")


class ChatResponse(BaseModel):
    status: Literal["matched", "not_matched", "needs_input", "below_threshold", "out_of_scope"] = Field(
        ...,
        description="Status hasil pemrosesan chatbot.",
    )
    intent: str = Field(..., description="Hasil klasifikasi intent dari model ML.")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Skor kepercayaan klasifikasi intent.")
    rag_score: float = Field(default=0.0, ge=0.0, description="Skor kemiripan tertinggi dari FAISS RAG.")
    session_id: str | None = Field(default=None, description="ID sesi obrolan.")
    answer: str = Field(..., description="Jawaban ringkas terstruktur untuk ditampilkan di Modal Chatbot.")
    analysis: AnalysisMetadata = Field(default_factory=AnalysisMetadata)
    recommended_products: list[RecommendedProductItem] = Field(default_factory=list)
    sources: list[SourceReference] = Field(default_factory=list)
    follow_up_questions: list[str] = Field(default_factory=list)
    needs_human_consultation: bool = Field(
        default=False,
        description="True jika perlu diarahkan ke Pak Usman (keluhan, dosis, atau skor rendah).",
    )


class ErrorResponse(BaseModel):
    status: Literal["error"] = "error"
    code: str = Field(..., description="Kode error terstandar (VALIDATION_ERROR, AI_QUOTA_EXCEEDED, dll).")
    message: str = Field(..., description="Pesan error yang jelas untuk pengguna/gateway.")


class HealthResponse(BaseModel):
    status: str = Field(..., examples=["ok"])
    service: str
    models_loaded: bool
    catalog_source: str
    catalog_products_count: int
    catalog_advisories_count: int
    groq_configured: bool


class SentimentRequest(BaseModel):
    text: str = Field(
        ...,
        min_length=3,
        max_length=1000,
        description="Teks ulasan/komentar pelanggan untuk diklasifikasikan sentimennya.",
        examples=["Pelayanan ramah dan obat hawar daun sangat ampuh."],
    )


class SentimentResponse(BaseModel):
    sentiment: Literal["positif", "negatif"]
    confidence: float
    probabilities: dict[str, float]


class SentimentSummaryResponse(BaseModel):
    total_reviews: int
    positif_count: int
    negatif_count: int
    positif_percentage: float
    samples: list[dict]
