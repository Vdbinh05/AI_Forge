"""Vectorized NumPy linear algebra & Ridge GD engine (Starter)."""

from __future__ import annotations

import numpy as np


def l2_normalize_rows(X: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    """L2-normalize each row of a 2D array without zero-division NaNs."""
    # TODO(6): Tính norm theo axis=1, keepdims=True; chỉ chia các hàng có norm >= eps (hàng 0 giữ nguyên 0).
    raise NotImplementedError("TODO(6): Hoàn thiện l2_normalize_rows()")


def cosine_similarity_matrix(A: np.ndarray, B: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    """Compute pairwise cosine similarity matrix of shape (M, N)."""
    # TODO(7): Chuẩn hóa hàng của A và B rồi nhân ma trận A_norm @ B_norm.T.
    raise NotImplementedError("TODO(7): Hoàn thiện cosine_similarity_matrix()")


def orthogonal_projection(v: np.ndarray, u: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    """Project vector v onto non-zero direction u."""
    # TODO(8): Tính ((v . u) / (u . u)) * u; nếu ||u||^2 < eps -> raise ValueError.
    raise NotImplementedError("TODO(8): Hoàn thiện orthogonal_projection()")


def stable_softmax_batch(logits: np.ndarray) -> np.ndarray:
    """Numerically stable softmax along the last axis."""
    # TODO(9): Trừ np.max(logits, axis=-1, keepdims=True) rồi tính exp / sum(exp).
    raise NotImplementedError("TODO(9): Hoàn thiện stable_softmax_batch()")


def cross_entropy_from_logits(logits: np.ndarray, targets: np.ndarray, eps: float = 1e-12) -> float:
    """Compute mean categorical cross-entropy loss from raw logits and integer class indices."""
    # TODO(10): Tính probs = stable_softmax_batch(logits), lấy probs[np.arange(N), targets],
    # clip [eps, 1.0], trả về float(-np.mean(np.log(...))).
    raise NotImplementedError("TODO(10): Hoàn thiện cross_entropy_from_logits()")


def ridge_loss_and_grad(
    X: np.ndarray,
    y: np.ndarray,
    w: np.ndarray,
    l2_lambda: float = 0.0,
) -> tuple[float, np.ndarray]:
    """Compute Ridge MSE objective and exact analytical gradient wrt w."""
    # TODO(11): L(w) = (1/N)*||X@w - y||^2 + l2_lambda * ||w||^2
    # grad = (2/N) * X.T @ (X@w - y) + 2 * l2_lambda * w
    raise NotImplementedError("TODO(11): Hoàn thiện ridge_loss_and_grad()")


def finite_difference_grad(
    fn,
    w: np.ndarray,
    eps: float = 1e-5,
) -> np.ndarray:
    """Central finite-difference gradient check for arbitrary scalar objective fn(w)."""
    # TODO(12): Với từng tọa độ i, tính (fn(w + eps*e_i) - fn(w - eps*e_i)) / (2*eps).
    raise NotImplementedError("TODO(12): Hoàn thiện finite_difference_grad()")


def fit_ridge_gd(
    X: np.ndarray,
    y: np.ndarray,
    lr: float = 0.05,
    steps: int = 300,
    l2_lambda: float = 0.01,
) -> tuple[np.ndarray, list[float]]:
    """Run batch gradient descent for Ridge regression and track loss history."""
    # TODO(13): Khởi tạo w = np.zeros(X.shape[1]), lặp `steps` bước dùng ridge_loss_and_grad.
    raise NotImplementedError("TODO(13): Hoàn thiện fit_ridge_gd()")
