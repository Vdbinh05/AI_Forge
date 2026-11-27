"""Reference reproducible PyTorch training loop, gradient clipping, AMP & checkpointing."""

from __future__ import annotations

from pathlib import Path
import random

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

from config_and_stopping import TrainConfig


def seed_everything(seed: int = 42) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


class TabularMLP(nn.Module):
    def __init__(self, in_features: int, hidden_dim: int = 32, num_classes: int = 2) -> None:
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_features, hidden_dim),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(hidden_dim, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)


def make_synthetic_loader(
    n_samples: int = 96,
    in_features: int = 6,
    batch_size: int = 16,
    seed: int = 42,
) -> tuple[DataLoader, DataLoader]:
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
    model.train()
    use_cuda_amp = bool(amp_enabled and str(device).startswith("cuda") and torch.cuda.is_available())
    scaler = torch.amp.GradScaler("cuda", enabled=use_cuda_amp)

    total_loss = 0.0
    total_samples = 0
    for xb, yb in loader:
        xb = xb.to(device)
        yb = yb.to(device)
        optimizer.zero_grad(set_to_none=True)
        with torch.amp.autocast("cuda", enabled=use_cuda_amp):
            logits = model(xb)
            loss = criterion(logits, yb)
        if use_cuda_amp:
            scaler.scale(loss).backward()
            scaler.unscale_(optimizer)
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_grad_norm)
            scaler.step(optimizer)
            scaler.update()
        else:
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_grad_norm)
            optimizer.step()
        bs = xb.shape[0]
        total_loss += float(loss.item()) * bs
        total_samples += bs
    return total_loss / max(total_samples, 1)


def evaluate_epoch(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    device: str = "cpu",
) -> tuple[float, float]:
    model.eval()
    total_loss = 0.0
    correct = 0
    total_samples = 0
    with torch.no_grad():
        for xb, yb in loader:
            xb = xb.to(device)
            yb = yb.to(device)
            logits = model(xb)
            loss = criterion(logits, yb)
            preds = torch.argmax(logits, dim=1)
            bs = xb.shape[0]
            total_loss += float(loss.item()) * bs
            correct += int((preds == yb).sum().item())
            total_samples += bs
    n = max(total_samples, 1)
    return total_loss / n, correct / n


def sanity_overfit_one_batch(
    model: nn.Module,
    xb: torch.Tensor,
    yb: torch.Tensor,
    steps: int = 50,
    lr: float = 0.05,
) -> tuple[float, float]:
    model.train()
    opt = torch.optim.AdamW(model.parameters(), lr=lr)
    crit = nn.CrossEntropyLoss()
    losses: list[float] = []
    for _ in range(steps):
        opt.zero_grad(set_to_none=True)
        loss = crit(model(xb), yb)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        losses.append(float(loss.item()))
    return losses[0], losses[-1]


def save_checkpoint(
    path: str | Path,
    model: nn.Module,
    epoch: int,
    val_loss: float,
    config: TrainConfig,
) -> Path:
    out_path = Path(path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "model_state_dict": model.state_dict(),
        "epoch": int(epoch),
        "val_loss": float(val_loss),
        "seed": int(config.seed),
    }
    torch.save(payload, out_path)
    return out_path


def load_checkpoint_for_inference(path: str | Path, model: nn.Module, device: str = "cpu") -> dict[str, object]:
    ckpt = torch.load(Path(path), map_location=device, weights_only=True)
    model.load_state_dict(ckpt["model_state_dict"])
    model.to(device)
    model.eval()
    return {
        "epoch": int(ckpt["epoch"]),
        "val_loss": float(ckpt["val_loss"]),
        "seed": int(ckpt["seed"]),
    }
