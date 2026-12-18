"""Starter Executive Decision Memo & Power BI Star-Schema Specification Generator."""

from __future__ import annotations


def generate_decision_memo_markdown(
    kpi_summary: dict[str, object],
    cohort_matrix: dict[str, dict[int, float]],
    ab_report: dict[str, object],
) -> str:
    """Render a 1-page Vietnamese Executive Decision Memo with reconciled numbers and honest caveats."""
    # TODO(5): Sinh bản ghi nhớ Markdown đủ 4 mục: Tóm tắt điều hành, Đối soát KPI & Lỗi Fan-out đã chặn,
    # Giữ chân Cohort & Thẩm định A/B, Giới hạn dữ liệu & Đề xuất kèm Guardrail Metric.
    raise NotImplementedError("TODO(5): Hoàn thiện generate_decision_memo_markdown()")
