"""Exact kNN NumPy baseline, Windows faiss-cpu adapter, and Milvus schema helper (Starter)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence

from src.encoders import l2_normalize_numpy


@dataclass(frozen=True)
class IndexedItem:
    item_id: str
    tags: tuple[str, ...]
    category: str


class ExactNumpyIndex:
    """Exact inner-product / cosine nearest-neighbor index on L2-normalized float32 embeddings."""

    def __init__(self) -> None:
        self.item_ids: list[str] = []
        self.embeddings = None  # np.ndarray shape (N, D) float32

    def add(self, item_ids: Sequence[str], vectors) -> None:
        # TODO(6): Kiểm tra len(item_ids) == vectors.shape[0], chuẩn hóa L2 hàng bằng l2_normalize_numpy,
        # lưu self.item_ids và self.embeddings.
        raise NotImplementedError("TODO(6): Hoàn thiện ExactNumpyIndex.add()")

    def search(self, query_vec, top_k: int = 5) -> list[tuple[str, float]]:
        # TODO(7): Chuẩn hóa query_vec, tính cosine scores = self.embeddings @ q_norm,
        # trả về top_k cặp (item_id, score) sắp giảm dần theo score.
        raise NotImplementedError("TODO(7): Hoàn thiện ExactNumpyIndex.search()")

    def search_by_l2_distance(self, query_vec, top_k: int = 5) -> list[tuple[str, float]]:
        # TODO(8): Tìm top_k theo khoảng cách Euclid L2 tăng dần trên tập vector đã chuẩn hóa L2.
        raise NotImplementedError("TODO(8): Hoàn thiện ExactNumpyIndex.search_by_l2_distance()")

    def memory_bytes(self) -> int:
        if self.embeddings is None:
            return 0
        return int(self.embeddings.nbytes)


class FaissIndexAdapter:
    """FAISS adapter explicitly configured for Windows 11 `faiss-cpu`."""

    def __init__(self, dim: int, index_type: str = "flat_ip", nlist: int = 8) -> None:
        self.dim = dim
        self.index_type = index_type
        self.nlist = nlist
        self.item_ids: list[str] = []
        self.index = None

    def build(self, item_ids: Sequence[str], vectors) -> None:
        import faiss
        import numpy as np

        # TODO(9): Ép vectors thành L2-normalized contiguous float32 (N, D).
        # Hỗ trợ "flat_ip" (faiss.IndexFlatIP), "ivf_flat" (IndexIVFFlat train rồi add),
        # và "hnsw" (faiss.IndexHNSWFlat(dim, 16, faiss.METRIC_INNER_PRODUCT)).
        raise NotImplementedError("TODO(9): Hoàn thiện FaissIndexAdapter.build()")

    def search(self, query_vec, top_k: int = 5, nprobe: int = 4) -> list[tuple[str, float]]:
        # TODO(10): Chuẩn hóa query_vec thành contiguous float32 shape (1, D), đặt nprobe nếu là IVF,
        # gọi self.index.search(q, k) và trả về list[(item_id, score)].
        raise NotImplementedError("TODO(10): Hoàn thiện FaissIndexAdapter.search()")


def build_milvus_collection_spec(collection_name: str = "visual_search_items", dim: int = 512) -> dict[str, object]:
    """Return declarative Milvus Lite / Standalone schema & HNSW index parameters."""
    return {
        "collection_name": collection_name,
        "metric_type": "COSINE",
        "index_type": "HNSW",
        "index_params": {"M": 16, "efConstruction": 128},
        "search_params": {"ef": 32},
        "fields": [
            {"name": "item_id", "dtype": "VARCHAR", "max_length": 128, "is_primary": True},
            {"name": "embedding", "dtype": "FLOAT_VECTOR", "dim": dim},
            {"name": "category", "dtype": "VARCHAR", "max_length": 64},
        ],
    }
