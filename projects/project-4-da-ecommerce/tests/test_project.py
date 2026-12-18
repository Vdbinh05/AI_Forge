"""Unit tests for Portfolio Project 4: Practical Data Analyst E-Commerce Case."""

from __future__ import annotations

import os
from pathlib import Path
import sys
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

from analytics_pipeline import (  # noqa: E402
    audit_checkout_ab_test,
    build_clean_ecommerce_db,
    compute_monthly_cohort_retention,
    query_reconciled_kpis,
)
from decision_memo import generate_decision_memo_markdown  # noqa: E402


class TestProject4DaEcommerce(unittest.TestCase):
    def setUp(self) -> None:
        self.raw_orders = [
            {"order_id": "O1", "customer_id": "C1", "order_date": "2025-12-10", "channel": "Web", "status": "PAID", "shipping_fee": 30.0, "discount_amount": 10.0},
            {"order_id": "O1", "customer_id": "C1", "order_date": "2025-12-10", "channel": "Web", "status": "PAID", "shipping_fee": 30.0, "discount_amount": 10.0},
            {"order_id": "O2", "customer_id": "C2", "order_date": "2025-12-18", "channel": "App", "status": "PARTIAL_REFUND", "shipping_fee": 20.0, "discount_amount": 0.0},
            {"order_id": "O3", "customer_id": "C3", "order_date": "2025-12-20", "channel": "App", "status": "CANCELLED", "shipping_fee": 25.0, "discount_amount": 0.0},
            {"order_id": "O4", "customer_id": "C1", "order_date": "2026-01-09", "channel": "App", "status": "PAID", "shipping_fee": 15.0, "discount_amount": 5.0},
            {"order_id": " ", "customer_id": "C9", "order_date": "2026-01-10", "channel": "Web", "status": "PAID", "shipping_fee": 10.0, "discount_amount": 0.0},
        ]
        self.raw_items = [
            {"item_id": "I1", "order_id": "O1", "sku": "sku-a", "category": "Tech", "qty": 1, "unit_price": 200.0},
            {"item_id": "I2", "order_id": "O1", "sku": "sku-b", "category": "Books", "qty": 2, "unit_price": 50.0},
            {"item_id": "I2", "order_id": "O1", "sku": "sku-b", "category": "Books", "qty": 2, "unit_price": 50.0},
            {"item_id": "I3", "order_id": "O2", "sku": "sku-a", "category": "Tech", "qty": 1, "unit_price": 180.0},
            {"item_id": "I4", "order_id": "O2", "sku": "sku-c", "category": "Home", "qty": 1, "unit_price": 70.0},
            {"item_id": "I5", "order_id": "O3", "sku": "sku-a", "category": "Tech", "qty": 1, "unit_price": 500.0},
            {"item_id": "I6", "order_id": "O4", "sku": "sku-b", "category": "Books", "qty": 1, "unit_price": 90.0},
        ]
        self.raw_refunds = [
            {"refund_id": "R1", "order_id": "O2", "refund_amount": 30.0, "reason": "damaged"},
            {"refund_id": "R2", "order_id": "O2", "refund_amount": 40.0, "reason": "partial_return"},
        ]

    def test_1_grain_deduplication_and_invalid_filtering(self) -> None:
        conn, audit = build_clean_ecommerce_db(self.raw_orders, self.raw_items, self.raw_refunds)
        self.assertEqual(audit["clean_orders"], 4)
        self.assertEqual(audit["duplicate_orders_dropped"], 1)
        self.assertEqual(audit["invalid_orders_dropped"], 1)
        self.assertEqual(audit["duplicate_items_dropped"], 1)
        conn.close()

    def test_2_reconciled_kpis_vs_naive_join_fanout(self) -> None:
        conn, _ = build_clean_ecommerce_db(self.raw_orders, self.raw_items, self.raw_refunds)
        kpis = query_reconciled_kpis(conn)
        # O1 GMV = 300 + 30 = 330, Net = 330 - 10 = 320
        # O2 GMV = 250 + 20 = 270, Net = 270 - 0 - 70 = 200
        # O3 CANCELLED -> excluded
        # O4 GMV = 90 + 15 = 105, Net = 105 - 5 = 100
        self.assertEqual(kpis["paid_orders"], 3)
        self.assertEqual(kpis["gmv"], 705.0)
        self.assertEqual(kpis["net_revenue"], 620.0)
        self.assertEqual(kpis["total_refunds"], 70.0)
        self.assertEqual(kpis["aov"], 206.67)
        # Naive join fans out O1 shipping (+30) and O2 2 items x 2 refunds (+290) -> overstatement > 0!
        self.assertGreater(kpis["fanout_overstatement"], 250.0)
        conn.close()

    def test_3_monthly_cohort_retention_across_year_boundary(self) -> None:
        conn, _ = build_clean_ecommerce_db(self.raw_orders, self.raw_items, self.raw_refunds)
        cohort = compute_monthly_cohort_retention(conn)
        # 2025-12 has C1 and C2 (2 customers); C1 returns in 2026-01 (offset 1 -> 50.0%)
        self.assertEqual(cohort["2025-12"], {0: 100.0, 1: 50.0})
        conn.close()

    def test_4_ab_test_srm_and_anti_peeking_guards(self) -> None:
        srm_bad = [{"user_id": f"A{i}", "variant": "A", "converted": False} for i in range(350)] + [
            {"user_id": f"B{i}", "variant": "B", "converted": True} for i in range(150)
        ]
        self.assertEqual(audit_checkout_ab_test(srm_bad, target_n_per_arm=100)["verdict"], "INVALID_SRM")

        underpowered = [{"user_id": f"A{i}", "variant": "A", "converted": i < 5} for i in range(50)] + [
            {"user_id": f"B{i}", "variant": "B", "converted": i < 15} for i in range(50)
        ]
        self.assertEqual(audit_checkout_ab_test(underpowered, target_n_per_arm=200)["verdict"], "UNDERPOWERED_DO_NOT_PEEK")

    def test_5_ab_test_significant_win_and_refund_guardrail(self) -> None:
        exposures_win = [
            {"user_id": f"A{i}", "variant": "A", "converted": i < 24, "refunded": i < 2}
            for i in range(300)
        ] + [
            {"user_id": f"B{i}", "variant": "B", "converted": i < 48, "refunded": i < 3}
            for i in range(300)
        ]
        res = audit_checkout_ab_test(exposures_win, target_n_per_arm=250)
        self.assertEqual(res["verdict"], "LAUNCH_VARIANT_B")
        self.assertEqual(res["uplift_pts"], 8.0)

        exposures_guardrail = [
            {"user_id": f"A{i}", "variant": "A", "converted": i < 24, "refunded": i < 2}
            for i in range(300)
        ] + [
            {"user_id": f"B{i}", "variant": "B", "converted": i < 48, "refunded": i < 20}
            for i in range(300)
        ]
        self.assertEqual(audit_checkout_ab_test(exposures_guardrail, target_n_per_arm=250)["verdict"], "HOLD_REFUND_GUARDRAIL")

    def test_6_executive_decision_memo_contains_evidence_and_caveats(self) -> None:
        conn, _ = build_clean_ecommerce_db(self.raw_orders, self.raw_items, self.raw_refunds)
        kpis = query_reconciled_kpis(conn)
        cohort = compute_monthly_cohort_retention(conn)
        ab = {"verdict": "LAUNCH_VARIANT_B", "srm_chi2": 0.0}
        memo = generate_decision_memo_markdown(kpis, cohort, ab)
        self.assertIn("620.0", memo)
        self.assertIn("Star Schema", memo)
        self.assertIn("Guardrail", memo)
        self.assertIn("LAUNCH_VARIANT_B", memo)
        conn.close()


if __name__ == "__main__":
    unittest.main()
