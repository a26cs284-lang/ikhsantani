"""FAISS Vector Database + Hybrid Dense/Sparse RAG Engine for IkhsanTani pest advisories & products."""

from __future__ import annotations

from dataclasses import dataclass
import os
from pathlib import Path
from typing import Any

os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")

import joblib
import numpy as np
import faiss
import pandas as pd
import requests
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

from .config import Settings
from .preprocessing import parse_pg_array, preprocess_text


@dataclass
class CatalogData:
    products: list[dict[str, Any]]
    advisories: list[dict[str, Any]]
    source: str


def load_catalog_from_csv(data_dir: Path) -> CatalogData:
    """Load store products and advisories from local DS CSV files."""
    prod_df = pd.read_csv(data_dir / "products.csv")
    if "deleted_at" in prod_df.columns:
        prod_df = prod_df[prod_df["deleted_at"].isna()]

    products: list[dict[str, Any]] = []
    for _, row in prod_df.iterrows():
        products.append({
            "id": int(row["id"]),
            "sku": str(row["sku"]),
            "name": str(row["name"]),
            "category": str(row.get("category", "")),
            "unit": str(row.get("unit", "")),
            "selling_price": int(row["selling_price"]),
            "stock": int(row["stock"]),
            "min_stock": int(row.get("min_stock", 0)),
            "active_ingredient": parse_pg_array(row.get("active_ingredient")),
            "target_pests": parse_pg_array(row.get("target_pests")),
            "product_info_source": None if pd.isna(row.get("product_info_source")) else str(row.get("product_info_source")),
        })

    adv_df = pd.read_csv(data_dir / "crop_advisories.csv")
    link_df = pd.read_csv(data_dir / "crop_advisory_product.csv")
    link_map: dict[int, list[int]] = {}
    for _, row in link_df.sort_values("sort_order").iterrows():
        link_map.setdefault(int(row["crop_advisory_id"]), []).append(int(row["product_id"]))

    advisories: list[dict[str, Any]] = []
    for _, row in adv_df.iterrows():
        adv_id = int(row["id"])
        advisories.append({
            "id": adv_id,
            "crop_name": str(row["crop_name"]),
            "problem_name": str(row["problem_name"]),
            "problem_type": str(row["problem_type"]),
            "symptoms": str(row["symptoms"]),
            "preventive_advice": str(row["preventive_advice"]),
            "source_name": parse_pg_array(row.get("source_name")),
            "source_url": parse_pg_array(row.get("source_url")),
            "recommended_product_ids": link_map.get(adv_id, []),
        })

    return CatalogData(products=products, advisories=advisories, source="local_csv")


def load_catalog_with_laravel_sync(settings: Settings) -> CatalogData:
    """Try pulling live catalog from Laravel GET /api/ai/catalog; fallback gracefully to local CSVs."""
    if settings.tanipost_api_url and settings.tanipost_api_token:
        try:
            resp = requests.get(
                f"{settings.tanipost_api_url}/api/ai/catalog",
                headers={
                    "Authorization": f"Bearer {settings.tanipost_api_token}",
                    "Accept": "application/json",
                },
                timeout=8,
            )
            if resp.ok:
                payload = resp.json()
                products = payload.get("products") or []
                advisories = payload.get("advisories") or []
                if products or advisories:
                    return CatalogData(products=products, advisories=advisories, source="laravel_api")
        except requests.RequestException:
            pass

    return load_catalog_from_csv(settings.data_dir)


