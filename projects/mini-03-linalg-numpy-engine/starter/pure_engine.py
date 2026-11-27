"""Pure-Python linear algebra & scalar optimization baseline (Starter)."""

from __future__ import annotations

import math


def dot_py(a: list[float], b: list[float]) -> float:
    """Compute dot product of two equal-length vectors."""
    # TODO(1): Kiểm tra len(a) == len(b) (nếu lệch -> raise ValueError), tính tổng a[i]*b[i].
    raise NotImplementedError("TODO(1): Hoàn thiện dot_py()")


def l2_norm_py(v: list[float]) -> float:
    """Compute Euclidean L2 norm sqrt(sum(x^2))."""
    # TODO(2): Tính chuẩn L2 của vector v.
    raise NotImplementedError("TODO(2): Hoàn thiện l2_norm_py()")


def cosine_similarity_py(a: list[float], b: list[float], eps: float = 1e-12) -> float:
    """Compute cosine similarity safely returning 0.0 when either norm < eps."""
    # TODO(3): Tính cosine similarity = dot(a, b) / (||a|| * ||b||), xử lý an toàn vector 0.
    raise NotImplementedError("TODO(3): Hoàn thiện cosine_similarity_py()")


def stable_softmax_py(logits: list[float]) -> list[float]:
    """Compute numerically stable softmax using max subtraction."""
    # TODO(4): Nếu logits rỗng -> raise ValueError. Trừ max(logits) trước khi exp().
    raise NotImplementedError("TODO(4): Hoàn thiện stable_softmax_py()")


def ridge_gd_1d_py(
    xs: list[float],
    ys: list[float],
    lr: float = 0.05,
    steps: int = 200,
    l2_lambda: float = 0.1,
) -> tuple[float, list[float]]:
    """Minimize (1/N)*sum((w*x_i - y_i)^2) + l2_lambda * w^2 via gradient descent."""
    # TODO(5): Khởi tạo w = 0.0, cập nhật grad = (2/N)*sum((w*x - y)*x) + 2*l2_lambda*w,
    # trả về (w, loss_history).
    raise NotImplementedError("TODO(5): Hoàn thiện ridge_gd_1d_py()")
