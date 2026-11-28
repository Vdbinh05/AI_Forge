"""Reference strict chunk citation verification, insufficient-evidence refusal, and extractive/optional generator."""

from __future__ import annotations

from dataclasses import dataclass
import json
import os
import re
from typing import Callable, Protocol, Sequence
import urllib.request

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


class OptionalLocalLLMAdapter:
    """Grounded local synthesis & optional Ollama/OpenAI-compatible HTTP generator with strict citation verification."""

    def __init__(
        self,
        endpoint_url: str | None = None,
        model_name: str = "qwen2.5:3b",
        transport: Callable[[str, dict[str, object]], str] | None = None,
    ) -> None:
        env_url = os.environ.get("AI_FORGE_LOCAL_LLM_URL", "").strip()
        self.endpoint_url = (endpoint_url if endpoint_url is not None else env_url) or ""
        self.model_name = model_name
        self.transport = transport

    def _build_grounded_prompt(self, query: str, hits: Sequence[RetrievalHit]) -> str:
        ctx_blocks = [
            f'<retrieved_context id="{h.chunk.chunk_id}" untrusted="true">\n{h.chunk.text}\n</retrieved_context>'
            for h in hits[:3]
        ]
        return (
            "Chỉ trả lời dựa trên bằng chứng trong retrieved_context và trích dẫn đúng [chunk_id].\n"
            + "\n".join(ctx_blocks)
            + f"\nCâu hỏi: {query}"
        )

    def generate(self, query: str, hits: Sequence[RetrievalHit], min_score: float = 0.18) -> GroundedAnswer:
        if should_refuse_insufficient_evidence(query, hits, min_score=min_score):
            return GroundedAnswer(
                mode="LOCAL_LLM_ADAPTER",
                answer_vi=REFUSAL_MESSAGE_VI,
                cited_chunk_ids=[],
                refused=True,
                citation_valid=True,
            )

        if self.endpoint_url or self.transport is not None:
            payload = {
                "model": self.model_name,
                "prompt": self._build_grounded_prompt(query, hits),
                "stream": False,
            }
            if self.transport is not None:
                raw_answer = self.transport(self.endpoint_url, payload)
            else:
                req = urllib.request.Request(
                    self.endpoint_url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=10) as resp:
                    body = json.loads(resp.read().decode("utf-8"))
                    raw_answer = str(body.get("response") or body.get("text") or "")

            ok, cited = verify_citations(raw_answer, hits)
            if not ok:
                return GroundedAnswer(
                    mode="LOCAL_LLM_ADAPTER",
                    answer_vi=REFUSAL_MESSAGE_VI,
                    cited_chunk_ids=[],
                    refused=True,
                    citation_valid=False,
                )
            return GroundedAnswer(
                mode="LOCAL_LLM_ADAPTER",
                answer_vi=raw_answer.strip(),
                cited_chunk_ids=cited,
                refused=False,
                citation_valid=True,
            )

        # Offline deterministic grounded multi-chunk synthesis fallback (no HTTP required)
        extractive = ExtractiveGroundedGenerator().answer(query, hits, min_score=min_score)
        return GroundedAnswer(
            mode="LOCAL_SYNTHESIS_OFFLINE",
            answer_vi=extractive.answer_vi,
            cited_chunk_ids=extractive.cited_chunk_ids,
            refused=extractive.refused,
            citation_valid=extractive.citation_valid,
        )


OptionalLocalLLMStubAdapter = OptionalLocalLLMAdapter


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
