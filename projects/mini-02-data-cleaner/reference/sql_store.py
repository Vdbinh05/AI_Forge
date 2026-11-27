"""Reference parameterized SQLite store & Pandas parity helper for Mini-Project 2."""

from __future__ import annotations

import sqlite3
from typing import Iterable


def init_schema(conn: sqlite3.Connection) -> None:
    """Create study_records table if missing."""
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS study_records (
            record_id TEXT PRIMARY KEY,
            category TEXT NOT NULL,
            minutes REAL NOT NULL,
            score REAL NOT NULL
        )
        """
    )
    conn.commit()


def insert_records(conn: sqlite3.Connection, records: Iterable[dict[str, object]]) -> int:
    """Insert or replace cleaned records using parameterized queries."""
    rows = [
        (
            str(r["record_id"]),
            str(r["category"]),
            float(r["minutes"]),  # type: ignore[arg-type]
            float(r["score"]),  # type: ignore[arg-type]
        )
        for r in records
    ]
    conn.executemany(
        """
        INSERT OR REPLACE INTO study_records (record_id, category, minutes, score)
        VALUES (?, ?, ?, ?)
        """,
        rows,
    )
    conn.commit()
    return len(rows)


def query_category_stats(conn: sqlite3.Connection, min_score: float = 0.0) -> list[dict[str, object]]:
    """Aggregate count, total_minutes, and avg_score per category safely."""
    cur = conn.execute(
        """
        SELECT category, COUNT(*) AS cnt, SUM(minutes) AS total_min, AVG(score) AS avg_sc
        FROM study_records
        WHERE score >= ?
        GROUP BY category
        ORDER BY category ASC
        """,
        (float(min_score),),
    )
    return [
        {
            "category": str(row[0]),
            "count": int(row[1]),
            "total_minutes": round(float(row[2]), 4),
            "avg_score": round(float(row[3]), 4),
        }
        for row in cur.fetchall()
    ]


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
