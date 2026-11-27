"""Pure-Python training config & early-stopping state machine (Starter)."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class TrainConfig:
    """Validated training configuration respecting Windows 11 & RTX 4060 constraints."""

    seed: int = 42
    epochs: int = 5
    batch_size: int = 16
    lr: float = 1e-2
    max_grad_norm: float = 1.0
    num_workers: int = 0
    prefer_amp: bool = True

    def validate(self) -> None:
        # TODO(1): Kiểm tra epochs >= 1, batch_size >= 1, lr > 0, max_grad_norm > 0, 0 <= num_workers <= 4.
        raise NotImplementedError("TODO(1): Hoàn thiện TrainConfig.validate()")


def resolve_runtime_flags(prefer_amp: bool, cuda_available: bool) -> dict[str, object]:
    """Select honest device string and whether CUDA AMP fp16 is active."""
    # TODO(2): Nếu cuda_available là True -> device="cuda", amp_enabled=bool(prefer_amp).
    # Nếu cuda_available là False -> device="cpu", amp_enabled=False (không bật CUDA AMP trên CPU!).
    raise NotImplementedError("TODO(2): Hoàn thiện resolve_runtime_flags()")


class EarlyStoppingTracker:
    """Track best validation loss and trigger stop after `patience` non-improving epochs."""

    def __init__(self, patience: int = 3, min_delta: float = 1e-4) -> None:
        if patience < 1:
            raise ValueError("patience phải >= 1")
        self.patience = patience
        self.min_delta = min_delta
        self.best_loss: float | None = None
        self.bad_epochs: int = 0

    def step(self, val_loss: float) -> tuple[bool, bool]:
        """Update tracker with val_loss and return (is_best, should_stop)."""
        # TODO(3): Nếu best_loss is None hoặc val_loss < best_loss - min_delta -> cập nhật best_loss, reset bad_epochs=0, trả về (True, False).
        # Ngược lại tăng bad_epochs += 1, trả về (False, bad_epochs >= patience).
        raise NotImplementedError("TODO(3): Hoàn thiện EarlyStoppingTracker.step()")
