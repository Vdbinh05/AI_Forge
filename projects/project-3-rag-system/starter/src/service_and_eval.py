"""Two-axis RAG evaluation (Recall@K/MRR vs Citation Precision/Faithfulness/Refusal) & FastAPI endpoint (Starter)."""

import time
from typing import Sequence

from src.grounding import ExtractiveGroundedGenerator
from src.retriever import HybridBM25Retriever
from src.security import SimpleRateLimiter, detect_prompt_injection, format_safe_log_event, sanitize_untrusted_context


def evaluate_rag_suite(cases: Sequence[dict[str, object]]) -> dict[str, float]:
    """Compute Retrieval Recall, MRR, Citation Precision, Faithfulness, and Refusal Accuracy."""
    # TODO(13): Tách 2 nhóm:
    # - answerable=True: tính retrieval_recall, mrr (1 / (rank + 1)), citation_precision, faithfulness (sum(claims)/len(claims))
    # - answerable=False: tính refusal_acc trên số câu hệ thống từ chối đúng.
    raise NotImplementedError("TODO(13): Hoàn thiện evaluate_rag_suite()")


class RAGService:
    """Framework-agnostic RAG orchestration service with security guards and logging."""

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
        """Handle rate limiting, input validation, retrieval, injection sanitization, grounding, and safe logging."""
        # TODO(14):
        # 1. Kiểm tra rate limit -> nếu vượt ngưỡng trả về (429, {"error": ...}).
        # 2. Kiểm tra question không rỗng/quá dài (<= 500 ký tự) và 1 <= top_k <= 10 -> sai trả về (422, ...).
        # 3. Truy xuất top_k, quét injection trên question + từng chunk qua sanitize_untrusted_context().
        # 4. Gọi self.generator.answer(question, hits, min_score=min_score).
        # 5. Ghi structured log đã redact PII vào self.logs và trả về (200, response_dict).
        raise NotImplementedError("TODO(14): Hoàn thiện RAGService.query()")


def create_fastapi_app(service: RAGService):
    """Build real FastAPI RAG app when `fastapi` is installed."""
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
