"""Reproducible PyTorch training loop, gradient clipping, AMP & checkpointing (Starter)."""

from __future__ import annotations

from pathlib import Path
import random

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

from config_and_stopping import TrainConfig


def seed_everything(seed: int = 42) -> None:
    """Lock random, numpy, and torch seeds deterministically."""
    # TODO(4): Đặt seed cho random, np.random, torch.manual_seed (và cuda.manual_seed_all nếu có CUDA).
    raise NotImplementedError("TODO(4): Hoàn thiện seed_everything()")


class TabularMLP(nn.Module):
    """Compact 2-hidden-layer MLP suitable for smoke tests and 8GB VRAM."""

    def __init__(self, in_features: int, hidden_dim: int = 32, num_classes: int = 2) -> None:
        super().__init__()
        # TODO(5): Khởi tạo self.net = nn.Sequential(...) với Linear -> ReLU -> Dropout(0.1) -> Linear -> ReLU -> Linear.
        raise NotImplementedError("TODO(5): Hoàn thiện TabularMLP.__init__()")

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # TODO(6): Trả về logits từ self.net(x).
        raise NotImplementedError("TODO(6): Hoàn thiện TabularMLP.forward()")


def make_synthetic_loader(
    n_samples: int = 96,
    in_features: int = 6,
    batch_size: int = 16,
    seed: int = 42,
) -> tuple[DataLoader, DataLoader]:
    """Create reproducible train and val DataLoaders (num_workers=0 Windows-safe)."""
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(n_samples, in_features)).astype(np.float32)
    y = ((X[:, 0] + 0.8 * X[:, 1]) > 0.0).astype(np.int64)
    split = int(0.75 * n_samples)
    train_ds = TensorDataset(torch.from_numpy(X[:split]), torch.from_numpy(y[:split]))
    val_ds = TensorDataset(torch.from_numpy(X[split:]), torch.from_numpy(y[split:]))
    g = torch.Generator().manual_seed(seed)
    return (
        DataLoader(train_ds, batch_size=batch_size, shuffle=True, num_workers=0, generator=g),
        DataLoader(val_ds, batch_size=batch_size, shuffle=False, num_workers=0),
    )


def train_one_epoch(
    model: nn.Module,
    loader: DataLoader,
    optimizer: torch.optim.Optimizer,
    criterion: nn.Module,
    device: str = "cpu",
    max_grad_norm: float = 1.0,
    amp_enabled: bool = False,
) -> float:
    """Run one training epoch with zero_grad(set_to_none=True), clipping, and optional CUDA AMP."""
    # TODO(7): Bật model.train(), lặp từng batch (xb, yb):
    # - zero_grad(set_to_none=True)
    # - tính loss (dùng torch.amp.autocast('cuda', enabled=use_cuda_amp))
    # - backward + unscale (nếu scaler bật) + clip_grad_norm_(model.parameters(), max_grad_norm) + step
    # - trả về mean loss theo số mẫu.
    raise NotImplementedError("TODO(7): Hoàn thiện train_one_epoch()")


def evaluate_epoch(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    device: str = "cpu",
) -> tuple[float, float]:
    """Evaluate loss and accuracy with model.eval() and torch.no_grad()."""
    # TODO(8): Bật model.eval() và with torch.no_grad(): tính (val_loss, val_accuracy).
    raise NotImplementedError("TODO(8): Hoàn thiện evaluate_epoch()")


def sanity_overfit_one_batch(
    model: nn.Module,
    xb: torch.Tensor,
    yb: torch.Tensor,
    steps: int = 50,
    lr: float = 0.05,
) -> tuple[float, float]:
    """Sanity check: a valid model must overfit a single tiny batch near zero loss."""
    # TODO(9): Huấn luyện đúng 1 batch (xb, yb) trong `steps` bước và trả về (initial_loss, final_loss).
    raise NotImplementedError("TODO(9): Hoàn thiện sanity_overfit_one_batch()")


def save_checkpoint(
    path: str | Path,
    model: nn.Module,
    epoch: int,
    val_loss: float,
    config: TrainConfig,
) -> Path:
    """Save portable model weights and training metadata."""
    # TODO(10): Lưu dict gồm "model_state_dict", "epoch", "val_loss", "seed" bằng torch.save.
    raise NotImplementedError("TODO(10): Hoàn thiện save_checkpoint()")


def load_checkpoint_for_inference(path: str | Path, model: nn.Module, device: str = "cpu") -> dict[str, object]:
    """Load checkpoint weights safely and switch model to eval() mode."""
    # TODO(11): Nạp checkpoint bằng torch.load(..., map_location=device, weights_only=True),
    # load_state_dict và chuyển model.eval(), trả về metadata.
    raise NotImplementedError("TODO(11): Hoàn thiện load_checkpoint_for_inference()")
