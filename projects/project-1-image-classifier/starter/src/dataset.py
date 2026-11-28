"""Leak-free dataset splitting, normalization statistics, and synthetic RGB generator (Starter)."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import random
from typing import Sequence


@dataclass(frozen=True)
class ImageSampleRecord:
    """Metadata descriptor for one image sample."""

    sample_id: str
    group_id: str
    label: int
    pattern_name: str
    image_path: str | None = None


def make_synthetic_image_records(
    samples_per_class: int = 12,
    group_size: int = 2,
) -> list[ImageSampleRecord]:
    """Create deterministic synthetic image metadata across 3 classes with shared groups."""
    patterns = ("horizontal_bars", "vertical_bars", "diagonal_cross")
    records: list[ImageSampleRecord] = []
    for cls_idx, pat in enumerate(patterns):
        for i in range(samples_per_class):
            grp = f"grp_c{cls_idx}_{i // max(1, group_size)}"
            records.append(
                ImageSampleRecord(
                    sample_id=f"img_c{cls_idx}_{i:03d}",
                    group_id=grp,
                    label=cls_idx,
                    pattern_name=pat,
                )
            )
    return records


def split_records_by_group(
    records: Sequence[ImageSampleRecord],
    val_ratio: float = 0.2,
    test_ratio: float = 0.2,
    seed: int = 42,
) -> tuple[list[ImageSampleRecord], list[ImageSampleRecord], list[ImageSampleRecord]]:
    """Split records into train/val/test ensuring ZERO sample_id and ZERO group_id overlap."""
    # TODO(1): Nhóm records theo group_id (không cho phép cùng group_id tách sang 2 tập!),
    # phân bổ đều theo lớp với random.Random(seed), đảm bảo train, val, test đều khác rỗng
    # và gọi assert_no_split_leakage(train, val, test) trước khi trả về.
    raise NotImplementedError("TODO(1): Hoàn thiện split_records_by_group()")


def assert_no_split_leakage(
    train_records: Sequence[ImageSampleRecord],
    val_records: Sequence[ImageSampleRecord],
    test_records: Sequence[ImageSampleRecord],
) -> None:
    """Verify strictly disjoint sample_id AND group_id across train, val, and test."""
    # TODO(2): Kiểm tra không có bất kỳ sample_id hay group_id nào giao nhau giữa 3 tập.
    # Nếu có bất kỳ giao cắt nào -> raise ValueError mô tả rõ ID bị rò rỉ.
    raise NotImplementedError("TODO(2): Hoàn thiện assert_no_split_leakage()")


def build_split_transform_config(split_name: str) -> dict[str, object]:
    """Return preprocessing flags ensuring augmentation runs ONLY on 'train'."""
    # TODO(3): Chỉ khi split_name == "train" mới bật random_horizontal_flip=True và color_jitter=True;
    # với "val" và "test", cả hai cờ augmentation phải là False; báo ValueError nếu split_name lạ.
    raise NotImplementedError("TODO(3): Hoàn thiện build_split_transform_config()")


def render_synthetic_tensor(
    record: ImageSampleRecord,
    image_size: int = 32,
    seed: int = 42,
):
    """Render deterministic synthetic RGB float32 tensor (3, H, W) in [0, 1] for offline smoke tests."""
    import torch

    gen = torch.Generator().manual_seed(abs(hash((record.sample_id, seed))) % (2**31))
    img = torch.rand((3, image_size, image_size), generator=gen, dtype=torch.float32) * 0.15
    if record.label == 0:  # horizontal bars (Red dominant)
        img[0, ::4, :] += 0.80
        img[1, 1::4, :] += 0.20
    elif record.label == 1:  # vertical bars (Green dominant)
        img[1, :, ::4] += 0.80
        img[2, :, 1::4] += 0.20
    else:  # diagonal cross (Blue dominant)
        idx = torch.arange(image_size)
        img[2, idx, idx] += 0.80
        img[2, idx, image_size - 1 - idx] += 0.80
    return torch.clamp(img, 0.0, 1.0)


def compute_train_channel_stats(train_tensors) -> tuple[list[float], list[float]]:
    """Compute per-channel (R, G, B) mean and std strictly from training tensors."""
    # TODO(4): Nhận list/tensor (N, 3, H, W), chỉ tính mean và std trên tập train theo 3 kênh RGB.
    raise NotImplementedError("TODO(4): Hoàn thiện compute_train_channel_stats()")


def load_image_folder_records(data_dir: str | Path) -> tuple[list[ImageSampleRecord], list[str]]:
    """Load class-subfolder image records (<root>/<class_name>/<group>_*.ppm|.png|.jpg)."""
    # TODO(5): Đọc thư mục con từng lớp trong data_dir, gán label theo thứ tự tên lớp, tạo ImageSampleRecord
    # với group_id suy ra từ tiền tố trước '_' của tên tệp để ảnh cùng nhóm không rò rỉ sang tập khác.
    raise NotImplementedError("TODO(5): Hoàn thiện load_image_folder_records()")


def load_image_tensor(path: str | Path, image_size: int = 32):
    """Load local PPM/RGB image tensor resized to (3, image_size, image_size) in [0, 1]."""
    raise NotImplementedError("TODO(6): Hoàn thiện load_image_tensor()")


def apply_deterministic_color_jitter(img, seed_val: int):
    """Apply subtle deterministic brightness/contrast jitter strictly on train split."""
    raise NotImplementedError("TODO(7): Hoàn thiện apply_deterministic_color_jitter()")


class SyntheticVisionDataset:
    """Lightweight PyTorch-compatible Dataset keeping train augmentation and normalization leak-free."""

    def __init__(
        self,
        records: Sequence[ImageSampleRecord],
        split_name: str,
        channel_mean: Sequence[float],
        channel_std: Sequence[float],
        image_size: int = 32,
        seed: int = 42,
    ) -> None:
        self.records = list(records)
        self.split_name = split_name
        self.transform_cfg = build_split_transform_config(split_name)
        self.mean = list(channel_mean)
        self.std = list(channel_std)
        self.image_size = image_size
        self.seed = seed

    def __len__(self) -> int:
        return len(self.records)

    def __getitem__(self, idx: int):
        import torch

        rec = self.records[idx]
        x = (
            load_image_tensor(rec.image_path, image_size=self.image_size)
            if rec.image_path
            else render_synthetic_tensor(rec, image_size=self.image_size, seed=self.seed)
        )
        if self.transform_cfg["random_horizontal_flip"] and ((idx + self.seed) % 2 == 0):
            x = torch.flip(x, dims=[2])
        if self.transform_cfg["color_jitter"]:
            x = apply_deterministic_color_jitter(x, idx + self.seed)
        mean_t = torch.tensor(self.mean, dtype=torch.float32).view(3, 1, 1)
        std_t = torch.tensor(self.std, dtype=torch.float32).view(3, 1, 1)
        x = (x - mean_t) / torch.clamp(std_t, min=1e-6)
        return x, rec.label
