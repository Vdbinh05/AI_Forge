"""Reference E-Commerce Data Analytics Pipeline (Grain Audit -> SQLite CTE/Window -> Cohort & A/B Audit).

AOV = Net AOV = net_revenue / paid_orders.
"""

from __future__ import annotations

import math
import sqlite3
from typing import Sequence

VALID_REVENUE_STATUSES = ("PAID", "PARTIAL_REFUND", "REFUNDED")


def build_clean_ecommerce_db(
    raw_orders: Sequence[dict[str, object]],
    raw_items: Sequence[dict[str, object]],
    raw_refunds: Sequence[dict[str, object]],
) -> tuple[sqlite3.Connection, dict[str, int]]:
    """Deduplicate raw tables by primary grain and load into an in-memory SQLite schema."""
    conn = sqlite3.connect(":memory:")
    conn.executescript(
        """
        CREATE TABLE orders (
            order_id TEXT PRIMARY KEY,
            customer_id TEXT NOT NULL,
            order_date TEXT NOT NULL,
            channel TEXT NOT NULL,
            status TEXT NOT NULL,
            shipping_fee REAL NOT NULL,
            discount_amount REAL NOT NULL
        );
        CREATE TABLE order_items (
            item_id TEXT PRIMARY KEY,
            order_id TEXT NOT NULL,
            sku TEXT NOT NULL,
            category TEXT NOT NULL,
            qty INTEGER NOT NULL,
            unit_price REAL NOT NULL
        );
        CREATE TABLE refunds (
            refund_id TEXT PRIMARY KEY,
            order_id TEXT NOT NULL,
            refund_amount REAL NOT NULL,
            reason TEXT NOT NULL
        );
        """
    )

    seen_orders: set[str] = set()
    seen_items: set[str] = set()
    seen_refunds: set[str] = set()
    dup_orders = 0
    invalid_orders = 0

    for row in raw_orders:
        oid = str(row.get("order_id") or "").strip()
        cid = str(row.get("customer_id") or "").strip()
        odt = str(row.get("order_date") or "").strip()
        if not oid or not cid or len(odt) < 7:
            invalid_orders += 1
            continue
        if oid in seen_orders:
            dup_orders += 1
            continue
        seen_orders.add(oid)
        conn.execute(
            "INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                oid,
                cid,
                odt,
                str(row.get("channel") or "Unknown").strip(),
                str(row.get("status") or "UNKNOWN").strip().upper(),
                float(row.get("shipping_fee") or 0.0),
                float(row.get("discount_amount") or 0.0),
            ),
        )

    dup_items = 0
    for item in raw_items:
        iid = str(item.get("item_id") or "").strip()
        oid = str(item.get("order_id") or "").strip()
        if not iid or not oid:
            continue
        if iid in seen_items:
            dup_items += 1
            continue
        seen_items.add(iid)
        conn.execute(
            "INSERT INTO order_items VALUES (?, ?, ?, ?, ?, ?)",
            (
                iid,
                oid,
                str(item.get("sku") or "SKU-UNK").strip().upper(),
                str(item.get("category") or "Uncategorized").strip(),
                int(item.get("qty") or 0),
                float(item.get("unit_price") or 0.0),
            ),
        )

    dup_refunds = 0
    for ref in raw_refunds:
        rid = str(ref.get("refund_id") or "").strip()
        oid = str(ref.get("order_id") or "").strip()
        if not rid or not oid:
            continue
        if rid in seen_refunds:
            dup_refunds += 1
            continue
        seen_refunds.add(rid)
        conn.execute(
            "INSERT INTO refunds VALUES (?, ?, ?, ?)",
            (
                rid,
                oid,
                float(ref.get("refund_amount") or 0.0),
                str(ref.get("reason") or "unspecified").strip(),
            ),
        )

    conn.commit()
    audit = {
        "clean_orders": len(seen_orders),
        "duplicate_orders_dropped": dup_orders,
        "invalid_orders_dropped": invalid_orders,
        "clean_items": len(seen_items),
        "duplicate_items_dropped": dup_items,
        "clean_refunds": len(seen_refunds),
        "duplicate_refunds_dropped": dup_refunds,
    }
    return conn, audit


def query_reconciled_kpis(conn: sqlite3.Connection) -> dict[str, float | int]:
    """Reconcile GMV, Net Revenue, AOV via order-grain CTEs and quantify naive JOIN fan-out inflation."""
    naive_row = conn.execute(
        """
        SELECT COALESCE(SUM(i.qty * i.unit_price + o.shipping_fee), 0.0)
        FROM orders o
        LEFT JOIN order_items i ON o.order_id = i.order_id
        LEFT JOIN refunds r ON o.order_id = r.order_id
        WHERE o.status IN ('PAID', 'PARTIAL_REFUND', 'REFUNDED');
        """
    ).fetchone()
    naive_gross = float(naive_row[0] if naive_row else 0.0)

    reconciled_row = conn.execute(
        """
        WITH item_agg AS (
            SELECT order_id, SUM(qty * unit_price) AS items_gross
            FROM order_items
            GROUP BY order_id
        ),
        refund_agg AS (
            SELECT order_id, SUM(refund_amount) AS refund_total
            FROM refunds
            GROUP BY order_id
        )
        SELECT
            COUNT(o.order_id) AS paid_orders,
            COALESCE(SUM(COALESCE(i.items_gross, 0.0) + o.shipping_fee), 0.0) AS gmv,
            COALESCE(SUM(
                COALESCE(i.items_gross, 0.0)
                + o.shipping_fee
                - o.discount_amount
                - COALESCE(r.refund_total, 0.0)
            ), 0.0) AS net_revenue,
            COALESCE(SUM(COALESCE(r.refund_total, 0.0)), 0.0) AS total_refunds
        FROM orders o
        LEFT JOIN item_agg i ON o.order_id = i.order_id
        LEFT JOIN refund_agg r ON o.order_id = r.order_id
        WHERE o.status IN ('PAID', 'PARTIAL_REFUND', 'REFUNDED');
        """
    ).fetchone()

    paid_orders = int(reconciled_row[0])
    gmv = float(reconciled_row[1])
    net_rev = float(reconciled_row[2])
    refunds = float(reconciled_row[3])
    aov = (net_rev / paid_orders) if paid_orders > 0 else 0.0
    refund_rate_pct = (refunds * 100.0 / gmv) if gmv > 0 else 0.0

    return {
        "paid_orders": paid_orders,
        "gmv": round(gmv, 2),
        "net_revenue": round(net_rev, 2),
        "total_refunds": round(refunds, 2),
        "aov": round(aov, 2),
        "refund_rate_pct": round(refund_rate_pct, 2),
        "naive_fanout_gross": round(naive_gross, 2),
        "fanout_overstatement": round(naive_gross - gmv, 2),
    }


