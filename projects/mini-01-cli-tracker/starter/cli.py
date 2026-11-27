"""Thin CLI adapter for Mini-Project 1 (Starter)."""

from __future__ import annotations

import argparse
from datetime import date
import json
from typing import Sequence

from tracker import TrackerEntry, add_entry, filter_entries, load_entries, save_entries, summarize_entries


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="CLI Quản lý học tập & chi tiêu")
    parser.add_argument("--storage", default="tracker_data.json", help="Đường dẫn tệp JSON lưu dữ liệu")
    sub = parser.add_subparsers(dest="command", required=True)

    p_add = sub.add_parser("add", help="Thêm bản ghi học tập hoặc chi tiêu")
    p_add.add_argument("--kind", required=True, choices=["study", "expense"])
    p_add.add_argument("--category", required=True)
    p_add.add_argument("--date", dest="date_iso", default=date.today().isoformat())
    p_add.add_argument("--minutes", type=int, default=0)
    p_add.add_argument("--amount-vnd", type=int, default=0)
    p_add.add_argument("--note", default="")

    p_list = sub.add_parser("list", help="Liệt kê các bản ghi")
    p_list.add_argument("--kind", choices=["study", "expense"], default=None)
    p_list.add_argument("--category", default=None)

    p_sum = sub.add_parser("summary", help="Tổng hợp số liệu và kiểm tra trần 420 phút/tuần")
    p_sum.add_argument("--week-ceiling", type=int, default=420)
    return parser


def run_cli(argv: Sequence[str] | None = None) -> dict[str, object]:
    """Parse arguments, execute tracker logic, and return structured result dict."""
    # TODO(7): Dùng build_parser().parse_args(argv), đọc dữ liệu qua load_entries,
    # xử lý từng nhánh command ("add", "list", "summary") và trả về dict kết quả rõ ràng.
    raise NotImplementedError("TODO(7): Hoàn thiện run_cli()")


def main() -> int:
    result = run_cli()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
