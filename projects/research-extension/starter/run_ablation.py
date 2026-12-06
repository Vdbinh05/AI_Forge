"""Controlled multi-seed CV shortcut-learning & symmetric INT8 quantization ablation (Starter).

Nghiên cứu thực nghiệm có kiểm soát trên ảnh patch tổng hợp 3x8x8 RGB:
- Vùng tâm 4x4 mang đặc trưng hình dạng thật của vật thể (horizontal vs vertical bar).
- Viền nền 8x8 bên ngoài mang màu nền nhiễu tương quan giả (spurious background shortcut) ở tập
  huấn luyện và lát `aligned_bg`, nhưng đảo ngược ở lát kiểm thử phân phối lệch `counter_bg`.
- So sánh theo thiết kế giai thừa 2x2 (`Feature Extraction x Precision`):
  1. `global_pool_fp32_shortcut_prone` (Baseline)
  2. `global_pool_int8_quant` (Global Pool + INT8)
  3. `spatial_focus_l2norm_fp32` (Intermediate FP32 — tách riêng hiệu ứng đặc trưng vùng tâm + chuẩn hóa L2)
  4. `spatial_focus_l2norm_int8_quant` (Full Ablation — tách riêng hiệu ứng lượng tử hóa INT8 đối xứng 4.0x)
  trên tối thiểu 3 hạt giống ngẫu nhiên độc lập (`seeds`).
"""

from __future__ import annotations

from pathlib import Path
from typing import Sequence


def quantize_symmetric_int8(weights: Sequence[float]) -> tuple[list[int], float, list[float]]:
    """Symmetric per-tensor INT8 quantization q = clip(round(w / scale), -127, 127)."""
    # TODO(4a): Tính scale = max(|w|) / 127.0 (nếu max(|w|) < 1e-12 thì trả mảng 0 và scale = 1.0),
    # lượng tử hóa từng phần tử về số nguyên trong [-127, 127], và giải lượng tử w_hat = q * scale.
    raise NotImplementedError("TODO(4a): Hoàn thiện quantize_symmetric_int8()")


def run_multi_seed_ablation(
    seeds: Sequence[int] = (7, 21, 42, 77, 99),
    output_path: str | Path | None = None,
) -> dict[str, object]:
    """Execute >=3-seed 2x2 factorial CV background-shortcut & INT8 quantization ablation and save JSON report."""
    # TODO(4b): Kiểm tra len(seeds) >= 3 (ném ValueError nếu ít hơn 3 seed),
    # chạy đủ 4 nhánh giai thừa 2x2 (global_pool vs spatial_focus_l2norm) x (fp32 vs int8_quant) cho từng seed,
    # tính summarize_seed_runs, paired_seed_delta (variant - baseline cho cả representation_effect & quantization_effect),
    # bootstrap_confidence_interval, compute_slice_bias_gap, hệ số nén INT8 (4.0x),
    # và ghi JSON UTF-8 gồm các khóa top-level chuẩn + `factorial_2x2` (`arms`, `effects`) nếu output_path != None.
    raise NotImplementedError("TODO(4b): Hoàn thiện run_multi_seed_ablation()")
