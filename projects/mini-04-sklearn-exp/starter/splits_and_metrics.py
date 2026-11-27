"""Pure-Python leak-free stratified splits, classification metrics, and slice error analysis (Starter)."""

from __future__ import annotations

import random
from typing import Sequence


def assert_disjoint_splits(
    train_ids: Sequence[str],
    val_ids: Sequence[str],
    test_ids: Sequence[str],
) -> None:
    """Raise ValueError if any sample_id leaks across train/val/test."""
    # TODO(1): Kiểm tra giao tập hợp giữa train, val, test phải rỗng hoàn toàn.
    raise NotImplementedError("TODO(1): Hoàn thiện assert_disjoint_splits()")


def stratified_split_indices(
    labels: Sequence[int],
    val_ratio: float = 0.2,
    test_ratio: float = 0.2,
    seed: int = 42,
) -> tuple[list[int], list[int], list[int]]:
    """Split indices into disjoint train/val/test preserving class proportions."""
    # TODO(2): Gom chỉ số theo từng nhãn 0/1, trộn deterministic bằng random.Random(seed),
    # chia từng lớp theo val_ratio và test_ratio, cuối cùng kiểm tra 3 tập rời nhau và phủ đủ len(labels).
    raise NotImplementedError("TODO(2): Hoàn thiện stratified_split_indices()")


def compute_binary_metrics(y_true: Sequence[int], y_pred: Sequence[int]) -> dict[str, float]:
    """Compute TP, FP, TN, FN, accuracy, precision, recall, f1 safely."""
    # TODO(3): Đếm TP, FP, TN, FN và tính accuracy, precision, recall, f1 (xử lý mẫu số bằng 0 trả về 0.0).
    raise NotImplementedError("TODO(3): Hoàn thiện compute_binary_metrics()")


def slice_error_analysis(
    y_true: Sequence[int],
    y_pred: Sequence[int],
    slices: Sequence[str],
) -> dict[str, dict[str, float]]:
    """Compute per-slice sample count, accuracy, and error_rate."""
    # TODO(4): Gom mẫu theo tên slice, tính count, accuracy, error_rate cho từng slice.
    raise NotImplementedError("TODO(4): Hoàn thiện slice_error_analysis()")
