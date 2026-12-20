"""Retrieval evaluation metrics: Recall@K, Average Precision, mAP, and latency percentiles (Starter)."""

from __future__ import annotations

import math
from typing import Sequence


def recall_at_k(ranked_ids: Sequence[str], relevant_ids: set[str], k: int) -> float:
    """Compute Recall@K (deduplicating repeated IDs in ranked_ids[:k] via a seen set)."""
    """Binary hit-rate Recall@K: 1.0 if any relevant item appears in top-K, else 0.0."""
    # TODO(11): Kiểm tra k >= 1; nếu relevant_ids rỗng -> raise ValueError.
    # Trả về tỷ lệ relevant xuất hiện trong ranked_ids[:k] hoặc hit@k (định nghĩa chuẩn tập ảnh cùng nhãn).
    # Quy ước: hit_recall@k = |top_k & relevant| / len(relevant) (trả về float trong [0, 1]).
    raise NotImplementedError("TODO(11): Hoàn thiện recall_at_k()")


def average_precision_at_k(ranked_ids: Sequence[str], relevant_ids: set[str], k: int) -> float:
    """Compute AP@K over top-K ranked results."""
    # TODO(12): Công thức AP@K = (1 / min(|R|, K)) * sum_{i=1..K} Precision@i * rel(i).
    raise NotImplementedError("TODO(12): Hoàn thiện average_precision_at_k()")


def evaluate_retrieval_queries(
    predictions_by_query: Sequence[Sequence[str]],
    ground_truth_by_query: Sequence[set[str]],
    k_values: Sequence[int] = (1, 5),
    latencies_ms: Sequence[float] | None = None,
) -> dict[str, object]:
    """Compute mean Recall@K across K, mAP@max(K), and optional p50/p95 query latency."""
    # TODO(13): Tính trung bình recall@k cho từng k trong k_values, mAP@max(k_values),
    # và p50_ms, p95_ms nếu latencies_ms được cung cấp.
    raise NotImplementedError("TODO(13): Hoàn thiện evaluate_retrieval_queries()")
