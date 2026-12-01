"""Reference framework-agnostic VisualSearchService & optional FastAPI endpoint template."""

from typing import Sequence

from src.encoders import DeterministicDualEncoder


class VisualSearchService:
    def __init__(self, items: Sequence[dict[str, object]]) -> None:
        self.encoder = DeterministicDualEncoder()
        self.items = list(items)
        self.item_map = {str(it["item_id"]): it for it in self.items}
        self.vectors: dict[str, list[float]] = {
            str(it["item_id"]): self.encoder.encode_image_tags(list(it.get("tags", [])))  # type: ignore[arg-type]
            for it in self.items
        }

    def validate_search_payload(self, payload: object) -> tuple[bool, int, dict[str, object]]:
        if not isinstance(payload, dict):
            return False, 400, {"error": "Payload phải là một JSON object."}
        top_k = payload.get("top_k", 5)
        if not isinstance(top_k, int) or isinstance(top_k, bool) or not (1 <= top_k <= 50):
            return False, 422, {"error": "'top_k' phải là số nguyên trong đoạn [1, 50]."}
        query = payload.get("query")
        image_id = payload.get("image_id")
        if query is not None:
            if not isinstance(query, str) or not query.strip():
                return False, 422, {"error": "'query' không được để trống."}
            return True, 200, {"query": query.strip(), "top_k": top_k}
        if image_id is not None:
            if not isinstance(image_id, str) or not image_id.strip():
                return False, 422, {"error": "'image_id' không được để trống."}
            return True, 200, {"image_id": image_id.strip(), "top_k": top_k}
        return False, 422, {"error": "Phải cung cấp 'query' hoặc 'image_id'."}

    def search_text(self, query: str, top_k: int = 5, category: str | None = None) -> tuple[int, dict[str, object]]:
        ok, status, parsed = self.validate_search_payload({"query": query, "top_k": top_k})
        if not ok:
            return status, parsed

        q_vec = self.encoder.encode_text(str(parsed["query"]))
        k = int(parsed["top_k"])  # type: ignore[arg-type]
        cat_filter = category.strip().lower() if isinstance(category, str) and category.strip() else None

        scored: list[tuple[str, float]] = []
        for item in self.items:
            if cat_filter is not None and str(item.get("category", "")).strip().lower() != cat_filter:
                continue
            iid = str(item["item_id"])
            score = sum(a * b for a, b in zip(q_vec, self.vectors[iid]))
            scored.append((iid, round(score, 6)))

        scored.sort(key=lambda pair: (-pair[1], pair[0]))
        hits = [{"item_id": iid, "score": sc} for iid, sc in scored[:k]]
        return 200, {"results": hits, "count": len(hits)}

    def search_image(self, item_id: str, top_k: int = 5) -> tuple[int, dict[str, object]]:
        ok, status, parsed = self.validate_search_payload({"image_id": item_id, "top_k": top_k})
        if not ok:
            return status, parsed

        target_id = str(parsed["image_id"])
        if target_id not in self.vectors:
            return 404, {"error": f"Không tìm thấy item_id: {target_id}"}

        q_vec = self.vectors[target_id]
        k = int(parsed["top_k"])  # type: ignore[arg-type]
        scored: list[tuple[str, float]] = []
        for iid, vec in self.vectors.items():
            if iid == target_id:
                continue
            score = sum(a * b for a, b in zip(q_vec, vec))
            scored.append((iid, round(score, 6)))

        scored.sort(key=lambda pair: (-pair[1], pair[0]))
        hits = [{"item_id": iid, "score": sc} for iid, sc in scored[:k]]
        return 200, {"query_item_id": target_id, "results": hits, "count": len(hits)}


def create_fastapi_app(service: VisualSearchService):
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
