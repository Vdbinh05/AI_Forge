"""Pure-Python statistical uncertainty, Bootstrap CI, and slice bias gap utilities (Starter)."""

from __future__ import annotations

import math
import random
from typing import Sequence


def summarize_seed_runs(scores: Sequence[float]) -> dict[str, float]:
    """Compute sample mean and sample standard deviation (ddof=1 when n>=2) across seeds."""
    # TODO(1): Kiểm tra scores không rỗng; tính mean và sample std (chia cho n-1 nếu len>=2, 0.0 nếu len==1).
    raise NotImplementedError("TODO(1): Hoàn thiện summarize_seed_runs()")


def paired_seed_delta(baseline_scores: Sequence[float], variant_scores: Sequence[float]) -> dict[str, float]:
    """Compute mean paired difference (variant - baseline) and std across matched seeds."""
    # TODO(2): Kiểm tra cùng độ dài >= 1, tính deltas = [v - b for b, v in zip(...)], trả về mean_delta và std_delta.
    raise NotImplementedError("TODO(2): Hoàn thiện paired_seed_delta()")


def bootstrap_confidence_interval(
    values: Sequence[float],
    n_resamples: int = 500,
    confidence: float = 0.95,
    seed: int = 42,
) -> tuple[float, float, float]:
    """Compute deterministic percentile bootstrap (mean, ci_low, ci_high)."""
    # TODO(3): Dùng random.Random(seed) lấy mẫu có hoàn lại len(values) phần tử `n_resamples` lần,
    # sắp xếp trung bình các lần lấy mẫu và trả về (mean, ci_low, ci_high).
    raise NotImplementedError("TODO(3): Hoàn thiện bootstrap_confidence_interval()")


def compute_slice_bias_gap(records: Sequence[dict[str, object]]) -> dict[str, object]:
    """Evaluate overall accuracy, per-slice accuracy, worst-group accuracy, and bias gap."""
    # TODO(4): Mỗi record gồm {"slice": str, "pred": int, "label": int}.
    # Trả về {"overall_acc": ..., "slice_acc": {...}, "worst_group_acc": ..., "bias_gap": ...}.
    raise NotImplementedError("TODO(4): Hoàn thiện compute_slice_bias_gap()")
