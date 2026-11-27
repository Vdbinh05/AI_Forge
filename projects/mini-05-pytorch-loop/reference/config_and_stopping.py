"""Reference pure-Python training config & early-stopping state machine."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class TrainConfig:
    seed: int = 42
    epochs: int = 5
    batch_size: int = 16
    lr: float = 1e-2
    max_grad_norm: float = 1.0
    num_workers: int = 0
    prefer_amp: bool = True

    def validate(self) -> None:
        if self.epochs < 1:
            raise ValueError("epochs phải >= 1")
        if self.batch_size < 1:
            raise ValueError("batch_size phải >= 1")
        if self.lr <= 0.0:
            raise ValueError("lr phải > 0")
        if self.max_grad_norm <= 0.0:
            raise ValueError("max_grad_norm phải > 0")
        if not (0 <= self.num_workers <= 4):
            raise ValueError("num_workers nên nằm trong [0, 4] trên Windows 11 (khuyến nghị 0..2)")


def resolve_runtime_flags(prefer_amp: bool, cuda_available: bool) -> dict[str, object]:
    if cuda_available:
        return {"device": "cuda", "amp_enabled": bool(prefer_amp)}
    return {"device": "cpu", "amp_enabled": False}


class EarlyStoppingTracker:
    def __init__(self, patience: int = 3, min_delta: float = 1e-4) -> None:
        if patience < 1:
            raise ValueError("patience phải >= 1")
        self.patience = patience
        self.min_delta = min_delta
        self.best_loss: float | None = None
        self.bad_epochs: int = 0

    def step(self, val_loss: float) -> tuple[bool, bool]:
        if self.best_loss is None or val_loss < (self.best_loss - self.min_delta):
            self.best_loss = float(val_loss)
            self.bad_epochs = 0
            return True, False
        self.bad_epochs += 1
        return False, self.bad_epochs >= self.patience
