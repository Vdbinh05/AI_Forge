"""Reference Scratch CNN and Transfer Learning model builders."""

from __future__ import annotations

import torch
import torch.nn as nn


class ScratchSmallCNN(nn.Module):
    """Lightweight 3-block CNN built from scratch."""

    def __init__(self, num_classes: int = 3) -> None:
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, padding=1),
            nn.BatchNorm2d(16),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(16, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.AdaptiveAvgPool2d((1, 1)),
        )
        self.classifier = nn.Linear(64, num_classes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        feats = self.features(x)
        flat = torch.flatten(feats, 1)
        return self.classifier(flat)


def build_classifier(
    backbone: str = "scratch_cnn",
    num_classes: int = 3,
    pretrained: bool = False,
    freeze_backbone: bool = False,
) -> nn.Module:
    name = backbone.strip().lower()
    if name == "scratch_cnn":
        return ScratchSmallCNN(num_classes=num_classes)

    from torchvision import models

    if name == "resnet18":
        weights = models.ResNet18_Weights.DEFAULT if pretrained else None
        net = models.resnet18(weights=weights)
        if freeze_backbone:
            for p in net.parameters():
                p.requires_grad = False
            for m in net.modules():
                if isinstance(m, nn.BatchNorm2d):
                    m.eval()
        in_features = net.fc.in_features
        net.fc = nn.Linear(in_features, num_classes)
        return net

    if name == "mobilenet_v3_small":
        weights = models.MobileNet_V3_Small_Weights.DEFAULT if pretrained else None
        net = models.mobilenet_v3_small(weights=weights)
        if freeze_backbone:
            for p in net.parameters():
                p.requires_grad = False
            for m in net.modules():
                if isinstance(m, nn.BatchNorm2d):
                    m.eval()
        in_features = net.classifier[-1].in_features
        net.classifier[-1] = nn.Linear(in_features, num_classes)
        return net

    raise ValueError(f"Backbone không hỗ trợ: {backbone!r}")
