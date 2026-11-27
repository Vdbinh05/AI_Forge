"""Reference implementation for Mini-Project 1: CLI Study & Expense Tracker."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import date
import json
from pathlib import Path
from typing import Iterable

VALID_KINDS = ("study", "expense")


def _is_valid_non_bool_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


@dataclass(frozen=True)
class TrackerEntry:
    """Immutable study session or expense record."""

    kind: str
    category: str
    date_iso: str
    minutes: int = 0
    amount_vnd: int = 0
    note: str = ""

    def validate(self) -> None:
        if self.kind not in VALID_KINDS:
            raise ValueError(f"kind không hợp lệ: {self.kind!r}. Chỉ chấp nhận {VALID_KINDS}.")
        if not isinstance(self.category, str) or not self.category.strip():
            raise ValueError("category không được để trống.")
        try:
            date.fromisoformat(self.date_iso)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"date_iso phải theo chuẩn YYYY-MM-DD, nhận: {self.date_iso!r}") from exc
        if not _is_valid_non_bool_int(self.minutes) or self.minutes < 0:
            raise ValueError(f"minutes phải là số nguyên >= 0, nhận: {self.minutes!r}")
        if not _is_valid_non_bool_int(self.amount_vnd) or self.amount_vnd < 0:
            raise ValueError(f"amount_vnd phải là số nguyên >= 0, nhận: {self.amount_vnd!r}")
        if self.kind == "study" and self.minutes <= 0:
            raise ValueError("Phiên học tập ('study') phải có minutes > 0.")

    def to_dict(self) -> dict[str, object]:
        self.validate()
        return asdict(self)

    @classmethod
    def from_dict(cls, raw: dict[str, object]) -> "TrackerEntry":
        if not isinstance(raw, dict):
            raise ValueError("Bản ghi JSON phải là một dictionary.")
        try:
            minutes_val = int(raw.get("minutes", 0))  # type: ignore[arg-type]
            amount_val = int(raw.get("amount_vnd", 0))  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("minutes và amount_vnd phải chuyển đổi được sang số nguyên.") from exc
        if isinstance(raw.get("minutes"), bool) or isinstance(raw.get("amount_vnd"), bool):
            raise ValueError("Không chấp nhận kiểu bool cho minutes hoặc amount_vnd.")
        entry = cls(
            kind=str(raw.get("kind", "")).strip().lower(),
            category=str(raw.get("category", "")).strip(),
            date_iso=str(raw.get("date_iso", "")).strip(),
            minutes=minutes_val,
            amount_vnd=amount_val,
            note=str(raw.get("note", "")),
        )
        entry.validate()
        return entry


def add_entry(entries: list[TrackerEntry], new_entry: TrackerEntry) -> list[TrackerEntry]:
    """Return a new list with validated entry appended without mutating input."""
    new_entry.validate()
    return [*entries, new_entry]


def filter_entries(
    entries: Iterable[TrackerEntry],
    kind: str | None = None,
    category: str | None = None,
) -> list[TrackerEntry]:
    """Filter entries by optional kind and case-insensitive category."""
    norm_kind = kind.strip().lower() if isinstance(kind, str) else None
    norm_cat = category.strip().lower() if isinstance(category, str) else None
    out: list[TrackerEntry] = []
    for item in entries:
        if norm_kind is not None and item.kind != norm_kind:
            continue
        if norm_cat is not None and item.category.strip().lower() != norm_cat:
            continue
        out.append(item)
    return out


def summarize_entries(
    entries: Iterable[TrackerEntry],
    weekly_budget_minutes: int = 420,
) -> dict[str, object]:
    """Compute totals and check adherence to the 420 min/week study budget."""
    if not _is_valid_non_bool_int(weekly_budget_minutes) or weekly_budget_minutes <= 0:
        raise ValueError("weekly_budget_minutes phải là số nguyên dương.")

    items = list(entries)
    total_study_minutes = 0
    total_expense_vnd = 0
    by_category: dict[str, int] = {}

    for item in items:
        item.validate()
        if item.kind == "study":
            total_study_minutes += item.minutes
            cat_key = item.category.strip().lower()
            by_category[cat_key] = by_category.get(cat_key, 0) + item.minutes
        else:
            total_expense_vnd += item.amount_vnd

    return {
        "total_count": len(items),
        "total_study_minutes": total_study_minutes,
        "within_weekly_budget": total_study_minutes <= weekly_budget_minutes,
        "remaining_budget_minutes": max(0, weekly_budget_minutes - total_study_minutes),
        "total_expense_vnd": total_expense_vnd,
        "study_minutes_by_category": by_category,
    }


def save_entries(storage_path: str | Path, entries: Iterable[TrackerEntry]) -> Path:
    """Persist validated entries to a UTF-8 JSON file."""
    path = Path(storage_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = [entry.to_dict() for entry in entries]
    with path.open("w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)
    return path


def load_entries(storage_path: str | Path) -> list[TrackerEntry]:
    """Load entries from JSON file; return [] if missing, raise ValueError if corrupt."""
    path = Path(storage_path)
    if not path.exists():
        return []
    raw_text = path.read_text(encoding="utf-8").strip()
    if not raw_text:
        return []
    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Tệp JSON bị hỏng cú pháp tại {path}: {exc}") from exc
    if not isinstance(parsed, list):
        raise ValueError("Dữ liệu gốc trong tệp tracker phải là một mảng JSON.")
    return [TrackerEntry.from_dict(item) for item in parsed]
