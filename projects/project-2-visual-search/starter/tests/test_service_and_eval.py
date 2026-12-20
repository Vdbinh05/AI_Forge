"""Evaluation metrics (Recall@K, mAP, Latency) and VisualSearchService API tests."""

from __future__ import annotations

import ast
import importlib.util
import os
from pathlib import Path
import unittest

from src.api import VisualSearchService
from src.eval import average_precision_at_k, evaluate_retrieval_queries, recall_at_k

HAS_FASTAPI = importlib.util.find_spec("fastapi") is not None


class TestEvalAndService(unittest.TestCase):
    def test_recall_ap_and_map(self) -> None:
        self.assertAlmostEqual(recall_at_k(["a", "b", "c"], {"b", "d"}, k=2), 0.5)
        self.assertAlmostEqual(recall_at_k(["b", "b"], {"b", "d"}, k=2), 0.5)
        self.assertAlmostEqual(average_precision_at_k(["b", "b"], {"b", "d"}, k=2), 0.5)
        self.assertAlmostEqual(average_precision_at_k(["b", "x", "d"], {"b", "d"}, k=3), (1.0 + 2.0 / 3.0) / 2.0, places=4)

        summary = evaluate_retrieval_queries(
            predictions_by_query=[["img1", "img2", "img3"], ["img4", "img1", "img5"]],
            ground_truth_by_query=[{"img1"}, {"img1", "img5"}],
            k_values=(1, 3),
            latencies_ms=[4.0, 8.0, 12.0],
        )
        self.assertAlmostEqual(float(summary["recall@1"]), 0.5)
        self.assertAlmostEqual(float(summary["recall@3"]), 1.0)
        self.assertGreater(float(summary["map@3"]), 0.7)
        self.assertAlmostEqual(float(summary["p50_ms"]), 8.0)

    def test_service_validation_and_search(self) -> None:
        items = [
            {"item_id": "img-shoe-1", "tags": ["shoe", "red", "outdoor"], "category": "footwear"},
            {"item_id": "img-cat-1", "tags": ["cat", "indoor"], "category": "pets"},
            {"item_id": "img-shoe-2", "tags": ["shoe", "blue", "indoor"], "category": "footwear"},
        ]
        svc = VisualSearchService(items)

        bad_status, _ = svc.search_text("   ", top_k=3)
        self.assertEqual(bad_status, 422)
        bad_k_status, _ = svc.search_text("red shoe", top_k=0)
        self.assertEqual(bad_k_status, 422)

        status, body = svc.search_text("red shoe outdoor", top_k=2, category="footwear")
        self.assertEqual(status, 200)
        self.assertEqual(body["results"][0]["item_id"], "img-shoe-1")

        st_img, body_img = svc.search_image("img-shoe-1", top_k=2)
        self.assertEqual(st_img, 200)
        self.assertEqual(len(body_img["results"]), 2)
        self.assertEqual(body_img["results"][0]["item_id"], "img-shoe-2")

        missing_st, _ = svc.search_image("nonexistent", top_k=2)
        self.assertEqual(missing_st, 404)

    def test_fastapi_template_syntax_valid(self) -> None:
        ws = os.environ.get("AIFORGE_WORKSPACE_DIR")
        api_path = (Path(ws) / "src" / "api.py") if ws else (Path(__file__).resolve().parents[1] / "src" / "api.py")
        ast.parse(api_path.read_text(encoding="utf-8"))

    @unittest.skipUnless(HAS_FASTAPI, "fastapi chưa được cài đặt trong môi trường hiện tại")
    def test_optional_fastapi_routes(self) -> None:
        from fastapi.testclient import TestClient
        from src.api import create_fastapi_app

        svc = VisualSearchService([{"item_id": "i1", "tags": ["cat", "indoor"], "category": "pets"}])
        app = create_fastapi_app(svc)
        operation = app.openapi()["paths"]["/search/text"]["post"]
        self.assertIn("application/json", operation["requestBody"]["content"])

        client = TestClient(app)
        for invalid_top_k in (True, "2", 0):
            with self.subTest(top_k=invalid_top_k):
                invalid = client.post("/search/text", json={"query": "cat", "top_k": invalid_top_k})
                self.assertEqual(invalid.status_code, 422)

        res = client.post("/search/text", json={"query": "cat", "top_k": 1})
        self.assertEqual(res.status_code, 200, res.text)


if __name__ == "__main__":
    unittest.main()
