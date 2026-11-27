"""Reference pure-Python statistical uncertainty, Bootstrap CI, and slice bias gap utilities."""

from __future__ import annotations

import math
import random
from typing import Sequence


def summarize_seed_runs(scores: Sequence[float]) -> dict[str, float]:
    if not scores:
        raise ValueError("Danh sách điểm qua các seed không được rỗng.")
    vals = [float(x) for x in scores]
    n = len(vals)
    mean = sum(vals) / n
    if n == 1:
        std = 0.0
    else:
        var = sum((x - mean) ** 2 for x in vals) / (n - 1)
        std = math.sqrt(var)
    return {"n": float(n), "mean": round(mean, 6), "std": round(std, 6)}


def paired_seed_delta(baseline_scores: Sequence[float], variant_scores: Sequence[float]) -> dict[str, float]:
    if len(baseline_scores) != len(variant_scores) or not baseline_scores:
        raise ValueError("baseline_scores và variant_scores phải cùng độ dài và không rỗng.")
    deltas = [float(v) - float(b) for b, v in zip(baseline_scores, variant_scores)]
    stats = summarize_seed_runs(deltas)
    return {"mean_delta": stats["mean"], "std_delta": stats["std"]}


def bootstrap_confidence_interval(
    values: Sequence[float],
    n_resamples: int = 500,
    confidence: float = 0.95,
    seed: int = 42,
) -> tuple[float, float, float]:
    if not values:
        raise ValueError("values không được rỗng.")
    if n_resamples < 50 or not (0.5 < confidence < 1.0):
        raise ValueError("n_resamples >= 50 và confidence phải thuộc (0.5, 1.0).")

    vals = [float(x) for x in values]
    n = len(vals)
    rng = random.Random(seed)
    boot_means: list[float] = []
    for _ in range(n_resamples):
        sample = [vals[rng.randrange(n)] for _ in range(n)]
        boot_means.append(sum(sample) / n)
    boot_means.sort()

    alpha = 1.0 - confidence
    lo_idx = max(0, int(math.floor((alpha / 2.0) * (n_resamples - 1))))
    hi_idx = min(n_resamples - 1, int(math.ceil((1.0 - alpha / 2.0) * (n_resamples - 1))))
    return (
        round(sum(vals) / n, 6),
        round(boot_means[lo_idx], 6),
        round(boot_means[hi_idx], 6),
    )


def compute_slice_bias_gap(records: Sequence[dict[str, object]]) -> dict[str, object]:
    if not records:
        raise ValueError("records không được rỗng.")
    slices: dict[str, list[int]] = {}
    all_hits: list[int] = []
    for rec in records:
        hit = 1 if int(rec["pred"]) == int(rec["label"]) else 0  # type: ignore[arg-type]
        all_hits.append(hit)
        slices.setdefault(str(rec["slice"]), []).append(hit)

    slice_acc = {k: round(sum(v) / len(v), 4) for k, v in sorted(slices.items())}
    worst = min(slice_acc.values())
    best = max(slice_acc.values())
    return {
        "overall_acc": round(sum(all_hits) / len(all_hits), 4),
        "slice_acc": slice_acc,
        "worst_group_acc": worst,
        "bias_gap": round(best - worst, 4),
    }
