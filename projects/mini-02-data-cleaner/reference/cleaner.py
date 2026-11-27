"""Reference deterministic data cleaning pipeline for Mini-Project 2."""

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
    if raw is None:
        return None
    if isinstance(raw, bool):
        raise ValueError("Không chấp nhận giá trị bool làm số.")
    if isinstance(raw, (int, float)):
        val = float(raw)
        if not math.isfinite(val):
            return None
        return val
    text = str(raw).strip()
    if text.lower() in MISSING_TOKENS:
        return None
    try:
        val = float(text)
    except ValueError as exc:
        raise ValueError(f"Giá trị số không hợp lệ: {raw!r}") from exc
    if not math.isfinite(val):
        return None
    return val


def deduplicate_rows(rows: Iterable[dict[str, object]], key: str = "record_id") -> list[dict[str, object]]:
    """Remove duplicate rows by key while preserving deterministic first-seen order."""
    seen: set[str] = set()
    out: list[dict[str, object]] = []
    for row in rows:
        raw_id = str(row.get(key, "")).strip()
        if not raw_id or raw_id in seen:
            continue
        seen.add(raw_id)
        copied = dict(row)
        copied[key] = raw_id
        out.append(copied)
    return out


def _percentile(sorted_vals: list[float], q: float) -> float:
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
    """Fit median and IQR outlier bounds from training rows only."""
    mins: list[float] = []
    scores: list[float] = []
    for row in rows:
        m = parse_optional_float(row.get("minutes"))
        if m is not None and m >= 0:
            mins.append(m)
        s = parse_optional_float(row.get("score"))
        if s is not None:
            scores.append(s)

    if not mins or not scores:
        raise ValueError("Cần ít nhất 1 giá trị minutes và 1 giá trị score hợp lệ để fit.")

    sorted_mins = sorted(mins)
    med_min = float(statistics.median(sorted_mins))
    q1 = _percentile(sorted_mins, 0.25)
    q3 = _percentile(sorted_mins, 0.75)
    iqr = q3 - q1
    lower_min = max(0.0, q1 - 1.5 * iqr)
    upper_min = q3 + 1.5 * iqr
    med_score = float(statistics.median(scores))
    return CleanStats(
        median_minutes=round(med_min, 4),
        lower_minutes=round(lower_min, 4),
        upper_minutes=round(upper_min, 4),
        median_score=round(med_score, 4),
    )


def clean_records(
    raw_rows: Iterable[dict[str, object]],
    fitted_stats: CleanStats | None = None,
) -> tuple[list[dict[str, object]], CleanStats, dict[str, int]]:
    """Deduplicate, normalize text, impute missing numerics, and clip IQR outliers."""
    raw_list = list(raw_rows)
    deduped = deduplicate_rows(raw_list)
    dropped_dups = len(raw_list) - len(deduped)

    stats = fitted_stats if fitted_stats is not None else fit_numeric_stats(deduped)

    cleaned: list[dict[str, object]] = []
    imputed_count = 0
    clipped_count = 0

    for row in deduped:
        cat_raw = str(row.get("category", "")).strip().lower()
        category = cat_raw if cat_raw else "unknown"

        m_val = parse_optional_float(row.get("minutes"))
        if m_val is None or m_val < 0:
            m_val = stats.median_minutes
            imputed_count += 1
        elif m_val < stats.lower_minutes:
            m_val = stats.lower_minutes
            clipped_count += 1
        elif m_val > stats.upper_minutes:
            m_val = stats.upper_minutes
            clipped_count += 1

        s_val = parse_optional_float(row.get("score"))
        if s_val is None:
            s_val = stats.median_score
            imputed_count += 1
        s_val = min(100.0, max(0.0, s_val))

        cleaned.append(
            {
                "record_id": str(row["record_id"]),
                "category": category,
                "minutes": round(float(m_val), 4),
                "score": round(float(s_val), 4),
            }
        )

    report = {
        "input_rows": len(raw_list),
        "output_rows": len(cleaned),
        "dropped_duplicates": dropped_dups,
        "imputed_fields": imputed_count,
        "clipped_outliers": clipped_count,
    }
    return cleaned, stats, report


def load_csv_rows(csv_path: str | Path) -> list[dict[str, str]]:
    """Read UTF-8 CSV file into a list of row dicts."""
    with Path(csv_path).open("r", encoding="utf-8", newline="") as fh:
        return [dict(row) for row in csv.DictReader(fh)]
