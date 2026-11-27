"""Reference leak-free dataset splitting, normalization statistics, and synthetic RGB generator."""

from __future__ import annotations

from dataclasses import dataclass
import random
from typing import Sequence


@dataclass(frozen=True)
class ImageSampleRecord:
    """Metadata descriptor for one image sample."""

    sample_id: str
    group_id: str
    label: int
    pattern_name: str


def make_synthetic_image_records(
    samples_per_class: int = 12,
    group_size: int = 2,
) -> list[ImageSampleRecord]:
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


def assert_no_split_leakage(
    train_records: Sequence[ImageSampleRecord],
    val_records: Sequence[ImageSampleRecord],
    test_records: Sequence[ImageSampleRecord],
) -> None:
    """Verify strictly disjoint sample_id AND group_id across train, val, and test."""
    tr_ids = {r.sample_id for r in train_records}
    va_ids = {r.sample_id for r in val_records}
    te_ids = {r.sample_id for r in test_records}
    if (tr_ids & va_ids) or (tr_ids & te_ids) or (va_ids & te_ids):
        raise ValueError("Phát hiện sample_id trùng lặp giữa train/val/test.")

    tr_grp = {r.group_id for r in train_records}
    va_grp = {r.group_id for r in val_records}
    te_grp = {r.group_id for r in test_records}
    if (tr_grp & va_grp) or (tr_grp & te_grp) or (va_grp & te_grp):
        raise ValueError("Phát hiện group_id bị rò rỉ giữa train/val/test.")


def split_records_by_group(
    records: Sequence[ImageSampleRecord],
    val_ratio: float = 0.2,
    test_ratio: float = 0.2,
    seed: int = 42,
) -> tuple[list[ImageSampleRecord], list[ImageSampleRecord], list[ImageSampleRecord]]:
    """Split records into train/val/test ensuring ZERO sample_id and ZERO group_id overlap."""
    if not records:
        raise ValueError("Danh sách ảnh không được rỗng.")
    if val_ratio <= 0 or test_ratio <= 0 or (val_ratio + test_ratio) >= 0.8:
        raise ValueError("val_ratio và test_ratio không hợp lệ.")

    # Group strictly by group_id first so correlated frames never cross splits.
    groups_map: dict[str, list[ImageSampleRecord]] = {}
    for rec in records:
        groups_map.setdefault(rec.group_id, []).append(rec)

    by_class_groups: dict[int, list[list[ImageSampleRecord]]] = {}
    for grp_records in groups_map.values():
        primary_label = grp_records[0].label
        by_class_groups.setdefault(primary_label, []).append(grp_records)

    rng = random.Random(seed)
    train_out: list[ImageSampleRecord] = []
    val_out: list[ImageSampleRecord] = []
    test_out: list[ImageSampleRecord] = []

    for cls_groups in by_class_groups.values():
        shuffled = list(cls_groups)
        rng.shuffle(shuffled)
        n = len(shuffled)
        if n < 3:
            raise ValueError("Mỗi lớp cần tối thiểu 3 group_id để chia train/val/test sạch.")
        n_val = max(1, int(round(n * val_ratio)))
        n_test = max(1, int(round(n * test_ratio)))
        while n_val + n_test >= n:
            if n_val >= n_test and n_val > 1:
                n_val -= 1
            elif n_test > 1:
                n_test -= 1
            else:
                break
        for g in shuffled[:n_val]:
            val_out.extend(g)
        for g in shuffled[n_val : n_val + n_test]:
            test_out.extend(g)
        for g in shuffled[n_val + n_test :]:
            train_out.extend(g)

    assert_no_split_leakage(train_out, val_out, test_out)
    return train_out, val_out, test_out


def build_split_transform_config(split_name: str) -> dict[str, object]:
    """Return preprocessing flags ensuring augmentation runs ONLY on 'train'."""
    norm = split_name.strip().lower()
    if norm == "train":
        return {"random_horizontal_flip": True, "color_jitter": True, "normalize": True}
    if norm in ("val", "test"):
        return {"random_horizontal_flip": False, "color_jitter": False, "normalize": True}
    raise ValueError(f"split_name không hợp lệ: {split_name!r}. Chỉ chấp nhận train/val/test.")


def render_synthetic_tensor(
    record: ImageSampleRecord,
    image_size: int = 32,
    seed: int = 42,
):
    import torch

    gen = torch.Generator().manual_seed(abs(hash((record.sample_id, seed))) % (2**31))
    img = torch.rand((3, image_size, image_size), generator=gen, dtype=torch.float32) * 0.15
    if record.label == 0:
        img[0, ::4, :] += 0.80
        img[1, 1::4, :] += 0.20
    elif record.label == 1:
        img[1, :, ::4] += 0.80
        img[2, :, 1::4] += 0.20
    else:
        idx = torch.arange(image_size)
        img[2, idx, idx] += 0.80
        img[2, idx, image_size - 1 - idx] += 0.80
    return torch.clamp(img, 0.0, 1.0)


def compute_train_channel_stats(train_tensors) -> tuple[list[float], list[float]]:
    import torch

    if isinstance(train_tensors, (list, tuple)):
        stacked = torch.stack(list(train_tensors), dim=0)
    else:
        stacked = train_tensors
    if stacked.ndim != 4 or stacked.shape[1] != 3:
        raise ValueError(f"Kỳ vọng tensor shape (N, 3, H, W), nhận {tuple(stacked.shape)}")
    mean = stacked.mean(dim=(0, 2, 3)).tolist()
    std = torch.clamp(stacked.std(dim=(0, 2, 3), unbiased=False), min=1e-6).tolist()
    return [float(m) for m in mean], [float(s) for s in std]


class SyntheticVisionDataset:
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
        x = render_synthetic_tensor(rec, image_size=self.image_size, seed=self.seed)
        if self.transform_cfg["random_horizontal_flip"] and ((idx + self.seed) % 2 == 0):
            x = torch.flip(x, dims=[2])
        mean_t = torch.tensor(self.mean, dtype=torch.float32).view(3, 1, 1)
        std_t = torch.tensor(self.std, dtype=torch.float32).view(3, 1, 1)
        x = (x - mean_t) / torch.clamp(std_t, min=1e-6)
        return x, rec.label
