"""Unit tests for Mini-Project 3: Linear Algebra & GD Engine."""

from __future__ import annotations

import importlib.util
import math
import os
from pathlib import Path
import sys
import unittest

PROJECT_ROOT = Path(__file__).resolve().parents[1]
TARGET_ENV = os.environ.get("AIFORGE_TARGET", "").strip().lower()
RESOLVED_SYS_PATH = {str(Path(p).resolve()) for p in sys.path if p}
REF_DIR = str((PROJECT_ROOT / "reference").resolve())
STARTER_DIR = str((PROJECT_ROOT / "starter").resolve())

WORKSPACE_ENV = os.environ.get("AIFORGE_WORKSPACE_DIR", "").strip()
if WORKSPACE_ENV:
    sys.path.insert(0, str(Path(WORKSPACE_ENV).resolve()))
elif TARGET_ENV == "reference":
    sys.path.insert(0, REF_DIR)
elif TARGET_ENV == "starter":
    sys.path.insert(0, STARTER_DIR)
elif REF_DIR not in RESOLVED_SYS_PATH and STARTER_DIR not in RESOLVED_SYS_PATH:
    sys.path.insert(0, STARTER_DIR)

from pure_engine import (  # noqa: E402
    cosine_similarity_py,
    dot_py,
    l2_norm_py,
    ridge_gd_1d_py,
    stable_softmax_py,
)

HAS_NUMPY = importlib.util.find_spec("numpy") is not None
if HAS_NUMPY:
    import numpy as np
    from numpy_engine import (  # noqa: E402
        cosine_similarity_matrix,
        cross_entropy_from_logits,
        finite_difference_grad,
        fit_ridge_gd,
        l2_normalize_rows,
        orthogonal_projection,
        ridge_loss_and_grad,
        stable_softmax_batch,
    )


class TestMini03PureEngine(unittest.TestCase):
    def test_dot_norm_and_cosine_py(self) -> None:
        self.assertAlmostEqual(dot_py([1.0, 2.0, 3.0], [4.0, -5.0, 6.0]), 12.0)
        self.assertAlmostEqual(l2_norm_py([3.0, 4.0]), 5.0)
        self.assertAlmostEqual(cosine_similarity_py([1.0, 0.0], [1.0, 0.0]), 1.0)
        self.assertAlmostEqual(cosine_similarity_py([1.0, 0.0], [0.0, 5.0]), 0.0)
        self.assertAlmostEqual(cosine_similarity_py([0.0, 0.0], [1.0, 2.0]), 0.0)
        with self.assertRaises(ValueError):
            dot_py([1.0], [1.0, 2.0])

    def test_stable_softmax_and_gd_py(self) -> None:
        probs = stable_softmax_py([1000.0, 1001.0, 999.0])
        self.assertAlmostEqual(sum(probs), 1.0, places=6)
        self.assertTrue(all(math.isfinite(p) for p in probs))
        self.assertGreater(probs[1], probs[0])

        w, hist = ridge_gd_1d_py([1.0, 2.0, 3.0], [2.0, 4.0, 6.0], lr=0.05, steps=250, l2_lambda=0.0)
        self.assertAlmostEqual(w, 2.0, places=3)
        self.assertLess(hist[-1], hist[0])


@unittest.skipUnless(HAS_NUMPY, "numpy không có trong môi trường .venv hiện tại")
class TestMini03NumPyEngine(unittest.TestCase):
    def test_l2_normalize_and_cosine_matrix(self) -> None:
        X = np.array([[3.0, 4.0], [0.0, 0.0], [1.0, -1.0]])
        Xn = l2_normalize_rows(X)
        self.assertTrue(np.allclose(Xn[0], [0.6, 0.8]))
        self.assertTrue(np.allclose(Xn[1], [0.0, 0.0]))
        self.assertFalse(np.isnan(Xn).any())

        sim = cosine_similarity_matrix(np.array([[1.0, 0.0], [0.0, 1.0]]), np.array([[1.0, 0.0], [-1.0, 0.0]]))
        self.assertAlmostEqual(float(sim[0, 0]), 1.0)
        self.assertAlmostEqual(float(sim[0, 1]), -1.0)
        self.assertAlmostEqual(float(sim[1, 0]), 0.0)

    def test_projection_and_softmax_ce(self) -> None:
        proj = orthogonal_projection(np.array([3.0, 4.0]), np.array([1.0, 0.0]))
        self.assertTrue(np.allclose(proj, [3.0, 0.0]))
        with self.assertRaises(ValueError):
            orthogonal_projection(np.array([1.0, 2.0]), np.array([0.0, 0.0]))

        logits = np.array([[1000.0, 1001.0, 999.0], [2.0, 1.0, 0.0]])
        probs = stable_softmax_batch(logits)
        self.assertFalse(np.isnan(probs).any())
        self.assertTrue(np.allclose(probs.sum(axis=1), [1.0, 1.0]))

        ce = cross_entropy_from_logits(logits, np.array([1, 0]))
        self.assertGreater(ce, 0.0)
        self.assertLess(ce, 1.0)

    def test_analytical_gradient_matches_finite_difference_and_converges(self) -> None:
        rng = np.random.default_rng(42)
        X = rng.normal(size=(40, 3))
        true_w = np.array([1.5, -2.0, 0.5])
        y = X @ true_w
        w_probe = np.array([0.3, -0.7, 1.1])

        _, grad_analytic = ridge_loss_and_grad(X, y, w_probe, l2_lambda=0.25)
        grad_num = finite_difference_grad(lambda w: ridge_loss_and_grad(X, y, w, l2_lambda=0.25)[0], w_probe)
        self.assertLess(float(np.max(np.abs(grad_analytic - grad_num))), 1e-6)

        w_fit, hist = fit_ridge_gd(X, y, lr=0.1, steps=200, l2_lambda=0.0)
        self.assertLess(hist[-1], 1e-6)
        self.assertTrue(np.allclose(w_fit, true_w, atol=1e-2))


if __name__ == "__main__":
    unittest.main()