class VectorEmbeddingModel:
    """Dense semantic embedding model (Word+Char TF-IDF -> TruncatedSVD L2-normalized vectors) for FAISS."""

    def __init__(self, n_components: int = 96) -> None:
        self.n_components = n_components
        self.word_vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
        self.char_vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
        self.svd: TruncatedSVD | None = None

    def fit_transform(self, documents: list[str]) -> np.ndarray:
        preprocessed = [preprocess_text(doc) or doc.lower() for doc in documents]
        w_mat = self.word_vectorizer.fit_transform(preprocessed)
        c_mat = self.char_vectorizer.fit_transform(preprocessed)

        from scipy.sparse import hstack
        combined = hstack([w_mat * 1.3, c_mat * 0.7])
        max_dim = max(2, min(self.n_components, combined.shape[0] - 1, combined.shape[1] - 1))
        self.svd = TruncatedSVD(n_components=max_dim, random_state=42)
        dense = self.svd.fit_transform(combined)
        return normalize(dense, norm="l2").astype("float32")

    def encode_query(self, query: str) -> np.ndarray:
        if self.svd is None:
            raise RuntimeError("VectorEmbeddingModel is not fitted.")
        preprocessed = preprocess_text(query) or query.lower()
        w_vec = self.word_vectorizer.transform([preprocessed])
        c_vec = self.char_vectorizer.transform([preprocessed])

        from scipy.sparse import hstack
        combined = hstack([w_vec * 1.3, c_vec * 0.7])
        dense = self.svd.transform(combined)
        norm = float(np.linalg.norm(dense))
        if norm < 0.05 or w_vec.nnz == 0:
            # Damp out-of-vocabulary noise vectors instead of inflating them to unit length 1.0
            return (dense * 0.25).astype("float32")
        return normalize(dense, norm="l2").astype("float32")


