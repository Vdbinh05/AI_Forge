"""Retrieval, L2 normalization, Cosine-vs-L2 equivalence, and FAISS adapter tests."""

from __future__ import annotations

import importlib.util
import sys
import types
import unittest
from unittest.mock import patch

from src.encoders import (
    DeterministicDualEncoder,
    OpenCLIPEncoder,
    cosine_vs_l2_squared_identity,
    l2_normalize_py,
)

HAS_NUMPY = importlib.util.find_spec("numpy") is not None
HAS_FAISS = importlib.util.find_spec("faiss") is not None

if HAS_NUMPY:
    import numpy as np
    from src.encoders import l2_normalize_numpy
    from src.indexing import ExactNumpyIndex, FaissIndexAdapter, build_milvus_collection_spec


class TestRetrievalMathPure(unittest.TestCase):
    def test_l2_normalize_and_cosine_l2_identity(self) -> None:
        unit = l2_normalize_py([3.0, 4.0])
        self.assertAlmostEqual(unit[0], 0.6, places=6)
        self.assertAlmostEqual(unit[1], 0.8, places=6)
        self.assertEqual(l2_normalize_py([0.0, 0.0]), [0.0, 0.0])

        id_res = cosine_vs_l2_squared_identity([2.0, 1.0, -1.0], [1.0, 3.0, 2.0])
        self.assertLess(id_res["abs_diff"], 1e-9)

    def test_dual_encoder_text_and_tags_alignment(self) -> None:
        enc = DeterministicDualEncoder()
        q_vec = enc.encode_text("red shoe outdoor")
        match_vec = enc.encode_image_tags(["shoe", "red", "outdoor"])
        miss_vec = enc.encode_image_tags(["cat", "indoor"])
        sim_match = sum(a * b for a, b in zip(q_vec, match_vec))
        sim_miss = sum(a * b for a, b in zip(q_vec, miss_vec))
        self.assertGreater(sim_match, sim_miss)

    def test_openclip_encoder_adapter_normalizes_outputs(self) -> None:
        class _FakeTensor:
            def __init__(self, vals):
                self._vals = vals
            def to(self, _dev):
                return self
            def unsqueeze(self, _dim):
                return self
            def detach(self):
                return self
            def cpu(self):
                return self
            def tolist(self):
                return self._vals
            def __getitem__(self, idx):
                return _FakeTensor(self._vals[idx])

        class _FakeModel:
            def eval(self):
                return self
            def encode_text(self, _toks):
                return _FakeTensor([[3.0, 4.0, 0.0, 0.0]])
            def encode_image(self, _img):
                return _FakeTensor([[0.0, 6.0, 8.0, 0.0]])

        class _NoGrad:
            def __enter__(self):
                return self
            def __exit__(self, *_a):
                return False

        fake_clip = types.SimpleNamespace(
            create_model_and_transforms=lambda *_a, **_kw: (_FakeModel(), None, lambda img: _FakeTensor(img)),
            get_tokenizer=lambda *_a: (lambda texts: _FakeTensor([[1, 2]])),
        )
        fake_torch = types.SimpleNamespace(no_grad=lambda: _NoGrad())

        with patch.dict(sys.modules, {"open_clip": fake_clip, "torch": fake_torch}):
            enc = OpenCLIPEncoder(model_name="ViT-B-32", device="cpu")
            tv = enc.encode_text("red car")
            iv = enc.encode_image([[1.0]])
            self.assertAlmostEqual(sum(x * x for x in tv), 1.0, places=6)
            self.assertAlmostEqual(sum(x * x for x in iv), 1.0, places=6)
            self.assertAlmostEqual(tv[0], 0.6, places=6)
            self.assertAlmostEqual(iv[2], 0.8, places=6)


@unittest.skipUnless(HAS_NUMPY, "numpy chưa được cài đặt trong .venv tối giản")
class TestIndexingNumPyAndFaiss(unittest.TestCase):
    def test_exact_knn_cosine_equals_l2_ranking_when_normalized(self) -> None:
        rng = np.random.default_rng(7)
        raw_bank = rng.normal(size=(25, 16))
        # Scale rows wildly to prove L2 normalization is essential before L2-vs-Cosine equivalence!
        scales = np.linspace(0.2, 20.0, 25).reshape(-1, 1)
        bank = raw_bank * scales
        ids = [f"img_{i:02d}" for i in range(25)]

        idx = ExactNumpyIndex()
        idx.add(ids, bank)
        q = rng.normal(size=(16,)) * 5.0

        top_cos = [item_id for item_id, _ in idx.search(q, top_k=5)]
        top_l2 = [item_id for item_id, _ in idx.search_by_l2_distance(q, top_k=5)]
        self.assertEqual(top_cos, top_l2)
        self.assertGreater(idx.memory_bytes(), 0)

    def test_milvus_spec_helper(self) -> None:
        spec = build_milvus_collection_spec("demo_images", dim=512)
        self.assertEqual(spec["metric_type"], "COSINE")
        self.assertEqual(spec["index_type"], "HNSW")

    @unittest.skipUnless(HAS_FAISS, "faiss-cpu chưa được cài đặt trong môi trường hiện tại")
    def test_optional_faiss_matches_exact_knn(self) -> None:
        rng = np.random.default_rng(11)
        bank = l2_normalize_numpy(rng.normal(size=(32, 8)))
        ids = [f"item_{i}" for i in range(32)]
        exact = ExactNumpyIndex()
        exact.add(ids, bank)

        faiss_idx = FaissIndexAdapter(dim=8, index_type="flat_ip")
        faiss_idx.build(ids, bank)

        q = l2_normalize_numpy(rng.normal(size=(1, 8)))[0]
        self.assertEqual(
            [x[0] for x in exact.search(q, top_k=5)],
            [x[0] for x in faiss_idx.search(q, top_k=5)],
        )


if __name__ == "__main__":
    unittest.main()
