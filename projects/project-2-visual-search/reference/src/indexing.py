"""Reference exact kNN NumPy baseline, Windows faiss-cpu adapter, and Milvus schema helper."""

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
    def __init__(self) -> None:
        self.item_ids: list[str] = []
        self.embeddings = None

    def add(self, item_ids: Sequence[str], vectors) -> None:
        import numpy as np

        arr = l2_normalize_numpy(np.asarray(vectors, dtype=np.float32))
        if arr.ndim != 2 or len(item_ids) != arr.shape[0]:
            raise ValueError("Số lượng item_ids phải khớp số hàng của ma trận vectors.")
        self.item_ids = list(item_ids)
        self.embeddings = arr

    def search(self, query_vec, top_k: int = 5) -> list[tuple[str, float]]:
        import numpy as np

        if self.embeddings is None or not self.item_ids:
            return []
        k = min(max(1, int(top_k)), len(self.item_ids))
        q = l2_normalize_numpy(np.asarray(query_vec, dtype=np.float32))
        scores = self.embeddings @ q
        order = np.argsort(-scores, kind="stable")[:k]
        return [(self.item_ids[int(i)], round(float(scores[int(i)]), 6)) for i in order]

    def search_by_l2_distance(self, query_vec, top_k: int = 5) -> list[tuple[str, float]]:
        import numpy as np

        if self.embeddings is None or not self.item_ids:
            return []
        k = min(max(1, int(top_k)), len(self.item_ids))
        q = l2_normalize_numpy(np.asarray(query_vec, dtype=np.float32))
        dists = np.linalg.norm(self.embeddings - q, axis=1)
        order = np.argsort(dists, kind="stable")[:k]
        return [(self.item_ids[int(i)], round(float(dists[int(i)]), 6)) for i in order]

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

        mat = np.ascontiguousarray(l2_normalize_numpy(np.asarray(vectors, dtype=np.float32)), dtype=np.float32)
        if mat.ndim != 2 or mat.shape[1] != self.dim or len(item_ids) != mat.shape[0]:
            raise ValueError("Kích thước vectors không khớp dim hoặc item_ids.")
        self.item_ids = list(item_ids)

        if self.index_type == "flat_ip":
            idx = faiss.IndexFlatIP(self.dim)
        elif self.index_type == "ivf_flat":
            quantizer = faiss.IndexFlatIP(self.dim)
            nlist = min(self.nlist, max(1, mat.shape[0]))
            idx = faiss.IndexIVFFlat(quantizer, self.dim, nlist, faiss.METRIC_INNER_PRODUCT)
            idx.train(mat)
        elif self.index_type == "hnsw":
            idx = faiss.IndexHNSWFlat(self.dim, 16, faiss.METRIC_INNER_PRODUCT)
        else:
            raise ValueError(f"index_type không hỗ trợ: {self.index_type!r}")
        idx.add(mat)
        self.index = idx

    def search(self, query_vec, top_k: int = 5, nprobe: int = 4) -> list[tuple[str, float]]:
        import numpy as np

        if self.index is None or not self.item_ids:
            return []
        if hasattr(self.index, "nprobe"):
            self.index.nprobe = nprobe
        q = np.ascontiguousarray(
            l2_normalize_numpy(np.asarray(query_vec, dtype=np.float32)).reshape(1, self.dim),
            dtype=np.float32,
        )
        k = min(max(1, int(top_k)), len(self.item_ids))
        scores, indices = self.index.search(q, k)
        out: list[tuple[str, float]] = []
        for idx_val, sc in zip(indices[0], scores[0]):
            if int(idx_val) >= 0:
                out.append((self.item_ids[int(idx_val)], round(float(sc), 6)))
        return out


def build_milvus_collection_spec(collection_name: str = "visual_search_items", dim: int = 512) -> dict[str, object]:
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
