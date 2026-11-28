"""L2 normalization, Cosine-vs-L2 equivalence helpers, and deterministic dual encoders (Starter)."""

from __future__ import annotations

import math
from typing import Sequence

CONCEPT_AXES = ("cat", "dog", "car", "shoe", "red", "blue", "outdoor", "indoor")


def l2_normalize_py(vec: Sequence[float], eps: float = 1e-12) -> list[float]:
    """Pure-Python safe L2 normalization returning zero vector if norm < eps."""
    # TODO(1): Tính chuẩn L2 của `vec`; nếu norm < eps trả về vector toàn 0.0, ngược lại chia từng phần tử cho norm.
    raise NotImplementedError("TODO(1): Hoàn thiện l2_normalize_py()")


def l2_normalize_numpy(arr, eps: float = 1e-12):
    """Row-wise safe L2 normalization returning contiguous float32 array."""
    import numpy as np

    # TODO(2): Ép kiểu float32 2D (nếu 1D nâng lên 2D hoặc chuẩn hóa đúng từng hàng),
    # tránh chia cho 0 bằng np.where(norms >= eps, ...), và trả về np.ascontiguousarray(..., dtype=np.float32).
    raise NotImplementedError("TODO(2): Hoàn thiện l2_normalize_numpy()")


def cosine_vs_l2_squared_identity(u: Sequence[float], v: Sequence[float]) -> dict[str, float]:
    """Verify ||u_hat - v_hat||_2^2 == 2 - 2 * <u_hat, v_hat> on L2-normalized vectors."""
    # TODO(3): Chuẩn hóa L2 cho u và v, tính:
    # - cosine_sim = dot(u_hat, v_hat)
    # - l2_sq_normalized = sum((ui - vi)^2)
    # - identity_rhs = 2.0 - 2.0 * cosine_sim
    # - abs_diff = abs(l2_sq_normalized - identity_rhs)
    raise NotImplementedError("TODO(3): Hoàn thiện cosine_vs_l2_squared_identity()")


class DeterministicDualEncoder:
    """Offline lightweight text & image-metadata dual encoder for smoke tests (no 350MB download)."""

    def __init__(self, dim: int = len(CONCEPT_AXES)) -> None:
        self.dim = dim

    def encode_text(self, query: str) -> list[float]:
        # TODO(4): Mã hóa truy vấn text dựa trên tần suất từ khóa thuộc CONCEPT_AXES + ký tự hash ổn định,
        # sau đó trả về vector đã l2_normalize_py(). Báo ValueError nếu query rỗng.
        raise NotImplementedError("TODO(4): Hoàn thiện DeterministicDualEncoder.encode_text()")

    def encode_image_tags(self, tags: Sequence[str]) -> list[float]:
        # TODO(5): Mã hóa danh sách thẻ/thuộc tính ảnh vào cùng không gian CONCEPT_AXES rồi l2_normalize_py().
        raise NotImplementedError("TODO(5): Hoàn thiện DeterministicDualEncoder.encode_image_tags()")


class OpenCLIPEncoder:
    """Optional real multimodal encoder backed by open-clip-torch (lazy-imported)."""

    def __init__(
        self,
        model_name: str = "ViT-B-32",
        pretrained: str = "laion2b_s34b_b79k",
        device: str = "cpu",
    ) -> None:
        # TODO(6): Lazy-import `open_clip` và `torch`, gọi create_model_and_transforms(..., device=device),
        # chuyển model sang eval() và lưu tokenizer. Nếu thiếu `open-clip-torch`, ném RuntimeError hướng dẫn rõ.
        raise NotImplementedError("TODO(6): Hoàn thiện OpenCLIPEncoder.__init__()")

    def encode_text(self, query: str) -> list[float]:
        raise NotImplementedError("TODO(6): Hoàn thiện OpenCLIPEncoder.encode_text()")

    def encode_image(self, image) -> list[float]:
        raise NotImplementedError("TODO(6): Hoàn thiện OpenCLIPEncoder.encode_image()")