class FaissRagEngine:
    """FAISS vector store + hybrid lexical re-ranking over crop_advisories and store products."""

    def __init__(self, catalog: CatalogData) -> None:
        self.catalog = catalog
        self.products_by_id: dict[int, dict[str, Any]] = {int(p["id"]): p for p in catalog.products}
        self.advisories_by_id: dict[int, dict[str, Any]] = {int(a["id"]): a for a in catalog.advisories}
        self.documents: list[dict[str, Any]] = []
        self.embedder = VectorEmbeddingModel(n_components=96)
        self.lexical_vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
        self.lexical_matrix = None
        self.faiss_index: faiss.IndexFlatIP | None = None
        self._build_index()

    def _build_index(self) -> None:
        docs: list[dict[str, Any]] = []
        raw_texts: list[str] = []

        for adv in self.catalog.advisories:
            linked_names = [
                self.products_by_id[pid]["name"]
                for pid in adv.get("recommended_product_ids", [])
                if pid in self.products_by_id
            ]
            text = " | ".join([
                f"Tanaman: {adv['crop_name']}",
                f"Masalah: {adv['problem_name']} ({adv['problem_type']})",
                f"Gejala: {adv['symptoms']}",
                f"Penanganan: {adv['preventive_advice']}",
                f"Produk terkait: {', '.join(linked_names)}" if linked_names else "",
            ])
            docs.append({
                "doc_type": "advisory",
                "advisory_id": int(adv["id"]),
                "product_id": None,
                "text": text,
                "payload": adv,
            })
            raw_texts.append(text)

        for prod in self.catalog.products:
            ingredients = ", ".join(prod.get("active_ingredient") or [])
            pests = ", ".join(prod.get("target_pests") or [])
            text = " | ".join([
                f"Produk: {prod['name']} ({prod['sku']})",
                f"Kategori: {prod['category']}",
                f"Bahan aktif: {ingredients}" if ingredients else "",
                f"Sasaran: {pests}" if pests else "",
            ])
            docs.append({
                "doc_type": "product",
                "advisory_id": None,
                "product_id": int(prod["id"]),
                "text": text,
                "payload": prod,
            })
            raw_texts.append(text)

        self.documents = docs
        dense_vectors = self.embedder.fit_transform(raw_texts)
        self.faiss_index = faiss.IndexFlatIP(dense_vectors.shape[1])
        self.faiss_index.add(dense_vectors)

        preprocessed = [preprocess_text(t) or t.lower() for t in raw_texts]
        self.lexical_matrix = self.lexical_vectorizer.fit_transform(preprocessed)

    def save(self, artifacts_dir: Path) -> None:
        artifacts_dir.mkdir(parents=True, exist_ok=True)
        if self.faiss_index is not None:
            faiss.write_index(self.faiss_index, str(artifacts_dir / "rag_index.faiss"))
        joblib.dump(
            {
                "catalog": self.catalog,
                "documents": self.documents,
                "embedder": self.embedder,
                "lexical_vectorizer": self.lexical_vectorizer,
                "lexical_matrix": self.lexical_matrix,
            },
            artifacts_dir / "rag_metadata.joblib",
        )

    @classmethod
    def load(cls, artifacts_dir: Path) -> FaissRagEngine:
        meta = joblib.load(artifacts_dir / "rag_metadata.joblib")
        instance = cls.__new__(cls)
        instance.catalog = meta["catalog"]
        instance.products_by_id = {int(p["id"]): p for p in instance.catalog.products}
        instance.advisories_by_id = {int(a["id"]): a for a in instance.catalog.advisories}
        instance.documents = meta["documents"]
        instance.embedder = meta["embedder"]
        instance.lexical_vectorizer = meta["lexical_vectorizer"]
        instance.lexical_matrix = meta["lexical_matrix"]
        instance.faiss_index = faiss.read_index(str(artifacts_dir / "rag_index.faiss"))
        return instance

    def search(self, query: str, top_k: int = 5, doc_type_filter: str | None = None) -> list[dict[str, Any]]:
        """Hybrid search combining FAISS dense cosine similarity and sparse TF-IDF lexical match."""
        if self.faiss_index is None or self.lexical_matrix is None or not self.documents:
            return []

        q_dense = self.embedder.encode_query(query)
        dense_scores, dense_indices = self.faiss_index.search(q_dense, len(self.documents))

        dense_score_map: dict[int, float] = {}
        for score, idx in zip(dense_scores[0], dense_indices[0]):
            if idx >= 0:
                dense_score_map[int(idx)] = float(score)

        q_prep = preprocess_text(query) or query.lower()
        q_sparse = self.lexical_vectorizer.transform([q_prep])
        sparse_scores = (self.lexical_matrix @ q_sparse.T).toarray().ravel()

        q_tokens = set(q_prep.split())

        scored: list[dict[str, Any]] = []
        for idx, doc in enumerate(self.documents):
            if doc_type_filter and doc["doc_type"] != doc_type_filter:
                continue

            d_score = max(0.0, dense_score_map.get(idx, 0.0))
            s_score = max(0.0, float(sparse_scores[idx]))

            # Subtle boost when exact crop/product name token overlaps
            payload = doc["payload"]
            key_text = (
                f"{payload.get('crop_name', '')} {payload.get('problem_name', '')}"
                if doc["doc_type"] == "advisory"
                else f"{payload.get('name', '')} {payload.get('sku', '')}"
            )
            key_tokens = set((preprocess_text(key_text) or "").split())
            overlap_bonus = 0.12 * min(2, len(q_tokens & key_tokens))

            hybrid_score = (
                (0.50 * d_score + 0.50 * s_score + overlap_bonus)
                if (s_score > 0.0 or overlap_bonus > 0.0)
                else (0.30 * d_score)
            )
            scored.append({
                "doc_type": doc["doc_type"],
                "advisory_id": doc["advisory_id"],
                "product_id": doc["product_id"],
                "score": round(float(hybrid_score), 4),
                "dense_score": round(d_score, 4),
                "sparse_score": round(s_score, 4),
                "payload": payload,
                "text": doc["text"],
            })

        scored.sort(key=lambda item: item["score"], reverse=True)
        return scored[:top_k]

    def recommend_products(self, query: str, matched_advisories: list[dict[str, Any]], max_items: int = 3) -> list[dict[str, Any]]:
        """
        Select up to max_items store products from matched advisories + direct product FAISS hits,
        prioritizing in-stock items and deduplicating identical active_ingredient signatures.
        """
        candidates: dict[int, dict[str, Any]] = {}

        for rank, adv_hit in enumerate(matched_advisories[:2]):
            adv = adv_hit["payload"]
            for pid in adv.get("recommended_product_ids", []):
                prod = self.products_by_id.get(int(pid))
                if not prod:
                    continue
                score = adv_hit["score"] + (0.35 if prod["stock"] > 0 else 0.0) - (0.05 * rank)
                candidates[int(pid)] = {
                    "product": prod,
                    "score": score,
                    "reason": f"Direkomendasikan untuk {adv['problem_name']} pada {adv['crop_name']}.",
                }

        product_hits = self.search(query, top_k=6, doc_type_filter="product")
        for hit in product_hits:
            if hit["score"] < 0.16:
                continue
            prod = hit["payload"]
            pid = int(prod["id"])
            score = hit["score"] + (0.25 if prod["stock"] > 0 else 0.0)
            if pid not in candidates:
                pests = ", ".join(prod.get("target_pests") or [])
                ingredients = ", ".join(prod.get("active_ingredient") or [])
                parts = []
                if pests:
                    parts.append(f"Sasaran: {pests}")
                if ingredients:
                    parts.append(f"Bahan aktif: {ingredients}")
                if not parts:
                    parts.append(f"Relevan di kategori {prod['category']}")
                candidates[pid] = {
                    "product": prod,
                    "score": score,
                    "reason": " · ".join(parts) + ".",
                }

        ordered = sorted(candidates.values(), key=lambda x: x["score"], reverse=True)

        selected: list[dict[str, Any]] = []
        seen_ingredients: set[str] = set()
        for entry in ordered:
            prod = entry["product"]
            ing_list = sorted(i.strip().lower() for i in (prod.get("active_ingredient") or []) if i.strip())
            ing_sig = "|".join(ing_list)
            if ing_sig and ing_sig in seen_ingredients:
                continue
            if ing_sig:
                seen_ingredients.add(ing_sig)

            selected.append({
                "product_id": int(prod["id"]),
                "sku": str(prod["sku"]),
                "name": str(prod["name"]),
                "selling_price": int(prod["selling_price"]),
                "stock": int(prod["stock"]),
                "unit": str(prod["unit"]),
                "active_ingredient": prod.get("active_ingredient") or [],
                "reason": entry["reason"],
            })
            if len(selected) >= max_items:
                break

        return selected


