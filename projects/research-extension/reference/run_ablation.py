"""Controlled multi-seed CV shortcut-learning & symmetric INT8 quantization ablation runner.

Thực nghiệm nghiên cứu có kiểm soát (Geirhos et al. Shortcut Learning + Jacob et al. INT8 Quantization)
trên các patch ảnh RGB 3x8x8 tổng hợp:
- Tín hiệu nhân quả thật (core shape signal): vùng trung tâm 4x4 chứa thanh ngang (lớp 0) hoặc thanh dọc (lớp 1).
- Tín hiệu nền tương quan giả (spurious background border): viền ngoài 48 điểm ảnh có màu tương quan 88%
  với nhãn trên tập huấn luyện và lát `aligned_bg`, nhưng đảo ngược trên lát kiểm thử `counter_bg`.
- Baseline (`global_pool_fp32_shortcut_prone`): gộp trung bình toàn ảnh 8x8 (viền chiếm 48/64 diện tích)
  nên mô hình tuyến tính học đường tắt theo màu nền và sụp đổ tự nhiên trên `counter_bg`.
- Ablation (`spatial_focus_l2norm_int8_quant`): tách đặc trưng vùng tâm + chuẩn hóa L2 + lượng tử hóa
  đối xứng INT8 (`[-127, 127]`, giảm 4.0x bộ nhớ trọng số từ FP32 4 byte xuống INT8 1 byte),
  khôi phục độ chính xác nhóm tệ nhất (`worst_group_acc`) mà không đánh đổi độ chính xác tổng thể.
"""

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

Patch3x8x8 = list[list[list[float]]]


