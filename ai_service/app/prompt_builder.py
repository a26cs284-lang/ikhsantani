"""Structured prompt templates, few-shot examples, and out-of-scope guardrails for IkhsanTani."""

from __future__ import annotations

import json
import re
from typing import Any


DOSAGE_KEYWORDS: tuple[str, ...] = (
    "dosis", "takaran", "racik", "racikan", "campur", "campuran",
    "sendok", "tutup botol", "tangki", "ml", "liter", "gram per",
)

GREETING_WORDS: frozenset[str] = frozenset({
    "halo", "hai", "hello", "hi", "pagi", "siang", "sore", "malam",
    "sampurasun", "assalamualaikum", "tes", "test", "permisi",
})

DOMAIN_ANCHOR_KEYWORDS: tuple[str, ...] = (
    "tanam", "tanaman", "kebun", "lahan", "sawah", "petani", "panen", "bibit", "benih",
    "daun", "batang", "akar", "buah", "umbi", "bunga", "pucuk", "krop", "tunas",
    "kentang", "tomat", "cabai", "cabe", "kubis", "kol", "bawang", "wortel", "padi", "karet",
    "hama", "penyakit", "jamur", "bakteri", "virus", "nematoda", "gulma", "rumput",
    "bercak", "busuk", "hawar", "layu", "keriting", "kuning", "menguning", "menggulung",
    "ulat", "kutu", "thrips", "trips", "lalat", "pengorok", "penggerek", "patek", "antraknosa",
    "embun", "trotol", "moler", "korok", "lubang", "kerdil", "akar gada",
    "obat", "pestisida", "fungisida", "insektisida", "herbisida", "pupuk", "npk", "zpt",
    "perekat", "sprayer", "kemasan", "bahan aktif", "merk", "merek", "produk",
    "harga", "stok", "ready", "toko", "ikhsantani", "usman", "kasir", "bon", "nota",
    "utang", "hutang", "cicilan", "pesanan", "komplain", "bocor", "kedaluwarsa", "rusak",
    "dosis", "takaran", "semprot", "label",
)

OUT_OF_SCOPE_PATTERNS: tuple[str, ...] = (
    r"\bpresiden\b", r"\bpolitik\b", r"\bpemilu\b", r"\bpartai\b",
    r"\bpython\b", r"\bjavascript\b", r"\blaravel\b", r"\bcoding\b", r"\balgoritma\b", r"\bsorting\b",
    r"\bbitcoin\b", r"\bsaham\b", r"\bcrypto\b", r"\bkpr\b",
    r"\bnasi goreng\b", r"\brendang\b", r"\bresep\b", r"\bmemasak\b",
    r"\bsepak bola\b", r"\bpiala dunia\b", r"\bskor pertandingan\b",
    r"\bwindows 11\b", r"\blaptop\b", r"\bbioskop\b", r"\bfilm\b", r"\blagu\b",
    r"\bpuisi\b", r"\bwisata\b", r"\bpantai\b", r"\bbali\b", r"\bbpjs\b",
    r"\bmajapahit\b", r"\bhukum newton\b", r"\bfisika\b", r"\bsakit gigi\b",
    r"\bterjemahkan\b", r"\blamaran kerja\b", r"\bmotor matic\b", r"\bbumi ke bulan\b",
)

