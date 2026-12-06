"""Unit tests for University Research Extension statistical & slice-bias utilities."""

from __future__ import annotations

import json
import os
from pathlib import Path
import sys
import tempfile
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

from research_eval import (  # noqa: E402
    bootstrap_confidence_interval,
    compute_slice_bias_gap,
    paired_seed_delta,
    summarize_seed_runs,
)


class TestResearchExtensionTools(unittest.TestCase):
    def test_seed_summary_and_paired_delta(self) -> None:
        s = summarize_seed_runs([0.80, 0.82, 0.84])
        self.assertAlmostEqual(s["mean"], 0.82, places=4)
        self.assertAlmostEqual(s["std"], 0.02, places=4)

        delta = paired_seed_delta([0.70, 0.72, 0.74], [0.75, 0.77, 0.79])
        self.assertAlmostEqual(delta["mean_delta"], 0.05, places=4)
        self.assertAlmostEqual(delta["std_delta"], 0.0, places=4)

    def test_bootstrap_ci_and_slice_bias_gap(self) -> None:
        mean, lo, hi = bootstrap_confidence_interval([0.0, 1.0, 1.0, 1.0, 0.0, 1.0, 1.0, 1.0], n_resamples=300, seed=7)
        self.assertAlmostEqual(mean, 0.75)
        self.assertLessEqual(lo, mean)
        self.assertGreaterEqual(hi, mean)

        records = [
            *[{"slice": "aligned_bg", "pred": 1, "label": 1} for _ in range(9)],
            {"slice": "aligned_bg", "pred": 0, "label": 1},
            {"slice": "counter_bg", "pred": 1, "label": 1},
            {"slice": "counter_bg", "pred": 0, "label": 1},
            {"slice": "counter_bg", "pred": 0, "label": 1},
            {"slice": "counter_bg", "pred": 0, "label": 1},
        ]
        res = compute_slice_bias_gap(records)
        self.assertAlmostEqual(float(res["worst_group_acc"]), 0.25)
        self.assertAlmostEqual(float(res["bias_gap"]), 0.65)

    def test_multi_seed_ablation_runner_emits_results(self) -> None:
        from run_ablation import quantize_symmetric_int8, run_multi_seed_ablation

        q_int8, scale, dequant = quantize_symmetric_int8([-1.27, 0.0, 0.635, 1.27])
        self.assertEqual(q_int8, [-127, 0, 64, 127])
        self.assertAlmostEqual(scale, 0.01, places=6)
        self.assertLess(max(abs(a - b) for a, b in zip([-1.27, 0.0, 0.635, 1.27], dequant)), 0.01)

        with tempfile.TemporaryDirectory() as tmp:
            out_file = Path(tmp) / "ablation_results.json"
            report = run_multi_seed_ablation(seeds=[7, 21, 42], output_path=out_file)
            self.assertTrue(out_file.exists())
            loaded = json.loads(out_file.read_text(encoding="utf-8"))
            self.assertEqual(loaded["seeds"], [7, 21, 42])
            self.assertIn("paired_delta_accuracy", report)
            self.assertEqual(float(report["quantization_memory_compression_x"]), 4.0)
            self.assertGreaterEqual(float(report["ablation_summary"]["mean"]), float(report["baseline_summary"]["mean"]))
            self.assertGreater(float(report["paired_delta_worst_group"]["mean_delta"]), 0.0)

            factorial = report["factorial_2x2"]
            arms = factorial["arms"]
            expected_arms = (
                "global_pool_fp32_shortcut_prone",
                "global_pool_int8_quant",
                "spatial_focus_l2norm_fp32",
                "spatial_focus_l2norm_int8_quant",
            )
            for arm_name in expected_arms:
                self.assertIn(arm_name, arms)
                arm = arms[arm_name]
                self.assertEqual(len(arm["runs"]), 3)
                self.assertIn("mean", arm["summary"])
                self.assertIn("mean", arm["worst_group_summary"])

            self.assertEqual(arms["global_pool_fp32_shortcut_prone"]["feature_extraction"], "global_pool")
            self.assertEqual(arms["global_pool_fp32_shortcut_prone"]["precision"], "fp32")
            self.assertEqual(arms["global_pool_int8_quant"]["feature_extraction"], "global_pool")
            self.assertEqual(arms["global_pool_int8_quant"]["precision"], "int8_quant")
            self.assertEqual(arms["spatial_focus_l2norm_fp32"]["feature_extraction"], "spatial_focus_l2norm")
            self.assertEqual(arms["spatial_focus_l2norm_fp32"]["precision"], "fp32")
            self.assertEqual(arms["spatial_focus_l2norm_int8_quant"]["feature_extraction"], "spatial_focus_l2norm")
            self.assertEqual(arms["spatial_focus_l2norm_int8_quant"]["precision"], "int8_quant")

            effects = factorial["effects"]
            # Verify paired_seed_delta follows (variant - baseline) sign convention
            expected_repr_acc = float(arms["spatial_focus_l2norm_fp32"]["summary"]["mean"]) - float(
                arms["global_pool_fp32_shortcut_prone"]["summary"]["mean"]
            )
            self.assertAlmostEqual(
                float(effects["representation_effect_fp32_acc"]["mean_delta"]),
                expected_repr_acc,
                places=4,
            )
            self.assertGreater(float(effects["representation_effect_fp32_worst_group"]["mean_delta"]), 0.0)

            expected_quant_spatial_acc = float(arms["spatial_focus_l2norm_int8_quant"]["summary"]["mean"]) - float(
                arms["spatial_focus_l2norm_fp32"]["summary"]["mean"]
            )
            self.assertAlmostEqual(
                float(effects["quantization_effect_spatial_acc"]["mean_delta"]),
                expected_quant_spatial_acc,
                places=4,
            )

            expected_quant_global_acc = float(arms["global_pool_int8_quant"]["summary"]["mean"]) - float(
                arms["global_pool_fp32_shortcut_prone"]["summary"]["mean"]
            )
            self.assertAlmostEqual(
                float(effects["quantization_effect_global_acc"]["mean_delta"]),
                expected_quant_global_acc,
                places=4,
            )

            import run_ablation as ablation_mod

            if TARGET_ENV == "reference":
                self.assertTrue(hasattr(ablation_mod, "run_boundary_noise_stress_ablation"))
                self.assertIn("boundary_noise_stress_2x2", report)
            if hasattr(ablation_mod, "run_boundary_noise_stress_ablation"):
                stress = ablation_mod.run_boundary_noise_stress_ablation(seeds=[7, 21, 42, 77, 99])
                self.assertLess(float(stress["fp32_invariance_max_abs_diff"]), 1e-12)
                s_arms = stress["arms"]
                self.assertGreater(float(s_arms["spatial_focus_l2norm_fp32"]["summary"]["std"]), 0.0)
                self.assertGreater(float(s_arms["spatial_focus_l2norm_int8_quant"]["summary"]["std"]), 0.0)
                self.assertLess(float(stress["effects"]["quantization_effect_spatial_acc"]["mean_delta"]), 0.0)
                self.assertGreater(
                    float(stress["effects"]["representation_effect_fp32_worst_group"]["mean_delta"]), 0.0
                )

    def test_four_research_blueprints_json_present(self) -> None:
        data = json.loads((PROJECT_ROOT / "research_blueprints.json").read_text(encoding="utf-8"))
        self.assertEqual(len(data["blueprints"]), 4)
        for bp in data["blueprints"]:
            for key in (
                "id",
                "researchQuestionVi",
                "literatureBackgroundVi",
                "hypothesisVi",
                "datasetVi",
                "baselinesVi",
                "experimentalDesignVi",
                "metricsVi",
                "resourceEstimateVi",
                "confoundersVi",
                "reproducibilityVi",
                "limitationsVi",
                "realResearchVsRunningLoraVi",
            ):
                self.assertTrue(bp.get(key), f"Thiếu trường {key} ở blueprint {bp.get('id')}")


if __name__ == "__main__":
    unittest.main()
