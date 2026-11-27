"""Reference pure-Python leak-free stratified splits, metrics, and slice error analysis."""

from __future__ import annotations

import random
from typing import Sequence


def assert_disjoint_splits(
    train_ids: Sequence[str],
    val_ids: Sequence[str],
    test_ids: Sequence[str],
) -> None:
    s_tr, s_va, s_te = set(train_ids), set(val_ids), set(test_ids)
    overlap_tv = s_tr & s_va
    overlap_tt = s_tr & s_te
    overlap_vt = s_va & s_te
    if overlap_tv or overlap_tt or overlap_vt:
        raise ValueError(
            f"Phát hiện rò rỉ sample_id giữa các tập: tv={sorted(overlap_tv)}, "
            f"tt={sorted(overlap_tt)}, vt={sorted(overlap_vt)}"
        )


def stratified_split_indices(
    labels: Sequence[int],
    val_ratio: float = 0.2,
    test_ratio: float = 0.2,
    seed: int = 42,
) -> tuple[list[int], list[int], list[int]]:
    if not labels:
        raise ValueError("Danh sách nhãn không được rỗng.")
    if val_ratio <= 0 or test_ratio <= 0 or (val_ratio + test_ratio) >= 0.9:
        raise ValueError("val_ratio và test_ratio phải dương và tổng < 0.9.")

    by_class: dict[int, list[int]] = {}
    for idx, lb in enumerate(labels):
        by_class.setdefault(int(lb), []).append(idx)

    rng = random.Random(seed)
    train_idx: list[int] = []
    val_idx: list[int] = []
    test_idx: list[int] = []

    for cls_indices in by_class.values():
        shuffled = list(cls_indices)
        rng.shuffle(shuffled)
        n = len(shuffled)
        n_val = max(1, int(round(n * val_ratio))) if n >= 3 else 0
        n_test = max(1, int(round(n * test_ratio))) if n >= 3 else 0
        if n_val + n_test >= n:
            n_val = max(0, n // 4)
            n_test = max(0, n // 4)
        val_idx.extend(shuffled[:n_val])
        test_idx.extend(shuffled[n_val : n_val + n_test])
        train_idx.extend(shuffled[n_val + n_test :])

    rng.shuffle(train_idx)
    rng.shuffle(val_idx)
    rng.shuffle(test_idx)
    return train_idx, val_idx, test_idx


def compute_binary_metrics(y_true: Sequence[int], y_pred: Sequence[int]) -> dict[str, float]:
    if len(y_true) != len(y_pred) or not y_true:
        raise ValueError("y_true và y_pred phải cùng độ dài và không rỗng.")
    tp = fp = tn = fn = 0
    for yt, yp in zip(y_true, y_pred):
        t = int(yt)
        p = int(yp)
        if t == 1 and p == 1:
            tp += 1
        elif t == 0 and p == 1:
            fp += 1
        elif t == 0 and p == 0:
            tn += 1
        elif t == 1 and p == 0:
            fn += 1
        else:
            raise ValueError(f"Nhãn nhị phân không hợp lệ: y_true={t}, y_pred={p}")

    total = len(y_true)
    accuracy = (tp + tn) / total
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2.0 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    return {
        "tp": float(tp),
        "fp": float(fp),
        "tn": float(tn),
        "fn": float(fn),
        "accuracy": round(accuracy, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
    }


def slice_error_analysis(
    y_true: Sequence[int],
    y_pred: Sequence[int],
    slices: Sequence[str],
) -> dict[str, dict[str, float]]:
    if not (len(y_true) == len(y_pred) == len(slices)):
        raise ValueError("Độ dài y_true, y_pred, slices phải bằng nhau.")
    groups: dict[str, list[int]] = {}
    for yt, yp, sl in zip(y_true, y_pred, slices):
        groups.setdefault(str(sl), []).append(1 if int(yt) == int(yp) else 0)

    out: dict[str, dict[str, float]] = {}
    for sl, hits in sorted(groups.items()):
        acc = sum(hits) / len(hits)
        out[sl] = {
            "count": float(len(hits)),
            "accuracy": round(acc, 4),
            "error_rate": round(1.0 - acc, 4),
        }
    return out
