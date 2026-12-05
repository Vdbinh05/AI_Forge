"""Controlled multi-seed CV shortcut-learning & symmetric INT8 quantization ablation (Starter).

Nghiên cứu thực nghiệm có kiểm soát trên ảnh patch tổng hợp 3x8x8 RGB:
- Vùng tâm 4x4 mang đặc trưng hình dạng thật của vật thể (horizontal vs vertical bar).
- Viền nền 8x8 bên ngoài mang màu nền nhiễu tương quan giả (spurious background shortcut) ở tập
  huấn luyện và lát `aligned_bg`, nhưng đảo ngược ở lát kiểm thử phân phối lệch `counter_bg`.
- So sánh Baseline (`global_pool_fp32_shortcut_prone`) với Ablation (`spatial_focus_l2norm_int8_quant`)
  trên tối thiểu 3 hạt giống ngẫu nhiên độc lập (`seeds`), kèm kiểm chứng nén trọng số INT8 đối xứng 4x.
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
    """Execute >=3-seed CV background-shortcut & INT8 quantization ablation and save JSON report."""
    # TODO(4b): Kiểm tra len(seeds) >= 3 (ném ValueError nếu ít hơn 3 seed),
    # huấn luyện & đánh giá mô hình tuyến tính trên đặc trưng patch 3x8x8 cho từng seed (aligned_bg vs counter_bg),
    # tính summarize_seed_runs, paired_seed_delta, bootstrap_confidence_interval, compute_slice_bias_gap,
    # thống kê sai số lượng tử hóa INT8 (4.0x nén bộ nhớ fp32 -> int8), và ghi JSON UTF-8 nếu output_path != None.
    raise NotImplementedError("TODO(4b): Hoàn thiện run_multi_seed_ablation()")