def _ym_to_linear(ym: str) -> int:
    year_s, month_s = ym.split("-")
    return int(year_s) * 12 + int(month_s)


def compute_monthly_cohort_retention(conn: sqlite3.Connection) -> dict[str, dict[int, float]]:
    """Compute monthly cohort retention matrix (%) across active revenue orders."""
    rows = conn.execute(
        """
        SELECT customer_id, SUBSTR(order_date, 1, 7) AS ym
        FROM orders
        WHERE status IN ('PAID', 'PARTIAL_REFUND')
        """
    ).fetchall()
    first_ym: dict[str, str] = {}
    for cid, ym in rows:
        if cid not in first_ym or ym < first_ym[cid]:
            first_ym[cid] = ym

    cells: dict[str, dict[int, set[str]]] = {}
    for cid, ym in rows:
        c_ym = first_ym[cid]
        offset = _ym_to_linear(ym) - _ym_to_linear(c_ym)
        cells.setdefault(c_ym, {}).setdefault(offset, set()).add(cid)

    matrix: dict[str, dict[int, float]] = {}
    for c_ym, col_map in sorted(cells.items()):
        base = len(col_map.get(0, set()))
        if base > 0:
            matrix[c_ym] = {
                off: round(len(users) * 100.0 / base, 1)
                for off, users in sorted(col_map.items())
            }
    return matrix


def audit_checkout_ab_test(
    exposures: Sequence[dict[str, object]],
    target_n_per_arm: int = 200,
) -> dict[str, object]:
    """Audit 50/50 checkout A/B experiment for SRM, sample-size sufficiency (anti-peeking), and 95% CI."""
    by_user: dict[str, dict[str, object]] = {}
    for rec in exposures:
        uid = str(rec.get("user_id") or "").strip()
        arm = str(rec.get("variant") or "").strip().upper()
        if not uid or arm not in ("A", "B") or uid in by_user:
            continue
        by_user[uid] = rec

    arm_a = [r for r in by_user.values() if str(r["variant"]).strip().upper() == "A"]
    arm_b = [r for r in by_user.values() if str(r["variant"]).strip().upper() == "B"]
    n_a, n_b = len(arm_a), len(arm_b)
    if n_a == 0 or n_b == 0:
        raise ValueError("Both A and B arms must contain at least one deduplicated user")

    total_n = n_a + n_b
    srm_chi2 = ((n_a - n_b) ** 2) / total_n
    if srm_chi2 > 6.635:
        return {"verdict": "INVALID_SRM", "n_a": n_a, "n_b": n_b, "srm_chi2": round(srm_chi2, 3)}

    if min(n_a, n_b) < target_n_per_arm:
        return {
            "verdict": "UNDERPOWERED_DO_NOT_PEEK",
            "n_a": n_a,
            "n_b": n_b,
            "srm_chi2": round(srm_chi2, 3),
        }

    conv_a = sum(1 for r in arm_a if bool(r.get("converted")))
    conv_b = sum(1 for r in arm_b if bool(r.get("converted")))
    ref_a = sum(1 for r in arm_a if bool(r.get("refunded")))
    ref_b = sum(1 for r in arm_b if bool(r.get("refunded")))

    p_a, p_b = conv_a / n_a, conv_b / n_b
    diff = p_b - p_a
    p_pool = (conv_a + conv_b) / total_n
    var_pool = p_pool * (1.0 - p_pool) * (1.0 / n_a + 1.0 / n_b)
    z_stat = (diff / math.sqrt(var_pool)) if var_pool > 0 else 0.0
    se_unpooled = math.sqrt(p_a * (1.0 - p_a) / n_a + p_b * (1.0 - p_b) / n_b)
    ci_lo, ci_hi = diff - 1.96 * se_unpooled, diff + 1.96 * se_unpooled
    refund_diff_pts = (ref_b / n_b - ref_a / n_a) * 100.0

    if refund_diff_pts > 2.0:
        verdict = "HOLD_REFUND_GUARDRAIL"
    elif z_stat >= 1.96:
        verdict = "LAUNCH_VARIANT_B"
    elif z_stat <= -1.96:
        verdict = "KEEP_CONTROL_A"
    else:
        verdict = "INCONCLUSIVE"

    return {
        "verdict": verdict,
        "n_a": n_a,
        "n_b": n_b,
        "srm_chi2": round(srm_chi2, 3),
        "uplift_pts": round(diff * 100.0, 2),
        "z_stat": round(z_stat, 2),
        "ci95_pts": [round(ci_lo * 100.0, 2), round(ci_hi * 100.0, 2)],
        "refund_guardrail_diff_pts": round(refund_diff_pts, 2),
    }
