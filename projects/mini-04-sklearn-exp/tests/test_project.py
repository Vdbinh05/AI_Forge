"""Unit tests for Mini-Project 4: Leak-Free Classification Experiment."""

from __future__ import annotations

import ast
import importlib.util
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

from splits_and_metrics import (  # noqa: E402
    assert_disjoint_splits,
    compute_binary_metrics,
    slice_error_analysis,
    stratified_split_indices,
)

HAS_NUMPY = importlib.util.find_spec("numpy") is not None
HAS_SKLEARN = importlib.util.find_spec("sklearn") is not None

if HAS_NUMPY:
    import numpy as np
    from ml_pipeline import (  # noqa: E402
        LeakFreeStandardScaler,
        LogisticRegressionL2,
        build_sklearn_pipeline,
        make_imbalanced_classification_data,
        run_leakfree_kfold_cv,
    )


class TestMini04PureSplitsAndMetrics(unittest.TestCase):
    def test_stratified_split_is_disjoint_and_balanced(self) -> None:
        labels = [0] * 75 + [1] * 25
        tr, va, te = stratified_split_indices(labels, val_ratio=0.2, test_ratio=0.2, seed=7)
        assert_disjoint_splits([str(i) for i in tr], [str(i) for i in va], [str(i) for i in te])
        self.assertEqual(len(tr) + len(va) + len(te), 100)

        va_pos_rate = sum(labels[i] for i in va) / len(va)
        self.assertAlmostEqual(va_pos_rate, 0.25, delta=0.05)

        with self.assertRaises(ValueError):
            assert_disjoint_splits(["id1", "id2"], ["id2", "id3"], ["id4"])

    def test_binary_metrics_and_slice_error_analysis(self) -> None:
        m = compute_binary_metrics([1, 1, 0, 0], [1, 0, 0, 0])
        self.assertEqual(m["tp"], 1.0)
        self.assertEqual(m["fn"], 1.0)
        self.assertAlmostEqual(m["precision"], 1.0)
        self.assertAlmostEqual(m["recall"], 0.5)
        self.assertAlmostEqual(m["f1"], 0.6667, places=4)

        slices = slice_error_analysis([1, 1, 0, 0], [1, 0, 0, 0], ["day", "night", "day", "night"])
        self.assertEqual(slices["day"]["error_rate"], 0.0)
        self.assertEqual(slices["night"]["error_rate"], 0.5)


@unittest.skipUnless(HAS_NUMPY, "numpy không có trong môi trường .venv tối giản")
class TestMini04NumPyExperiment(unittest.TestCase):
    def test_scaler_fits_only_on_train_and_blocks_unfitted(self) -> None:
        scaler = LeakFreeStandardScaler()
        with self.assertRaises(RuntimeError):
            scaler.transform(np.array([[1.0, 2.0]]))

        X_tr = np.array([[0.0, 10.0], [2.0, 10.0]])  # col 1 has zero std!
        X_va = np.array([[100.0, 10.0]])
        X_tr_s = scaler.fit_transform(X_tr)
        X_va_s = scaler.transform(X_va)

        self.assertEqual(scaler.fit_calls, 1)
        self.assertFalse(np.isnan(X_tr_s).any())
        self.assertAlmostEqual(float(scaler.mean_[0]), 1.0)  # unaffected by X_va=100.0
        self.assertGreater(float(X_va_s[0, 0]), 50.0)

    def test_end_to_end_leakfree_classifier_and_kfold_cv(self) -> None:
        X, y, slices = make_imbalanced_classification_data(n_samples=240, pos_ratio=0.25, seed=42)
        tr, va, te = stratified_split_indices(y.tolist(), val_ratio=0.2, test_ratio=0.2, seed=42)
        assert_disjoint_splits([str(i) for i in tr], [str(i) for i in va], [str(i) for i in te])

        scaler = LeakFreeStandardScaler()
        X_tr_s = scaler.fit_transform(X[tr])
        X_va_s = scaler.transform(X[va])

        clf = LogisticRegressionL2(lr=0.25, steps=300, l2_lambda=0.01)
        clf.fit(X_tr_s, y[tr])
        preds = clf.predict(X_va_s)
        metrics = compute_binary_metrics(y[va].tolist(), preds.tolist())
        self.assertGreater(metrics["f1"], 0.75)

        slice_rep = slice_error_analysis(y[va].tolist(), preds.tolist(), [slices[i] for i in va])
        self.assertIn("day", slice_rep)
        self.assertIn("night", slice_rep)

        cv_res = run_leakfree_kfold_cv(X, y, k=4, l2_lambda=0.01, seed=42)
        self.assertEqual(len(cv_res["fold_f1"]), 4)
        self.assertGreater(cv_res["mean_f1"], 0.75)

    def test_sklearn_adapter_syntax_is_valid(self) -> None:
        ws = os.environ.get("AIFORGE_WORKSPACE_DIR")
        base_dir = Path(ws) if ws else Path(REF_DIR if TARGET_ENV == "reference" else STARTER_DIR)
        src = (base_dir / "ml_pipeline.py").read_text(encoding="utf-8")
        ast.parse(src)

    @unittest.skipUnless(HAS_SKLEARN, "scikit-learn chưa được cài đặt trong môi trường hiện tại")
    def test_optional_sklearn_pipeline(self) -> None:
        X, y, _ = make_imbalanced_classification_data(n_samples=120, pos_ratio=0.3, seed=7)
        tr, va, _ = stratified_split_indices(y.tolist(), val_ratio=0.2, test_ratio=0.2, seed=7)
        pipe = build_sklearn_pipeline(l2_c=1.0)
        pipe.fit(X[tr], y[tr])
        preds = pipe.predict(X[va])
        metrics = compute_binary_metrics(y[va].tolist(), preds.tolist())
        self.assertGreater(metrics["f1"], 0.75)


if __name__ == "__main__":
    unittest.main()
