"""Reference strict chunk citation verification, insufficient-evidence refusal, and extractive/optional generator."""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Protocol, Sequence

from src.retriever import RetrievalHit, tokenize

REFUSAL_MESSAGE_VI = "Không đủ bằng chứng trong tài liệu đã truy xuất để trả lời câu hỏi này."
CITATION_RE = re.compile(r"\[([a-zA-Z0-9_.-]+#c\d+)\]")


@dataclass(frozen=True)
class GroundedAnswer:
    mode: str
    answer_vi: str
    cited_chunk_ids: list[str]
    refused: bool
    citation_valid: bool


class BaseGeneratorAdapter(Protocol):
    def generate(self, query: str, hits: Sequence[RetrievalHit]) -> str: ...


class OptionalLocalLLMStubAdapter:
    """Interface example for local Ollama / OpenAI-compatible generation (disabled by default)."""

    def __init__(self, endpoint_url: str = "http://127.0.0.1:11434/api/generate") -> None:
        self.endpoint_url = endpoint_url

    def generate(self, query: str, hits: Sequence[RetrievalHit]) -> str:
        raise RuntimeError(
            "OptionalLocalLLMStubAdapter chỉ là mẫu tích hợp LLM cục bộ; chế độ mặc định chạy RETRIEVAL_ONLY_EXTRACTIVE."
        )


def verify_citations(answer_text: str, retrieved_hits: Sequence[RetrievalHit]) -> tuple[bool, list[str]]:
    found = CITATION_RE.findall(answer_text or "")
    if not found:
        return False, []
    valid_ids = {h.chunk.chunk_id for h in retrieved_hits}
    unique_ordered: list[str] = []
    for cid in found:
        if cid not in valid_ids:
            return False, []
        if cid not in unique_ordered:
            unique_ordered.append(cid)
    return True, unique_ordered


def should_refuse_insufficient_evidence(
    query: str,
    hits: Sequence[RetrievalHit],
    min_score: float = 0.18,
) -> bool:
    if not hits:
        return True
    q_toks = set(tokenize(query))
    if not q_toks:
        return True
    best = hits[0]
    if best.score < min_score or best.tfidf_cosine <= 0.05:
        return True
    top_tokens = set(tokenize(best.chunk.text))
    overlap = q_toks & top_tokens
    return len(overlap) == 0


class ExtractiveGroundedGenerator:
    """Zero-paid-API extractive answer builder strictly grounded in retrieved chunks."""

    def answer(self, query: str, hits: Sequence[RetrievalHit], min_score: float = 0.18) -> GroundedAnswer:
        if should_refuse_insufficient_evidence(query, hits, min_score=min_score):
            return GroundedAnswer(
                mode="RETRIEVAL_ONLY_EXTRACTIVE",
                answer_vi=REFUSAL_MESSAGE_VI,
                cited_chunk_ids=[],
                refused=True,
                citation_valid=True,
            )

        q_toks = set(tokenize(query))
        selected_lines: list[str] = []
        for hit in hits[:2]:
            if hit.score < min_score:
                continue
            sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", hit.chunk.text) if s.strip()]
            if not sentences:
                sentences = [hit.chunk.text.strip()]
            best_sent = max(sentences, key=lambda s: len(q_toks & set(tokenize(s))))
            selected_lines.append(f"- {best_sent} [{hit.chunk.chunk_id}]")

        if not selected_lines:
            return GroundedAnswer(
                mode="RETRIEVAL_ONLY_EXTRACTIVE",
                answer_vi=REFUSAL_MESSAGE_VI,
                cited_chunk_ids=[],
                refused=True,
                citation_valid=True,
            )

        answer_text = "Bằng chứng trích xuất từ tài liệu cục bộ:\n" + "\n".join(selected_lines)
        ok, cited = verify_citations(answer_text, hits)
        return GroundedAnswer(
            mode="RETRIEVAL_ONLY_EXTRACTIVE",
            answer_vi=answer_text,
            cited_chunk_ids=cited,
            refused=False,
            citation_valid=ok,
        )