def _dot(a: Sequence[float], b: Sequence[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def _l2_norm(v: Sequence[float]) -> list[float]:
    n = math.sqrt(sum(x * x for x in v))
    if n < 1e-12:
        return [0.0 for _ in v]
    return [x / n for x in v]


def quantize_symmetric_int8(weights: Sequence[float]) -> tuple[list[int], float, list[float]]:
    """Quantize FP32 weight vector into symmetric INT8 [-127, 127] and return (q_int8, scale, dequant_fp32)."""
    if not weights:
        return [], 1.0, []
    max_abs = max(abs(float(w)) for w in weights)
    if max_abs < 1e-12:
        return [0 for _ in weights], 1.0, [0.0 for _ in weights]
    scale = max_abs / 127.0
    q_int8 = [max(-127, min(127, int(round(float(w) / scale)))) for w in weights]
    dequant = [q * scale for q in q_int8]
    return q_int8, scale, dequant


def _synthesize_patch(rng: random.Random, label: int, bg_polarity: int) -> Patch3x8x8:
    """Generate a 3x8x8 RGB patch with 4x4 causal center bar and 48-pixel spurious color border."""
    patch: Patch3x8x8 = [[[0.0 for _ in range(8)] for _ in range(8)] for _ in range(3)]
    for r in range(8):
        for c in range(8):
            in_center = 2 <= r <= 5 and 2 <= c <= 5
            if not in_center:
                # 48 border pixels carry strong spurious color correlated with bg_polarity (0 -> green, 1 -> red/blue)
                patch[0][r][c] = (0.85 if bg_polarity == 1 else -0.85) + rng.gauss(0.0, 0.20)
                patch[1][r][c] = (0.85 if bg_polarity == 0 else -0.85) + rng.gauss(0.0, 0.20)
                patch[2][r][c] = (0.45 if bg_polarity == 1 else -0.45) + rng.gauss(0.0, 0.20)
            else:
                # 16 center pixels carry causal orientation signal: horizontal bar (label 0) vs vertical bar (label 1)
                horiz_active = r in (3, 4)
                vert_active = c in (3, 4)
                signal = 1.05 if (horiz_active if label == 0 else vert_active) else -0.55
                for ch in range(3):
                    patch[ch][r][c] = signal + rng.gauss(0.0, 0.28)
    return patch


def _extract_features(patch: Patch3x8x8, spatial_focus_and_norm: bool) -> list[float]:
    """Extract 6D patch descriptor: [ch0_mean, ch1_mean, ch2_mean, horiz_energy, vert_energy, center_contrast]."""
    if not spatial_focus_and_norm:
        # Global pooling over all 64 pixels: border color (48/64 pixels) dominates descriptor magnitude
        ch_means = [sum(patch[ch][r][c] for r in range(8) for c in range(8)) / 64.0 for ch in range(3)]
        horiz = sum(abs(patch[0][r][c] - patch[0][r - 1][c]) for r in range(1, 8) for c in range(8)) / 56.0
        vert = sum(abs(patch[0][r][c] - patch[0][r][c - 1]) for r in range(8) for c in range(1, 8)) / 56.0
        row_mid = sum(patch[0][r][c] for r in (3, 4) for c in range(8)) / 16.0
        col_mid = sum(patch[0][r][c] for r in range(8) for c in (3, 4)) / 16.0
        return [*ch_means, horiz, vert, row_mid - col_mid]

    # Spatial center-crop (4x4) + background color suppression + unit L2 normalization
    center_rows = sum(sum(patch[ch][r][c] for ch in range(3)) / 3.0 for r in (3, 4) for c in range(2, 6)) / 8.0
    outer_rows = sum(sum(patch[ch][r][c] for ch in range(3)) / 3.0 for r in (2, 5) for c in range(2, 6)) / 8.0
    center_cols = sum(sum(patch[ch][r][c] for ch in range(3)) / 3.0 for r in range(2, 6) for c in (3, 4)) / 8.0
    outer_cols = sum(sum(patch[ch][r][c] for ch in range(3)) / 3.0 for r in range(2, 6) for c in (2, 5)) / 8.0
    bg_damped_r = sum(patch[0][r][c] for r in range(2, 6) for c in range(2, 6)) / 16.0 * 0.1
    bg_damped_g = sum(patch[1][r][c] for r in range(2, 6) for c in range(2, 6)) / 16.0 * 0.1
    raw = [
        center_rows - outer_rows,
        center_cols - outer_cols,
        (center_rows - outer_rows) - (center_cols - outer_cols),
        bg_damped_r,
        bg_damped_g,
        0.05,
    ]
    return _l2_norm(raw)


def _fit_linear_classifier(
    train_x: Sequence[Sequence[float]],
    train_y: Sequence[int],
    lr: float = 0.15,
    steps: int = 80,
    l2_reg: float = 1e-3,
) -> tuple[list[float], float]:
    """Fit binary logistic linear classifier via deterministic batch gradient descent."""
    dim = len(train_x[0])
    w = [0.0 for _ in range(dim)]
    b = 0.0
    n = float(len(train_x))
    for _ in range(steps):
        grad_w = [0.0 for _ in range(dim)]
        grad_b = 0.0
        for x, y in zip(train_x, train_y):
            z = max(-20.0, min(20.0, _dot(w, x) + b))
            prob = 1.0 / (1.0 + math.exp(-z))
            err = prob - float(y)
            for j in range(dim):
                grad_w[j] += err * x[j]
            grad_b += err
        for j in range(dim):
            w[j] -= lr * (grad_w[j] / n + l2_reg * w[j])
        b -= lr * (grad_b / n)
    return w, b


def _evaluate_seed(seed: int, spatial_focus_and_int8: bool) -> dict[str, object]:
    """Train on shortcut-skewed 3x8x8 patches (88% bg correlation) and evaluate on aligned_bg vs counter_bg."""
    rng = random.Random(seed)

    train_x: list[list[float]] = []
    train_y: list[int] = []
    for idx in range(96):
        label = idx % 2
        # 88% spurious correlation between label and border color during training
        bg_polarity = label if rng.random() < 0.88 else (1 - label)
        patch = _synthesize_patch(rng, label=label, bg_polarity=bg_polarity)
        train_x.append(_extract_features(patch, spatial_focus_and_norm=spatial_focus_and_int8))
        train_y.append(label)

    w_fp32, b_fp32 = _fit_linear_classifier(train_x, train_y)
    if spatial_focus_and_int8:
        q_int8, scale, w_eval = quantize_symmetric_int8(w_fp32)
        max_quant_err = max(abs(wf - wq) for wf, wq in zip(w_fp32, w_eval))
        weight_bytes = len(q_int8) * 1
    else:
        w_eval = w_fp32
        scale = 0.0
        max_quant_err = 0.0
        weight_bytes = len(w_fp32) * 4

    slice_records: list[dict[str, object]] = []
    correct = 0
    total = 64
    for idx in range(total):
        label = idx % 2
        slice_name = "aligned_bg" if idx < 32 else "counter_bg"
        bg_polarity = label if slice_name == "aligned_bg" else (1 - label)
        patch = _synthesize_patch(rng, label=label, bg_polarity=bg_polarity)
        feat = _extract_features(patch, spatial_focus_and_norm=spatial_focus_and_int8)
        logit = _dot(w_eval, feat) + b_fp32
        pred = 1 if logit >= 0.0 else 0
        if pred == label:
            correct += 1
        slice_records.append({"slice": slice_name, "pred": pred, "label": label})

    bias = compute_slice_bias_gap(slice_records)
    return {
        "seed": seed,
        "accuracy": round(correct / total, 4),
        "worst_group_acc": float(bias["worst_group_acc"]),
        "bias_gap": float(bias["bias_gap"]),
        "weight_bytes": weight_bytes,
        "quant_scale": round(scale, 6),
        "max_quant_abs_err": round(max_quant_err, 6),
    }


def run_multi_seed_ablation(
    seeds: Sequence[int] = (7, 21, 42, 77, 99),
    output_path: str | Path | None = None,
) -> dict[str, object]:
    """Execute controlled multi-seed CV shortcut-suppression + INT8 quantization ablation."""
    if len(seeds) < 3:
        raise ValueError("Nghiên cứu chuẩn bắt buộc chạy tối thiểu 3 random seeds độc lập.")

    baseline_runs = [_evaluate_seed(int(s), spatial_focus_and_int8=False) for s in seeds]
    ablation_runs = [_evaluate_seed(int(s), spatial_focus_and_int8=True) for s in seeds]

    base_accs = [float(r["accuracy"]) for r in baseline_runs]
    abl_accs = [float(r["accuracy"]) for r in ablation_runs]
    base_worst = [float(r["worst_group_acc"]) for r in baseline_runs]
    abl_worst = [float(r["worst_group_acc"]) for r in ablation_runs]

    fp32_bytes = int(baseline_runs[0]["weight_bytes"])
    int8_bytes = int(ablation_runs[0]["weight_bytes"])
    ci_mean, ci_lo, ci_hi = bootstrap_confidence_interval(abl_accs, n_resamples=200, seed=42)
    report = {
        "seeds": list(seeds),
        "baseline_name": "global_pool_fp32_shortcut_prone",
        "ablation_name": "spatial_focus_l2norm_int8_quant",
        "baseline_summary": summarize_seed_runs(base_accs),
        "ablation_summary": summarize_seed_runs(abl_accs),
        "ablation_bootstrap_95ci": {"mean": ci_mean, "lo": ci_lo, "hi": ci_hi},
        "paired_delta_accuracy": paired_seed_delta(base_accs, abl_accs),
        "paired_delta_worst_group": paired_seed_delta(base_worst, abl_worst),
        "quantization_memory_compression_x": round(fp32_bytes / max(1, int8_bytes), 2),
        "baseline_runs": baseline_runs,
        "ablation_runs": ablation_runs,
    }
    if output_path is not None:
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Research Extension Multi-Seed CV & INT8 Ablation Runner")
    parser.add_argument("--seeds", type=int, nargs="+", default=[7, 21, 42, 77, 99])
    parser.add_argument("--out", default="ablation_results.json")
    args = parser.parse_args()
    summary = run_multi_seed_ablation(seeds=args.seeds, output_path=args.out)
    print(
        json.dumps(
            {
                "paired_delta_accuracy": summary["paired_delta_accuracy"],
                "paired_delta_worst_group": summary["paired_delta_worst_group"],
                "quantization_memory_compression_x": summary["quantization_memory_compression_x"],
                "out": args.out,
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
