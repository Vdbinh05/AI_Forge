"""Reference two-axis RAG evaluation & FastAPI endpoint."""

import time
from typing import Sequence

from src.grounding import ExtractiveGroundedGenerator
from src.retriever import HybridBM25Retriever
from src.security import (
    SimpleRateLimiter,
    detect_prompt_injection,
    format_safe_log_event,
    sanitize_untrusted_context,
)


def evaluate_rag_suite(cases: Sequence[dict[str, object]]) -> dict[str, float]:
    if not cases:
        raise ValueError("cases không được rỗng.")
    recalls: list[float] = []
    mrrs: list[float] = []
    cite_precs: list[float] = []
    faiths: list[float] = []
    unans_total = 0
    unans_refused = 0

    for case in cases:
        if case.get("answerable", True):
            gt = str(case["gold_chunk"])
            preds = [str(x) for x in case.get("retrieved_chunks", [])]  # type: ignore[union-attr]
            recalls.append(1.0 if gt in preds else 0.0)
            mrrs.append((1.0 / (preds.index(gt) + 1)) if gt in preds else 0.0)

            cited = [str(x) for x in case.get("cited_chunks", [])]  # type: ignore[union-attr]
            if cited:
                valid_cites = sum(1 for c in cited if c in preds)
                cite_precs.append(valid_cites / len(cited))
            else:
                cite_precs.append(0.0)

            claims = list(case.get("claims_supported", []))  # type: ignore[arg-type]
            faiths.append((sum(1 for c in claims if c) / len(claims)) if claims else 0.0)
        else:
            unans_total += 1
            if case.get("system_refused"):
                unans_refused += 1

    return {
        "retrieval_recall": round(sum(recalls) / len(recalls), 4) if recalls else 0.0,
        "mrr": round(sum(mrrs) / len(mrrs), 4) if mrrs else 0.0,
        "citation_precision": round(sum(cite_precs) / len(cite_precs), 4) if cite_precs else 0.0,
        "faithfulness": round(sum(faiths) / len(faiths), 4) if faiths else 0.0,
        "refusal_acc": round(unans_refused / max(unans_total, 1), 4),
    }


class RAGService:
    def __init__(self, retriever: HybridBM25Retriever, max_requests_per_client: int = 20) -> None:
        self.retriever = retriever
        self.generator = ExtractiveGroundedGenerator()
        self.limiter = SimpleRateLimiter(max_requests=max_requests_per_client)
        self.logs: list[str] = []

    def query(
        self,
        question: str,
        top_k: int = 3,
        client_ip: str = "127.0.0.1",
        min_score: float = 0.18,
    ) -> tuple[int, dict[str, object]]:
        t0 = time.perf_counter()
        if not self.limiter.allow(client_ip):
            return 429, {"error": "Vượt quá giới hạn tần suất truy vấn (Rate limit exceeded)."}

        if not isinstance(question, str) or not question.strip() or len(question) > 500:
            return 422, {"error": "Câu hỏi phải là chuỗi dài 1..500 ký tự."}
        if not isinstance(top_k, int) or isinstance(top_k, bool) or not (1 <= top_k <= 10):
            return 422, {"error": "top_k phải là số nguyên trong đoạn [1, 10]."}

        inj_flags = list(detect_prompt_injection(question))
        hits = self.retriever.retrieve(question, top_k=top_k)

        sanitized_contexts: list[str] = []
        for hit in hits:
            wrapped, chunk_flags = sanitize_untrusted_context(hit.chunk.text, hit.chunk.chunk_id)
            sanitized_contexts.append(wrapped)
            for fl in chunk_flags:
                if fl not in inj_flags:
                    inj_flags.append(fl)

        ans = self.generator.answer(question, hits, min_score=min_score)
        latency_ms = (time.perf_counter() - t0) * 1000.0
        self.logs.append(format_safe_log_event(client_ip, question, ans.refused, inj_flags, latency_ms))

        return 200, {
            "mode": ans.mode,
            "answer_vi": ans.answer_vi,
            "cited_chunk_ids": ans.cited_chunk_ids,
            "refused": ans.refused,
            "citation_valid": ans.citation_valid,
            "injection_flags": inj_flags,
            "sanitized_contexts": sanitized_contexts,
        }


def create_fastapi_app(service: RAGService):
    from fastapi import FastAPI, HTTPException, Request
    from pydantic import BaseModel, Field

    # Keep function-local request annotations evaluated when the route is registered.

    class RagQueryRequest(BaseModel):
        question: str = Field(min_length=1, max_length=500)
        top_k: int = Field(default=3, ge=1, le=10, strict=True)

    app = FastAPI(title="AI Forge Grounded RAG API", version="1.0.0")

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "mode": "RETRIEVAL_ONLY_EXTRACTIVE"}

    @app.post("/query")
    def query_endpoint(req: RagQueryRequest, request: Request) -> dict[str, object]:
        ip = request.client.host if request.client else "127.0.0.1"
        status, body = service.query(req.question, top_k=req.top_k, client_ip=ip)
        if status >= 400:
            raise HTTPException(status_code=status, detail=body.get("error", "Request rejected"))
        return body

    return app
