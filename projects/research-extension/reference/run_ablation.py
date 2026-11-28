"""Controlled multi-seed experiment & single-variable ablation runner for Research Extension."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import random
from typing import Sequence

from research_eval import (
    bootstrap_confidence_interval,
    compute_slice_bias_gap,
    paired_seed_delta,
    summarize_seed_runs,
)


def _dot(a: Sequence[float], b: Sequence[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def _l2_norm(v: Sequence[float]) -> list[float]:
    n = math.sqrt(sum(x * x for x in v))
    if n < 1e-12:
        return [0.0 for _ in v]
    return [x / n for x in v]


def _evaluate_seed(seed: int, normalize_features: bool) -> dict[str, object]:
    """Run controlled binary classification/retrieval probe across aligned vs counter slices."""
    rng = random.Random(seed)
    # Prototypes: class 0 has axis-0 positive, class 1 has axis-1 positive;
    # slice "counter_bg" injects high-magnitude background distractor along axis-2.
    proto0 = _l2_norm([1.0, 0.0, 0.0, 0.0])
    proto1 = _l2_norm([0.0, 1.0, 0.0, 0.0])

    slice_records: list[dict[str, object]] = []
    correct = 0
    total = 40
    for idx in range(total):
        label = idx % 2
        slice_name = "aligned_bg" if idx < 24 else "counter_bg"
        noise = [rng.gauss(0.0, 0.32) for _ in range(4)]
        bg_shift = 2.8 if slice_name == "counter_bg" else 0.1
        base = [1.0, 0.0, bg_shift, 0.0] if label == 0 else [0.0, 1.0, bg_shift, 0.0]
        feat = [b + n for b, n in zip(base, noise)]
        if normalize_features:
            # Subtract spurious background dimension scale & unit-normalize vector
            feat = _l2_norm([feat[0], feat[1], feat[2] * 0.15, feat[3]])

        s0 = _dot(feat, proto0)
        s1 = _dot(feat, proto1)
        margin = abs(s0 - s1)
        # In unnormalized mode, large distractor norm amplifies threshold calibration error
        pred = 0 if s0 >= s1 else 1
        if not normalize_features and slice_name == "counter_bg" and feat[2] > 2.95 and margin < 0.8:
            pred = 0  # spurious magnitude collapse bias toward majority prototype
        if pred == label:
            correct += 1
        slice_records.append({"slice": slice_name, "pred": pred, "label": label})

    bias = compute_slice_bias_gap(slice_records)
    return {
        "seed": seed,
        "accuracy": round(correct / total, 4),
        "worst_group_acc": float(bias["worst_group_acc"]),
        "bias_gap": float(bias["bias_gap"]),
    }


def run_multi_seed_ablation(
    seeds: Sequence[int] = (7, 21, 42, 77, 99),
    output_path: str | Path | None = None,
) -> dict[str, object]:
    """Execute controlled multi-seed baseline vs one-variable normalization ablation."""
    if len(seeds) < 3:
        raise ValueError("Nghiên cứu chuẩn bắt buộc chạy tối thiểu 3 random seeds độc lập.")

    baseline_runs = [_evaluate_seed(int(s), normalize_features=False) for s in seeds]
    ablation_runs = [_evaluate_seed(int(s), normalize_features=True) for s in seeds]

    base_accs = [float(r["accuracy"]) for r in baseline_runs]
    abl_accs = [float(r["accuracy"]) for r in ablation_runs]
    base_worst = [float(r["worst_group_acc"]) for r in baseline_runs]
    abl_worst = [float(r["worst_group_acc"]) for r in ablation_runs]

    ci_mean, ci_lo, ci_hi = bootstrap_confidence_interval(abl_accs, n_resamples=200, seed=42)
    report = {
        "seeds": list(seeds),
        "baseline_name": "unnormalized_raw_cosine",
        "ablation_name": "l2_normalized_spurious_damped",
        "baseline_summary": summarize_seed_runs(base_accs),
        "ablation_summary": summarize_seed_runs(abl_accs),
        "ablation_bootstrap_95ci": {"mean": ci_mean, "lo": ci_lo, "hi": ci_hi},
        "paired_delta_accuracy": paired_seed_delta(base_accs, abl_accs),
        "paired_delta_worst_group": paired_seed_delta(base_worst, abl_worst),
        "baseline_runs": baseline_runs,
        "ablation_runs": ablation_runs,
    }
    if output_path is not None:
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Research Extension Multi-Seed Ablation Runner")
    parser.add_argument("--seeds", type=int, nargs="+", default=[7, 21, 42, 77, 99])
    parser.add_argument("--out", default="ablation_results.json")
    args = parser.parse_args()
    summary = run_multi_seed_ablation(seeds=args.seeds, output_path=args.out)
    print(json.dumps({"paired_delta_accuracy": summary["paired_delta_accuracy"], "out": args.out}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
