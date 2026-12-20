"""RTX 4060 AMP / CPU / Colab training runner and learner explanation verifier (Starter)."""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import random
from typing import Mapping

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader

from src.dataset import (
    SyntheticVisionDataset,
    assert_no_split_leakage,
    compute_train_channel_stats,
    make_synthetic_image_records,
    render_synthetic_tensor,
    split_records_by_group,
)
from src.metrics import compute_classification_metrics, compute_ece, measure_inference_latency_ms
from src.model import build_classifier

REQUIRED_EXPLANATION_KEYS = (
    "zero_grad_purpose",
    "amp_unscale_order",
    "eval_no_grad_purpose",
    "leakage_prevention",
)


def seed_everything(seed: int = 42) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def resolve_device_and_amp(requested_device: str = "auto", prefer_amp: bool = True) -> tuple[str, bool]:
    """Resolve 'auto'|'cpu'|'cuda' and enable CUDA fp16 AMP only when running on CUDA."""
    # TODO(12): Hỗ trợ "auto", "cpu", "cuda". Báo ValueError nếu requested_device=="cuda" khi không có CUDA.
    # Chỉ trả về amp_enabled=True khi device=="cuda" và prefer_amp=True.
    raise NotImplementedError("TODO(12): Hoàn thiện resolve_device_and_amp()")


def validate_learner_explanation(explanations: Mapping[str, str]) -> tuple[bool, list[str]]:
    """Require learner's own written explanation for 4 core training loop & anti-leakage concepts."""
    # TODO(13): Kiểm tra đủ 4 khóa trong REQUIRED_EXPLANATION_KEYS, mỗi giá trị phải là chuỗi >= 20 ký tự
    # và không chứa chữ giữ chỗ kiểu "<...>" hay "TODO". Trả về (is_valid, missing_or_weak_keys).
    raise NotImplementedError("TODO(13): Hoàn thiện validate_learner_explanation()")


def write_training_explanation(output_path: str, explanations: Mapping[str, str] | None = None):
    raise NotImplementedError("TODO(15): Hoàn thiện write_training_explanation() xuất training_explanation.json")


@dataclass(frozen=True)
class TrainRunConfig:
    backbone: str = "scratch_cnn"
    pretrained: bool = False
    freeze_backbone: bool = False
    epochs: int = 6
    batch_size: int = 8
    lr: float = 5e-3
    image_size: int = 32
    num_workers: int = 0
    device: str = "auto"
    prefer_amp: bool = True
    seed: int = 42
    data_dir: str | None = None
    explanation_output_path: str | None = None
    explanation_payload: Mapping[str, str] | None = None


def run_training_pipeline(config: TrainRunConfig) -> dict[str, object]:
    """Run leak-free split, train/val loop, and test evaluation."""
    # TODO(14):
    # 1. seed_everything(config.seed), resolve_device_and_amp(config.device, config.prefer_amp).
    # 2. Tạo dữ liệu tổng hợp & chia theo group_id, gọi assert_no_split_leakage.
    # 3. Tính channel mean/std CHỈ từ tập train.
    # 4. Tạo DataLoader (num_workers=config.num_workers), train `config.epochs` epoch với clip_grad_norm_ (khóa m.eval() cho BatchNorm2d nếu freeze_backbone=True).
    # 5. Đánh giá trên test bằng model.eval() + torch.no_grad(), trả về metrics, ece, latency_ms.
    raise NotImplementedError("TODO(14): Hoàn thiện run_training_pipeline()")


def main() -> int:
    parser = argparse.ArgumentParser(description="Portfolio Project 1: Image Classifier")
    parser.add_argument("--backbone", default="scratch_cnn", choices=["scratch_cnn", "resnet18", "mobilenet_v3_small"])
    parser.add_argument("--epochs", type=int, default=6)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--num-workers", type=int, default=0)
    parser.add_argument("--device", default="auto", choices=["auto", "cpu", "cuda"])
    parser.add_argument("--no-amp", action="store_true")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    cfg = TrainRunConfig(
        backbone=args.backbone,
        epochs=args.epochs,
        batch_size=args.batch_size,
        num_workers=args.num_workers,
        device=args.device,
        prefer_amp=not args.no_amp,
        seed=args.seed,
    )
    result = run_training_pipeline(cfg)
    print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
