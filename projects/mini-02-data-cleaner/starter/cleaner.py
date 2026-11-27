"""Deterministic data cleaning pipeline (Starter)."""

from __future__ import annotations

import csv
from dataclasses import dataclass
import math
from pathlib import Path
import statistics
from typing import Iterable

MISSING_TOKENS = {"", "na", "n/a", "null", "none", "nan"}


@dataclass(frozen=True)
class CleanStats:
    """Statistics learned strictly from a reference/train batch."""

    median_minutes: float
    lower_minutes: float
    upper_minutes: float
    median_score: float


def parse_optional_float(raw: object) -> float | None:
    """Parse numeric field or return None for recognized missing tokens."""
    # TODO(1): Nếu raw là None hoặc chuỗi thuộc MISSING_TOKENS (sau .strip().lower()) -> trả về None.
    # Ngược lại chuyển sang float và kiểm tra math.isfinite(val), nếu lỗi -> raise ValueError.
    raise NotImplementedError("TODO(1): Hoàn thiện parse_optional_float()")


def deduplicate_rows(rows: Iterable[dict[str, object]], key: str = "record_id") -> list[dict[str, object]]:
    """Remove duplicate rows by key while preserving deterministic first-seen order."""
    # TODO(2): Duyệt rows, bỏ qua bản ghi có key rỗng hoặc đã xuất hiện trong tập `seen`.
    raise NotImplementedError("TODO(2): Hoàn thiện deduplicate_rows()")


def _percentile(sorted_vals: list[float], q: float) -> float:
    """Linear-interpolation percentile helper (0.0 <= q <= 1.0)."""
    if not sorted_vals:
        raise ValueError("Danh sách rỗng không thể tính phân vị.")
    if len(sorted_vals) == 1:
        return sorted_vals[0]
    pos = q * (len(sorted_vals) - 1)
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    frac = pos - lo
    return sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac


def fit_numeric_stats(rows: Iterable[dict[str, object]]) -> CleanStats:
    """Fit median and IQR outlier bounds from cleanable training rows only."""
    # TODO(3): Trích các giá trị hợp lệ của "minutes" và "score" từ rows.
    # Tính median_minutes, Q1 (25%), Q3 (75%), IQR = Q3 - Q1,
    # lower_minutes = max(0.0, Q1 - 1.5 * IQR), upper_minutes = Q3 + 1.5 * IQR, và median_score.
    raise NotImplementedError("TODO(3): Hoàn thiện fit_numeric_stats()")


def clean_records(
    raw_rows: Iterable[dict[str, object]],
    fitted_stats: CleanStats | None = None,
) -> tuple[list[dict[str, object]], CleanStats, dict[str, int]]:
    """Deduplicate, normalize text, impute missing numerics, and clip IQR outliers."""
    # TODO(4):
    # 1. Gọi deduplicate_rows(raw_rows) và đếm số bản ghi trùng bị loại.
    # 2. Chuẩn hóa "category" bằng .strip().lower() (mặc định "unknown" nếu rỗng).
    # 3. Nếu fitted_stats is None -> fit_numeric_stats(deduped).
    # 4. Với mỗi dòng: điền thiếu minutes/score bằng median, kẹp minutes vào [lower_minutes, upper_minutes],
    #    kẹp score vào [0.0, 100.0]. Trả về (cleaned_list, stats, report_dict).
    raise NotImplementedError("TODO(4): Hoàn thiện clean_records()")


def load_csv_rows(csv_path: str | Path) -> list[dict[str, str]]:
    """Read UTF-8 CSV file into a list of row dicts."""
    with Path(csv_path).open("r", encoding="utf-8", newline="") as fh:
        return [dict(row) for row in csv.DictReader(fh)]
