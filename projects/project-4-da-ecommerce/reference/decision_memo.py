"""Reference Executive Decision Memo & Power BI Star-Schema Specification Generator."""

from __future__ import annotations


def generate_decision_memo_markdown(
    kpi_summary: dict[str, object],
    cohort_matrix: dict[str, dict[int, float]],
    ab_report: dict[str, object],
) -> str:
    """Render a 1-page Vietnamese Executive Decision Memo with reconciled numbers and honest caveats."""
    gmv = kpi_summary["gmv"]
    net_rev = kpi_summary["net_revenue"]
    aov = kpi_summary["aov"]
    overstate = kpi_summary["fanout_overstatement"]
    verdict = ab_report["verdict"]
    cohort_lines = [
        f"- Đoàn hệ `{ym}`: " + ", ".join(f"M+{off}={pct}%" for off, pct in sorted(offs.items()))
        for ym, offs in sorted(cohort_matrix.items())
    ] or ["- Chưa có đoàn hệ đủ điều kiện."]

    return "\n".join(
        [
            "# Bản Ghi Nhớ Quyết Định (Executive Decision Memo) — E-Commerce Analytics",
            "",
            "## 1. Kết luận Điều hành (Answer-First)",
            f"- **Doanh thu ròng (Net Revenue)** đạt `{net_rev}` trên **GMV** `{gmv}` (`AOV = {aov}`).",
            f"- **Phán quyết thử nghiệm A/B Checkout**: `{verdict}`.",
            "",
            "## 2. Đối soát Chất lượng Dữ liệu & Chặn Lỗi JOIN 1-N",
            f"- Đã tiền tổng hợp `order_items` và `refunds` về đúng grain `order_id`, chặn sai số phóng đại `{overstate}` do JOIN trực tiếp.",
            "- Mô hình Power BI đề xuất: Star Schema gồm `fact_order_items` nối `1-N` từ `dim_date`, `dim_product`, `dim_customer`; mọi chỉ số tỷ lệ cài bằng DAX `DIVIDE`.",
            "",
            "## 3. Sức khỏe Giữ chân Đoàn hệ (Cohort Retention) & Thẩm định A/B",
            *cohort_lines,
            f"- Kiểm tra SRM (`chi2 = {ab_report.get('srm_chi2', 0.0)}`) và cỡ mẫu chống dừng sớm (Peeking) trước khi đọc Z-score.",
            "",
            "## 4. Giới hạn Dữ liệu & Chỉ số Canh gác (Limitations & Guardrails)",
            "- **Giới hạn**: Dữ liệu kiểm thử chưa bao gồm chi phí vận hành kho bãi và phân bổ chi phí marketing đa điểm chạm.",
            "- **Guardrail bắt buộc**: Theo dõi `Refund Rate (%)` và `Net Margin` hàng tuần sau mọi thay đổi giao diện thanh toán.",
        ]
    )