def evaluate_retrieval_models(keluhan_csv: Path, catalog: CatalogData) -> dict[str, Any]:
    """Compare Baseline Sparse TF-IDF vs Tuned Hybrid FAISS Vector RAG on all 210 DS keluhan_petani_uji queries."""
    df = pd.read_csv(keluhan_csv)
    queries = df["kalimat_keluhan"].astype(str).tolist()
    true_advisory_ids = [int(x) for x in df["crop_advisory_id"].tolist()]

    # Model A: Baseline Sparse TF-IDF unigram (no stemming/char n-grams)
    adv_texts_raw = [
        f"{a['crop_name']} {a['problem_name']} {a['symptoms']}" for a in catalog.advisories
    ]
    adv_ids = [int(a["id"]) for a in catalog.advisories]

    base_vec = TfidfVectorizer(ngram_range=(1, 1))
    base_mat = base_vec.fit_transform(adv_texts_raw)
    q_base_mat = base_vec.transform(queries)
    base_sims = (q_base_mat @ base_mat.T).toarray()

    base_p1, base_r3, base_mrr = 0, 0, 0.0
    for row_sims, truth in zip(base_sims, true_advisory_ids):
        ranked = [adv_ids[i] for i in np.argsort(-row_sims)[:3]]
        if ranked[0] == truth:
            base_p1 += 1
        if truth in ranked:
            base_r3 += 1
            base_mrr += 1.0 / (ranked.index(truth) + 1)

    # Model B: Tuned Hybrid FAISS Vector RAG (Word+Char TF-IDF + SVD Embeddings + Sastrawi + Key Overlap)
    rag_engine = FaissRagEngine(catalog)
    hyb_p1, hyb_r3, hyb_mrr = 0, 0, 0.0
    for query, truth in zip(queries, true_advisory_ids):
        hits = rag_engine.search(query, top_k=3, doc_type_filter="advisory")
        ranked = [int(h["advisory_id"]) for h in hits]
        if ranked and ranked[0] == truth:
            hyb_p1 += 1
        if truth in ranked:
            hyb_r3 += 1
            hyb_mrr += 1.0 / (ranked.index(truth) + 1)

    n = len(queries)
    return {
        "evaluation_queries": n,
        "models": [
            {
                "model": "Baseline Sparse TF-IDF (Unigram, raw text)",
                "precision_at_1": round(base_p1 / n, 4),
                "recall_at_3": round(base_r3 / n, 4),
                "mrr_at_3": round(base_mrr / n, 4),
            },
            {
                "model": "Hybrid FAISS Vector RAG (Sastrawi + Word/Char Embeddings + Overlap)",
                "precision_at_1": round(hyb_p1 / n, 4),
                "recall_at_3": round(hyb_r3 / n, 4),
                "mrr_at_3": round(hyb_mrr / n, 4),
            },
        ],
    }
