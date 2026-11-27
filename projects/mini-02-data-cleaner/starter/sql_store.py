"""Parameterized SQLite persistence & optional Pandas parity helper (Starter)."""

from __future__ import annotations

import sqlite3
from typing import Iterable


def init_schema(conn: sqlite3.Connection) -> None:
    """Create study_records table if missing."""
    # TODO(5): Tạo bảng `study_records` gồm:
    # record_id TEXT PRIMARY KEY, category TEXT NOT NULL, minutes REAL NOT NULL, score REAL NOT NULL
    raise NotImplementedError("TODO(5): Hoàn thiện init_schema()")


def insert_records(conn: sqlite3.Connection, records: Iterable[dict[str, object]]) -> int:
    """Insert or replace cleaned records using parameterized queries (no f-string SQL!)."""
    # TODO(6): Dùng conn.executemany với placeholder (?, ?, ?, ?) để nạp toàn bộ records và commit().
    # Trả về số lượng bản ghi đã nạp.
    raise NotImplementedError("TODO(6): Hoàn thiện insert_records()")


def query_category_stats(conn: sqlite3.Connection, min_score: float = 0.0) -> list[dict[str, object]]:
    """Aggregate count, total_minutes, and avg_score per category safely."""
    # TODO(7): Thực thi SELECT category, COUNT(*), SUM(minutes), AVG(score)
    # FROM study_records WHERE score >= ? GROUP BY category ORDER BY category ASC
    # Trả về list dict với keys: "category", "count", "total_minutes", "avg_score".
    raise NotImplementedError("TODO(7): Hoàn thiện query_category_stats()")


def summarize_with_pandas(records: list[dict[str, object]]) -> list[dict[str, object]]:
    """Optional Pandas DataFrame aggregation parity helper."""
    import pandas as pd

    if not records:
        return []
    df = pd.DataFrame(records)
    grouped = (
        df.groupby("category", as_index=False)
        .agg(
            count=("record_id", "count"),
            total_minutes=("minutes", "sum"),
            avg_score=("score", "mean"),
        )
        .sort_values("category")
    )
    return [
        {
            "category": str(r["category"]),
            "count": int(r["count"]),
            "total_minutes": round(float(r["total_minutes"]), 4),
            "avg_score": round(float(r["avg_score"]), 4),
        }
        for _, r in grouped.iterrows()
    ]
