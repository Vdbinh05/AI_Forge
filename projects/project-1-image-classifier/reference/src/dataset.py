"""Reference leak-free dataset splitting, normalization statistics, and synthetic RGB generator."""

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


def load_image_folder_records(data_dir: str | Path) -> tuple[list[ImageSampleRecord], list[str]]:
    """Load class-subfolder image records (<root>/<class_name>/<group>_*.ppm|.png|.jpg)."""
    root = Path(data_dir)
    if not root.is_dir():
        raise FileNotFoundError(f"Không tìm thấy thư mục dữ liệu ảnh: {root}")
    allowed_exts = {".ppm", ".png", ".jpg", ".jpeg", ".bmp"}
    class_dirs = sorted([d for d in root.iterdir() if d.is_dir()], key=lambda p: p.name)
    if not class_dirs:
        raise ValueError(f"Thư mục {root} không có thư mục con theo lớp nào.")

    records: list[ImageSampleRecord] = []
    class_names = [d.name for d in class_dirs]
    for label_idx, cls_dir in enumerate(class_dirs):
        files = sorted([p for p in cls_dir.iterdir() if p.is_file() and p.suffix.lower() in allowed_exts])
        for img_path in files:
            stem_prefix = img_path.stem.split("_")[0] if "_" in img_path.stem else img_path.stem
            records.append(
                ImageSampleRecord(
                    sample_id=f"{cls_dir.name}/{img_path.name}",
                    group_id=f"{cls_dir.name}_{stem_prefix}",
                    label=label_idx,
                    pattern_name=cls_dir.name,
                    image_path=str(img_path),
                )
            )
    if not records:
        raise ValueError(f"Không tìm thấy tệp ảnh hợp lệ trong {root}")
    return records, class_names


def _read_binary_ppm(path: Path):
    import torch

    raw = path.read_bytes()
    pos = 0
    tokens: list[bytes] = []
    while len(tokens) < 4 and pos < len(raw):
        while pos < len(raw) and raw[pos] in b" \t\r\n":
            pos += 1
        if pos < len(raw) and raw[pos] == ord("#"):
            while pos < len(raw) and raw[pos] != ord("\n"):
                pos += 1
            continue
        start = pos
        while pos < len(raw) and raw[pos] not in b" \t\r\n":
            pos += 1
        if start < pos:
            tokens.append(raw[start:pos])
    if len(tokens) < 4 or tokens[0] != b"P6":
        raise ValueError(f"Chỉ hỗ trợ PPM nhị phân P6 khi không có Pillow: {path}")
    width, height, maxval = int(tokens[1]), int(tokens[2]), int(tokens[3])
    pos += 1
    pixels = raw[pos : pos + width * height * 3]
    if len(pixels) != width * height * 3:
        raise ValueError(f"Dữ liệu pixel PPM không đủ kích thước trong {path}")
    arr = torch.tensor(list(pixels), dtype=torch.float32).view(height, width, 3) / float(max(1, maxval))
    return arr.permute(2, 0, 1).contiguous()


def load_image_tensor(path: str | Path, image_size: int = 32):
    import torch
    import torch.nn.functional as F

    p = Path(path)
    if p.suffix.lower() == ".ppm":
        tensor = _read_binary_ppm(p)
    else:
        from PIL import Image
        import numpy as np

        with Image.open(p) as im:
            rgb = im.convert("RGB")
            arr = np.asarray(rgb, dtype=np.float32) / 255.0
            tensor = torch.from_numpy(arr).permute(2, 0, 1).contiguous()
    if tensor.shape[1] != image_size or tensor.shape[2] != image_size:
        tensor = F.interpolate(
            tensor.unsqueeze(0), size=(image_size, image_size), mode="bilinear", align_corners=False
        ).squeeze(0)
    return torch.clamp(tensor, 0.0, 1.0)


def apply_deterministic_color_jitter(img, seed_val: int):
    import torch

    delta = ((seed_val % 7) - 3) * 0.03
    contrast = 1.0 + (((seed_val % 5) - 2) * 0.05)
    mean_pix = img.mean(dim=(1, 2), keepdim=True)
    jittered = (img - mean_pix) * contrast + mean_pix + delta
    return torch.clamp(jittered, 0.0, 1.0)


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
        if rec.image_path:
            x = load_image_tensor(rec.image_path, image_size=self.image_size)
        else:
            x = render_synthetic_tensor(rec, image_size=self.image_size, seed=self.seed)
        if self.transform_cfg["random_horizontal_flip"] and ((idx + self.seed) % 2 == 0):
            x = torch.flip(x, dims=[2])
        if self.transform_cfg["color_jitter"]:
            x = apply_deterministic_color_jitter(x, idx + self.seed)
        mean_t = torch.tensor(self.mean, dtype=torch.float32).view(3, 1, 1)
        std_t = torch.tensor(self.std, dtype=torch.float32).view(3, 1, 1)
        x = (x - mean_t) / torch.clamp(std_t, min=1e-6)
        return x, rec.label
