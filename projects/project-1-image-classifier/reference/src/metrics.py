"""Reference classification metrics, Confusion Matrix, Calibration ECE, and Latency measurement."""

from __future__ import annotations

import time
from typing import Sequence


def compute_confusion_matrix(
    y_true: Sequence[int],
    y_pred: Sequence[int],
    num_classes: int,
) -> list[list[int]]:
    if len(y_true) != len(y_pred):
        raise ValueError("y_true và y_pred phải có cùng độ dài.")
    if num_classes < 2:
        raise ValueError("num_classes phải >= 2.")
    cm = [[0 for _ in range(num_classes)] for _ in range(num_classes)]
    for t, p in zip(y_true, y_pred):
        ti, pi = int(t), int(p)
        if not (0 <= ti < num_classes) or not (0 <= pi < num_classes):
            raise ValueError(f"Nhãn ngoài phạm vi [0, {num_classes - 1}]: ({ti}, {pi})")
        cm[ti][pi] += 1
    return cm


def compute_classification_metrics(
    y_true: Sequence[int],
    y_pred: Sequence[int],
    num_classes: int,
) -> dict[str, object]:
    if not y_true:
        raise ValueError("Danh sách dự đoán không được rỗng.")
    cm = compute_confusion_matrix(y_true, y_pred, num_classes)
    total = len(y_true)
    correct = sum(cm[c][c] for c in range(num_classes))
    accuracy = correct / total

    per_class: list[dict[str, float]] = []
    for c in range(num_classes):
        tp = cm[c][c]
        fp = sum(cm[r][c] for r in range(num_classes) if r != c)
        fn = sum(cm[c][col] for col in range(num_classes) if col != c)
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2.0 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        per_class.append(
            {
                "precision": round(prec, 4),
                "recall": round(rec, 4),
                "f1": round(f1, 4),
            }
        )

    macro_p = sum(item["precision"] for item in per_class) / num_classes
    macro_r = sum(item["recall"] for item in per_class) / num_classes
    macro_f1 = sum(item["f1"] for item in per_class) / num_classes

    return {
        "accuracy": round(accuracy, 4),
        "macro_precision": round(macro_p, 4),
        "macro_recall": round(macro_r, 4),
        "macro_f1": round(macro_f1, 4),
        "per_class": per_class,
        "confusion_matrix": cm,
    }


def compute_ece(
    probs: Sequence[Sequence[float]],
    y_true: Sequence[int],
    n_bins: int = 5,
) -> float:
    if len(probs) != len(y_true) or not probs:
        raise ValueError("probs và y_true phải cùng độ dài và không rỗng.")
    if n_bins < 1:
        raise ValueError("n_bins phải >= 1.")

    bins: list[list[tuple[float, int]]] = [[] for _ in range(n_bins)]
    for p_vec, label in zip(probs, y_true):
        best_cls = max(range(len(p_vec)), key=lambda i: p_vec[i])
        conf = float(p_vec[best_cls])
        acc = 1 if best_cls == int(label) else 0
        b_idx = min(n_bins - 1, max(0, int(conf * n_bins)))
        bins[b_idx].append((conf, acc))

    n = len(y_true)
    ece = 0.0
    for bucket in bins:
        if not bucket:
            continue
        avg_conf = sum(c for c, _ in bucket) / len(bucket)
        avg_acc = sum(a for _, a in bucket) / len(bucket)
        ece += (len(bucket) / n) * abs(avg_acc - avg_conf)
    return round(ece, 6)


def measure_inference_latency_ms(model, sample_batch, warmup: int = 2, repeats: int = 5) -> float:
    import torch

    model.eval()
    batch_size = max(1, int(sample_batch.shape[0]))
    with torch.no_grad():
        for _ in range(warmup):
            _ = model(sample_batch)
        if torch.cuda.is_available() and sample_batch.is_cuda:
            torch.cuda.synchronize()
        start = time.perf_counter()
        for _ in range(repeats):
            _ = model(sample_batch)
        if torch.cuda.is_available() and sample_batch.is_cuda:
            torch.cuda.synchronize()
        elapsed = time.perf_counter() - start
    return round((elapsed * 1000.0) / (repeats * batch_size), 4)
