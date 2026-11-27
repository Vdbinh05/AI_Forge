"""Pure logic and JSON persistence for Mini-Project 1 (Starter)."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import date
import json
from pathlib import Path
from typing import Iterable

VALID_KINDS = ("study", "expense")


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
        """Validate entry invariants and raise ValueError on invalid fields."""
        # TODO(1): Kiểm tra các ràng buộc:
        # - self.kind phải thuộc VALID_KINDS ("study" hoặc "expense")
        # - self.category sau .strip() không được rỗng
        # - self.date_iso phải phân tích được bằng date.fromisoformat(...)
        # - self.minutes >= 0 và self.amount_vnd >= 0 (và không phải bool!)
        # - Nếu self.kind == "study", bắt buộc self.minutes > 0
        raise NotImplementedError("TODO(1): Hoàn thiện TrackerEntry.validate()")

    def to_dict(self) -> dict[str, object]:
        self.validate()
        return asdict(self)

    @classmethod
    def from_dict(cls, raw: dict[str, object]) -> "TrackerEntry":
        if not isinstance(raw, dict):
            raise ValueError("Bản ghi JSON phải là một dictionary.")
        entry = cls(
            kind=str(raw.get("kind", "")).strip().lower(),
            category=str(raw.get("category", "")).strip(),
            date_iso=str(raw.get("date_iso", "")).strip(),
            minutes=int(raw.get("minutes", 0)),
            amount_vnd=int(raw.get("amount_vnd", 0)),
            note=str(raw.get("note", "")),
        )
        entry.validate()
        return entry


def add_entry(entries: list[TrackerEntry], new_entry: TrackerEntry) -> list[TrackerEntry]:
    """Return a NEW list with new_entry appended after validation (avoid aliasing)."""
    # TODO(2): Gọi new_entry.validate(), sau đó trả về list mới (không mutate list `entries` gốc).
    raise NotImplementedError("TODO(2): Hoàn thiện add_entry()")


def filter_entries(
    entries: Iterable[TrackerEntry],
    kind: str | None = None,
    category: str | None = None,
) -> list[TrackerEntry]:
    """Filter entries by optional kind and case-insensitive category."""
    # TODO(3): Lọc danh sách entries theo `kind` (nếu khác None) và `category` (không phân biệt hoa/thường).
    raise NotImplementedError("TODO(3): Hoàn thiện filter_entries()")


def summarize_entries(
    entries: Iterable[TrackerEntry],
    weekly_budget_minutes: int = 420,
) -> dict[str, object]:
    """Compute totals and check adherence to the 420 min/week study budget."""
    # TODO(4): Kiểm tra weekly_budget_minutes > 0, sau đó tính và trả về dict gồm:
    # - "total_count": tổng số bản ghi
    # - "total_study_minutes": tổng phút của các bản ghi kind == "study"
    # - "within_weekly_budget": bool (total_study_minutes <= weekly_budget_minutes)
    # - "remaining_budget_minutes": max(0, weekly_budget_minutes - total_study_minutes)
    # - "total_expense_vnd": tổng chi tiêu (VND) của kind == "expense"
    # - "study_minutes_by_category": dict[str, int] gom phút học theo category chuẩn hóa lowercase
    raise NotImplementedError("TODO(4): Hoàn thiện summarize_entries()")


def save_entries(storage_path: str | Path, entries: Iterable[TrackerEntry]) -> Path:
    """Persist validated entries to a UTF-8 JSON file."""
    # TODO(5): Tạo thư mục cha nếu chưa có (mkdir(parents=True, exist_ok=True)),
    # tuần tự hóa từng entry bằng .to_dict(), ghi JSON UTF-8 (indent=2, ensure_ascii=False).
    raise NotImplementedError("TODO(5): Hoàn thiện save_entries()")


def load_entries(storage_path: str | Path) -> list[TrackerEntry]:
    """Load entries from JSON file; return [] if missing, raise ValueError if corrupt."""
    # TODO(6): Nếu file không tồn tại -> trả về [].
    # Nếu file tồn tại -> đọc JSON; nếu rỗng trả về []; nếu sai định dạng JSON hoặc không phải list -> raise ValueError.
    raise NotImplementedError("TODO(6): Hoàn thiện load_entries()")
