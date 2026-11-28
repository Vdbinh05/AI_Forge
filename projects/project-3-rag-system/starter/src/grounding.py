"""Strict chunk citation verification, insufficient-evidence refusal, and optional generator adapter (Starter)."""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Protocol, Sequence

from src.retriever import RetrievalHit, tokenize

REFUSAL_MESSAGE_VI = "Không đủ bằng chứng trong tài liệu đã truy xuất để trả lời câu hỏi này."


@dataclass(frozen=True)
class GroundedAnswer:
    mode: str
    answer_vi: str
    cited_chunk_ids: list[str]
    refused: bool
    citation_valid: bool


class BaseGeneratorAdapter(Protocol):
    def generate(self, query: str, hits: Sequence[RetrievalHit]) -> str: ...


def verify_citations(answer_text: str, retrieved_hits: Sequence[RetrievalHit]) -> tuple[bool, list[str]]:
    """Extract [chunk_id] citations and verify every single one exists in retrieved_hits."""
    # TODO(6): Tìm tất cả thẻ `[doc_id#c0]` trong `answer_text`; bắt buộc phải có ít nhất 1 citation
    # và MỌI citation phải thuộc tập chunk_id vừa truy xuất. Trả về (is_valid, unique_cited_ids).
    raise NotImplementedError("TODO(6): Hoàn thiện verify_citations()")


def should_refuse_insufficient_evidence(
    query: str,
    hits: Sequence[RetrievalHit],
    min_score: float = 0.18,
) -> bool:
    """Return True when no retrieved chunk provides sufficient grounded evidence."""
    # TODO(7): Trả về True nếu hits rỗng, điểm cao nhất < min_score, hoặc không có token nội dung nào khớp.
    raise NotImplementedError("TODO(7): Hoàn thiện should_refuse_insufficient_evidence()")


class ExtractiveGroundedGenerator:
    """Zero-paid-API extractive answer builder strictly grounded in retrieved chunks."""

    def answer(self, query: str, hits: Sequence[RetrievalHit], min_score: float = 0.18) -> GroundedAnswer:
        # TODO(8): Nếu should_refuse_insufficient_evidence(...) -> trả về GroundedAnswer(refused=True, ...).
        # Ngược lại chọn tối đa 2 câu liên quan nhất từ top hits, gắn `[chunk_id]` vào cuối câu,
        # và kiểm tra lại bằng verify_citations().
        raise NotImplementedError("TODO(8): Hoàn thiện ExtractiveGroundedGenerator.answer()")


class OptionalLocalLLMAdapter:
    """Grounded local synthesis & optional Ollama/OpenAI-compatible generator with strict citation verification."""

    def __init__(self, endpoint_url: str | None = None, model_name: str = "qwen2.5:3b", transport=None) -> None:
        self.endpoint_url = endpoint_url or ""
        self.model_name = model_name
        self.transport = transport

    def generate(self, query: str, hits: Sequence[RetrievalHit], min_score: float = 0.18) -> GroundedAnswer:
        # TODO(13): Gọi endpoint cục bộ (hoặc fallback tổng hợp từ ExtractiveGroundedGenerator khi offline),
        # bắt buộc đi qua should_refuse_insufficient_evidence và verify_citations trước khi trả về.
        raise NotImplementedError("TODO(13): Hoàn thiện OptionalLocalLLMAdapter.generate()")


OptionalLocalLLMStubAdapter = OptionalLocalLLMAdapter
