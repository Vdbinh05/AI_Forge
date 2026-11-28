"""Reference L2 normalization, Cosine-vs-L2 equivalence helpers, and deterministic dual encoders."""

from __future__ import annotations

import hashlib
import math
import re
from typing import Sequence

CONCEPT_AXES = ("cat", "dog", "car", "shoe", "red", "blue", "outdoor", "indoor")


def l2_normalize_py(vec: Sequence[float], eps: float = 1e-12) -> list[float]:
    norm = math.sqrt(sum(float(x) * float(x) for x in vec))
    if norm < eps:
        return [0.0 for _ in vec]
    return [float(x) / norm for x in vec]


def l2_normalize_numpy(arr, eps: float = 1e-12):
    import numpy as np

    mat = np.asarray(arr, dtype=np.float32)
    was_1d = mat.ndim == 1
    if was_1d:
        mat = mat.reshape(1, -1)
    norms = np.linalg.norm(mat, axis=1, keepdims=True)
    safe = np.where(norms >= eps, norms, 1.0)
    out = np.where(norms >= eps, mat / safe, 0.0).astype(np.float32)
    out = np.ascontiguousarray(out, dtype=np.float32)
    return out[0] if was_1d else out


def cosine_vs_l2_squared_identity(u: Sequence[float], v: Sequence[float]) -> dict[str, float]:
    if len(u) != len(v) or not u:
        raise ValueError("Vector u và v phải cùng kích thước và khác rỗng.")
    uh = l2_normalize_py(u)
    vh = l2_normalize_py(v)
    cosine_sim = sum(a * b for a, b in zip(uh, vh))
    l2_sq = sum((a - b) ** 2 for a, b in zip(uh, vh))
    rhs = 2.0 - 2.0 * cosine_sim
    return {
        "cosine_sim": cosine_sim,
        "l2_sq_normalized": l2_sq,
        "identity_rhs": rhs,
        "abs_diff": abs(l2_sq - rhs),
    }


class DeterministicDualEncoder:
    """Offline lightweight text & image-metadata dual encoder for smoke tests."""

    def __init__(self, dim: int = len(CONCEPT_AXES)) -> None:
        self.dim = dim
        self._axis_index = {term: idx for idx, term in enumerate(CONCEPT_AXES)}

    def _encode_tokens(self, tokens: Sequence[str]) -> list[float]:
        vec = [0.0] * self.dim
        for tok in tokens:
            t = tok.strip().lower()
            if not t:
                continue
            if t in self._axis_index:
                vec[self._axis_index[t]] += 2.0
            else:
                digest = int(hashlib.md5(t.encode("utf-8")).hexdigest(), 16)
                vec[digest % self.dim] += 0.25
        return l2_normalize_py(vec)

    def encode_text(self, query: str) -> list[float]:
        if not isinstance(query, str) or not query.strip():
            raise ValueError("Truy vấn văn bản không được rỗng.")
        tokens = re.findall(r"[a-z0-9_]+", query.lower())
        if not tokens:
            raise ValueError("Truy vấn không chứa token hợp lệ.")
        return self._encode_tokens(tokens)

    def encode_image_tags(self, tags: Sequence[str]) -> list[float]:
        if not tags:
            return [0.0] * self.dim
        return self._encode_tokens([str(t).lower() for t in tags])


class OpenCLIPEncoder:
    """Optional real multimodal encoder backed by open-clip-torch (lazy-imported)."""

    def __init__(
        self,
        model_name: str = "ViT-B-32",
        pretrained: str = "laion2b_s34b_b79k",
        device: str = "cpu",
    ) -> None:
        try:
            import open_clip  # type: ignore[import-not-found]
            import torch
        except ImportError as exc:
            raise RuntimeError(
                "Cần cài đặt `open-clip-torch` và `torch` để chạy OpenCLIPEncoder thực tế; giữ nguyên DeterministicDualEncoder cho baseline offline."
            ) from exc

        self._torch = torch
        self.device = device
        self.model, _, self.preprocess = open_clip.create_model_and_transforms(
            model_name, pretrained=pretrained, device=device
        )
        self.model.eval()
        self.tokenizer = open_clip.get_tokenizer(model_name)

    def encode_text(self, query: str) -> list[float]:
        if not isinstance(query, str) or not query.strip():
            raise ValueError("Truy vấn văn bản không được rỗng.")
        tokens = self.tokenizer([query])
        if hasattr(tokens, "to"):
            tokens = tokens.to(self.device)
        with self._torch.no_grad():
            feats = self.model.encode_text(tokens)
            vec = feats[0].detach().cpu().tolist()
        return l2_normalize_py([float(v) for v in vec])

    def encode_image(self, image) -> list[float]:
        tensor = self.preprocess(image)
        if hasattr(tensor, "unsqueeze"):
            tensor = tensor.unsqueeze(0)
        if hasattr(tensor, "to"):
            tensor = tensor.to(self.device)
        with self._torch.no_grad():
            feats = self.model.encode_image(tensor)
            vec = feats[0].detach().cpu().tolist()
        return l2_normalize_py([float(v) for v in vec])
