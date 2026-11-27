"""Classification metrics, Confusion Matrix, Calibration ECE, and Latency measurement (Starter)."""

from __future__ import annotations

from typing import Sequence


def compute_confusion_matrix(
    y_true: Sequence[int],
    y_pred: Sequence[int],
    num_classes: int,
) -> list[list[int]]:
    """Build num_classes x num_classes confusion matrix (rows=true, cols=pred)."""
    # TODO(8): Khởi tạo ma trận 0 kích thước num_classes x num_classes, cộng dồn cm[t][p] += 1.
    raise NotImplementedError("TODO(8): Hoàn thiện compute_confusion_matrix()")


def compute_classification_metrics(
    y_true: Sequence[int],
    y_pred: Sequence[int],
    num_classes: int,
) -> dict[str, object]:
    """Compute overall accuracy, per-class precision/recall/F1, macro averages, and confusion matrix."""
    # TODO(9): Tính accuracy, macro_precision, macro_recall, macro_f1 và confusion_matrix.
    raise NotImplementedError("TODO(9): Hoàn thiện compute_classification_metrics()")


def compute_ece(
    probs: Sequence[Sequence[float]],
    y_true: Sequence[int],
    n_bins: int = 5,
) -> float:
    """Compute Expected Calibration Error across confidence bins in [0, 1]."""
    # TODO(10): Chia độ tự tin max_c(p) vào n_bins khoảng đều nhau và tính tổng có trọng số |acc(B_b) - conf(B_b)|.
    raise NotImplementedError("TODO(10): Hoàn thiện compute_ece()")


def measure_inference_latency_ms(model, sample_batch, warmup: int = 2, repeats: int = 5) -> float:
    """Measure average inference latency in milliseconds per image in eval()+no_grad() mode."""
    # TODO(11): Chuyển model.eval(), chạy warmup với torch.no_grad(), sau đó đo time.perf_counter()
    # trên `repeats` lần chạy và trả về số mili-giây trung bình trên mỗi ảnh.
    raise NotImplementedError("TODO(11): Hoàn thiện measure_inference_latency_ms()")
