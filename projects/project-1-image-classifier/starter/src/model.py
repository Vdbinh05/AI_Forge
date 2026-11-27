"""Scratch CNN and Transfer Learning model builders (Starter)."""

from __future__ import annotations

import torch
import torch.nn as nn


class ScratchSmallCNN(nn.Module):
    """Lightweight 3-block CNN built from scratch (lesson-p06-05)."""

    def __init__(self, num_classes: int = 3) -> None:
        super().__init__()
        # TODO(5): Xây dựng self.features gồm 3 block Conv2d(padding=1) -> BatchNorm2d -> ReLU -> MaxPool2d(2)
        # theo sau bởi nn.AdaptiveAvgPool2d((1, 1)) và self.classifier = nn.Linear(..., num_classes).
        raise NotImplementedError("TODO(5): Hoàn thiện ScratchSmallCNN.__init__()")

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # TODO(6): Trả về logits shape (B, num_classes).
        raise NotImplementedError("TODO(6): Hoàn thiện ScratchSmallCNN.forward()")


def build_classifier(
    backbone: str = "scratch_cnn",
    num_classes: int = 3,
    pretrained: bool = False,
    freeze_backbone: bool = False,
) -> nn.Module:
    """Build ScratchSmallCNN or torchvision transfer learning classifier (offline-safe by default)."""
    # TODO(7): Hỗ trợ "scratch_cnn", "resnet18", "mobilenet_v3_small".
    # Với "resnet18" / "mobilenet_v3_small", chỉ nạp weights mặc định nếu pretrained=True;
    # thay lớp classification head cuối cùng bằng nn.Linear(..., num_classes);
    # nếu freeze_backbone=True thì khóa requires_grad=False cho phần thân trước khi thay head.
    raise NotImplementedError("TODO(7): Hoàn thiện build_classifier()")
