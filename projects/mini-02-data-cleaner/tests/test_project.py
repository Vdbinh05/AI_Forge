"""Unit tests for Mini-Project 2: Data Cleaning & SQL Pipeline."""

from __future__ import annotations

import importlib.util
import os
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest

PROJECT_ROOT = Path(__file__).resolve().parents[1]
TARGET_ENV = os.environ.get("AIFORGE_TARGET", "").strip().lower()
RESOLVED_SYS_PATH = {str(Path(p).resolve()) for p in sys.path if p}
REF_DIR = str((PROJECT_ROOT / "reference").resolve())
STARTER_DIR = str((PROJECT_ROOT / "starter").resolve())

WORKSPACE_ENV = os.environ.get("AIFORGE_WORKSPACE_DIR", "").strip()
if WORKSPACE_ENV:
    sys.path.insert(0, str(Path(WORKSPACE_ENV).resolve()))
elif TARGET_ENV == "reference":
    sys.path.insert(0, REF_DIR)
elif TARGET_ENV == "starter":
    sys.path.insert(0, STARTER_DIR)
elif REF_DIR not in RESOLVED_SYS_PATH and STARTER_DIR not in RESOLVED_SYS_PATH:
    sys.path.insert(0, STARTER_DIR)

from cleaner import (  # noqa: E402
    clean_records,
    deduplicate_rows,
    load_csv_rows,
    parse_optional_float,
)
from sql_store import (  # noqa: E402
    init_schema,
    insert_records,
    query_category_stats,
    summarize_with_pandas,
)

HAS_PANDAS = importlib.util.find_spec("pandas") is not None


class TestMini02DataCleaner(unittest.TestCase):
    def test_parse_optional_float_and_dedup(self) -> None:
        self.assertIsNone(parse_optional_float("NA"))
        self.assertIsNone(parse_optional_float(" "))
        self.assertEqual(parse_optional_float("42.5"), 42.5)
        with self.assertRaises(ValueError):
            parse_optional_float("abc")

        rows = [
            {"record_id": "r1", "category": "Python"},
            {"record_id": "r1", "category": "Duplicate"},
            {"record_id": "r2", "category": "SQL"},
        ]
        deduped = deduplicate_rows(rows)
        self.assertEqual([r["record_id"] for r in deduped], ["r1", "r2"])
        self.assertEqual(deduped[0]["category"], "Python")

    def test_clean_records_imputation_iqr_and_train_stats_reuse(self) -> None:
        raw_train = [
            {"record_id": "1", "category": " Python ", "minutes": "40", "score": "80"},
            {"record_id": "2", "category": "PYTHON", "minutes": "45", "score": "85"},
            {"record_id": "3", "category": "SQL", "minutes": "50", "score": "NA"},
            {"record_id": "4", "category": "SQL", "minutes": "55", "score": "90"},
            {"record_id": "5", "category": "CV", "minutes": "NA", "score": "95"},
            {"record_id": "6", "category": "CV", "minutes": "500", "score": "88"},  # outlier
            {"record_id": "6", "category": "CV", "minutes": "999", "score": "10"},  # dup
        ]
        cleaned_train, stats, report = clean_records(raw_train)
        self.assertEqual(report["dropped_duplicates"], 1)
        self.assertEqual(report["imputed_fields"], 2)
        self.assertEqual(report["clipped_outliers"], 1)
        self.assertEqual(len(cleaned_train), 6)

        rec_cv_outlier = next(r for r in cleaned_train if r["record_id"] == "6")
        self.assertLessEqual(rec_cv_outlier["minutes"], stats.upper_minutes)

        # Reuse fitted train stats on unseen val batch without refitting (leak-free!)
        raw_val = [{"record_id": "v1", "category": "  CV ", "minutes": "", "score": "120"}]
        cleaned_val, _, _ = clean_records(raw_val, fitted_stats=stats)
        self.assertEqual(cleaned_val[0]["minutes"], stats.median_minutes)
        self.assertEqual(cleaned_val[0]["score"], 100.0)

    def test_sqlite_parameterized_queries_and_csv_io(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            csv_path = Path(tmp) / "raw.csv"
            csv_path.write_text(
                "record_id,category,minutes,score\n"
                "a1,Python,40,80\n"
                "a2,python,60,90\n"
                "a3,SQL,30,50\n",
                encoding="utf-8",
            )
            raw_rows = load_csv_rows(csv_path)
            cleaned, _, _ = clean_records(raw_rows)

            conn = sqlite3.connect(":memory:")
            init_schema(conn)
            inserted = insert_records(conn, cleaned)
            self.assertEqual(inserted, 3)

            stats = query_category_stats(conn, min_score=70.0)
            self.assertEqual(len(stats), 1)
            self.assertEqual(stats[0]["category"], "python")
            self.assertEqual(stats[0]["count"], 2)
            self.assertAlmostEqual(stats[0]["total_minutes"], 100.0)
            self.assertAlmostEqual(stats[0]["avg_score"], 85.0)

            # Verify SQL injection string cannot bypass query filter
            with self.assertRaises(ValueError):
                query_category_stats(conn, min_score="0 OR 1=1")  # type: ignore[arg-type]
            conn.close()

    @unittest.skipUnless(HAS_PANDAS, "pandas không có trong môi trường hiện tại (.venv tối giản)")
    def test_pandas_parity_with_sql(self) -> None:
        rows = [
            {"record_id": "1", "category": "cv", "minutes": 50.0, "score": 90.0},
            {"record_id": "2", "category": "cv", "minutes": 70.0, "score": 80.0},
            {"record_id": "3", "category": "python", "minutes": 40.0, "score": 70.0},
        ]
        conn = sqlite3.connect(":memory:")
        init_schema(conn)
        insert_records(conn, rows)
        sql_res = query_category_stats(conn, min_score=0.0)
        pd_res = summarize_with_pandas(rows)
        conn.close()
        self.assertEqual(sql_res, pd_res)


if __name__ == "__main__":
    unittest.main()
