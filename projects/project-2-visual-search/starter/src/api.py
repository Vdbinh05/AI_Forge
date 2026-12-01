"""Framework-agnostic VisualSearchService & optional FastAPI endpoint template (Starter)."""

from typing import Sequence

from src.encoders import DeterministicDualEncoder


class VisualSearchService:
    """Business logic + strict request validation decoupled from HTTP transport."""

    def __init__(self, items: Sequence[dict[str, object]]) -> None:
        self.encoder = DeterministicDualEncoder()
        self.items = list(items)
        self.vectors: dict[str, list[float]] = {
            str(it["item_id"]): self.encoder.encode_image_tags(list(it.get("tags", [])))  # type: ignore[arg-type]
            for it in self.items
        }

    def validate_search_payload(self, payload: object) -> tuple[bool, int, dict[str, object]]:
        """Validate query/image_id and top_k in [1, 50]; return (ok, status_code, cleaned_or_error)."""
        # TODO(14): Kiểm tra payload là dict; top_k là int (không phải bool!) trong [1, 50];
        # query (hoặc image_id) phải là chuỗi không rỗng. Sai ràng buộc -> (False, 422, {"error": ...}).
        raise NotImplementedError("TODO(14): Hoàn thiện validate_search_payload()")

    def search_text(self, query: str, top_k: int = 5, category: str | None = None) -> tuple[int, dict[str, object]]:
        """Validate request, encode text, score cosine similarity, and return top_k hits."""
        # TODO(15): Gọi validate_search_payload, lọc theo category (nếu có), tính dot product trên vector đã chuẩn hóa L2,
        # trả về (200, {"results": [{"item_id": ..., "score": ...}], "count": ...}).
        raise NotImplementedError("TODO(15): Hoàn thiện VisualSearchService.search_text()")

    def search_image(self, item_id: str, top_k: int = 5) -> tuple[int, dict[str, object]]:
        """Find nearest neighbor images given an existing image item_id."""
        # TODO(16): Nếu item_id không tồn tại trong self.vectors -> trả về (404, {"error": ...}).
        # Ngược lại xếp hạng cosine giảm dần (loại trừ hoặc đánh dấu chính item_id truy vấn theo top_k).
        raise NotImplementedError("TODO(16): Hoàn thiện VisualSearchService.search_image()")


def create_fastapi_app(service: VisualSearchService):
    """Build real FastAPI retrieval app when `fastapi` is installed."""
    from fastapi import FastAPI, HTTPException
    from pydantic import BaseModel, Field

    # Keep function-local request annotations evaluated when the route is registered.

    class TextSearchRequest(BaseModel):
        query: str = Field(min_length=1, max_length=500)
        top_k: int = Field(default=5, ge=1, le=50, strict=True)
        category: str | None = None

    app = FastAPI(title="AI Forge Visual Search API", version="1.0.0")

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "index_backend": "exact_or_faiss_cpu"}

    @app.post("/search/text")
    def search_text_endpoint(req: TextSearchRequest) -> dict[str, object]:
        status, body = service.search_text(req.query, top_k=req.top_k, category=req.category)
        if status >= 400:
            raise HTTPException(status_code=status, detail=body.get("error", "Bad request"))
        return body

    @app.get("/search/image/{item_id}")
    def search_image_endpoint(item_id: str, top_k: int = 5) -> dict[str, object]:
        status, body = service.search_image(item_id, top_k=top_k)
        if status >= 400:
            raise HTTPException(status_code=status, detail=body.get("error", "Not found"))
        return body

    return app
