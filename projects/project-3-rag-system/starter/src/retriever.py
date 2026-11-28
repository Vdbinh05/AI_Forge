"""Zero-paid-API BM25 + TF-IDF hybrid retriever (Starter)."""

from __future__ import annotations

from dataclasses import dataclass
import math
import re
from typing import Sequence
import unicodedata

from src.ingestion import TextChunk


def tokenize(text: str) -> list[str]:
    """Lowercase ASCII-folded word tokenizer supporting Vietnamese & English queries."""
    norm = unicodedata.normalize("NFKD", text).replace("đ", "d").replace("Đ", "D")
    folded = "".join(ch for ch in norm if not unicodedata.combining(ch)).lower()
    return re.findall(r"[a-z0-9_]+", folded)


@dataclass(frozen=True)
class RetrievalHit:
    chunk: TextChunk
    bm25_score: float
    tfidf_cosine: float
    score: float


class HybridBM25Retriever:
    """Pure-Python BM25 + TF-IDF cosine hybrid retriever requiring zero external APIs."""

    def __init__(self, k1: float = 1.5, b: float = 0.75, bm25_weight: float = 0.65) -> None:
        self.k1 = k1
        self.b = b
        self.bm25_weight = bm25_weight
        self.chunks: list[TextChunk] = []

    def index(self, chunks: Sequence[TextChunk]) -> None:
        # TODO(4): Lưu danh sách chunk, tokenize từng chunk, tính DF, IDF, độ dài trung bình avgdl,
        # và vector TF-IDF đã chuẩn hóa L2 cho mỗi chunk.
        raise NotImplementedError("TODO(4): Hoàn thiện HybridBM25Retriever.index()")

    def retrieve(self, query: str, top_k: int = 3) -> list[RetrievalHit]:
        # TODO(5): Tính điểm BM25 và TF-IDF cosine giữa query và từng chunk,
        # kết hợp score = bm25_weight * norm_bm25 + (1 - bm25_weight) * tfidf_cosine
        # (hoặc nếu query không có token trùng -> score = 0.0), trả về top_k sắp xếp giảm dần.
        raise NotImplementedError("TODO(5): Hoàn thiện HybridBM25Retriever.retrieve()")


class DenseVectorRetriever:
    """Offline deterministic hashed n-gram + projection dense retriever (zero external APIs)."""

    def __init__(self, dim: int = 64) -> None:
        self.dim = max(16, int(dim))
        self.chunks: list[TextChunk] = []

    def index(self, chunks: Sequence[TextChunk]) -> None:
        # TODO(14): Mã hóa từng chunk thành vector dense dim chiều đã chuẩn hóa L2.
        raise NotImplementedError("TODO(14): Hoàn thiện DenseVectorRetriever.index()")

    def retrieve(self, query: str, top_k: int = 3) -> list[RetrievalHit]:
        raise NotImplementedError("TODO(14): Hoàn thiện DenseVectorRetriever.retrieve()")


class HybridRRFRetriever:
    """Reciprocal Rank Fusion (RRF) combining sparse BM25+TF-IDF and dense cosine retrieval."""

    def __init__(self, rrf_k: int = 60) -> None:
        self.rrf_k = rrf_k

    def index(self, chunks: Sequence[TextChunk]) -> None:
        raise NotImplementedError("TODO(15): Hoàn thiện HybridRRFRetriever.index()")

    def retrieve(self, query: str, top_k: int = 3) -> list[RetrievalHit]:
        raise NotImplementedError("TODO(15): Hoàn thiện HybridRRFRetriever.retrieve()")
