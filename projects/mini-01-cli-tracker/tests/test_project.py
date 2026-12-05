"""Unit tests for Mini-Project 1: CLI Study & Expense Tracker."""

from __future__ import annotations

import os
from pathlib import Path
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

from cli import run_cli  # noqa: E402
from tracker import (  # noqa: E402
    TrackerEntry,
    add_entry,
    filter_entries,
    load_entries,
    save_entries,
    summarize_entries,
)


class TestMini01CliTracker(unittest.TestCase):
    def test_validation_rejects_bad_inputs(self) -> None:
        with self.assertRaises(ValueError):
            TrackerEntry(kind="gaming", category="python", date_iso="2026-11-28", minutes=30).validate()
        with self.assertRaises(ValueError):
            TrackerEntry(kind="study", category="  ", date_iso="2026-11-28", minutes=30).validate()
        with self.assertRaises(ValueError):
            TrackerEntry(kind="study", category="python", date_iso="2026-13-45", minutes=30).validate()
        with self.assertRaises(ValueError):
            TrackerEntry(kind="study", category="python", date_iso="2026-11-28", minutes=0).validate()
        with self.assertRaises(ValueError):
            TrackerEntry(kind="expense", category="books", date_iso="2026-11-28", amount_vnd=-100).validate()

    def test_add_entry_does_not_mutate_original_list(self) -> None:
        base: list[TrackerEntry] = [
            TrackerEntry(kind="study", category="Python", date_iso="2026-11-28", minutes=45),
        ]
        added = add_entry(
            base,
            TrackerEntry(kind="expense", category="Sach", date_iso="2026-11-28", amount_vnd=150000),
        )
        self.assertEqual(len(base), 1)
        self.assertEqual(len(added), 2)

    def test_filter_and_summarize_budget(self) -> None:
        items = [
            TrackerEntry(kind="study", category="Python", date_iso="2026-11-24", minutes=180),
            TrackerEntry(kind="study", category="python", date_iso="2026-11-25", minutes=120),
            TrackerEntry(kind="study", category="DSA", date_iso="2026-11-26", minutes=130),
            TrackerEntry(kind="expense", category="Books", date_iso="2026-11-26", amount_vnd=250000),
        ]
        py_only = filter_entries(items, kind="study", category="PYTHON")
        self.assertEqual(len(py_only), 2)

        summary = summarize_entries(items, weekly_budget_minutes=420)
        self.assertEqual(summary["total_count"], 4)
        self.assertEqual(summary["total_study_minutes"], 430)
        self.assertFalse(summary["within_weekly_budget"])
        self.assertEqual(summary["remaining_budget_minutes"], 0)
        self.assertEqual(summary["total_expense_vnd"], 250000)
        self.assertEqual(summary["study_minutes_by_category"], {"python": 300, "dsa": 130})

    def test_empty_summary_and_file_persistence(self) -> None:
        empty_sum = summarize_entries([], weekly_budget_minutes=420)
        self.assertEqual(empty_sum["total_study_minutes"], 0)
        self.assertTrue(empty_sum["within_weekly_budget"])
        self.assertEqual(empty_sum["remaining_budget_minutes"], 420)

        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "nested" / "records.json"
            self.assertEqual(load_entries(path), [])

            items = [
                TrackerEntry(kind="study", category="CV", date_iso="2026-11-28", minutes=90, note="CNN cơ bản"),
            ]
            save_entries(path, items)
            loaded = load_entries(path)
            self.assertEqual(loaded, items)

            corrupt = Path(tmp) / "corrupt.json"
            corrupt.write_text("{broken json", encoding="utf-8")
            with self.assertRaises(ValueError):
                load_entries(corrupt)

    def test_cli_end_to_end(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            db_file = str(Path(tmp) / "cli_store.json")
            res1 = run_cli(
                [
                    "--storage",
                    db_file,
                    "add",
                    "--kind",
                    "study",
                    "--category",
                    "PyTorch",
                    "--date",
                    "2026-11-28",
                    "--minutes",
                    "60",
                ]
            )
            self.assertEqual(res1["status"], "added")
            self.assertEqual(res1["total_count"], 1)

            res2 = run_cli(["--storage", db_file, "list", "--kind", "study"])
            self.assertEqual(res2["count"], 1)

            res3 = run_cli(["--storage", db_file, "summary", "--week-ceiling", "420"])
            self.assertEqual(res3["summary"]["total_study_minutes"], 60)
            self.assertTrue(res3["summary"]["within_weekly_budget"])


if __name__ == "__main__":
    unittest.main()
