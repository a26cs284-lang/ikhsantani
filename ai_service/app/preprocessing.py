"""Indonesian text preprocessing & normalization for agricultural queries and reviews."""

from __future__ import annotations

import re
from functools import lru_cache
from Sastrawi.Stemmer.StemmerFactory import StemmerFactory

SLANG_MAP: dict[str, str] = {
    "ga": "tidak",
    "gak": "tidak",
    "gk": "tidak",
    "nggak": "tidak",
    "ngga": "tidak",
    "tdk": "tidak",
    "blm": "belum",
    "udh": "sudah",
    "sdh": "sudah",
    "yg": "yang",
    "utk": "untuk",
    "dgn": "dengan",
    "dg": "dengan",
    "krn": "karena",
    "sy": "saya",
    "aku": "saya",
    "klo": "kalau",
    "kl": "kalau",
    "gmna": "bagaimana",
    "gimana": "bagaimana",
    "brp": "berapa",
    "hrg": "harga",
    "hrga": "harga",
    "stok": "stok",
    "stock": "stok",
    "ready": "tersedia",
    "cabe": "cabai",
    "kol": "kubis",
    "bamer": "bawang merah",
    "kutu2an": "kutu",
    "bercak2": "bercak",
    "daun2": "daun",
    "lubang2": "lubang",
    "bgt": "sangat",
    "banget": "sangat",
    "parah": "berat",
    "ok": "bagus",
    "oke": "bagus",
    "mantap": "bagus",
    "mantul": "bagus",
    "rekomen": "rekomendasi",
    "rekomend": "rekomendasi",
}

# Negation and symptom-critical words are deliberately excluded from stopword removal.
STOPWORDS: frozenset[str] = frozenset({
    "ada", "adalah", "agar", "apa", "apakah", "atau", "buat", "dan", "dari",
    "di", "dong", "ini", "itu", "jadi", "juga", "kak", "kami", "ke", "kita",
    "lagi", "mas", "mau", "mba", "mbak", "mohon", "nya", "pak", "bu", "pada",
    "saja", "sama", "saya", "sedang", "sudah", "tolong", "untuk", "ya", "yang",
})


@lru_cache(maxsize=1)
def _get_stemmer():
    return StemmerFactory().create_stemmer()


@lru_cache(maxsize=4096)
def _stem_token(token: str) -> str:
    return _get_stemmer().stem(token)


def parse_pg_array(raw: object) -> list[str]:
    """Parse PostgreSQL text[] literals ('{"a","b"}') or JSON/Python lists into clean string lists."""
    if isinstance(raw, list):
        return [str(item).strip() for item in raw if str(item).strip()]
    if not isinstance(raw, str):
        return []
    text = raw.strip()
    if not text or text.lower() in {"nan", "null", "none"}:
        return []
    if text.startswith("{") and text.endswith("}"):
        inner = text[1:-1]
        parts = re.findall(r'"((?:[^"\\]|\\.)*)"|([^,]+)', inner)
        items: list[str] = []
        for quoted, unquoted in parts:
            val = (quoted if quoted else unquoted).replace('\\"', '"').strip()
            if val and val.upper() != "NULL":
                items.append(val)
        return items
    return [part.strip() for part in text.split(";") if part.strip()]


def clean_text(text: str) -> str:
    """Lowercase, normalize slang/abbreviations, and strip non-alphanumeric noise."""
    normalized = str(text or "").lower().strip()
    normalized = re.sub(r"http\S+", " ", normalized)
    normalized = re.sub(r"[^\w\s]", " ", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    if not normalized:
        return ""

    tokens: list[str] = []
    for raw_token in normalized.split():
        mapped = SLANG_MAP.get(raw_token, raw_token)
        tokens.extend(mapped.split())
    return " ".join(tokens)


def preprocess_text(text: str, use_stemming: bool = True) -> str:
    """Full Indonesian NLP preprocessing pipeline (clean -> stopword filter -> Sastrawi stem)."""
    cleaned = clean_text(text)
    if not cleaned:
        return ""

    processed: list[str] = []
    for token in cleaned.split():
        if token in STOPWORDS or len(token) < 2:
            continue
        processed.append(_stem_token(token) if use_stemming else token)
    return " ".join(processed) if processed else cleaned