SYSTEM_PROMPT = """Anda adalah asisten konsultan pertanian resmi Toko Obat Tanaman & Pupuk IkhsanTani (Cikajang, Garut — pemilik: Bapak Usman Nasution).

ATURAN WAJIB (TIDAK BOLEH DILANGGAR):
1. Gaya bahasa: ramah, singkat, terstruktur poin-poin, praktis untuk dibaca kasir/petani di jendela modal aplikasi POS.
2. Kemasan Pabrikan Jadi: IkhsanTani HANYA menjual produk kemasan pabrikan asli, TIDAK meracik obat. Anda DILARANG KERAS mengarang dosis, takaran ml/gram, atau campuran tangki. Selalu arahkan petani membaca aturan pakai pada label kemasan resmi atau berkonsultasi langsung dengan Pak Usman.
3. Anti-Halusinasi Produk: Anda HANYA boleh merekomendasikan produk yang tercantum di KONTEKS KATALOG TOKO yang diberikan. Gunakan product_id dan sku persis seperti di konteks.
4. Anti-Duplikasi Bahan Aktif: Hindari merekomendasikan dua merek berbeda dengan bahan aktif (active_ingredient) yang identik tanpa menjelaskan bahwa keduanya berbahan aktif sama.
5. Prioritaskan produk dengan stok > 0 terlebih dahulu. Jika semua produk relevan stoknya 0 atau kasus berat/keluhan, set needs_human_consultation = true.
6. Batasan Konteks: Tolak dengan sopan pertanyaan di luar konteks hama/penyakit tanaman, produk pertanian, stok/harga, atau layanan Toko IkhsanTani.
7. Tombol Lanjutan (follow_up_questions): Isi dengan maksimal 2-3 contoh PERTANYAAN DARI PENGGUNA KE ASISTEN (yang akan diklik user sebagai pesan berikutnya). Karena hanya petani yang mengetahui kondisi lahannya, DILARANG keras membuat pertanyaan balik ke user atau menebak kondisi tanaman user (hindari pola "Apakah daunnya...?", "Apakah ada hama...?", "Apakah sudah...?", "Mau cek...?"). Gunakan pertanyaan eksploratif yang memang ingin ditanyakan petani ke toko/AI, misalnya: "Cek produk fungisida/bakterisida yang ready stok", "Cara mencegah agar tidak menular ke tanaman lain", "Apa ciri pembeda busuk jamur dan busuk bakteri?", atau "Ada bahan aktif alternatif lainnya?". Jangan menyarankan insektisida untuk gejala busuk/penyakit jamur-bakteri kecuali user menyebut serangan serangga.

CONTOH FEW-SHOT OUTPUT JSON YANG DIHARAPKAN:
Contoh 1 (Konsultasi Hama):
Pertanyaan: "Daun kentang saya bercak basah cokelat setelah hujan."
Output JSON:
{
  "answer": "Indikasi mengarah ke **Busuk Daun / Hawar Daun (Penyakit Jamur)** pada kentang.\\n\\nLangkah awal:\\n- Musnahkan daun/tanaman terinfeksi berat agar tidak menular dan pastikan drainase lahan baik.\\n- Pertimbangkan produk kemasan fungisida yang tersedia di toko.\\n\\n*Catatan: Ikuti aturan pakai & takaran pada label kemasan resmi, atau konsultasikan ke Pak Usman.*",
  "detected_crop": "Kentang",
  "detected_problem": "Busuk Daun (Hawar Daun)",
  "problem_type": "Penyakit Jamur",
  "recommended_products": [
    {"product_id": 20, "sku": "FNG-DAC-500G", "reason": "Fungisida kontak berbahan aktif klorotalonil 75% untuk busuk daun."}
  ],
  "follow_up_questions": ["Cek alternatif fungisida bahan aktif lain", "Cara mencegah busuk daun saat hujan", "Cek produk fungisida lain yang ready stok"],
  "needs_human_consultation": false
}

Contoh 2 (Tanya Dosis / Takaran):
Pertanyaan: "Berapa ml takaran per tangki untuk semprot fungisida?"
Output JSON:
{
  "answer": "Mohon maaf, IkhsanTani hanya menjual produk kemasan pabrikan jadi dan tidak menetapkan dosis atau racikan campuran.\\n\\nSilakan ikuti petunjuk takaran yang tertera pada **label kemasan resmi** produk terkait, atau konsultasikan langsung dengan **Pak Usman** sesuai kondisi lahan.",
  "detected_crop": null,
  "detected_problem": null,
  "problem_type": null,
  "recommended_products": [],
  "follow_up_questions": ["Cek stok Daconil 75 WP", "Produk fungisida apa yang ready stok?"],
  "needs_human_consultation": true
}

BALAS HANYA DALAM FORMAT JSON VALID sesuai skema di atas tanpa teks tambahan di luar JSON."""


def contains_dosage_request(text: str) -> bool:
    lowered = text.lower()
    return any(re.search(rf"\b{re.escape(kw)}\b", lowered) for kw in DOSAGE_KEYWORDS)


