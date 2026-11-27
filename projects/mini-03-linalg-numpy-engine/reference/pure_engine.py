"""Reference pure-Python linear algebra & scalar optimization baseline."""

from __future__ import annotations

import math


def dot_py(a: list[float], b: list[float]) -> float:
    if len(a) != len(b):
        raise ValueError(f"Kích thước vector không khớp: {len(a)} != {len(b)}")
    return float(sum(float(x) * float(y) for x, y in zip(a, b)))


def l2_norm_py(v: list[float]) -> float:
    return math.sqrt(sum(float(x) * float(x) for x in v))


def cosine_similarity_py(a: list[float], b: list[float], eps: float = 1e-12) -> float:
    if len(a) != len(b):
        raise ValueError(f"Kích thước vector không khớp: {len(a)} != {len(b)}")
    na = l2_norm_py(a)
    nb = l2_norm_py(b)
    if na < eps or nb < eps:
        return 0.0
    return dot_py(a, b) / (na * nb)


def stable_softmax_py(logits: list[float]) -> list[float]:
    if not logits:
        raise ValueError("Danh sách logits không được rỗng.")
    m = max(logits)
    exps = [math.exp(float(z) - m) for z in logits]
    denom = sum(exps)
    return [val / denom for val in exps]


def ridge_gd_1d_py(
    xs: list[float],
    ys: list[float],
    lr: float = 0.05,
    steps: int = 200,
    l2_lambda: float = 0.1,
) -> tuple[float, list[float]]:
    if len(xs) != len(ys) or not xs:
        raise ValueError("xs và ys phải cùng độ dài và không rỗng.")
    n = len(xs)
    w = 0.0
    history: list[float] = []
    for _ in range(steps):
        loss = sum((w * x - y) ** 2 for x, y in zip(xs, ys)) / n + l2_lambda * (w ** 2)
        history.append(loss)
        grad = (2.0 / n) * sum((w * x - y) * x for x, y in zip(xs, ys)) + 2.0 * l2_lambda * w
        w = w - lr * grad
    return w, history
