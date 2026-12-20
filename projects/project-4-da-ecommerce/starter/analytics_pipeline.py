"""Starter E-Commerce Data Analytics Pipeline (Grain Audit -> SQLite CTE/Window -> Cohort & A/B Audit).

AOV = Net AOV = net_revenue / paid_orders.
"""

from __future__ import annotations

import math
import sqlite3
from typing import Sequence


def build_clean_ecommerce_db(
    raw_orders: Sequence[dict[str, object]],
    raw_items: Sequence[dict[str, object]],
    raw_refunds: Sequence[dict[str, object]],
) -> tuple[sqlite3.Connection, dict[str, int]]:
    """Deduplicate raw tables by primary grain and load into an in-memory SQLite schema."""
    # TODO(1): Khử trùng raw_orders theo order_id (bỏ dòng thiếu order_id), raw_items theo item_id,
    # raw_refunds theo refund_id; nạp vào bảng orders, order_items, refunds và trả về (conn, audit_counts).
    raise NotImplementedError("TODO(1): Hoàn thiện build_clean_ecommerce_db()")


def query_reconciled_kpis(conn: sqlite3.Connection) -> dict[str, float | int]:
    """Reconcile GMV, Net Revenue, AOV, and quantify the naive 1-to-N JOIN fan-out inflation."""
    # TODO(2): Dùng CTE tiền tổng hợp theo order_id để tính gmv, net_revenue, paid_orders, aov,
    # đồng thời tính naive_fanout_gross để chứng minh mức sai lệch nếu JOIN trực tiếp không qua CTE.
    raise NotImplementedError("TODO(2): Hoàn thiện query_reconciled_kpis()")


def compute_monthly_cohort_retention(conn: sqlite3.Connection) -> dict[str, dict[int, float]]:
    """Compute monthly cohort retention matrix (%) across PAID/PARTIAL_REFUND orders."""
    # TODO(3): Tìm tháng mua hợp lệ đầu tiên (YYYY-MM) của mỗi customer_id và tính % giữ chân theo offset tháng.
    raise NotImplementedError("TODO(3): Hoàn thiện compute_monthly_cohort_retention()")


def audit_checkout_ab_test(
    exposures: Sequence[dict[str, object]],
    target_n_per_arm: int = 200,
) -> dict[str, object]:
    """Audit 50/50 checkout A/B experiment for SRM, sample-size sufficiency (anti-peeking), and 95% CI."""
    # TODO(4): Khử trùng theo user_id, kiểm tra SRM chi2 > 6.635, kiểm tra target_n_per_arm,
    # tính uplift_pts, z_stat, ci95_pts và guardrail refund_rate_diff_pts.
    raise NotImplementedError("TODO(4): Hoàn thiện audit_checkout_ab_test()")