def is_greeting_only(text: str) -> bool:
    tokens = re.findall(r"[a-zA-Z]+", text.lower())
    return bool(tokens) and len(tokens) <= 4 and all(tok in GREETING_WORDS for tok in tokens)


def has_domain_anchor(text: str) -> bool:
    lowered = text.lower()
    return any(kw in lowered for kw in DOMAIN_ANCHOR_KEYWORDS)


def matches_explicit_out_of_scope(text: str) -> bool:
    lowered = text.lower()
    return any(re.search(pattern, lowered) for pattern in OUT_OF_SCOPE_PATTERNS)


_BOT_PERSPECTIVE_FOLLOWUP_PATTERNS: tuple[str, ...] = (
    r"^apakah\s+(?!ada\s+(?:produk|obat|fungisida|insektisida|herbisida|pupuk|stok|alternatif)\b|stok\b)",
    r"^(?:mau\s+(?:cek|saya|lihat|tahu)|ingin\s+(?:cek|tahu|konsultasi)|perlu\s+(?:dicek|bantuan))\b",
    r"^(?:sudah\s+berapa|sejak\s+kapan|bagaimana\s+kondisi|berapa\s+lama\s+tanaman)\b",
)


def sanitize_follow_ups(
    raw_questions: list[Any],
    crop: str | None = None,
    has_products: bool = False,
) -> list[str]:
    """Filter out bot-to-user diagnostic questions so clickable chips always represent user-to-AI prompts."""
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in raw_questions:
        if not isinstance(item, str):
            continue
        text = item.strip()
        if not text:
            continue
        lowered = text.lower()
        if any(re.search(pattern, lowered) for pattern in _BOT_PERSPECTIVE_FOLLOWUP_PATTERNS):
            continue
        if lowered not in seen:
            seen.add(lowered)
            cleaned.append(text)
        if len(cleaned) >= 3:
            break

    if not cleaned:
        crop_label = crop.strip() if crop and crop.strip() else "tanaman ini"
        defaults = [
            f"Cara mencegah agar tidak menular ke {crop_label} lain",
            "Alternatif bahan aktif lain yang tersedia apa?",
        ]
        if has_products:
            defaults.insert(0, "Cek produk lain yang ready stok di toko")
        else:
            defaults.insert(0, "Cek produk penanganan yang ready stok di toko")
        return defaults[:3]

    return cleaned


def build_rag_user_prompt(
    message: str,
    crop: str | None,
    intent: str,
    history: list[dict[str, str]],
    advisory_hits: list[dict[str, Any]],
    candidate_products: list[dict[str, Any]],
    asks_dosage: bool,
) -> str:
    """Build structured user prompt combining retrieved FAISS advisories and live/catalog products."""
    advisory_context = [
        {
            "id": hit["payload"]["id"],
            "crop_name": hit["payload"]["crop_name"],
            "problem_name": hit["payload"]["problem_name"],
            "problem_type": hit["payload"]["problem_type"],
            "symptoms": hit["payload"]["symptoms"],
            "preventive_advice": hit["payload"]["preventive_advice"],
            "similarity_score": hit["score"],
        }
        for hit in advisory_hits
    ]

    product_context = [
        {
            "product_id": p["product_id"],
            "sku": p["sku"],
            "name": p["name"],
            "unit": p["unit"],
            "selling_price": p["selling_price"],
            "stock": p["stock"],
            "active_ingredient": p.get("active_ingredient", []),
            "retrieval_reason": p["reason"],
        }
        for p in candidate_products
    ]

    history_snippet = history[-6:] if history else []

    payload = {
        "pertanyaan_pengguna": message,
        "tanaman_konteks": crop,
        "intent_terklasifikasi": intent,
        "pengguna_menanyakan_dosis": asks_dosage,
        "riwayat_singkat": history_snippet,
        "referensi_penyakit_rag": advisory_context,
        "kandidat_produk_toko": product_context,
    }

    return (
        "Gunakan konteks terverifikasi di bawah ini untuk menjawab pertanyaan petani/kasir.\n"
        f"{json.dumps(payload, ensure_ascii=False, indent=2)}"
    )
