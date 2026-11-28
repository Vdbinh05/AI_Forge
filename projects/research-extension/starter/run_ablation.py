"""Controlled multi-seed experiment & single-variable ablation runner (Starter)."""

from __future__ import annotations

from pathlib import Path
from typing import Sequence


def run_multi_seed_ablation(
    seeds: Sequence[int] = (7, 21, 42, 77, 99),
    output_path: str | Path | None = None,
) -> dict[str, object]:
    # TODO(4): Chạy tối thiểu 3 seed độc lập so sánh baseline vs ablation 1 biến,
    # tính summarize_seed_runs, paired_seed_delta, bootstrap_confidence_interval và compute_slice_bias_gap,
    # rồi lưu ra output_path dưới dạng JSON nếu output_path != None.
    raise NotImplementedError("TODO(4): Hoàn thiện run_multi_seed_ablation()")
