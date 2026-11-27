"""Reference vectorized NumPy linear algebra & Ridge GD engine."""

from __future__ import annotations

import numpy as np


def l2_normalize_rows(X: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    arr = np.asarray(X, dtype=np.float64)
    if arr.ndim != 2:
        raise ValueError(f"Kỳ vọng ma trận 2D, nhận ndim={arr.ndim}")
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    safe_norms = np.where(norms >= eps, norms, 1.0)
    out = arr / safe_norms
    out = np.where(norms >= eps, out, 0.0)
    return out


def cosine_similarity_matrix(A: np.ndarray, B: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    A_n = l2_normalize_rows(A, eps=eps)
    B_n = l2_normalize_rows(B, eps=eps)
    if A_n.shape[1] != B_n.shape[1]:
        raise ValueError(f"Số chiều đặc trưng không khớp: {A_n.shape[1]} != {B_n.shape[1]}")
    return A_n @ B_n.T


def orthogonal_projection(v: np.ndarray, u: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    v_arr = np.asarray(v, dtype=np.float64)
    u_arr = np.asarray(u, dtype=np.float64)
    denom = float(np.dot(u_arr, u_arr))
    if denom < eps:
        raise ValueError("Vector chiếu u có độ dài bằng 0.")
    return (float(np.dot(v_arr, u_arr)) / denom) * u_arr


def stable_softmax_batch(logits: np.ndarray) -> np.ndarray:
    arr = np.asarray(logits, dtype=np.float64)
    if arr.size == 0:
        raise ValueError("Logits rỗng.")
    shifted = arr - np.max(arr, axis=-1, keepdims=True)
    exps = np.exp(shifted)
    return exps / np.sum(exps, axis=-1, keepdims=True)


def cross_entropy_from_logits(logits: np.ndarray, targets: np.ndarray, eps: float = 1e-12) -> float:
    logits_arr = np.asarray(logits, dtype=np.float64)
    targets_arr = np.asarray(targets, dtype=np.int64)
    if logits_arr.ndim != 2 or targets_arr.ndim != 1 or logits_arr.shape[0] != targets_arr.shape[0]:
        raise ValueError("Shape logits phải là (N, C) và targets là (N,).")
    probs = stable_softmax_batch(logits_arr)
    chosen = probs[np.arange(logits_arr.shape[0]), targets_arr]
    return float(-np.mean(np.log(np.clip(chosen, eps, 1.0))))


def ridge_loss_and_grad(
    X: np.ndarray,
    y: np.ndarray,
    w: np.ndarray,
    l2_lambda: float = 0.0,
) -> tuple[float, np.ndarray]:
    X_arr = np.asarray(X, dtype=np.float64)
    y_arr = np.asarray(y, dtype=np.float64)
    w_arr = np.asarray(w, dtype=np.float64)
    n = X_arr.shape[0]
    residuals = X_arr @ w_arr - y_arr
    loss = float(np.mean(residuals ** 2) + l2_lambda * np.dot(w_arr, w_arr))
    grad = (2.0 / n) * (X_arr.T @ residuals) + 2.0 * l2_lambda * w_arr
    return loss, grad


def finite_difference_grad(fn, w: np.ndarray, eps: float = 1e-5) -> np.ndarray:
    w_arr = np.asarray(w, dtype=np.float64).copy()
    grad = np.zeros_like(w_arr)
    for i in range(w_arr.size):
        orig = w_arr.flat[i]
        w_arr.flat[i] = orig + eps
        f_plus = float(fn(w_arr))
        w_arr.flat[i] = orig - eps
        f_minus = float(fn(w_arr))
        w_arr.flat[i] = orig
        grad.flat[i] = (f_plus - f_minus) / (2.0 * eps)
    return grad


def fit_ridge_gd(
    X: np.ndarray,
    y: np.ndarray,
    lr: float = 0.05,
    steps: int = 300,
    l2_lambda: float = 0.01,
) -> tuple[np.ndarray, list[float]]:
    X_arr = np.asarray(X, dtype=np.float64)
    y_arr = np.asarray(y, dtype=np.float64)
    w = np.zeros(X_arr.shape[1], dtype=np.float64)
    history: list[float] = []
    for _ in range(steps):
        loss, grad = ridge_loss_and_grad(X_arr, y_arr, w, l2_lambda=l2_lambda)
        history.append(loss)
        w = w - lr * grad
    return w, history
