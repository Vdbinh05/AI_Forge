"""Reference RTX 4060 AMP / CPU / Colab training runner and learner explanation verifier."""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import json
from pathlib import Path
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
    load_image_folder_records,
    load_image_tensor,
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
    req = requested_device.strip().lower()
    if req == "auto":
        dev = "cuda" if torch.cuda.is_available() else "cpu"
    elif req == "cpu":
        dev = "cpu"
    elif req == "cuda":
        if not torch.cuda.is_available():
            raise ValueError("Yêu cầu CUDA nhưng máy hiện không có GPU CUDA khả dụng.")
        dev = "cuda"
    else:
        raise ValueError(f"requested_device không hợp lệ: {requested_device!r}")
    return dev, bool(dev == "cuda" and prefer_amp)


def validate_learner_explanation(explanations: Mapping[str, str]) -> tuple[bool, list[str]]:
    weak: list[str] = []
    for key in REQUIRED_EXPLANATION_KEYS:
        val = str(explanations.get(key, "")).strip()
        if len(val) < 20 or "todo" in val.lower() or ("<" in val and ">" in val):
            weak.append(key)
    return len(weak) == 0, weak


def write_training_explanation(
    output_path: str | Path,
    explanations: Mapping[str, str] | None = None,
) -> Path:
    payload = dict(
        explanations
        or {
            "zero_grad_purpose": "<Chưa điền: Giải thích vì sao phải gọi zero_grad() trước mỗi batch backward.>",
            "amp_unscale_order": "<Chưa điền: Giải thích thứ tự scaler.unscale_(optimizer) trước clip_grad_norm_.>",
            "eval_no_grad_purpose": "<Chưa điền: Giải thích tác dụng model.eval() và torch.no_grad() khi đánh giá.>",
            "leakage_prevention": "<Chưa điền: Giải thích cách tách group_id và chỉ fit mean/std trên tập train.>",
        }
    )
    if explanations is not None:
        ok, weak = validate_learner_explanation(payload)
        if not ok:
            raise ValueError(f"Giải thích trong training_explanation.json chưa đạt yêu cầu tại: {weak}")
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return out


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
    seed_everything(config.seed)
    device, amp_enabled = resolve_device_and_amp(config.device, config.prefer_amp)

    if config.data_dir:
        records, class_names = load_image_folder_records(config.data_dir)
        num_classes = len(class_names)
        data_mode = "LOCAL_IMAGE_FOLDER"
        disclosure = "Chạy huấn luyện trên thư mục ảnh cục bộ người học cung cấp."
    else:
        records = make_synthetic_image_records(samples_per_class=12, group_size=2)
        num_classes = 3
        data_mode = "SYNTHETIC_SANITY_BASELINE"
        disclosure = "[SYNTHETIC_SANITY_BASELINE] Kết quả trên ảnh tổng hợp 32x32 chỉ chứng minh pipeline không rò rỉ dữ liệu."

    train_recs, val_recs, test_recs = split_records_by_group(
        records, val_ratio=0.2, test_ratio=0.2, seed=config.seed
    )
    assert_no_split_leakage(train_recs, val_recs, test_recs)

    train_raw_tensors = [
        load_image_tensor(r.image_path, image_size=config.image_size)
        if r.image_path
        else render_synthetic_tensor(r, image_size=config.image_size, seed=config.seed)
        for r in train_recs
    ]
    ch_mean, ch_std = compute_train_channel_stats(train_raw_tensors)

    train_ds = SyntheticVisionDataset(
        train_recs, "train", ch_mean, ch_std, image_size=config.image_size, seed=config.seed
    )
    val_ds = SyntheticVisionDataset(
        val_recs, "val", ch_mean, ch_std, image_size=config.image_size, seed=config.seed
    )
    test_ds = SyntheticVisionDataset(
        test_recs, "test", ch_mean, ch_std, image_size=config.image_size, seed=config.seed
    )

    g = torch.Generator().manual_seed(config.seed)
    pin = bool(device == "cuda")
    train_loader = DataLoader(
        train_ds,
        batch_size=config.batch_size,
        shuffle=True,
        num_workers=config.num_workers,
        pin_memory=pin,
        generator=g,
    )
    val_loader = DataLoader(val_ds, batch_size=config.batch_size, shuffle=False, num_workers=config.num_workers)
    test_loader = DataLoader(test_ds, batch_size=config.batch_size, shuffle=False, num_workers=config.num_workers)

    model = build_classifier(
        config.backbone,
        num_classes=num_classes,
        pretrained=config.pretrained,
        freeze_backbone=config.freeze_backbone,
    ).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=config.lr, weight_decay=1e-4)
    criterion = nn.CrossEntropyLoss()
    scaler = torch.amp.GradScaler("cuda", enabled=amp_enabled)

    best_val_acc = -1.0
    best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}

    for _ in range(config.epochs):
        model.train()
        if config.freeze_backbone:
            for m in model.modules():
                if isinstance(m, nn.BatchNorm2d):
                    m.eval()
        for xb, yb in train_loader:
            xb = xb.to(device)
            yb = yb.to(device)
            optimizer.zero_grad(set_to_none=True)
            with torch.amp.autocast("cuda", enabled=amp_enabled):
                logits = model(xb)
                loss = criterion(logits, yb)
            if amp_enabled:
                scaler.scale(loss).backward()
                scaler.unscale_(optimizer)
                torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
                scaler.step(optimizer)
                scaler.update()
            else:
                loss.backward()
                torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
                optimizer.step()

        model.eval()
        val_preds: list[int] = []
        val_targets: list[int] = []
        with torch.no_grad():
            for xb, yb in val_loader:
                logits = model(xb.to(device))
                val_preds.extend(torch.argmax(logits, dim=1).cpu().tolist())
                val_targets.extend(yb.tolist())
        val_acc = sum(1 for a, b in zip(val_preds, val_targets) if a == b) / max(len(val_targets), 1)
        if val_acc >= best_val_acc:
            best_val_acc = val_acc
            best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}

    model.load_state_dict(best_state)
    model.eval()

    test_preds: list[int] = []
    test_targets: list[int] = []
    test_probs: list[list[float]] = []
    sample_batch = None
    with torch.no_grad():
        for xb, yb in test_loader:
            xb_dev = xb.to(device)
            if sample_batch is None:
                sample_batch = xb_dev
            logits = model(xb_dev)
            probs = torch.softmax(logits, dim=1).cpu()
            test_probs.extend(probs.tolist())
            test_preds.extend(torch.argmax(probs, dim=1).tolist())
            test_targets.extend(yb.tolist())

    cls_metrics = compute_classification_metrics(test_targets, test_preds, num_classes=num_classes)
    ece = compute_ece(test_probs, test_targets, n_bins=5)
    latency_ms = measure_inference_latency_ms(model, sample_batch) if sample_batch is not None else 0.0

    written_explanation = None
    if config.explanation_output_path:
        written_explanation = str(
            write_training_explanation(config.explanation_output_path, config.explanation_payload)
        )

    return {
        "device": device,
        "amp_enabled": amp_enabled,
        "data_mode": data_mode,
        "disclosure": disclosure,
        "pretrained": config.pretrained,
        "best_val_accuracy": round(best_val_acc, 4),
        "test_accuracy": cls_metrics["accuracy"],
        "test_macro_f1": cls_metrics["macro_f1"],
        "test_ece": ece,
        "confusion_matrix": cls_metrics["confusion_matrix"],
        "latency_ms_per_image": latency_ms,
        "explanation_path": written_explanation,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Portfolio Project 1: Image Classifier")
    parser.add_argument("--backbone", default="scratch_cnn", choices=["scratch_cnn", "resnet18", "mobilenet_v3_small"])
    parser.add_argument("--pretrained", action="store_true")
    parser.add_argument("--freeze-backbone", action="store_true")
    parser.add_argument("--data-dir", default=None)
    parser.add_argument("--explanation-out", default="training_explanation.json")
    parser.add_argument("--epochs", type=int, default=6)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--num-workers", type=int, default=0)
    parser.add_argument("--device", default="auto", choices=["auto", "cpu", "cuda"])
    parser.add_argument("--no-amp", action="store_true")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    cfg = TrainRunConfig(
        backbone=args.backbone,
        pretrained=args.pretrained,
        freeze_backbone=args.freeze_backbone,
        epochs=args.epochs,
        batch_size=args.batch_size,
        num_workers=args.num_workers,
        device=args.device,
        prefer_amp=not args.no_amp,
        seed=args.seed,
        data_dir=args.data_dir,
        explanation_output_path=args.explanation_out,
    )
    result = run_training_pipeline(cfg)
    print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
