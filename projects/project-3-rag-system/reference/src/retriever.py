"""Reference zero-paid-API BM25 + TF-IDF hybrid retriever."""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
import math
import re
from typing import Sequence
import unicodedata

from src.ingestion import TextChunk

STOPWORDS = frozenset(
    {
        "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "is", "of", "on", "or",
        "the", "to", "with", "va", "la", "cua", "cho", "de", "khi", "trong", "tren", "duoi", "ve",
        "hay", "neu", "thi", "ma", "nhung", "mot", "cac", "nay", "do", "bao", "nhieu", "nao", "gi",
        "hom", "toi", "ban", "co", "khong", "duoc", "chi", "nen", "se", "da", "dung", "goi", "muon",
    }
)


def tokenize(text: str, drop_stopwords: bool = True) -> list[str]:
    norm = unicodedata.normalize("NFKD", text).replace("đ", "d").replace("Đ", "D")
    folded = "".join(ch for ch in norm if not unicodedata.combining(ch)).lower()
    raw_tokens = re.findall(r"[a-z0-9_]+", folded)
    if not drop_stopwords:
        return raw_tokens
    return [tok for tok in raw_tokens if tok not in STOPWORDS and len(tok) > 1]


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
        self._doc_tfs: list[Counter[str]] = []
        self._doc_lens: list[int] = []
        self._avgdl: float = 1.0
        self._idf: dict[str, float] = {}
        self._tfidf_vecs: list[dict[str, float]] = []

    def index(self, chunks: Sequence[TextChunk]) -> None:
        self.chunks = list(chunks)
        self._doc_tfs = []
        self._doc_lens = []
        df: Counter[str] = Counter()

        for ch in self.chunks:
            toks = tokenize(f"{ch.title} {ch.text}")
            tf = Counter(toks)
            self._doc_tfs.append(tf)
            self._doc_lens.append(len(toks))
            for term in tf.keys():
                df[term] += 1

        n_docs = max(len(self.chunks), 1)
        self._avgdl = sum(self._doc_lens) / n_docs if self._doc_lens else 1.0
        self._idf = {
            term: math.log((n_docs - freq + 0.5) / (freq + 0.5) + 1.0)
            for term, freq in df.items()
        }

        self._tfidf_vecs = []
        for tf in self._doc_tfs:
            vec: dict[str, float] = {}
            norm_sq = 0.0
            for term, cnt in tf.items():
                w = (1.0 + math.log(cnt)) * self._idf.get(term, 0.0)
                vec[term] = w
                norm_sq += w * w
            norm = math.sqrt(norm_sq) if norm_sq > 0 else 1.0
            self._tfidf_vecs.append({k: v / norm for k, v in vec.items()})

    def retrieve(self, query: str, top_k: int = 3) -> list[RetrievalHit]:
        if not self.chunks:
            return []
        q_toks = tokenize(query)
        if not q_toks:
            return []

        q_tf = Counter(q_toks)
        q_vec: dict[str, float] = {}
        q_norm_sq = 0.0
        for term, cnt in q_tf.items():
            idf = self._idf.get(term, 0.0)
            if idf <= 0.0:
                continue
            w = (1.0 + math.log(cnt)) * idf
            q_vec[term] = w
            q_norm_sq += w * w
        if q_norm_sq <= 0.0:
            return []
        q_norm = math.sqrt(q_norm_sq)
        q_unit = {k: v / q_norm for k, v in q_vec.items()}

        raw_bm25: list[float] = []
        cos_scores: list[float] = []
        for idx, tf in enumerate(self._doc_tfs):
            dl = max(self._doc_lens[idx], 1)
            bm25 = 0.0
            for term in q_tf.keys():
                freq = tf.get(term, 0)
                if freq <= 0:
                    continue
                idf = self._idf.get(term, 0.0)
                denom = freq + self.k1 * (1.0 - self.b + self.b * (dl / max(self._avgdl, 1e-9)))
                bm25 += idf * ((freq * (self.k1 + 1.0)) / denom)
            raw_bm25.append(bm25)

            d_vec = self._tfidf_vecs[idx]
            cos = sum(w * d_vec.get(term, 0.0) for term, w in q_unit.items())
            cos_scores.append(cos)

        max_bm25 = max(raw_bm25) if raw_bm25 else 0.0
        hits: list[RetrievalHit] = []
        for idx, ch in enumerate(self.chunks):
            norm_bm25 = (raw_bm25[idx] / max_bm25) if max_bm25 > 0 else 0.0
            cos = cos_scores[idx]
            if norm_bm25 <= 0.0 and cos <= 0.0:
                combined = 0.0
            else:
                combined = self.bm25_weight * norm_bm25 + (1.0 - self.bm25_weight) * cos
            hits.append(
                RetrievalHit(
                    chunk=ch,
                    bm25_score=round(raw_bm25[idx], 4),
                    tfidf_cosine=round(cos, 4),
                    score=round(combined, 4),
                )
            )

        hits.sort(key=lambda h: (-h.score, h.chunk.chunk_id))
        return hits[: max(1, int(top_k))]
