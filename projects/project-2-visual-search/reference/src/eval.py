"""Reference retrieval evaluation metrics: Recall@K, AP@K, mAP, and latency percentiles."""

from __future__ import annotations

import math
from typing import Sequence


def recall_at_k(ranked_ids: Sequence[str], relevant_ids: set[str], k: int) -> float:
    if k < 1:
        raise ValueError("k phải >= 1")
    if not relevant_ids:
        raise ValueError("relevant_ids không được rỗng")
    seen: set[str] = set()
    hits = 0
    for item_id in ranked_ids[:k]:
        if item_id in seen:
            continue
        seen.add(item_id)
        if item_id in relevant_ids:
            hits += 1
    return round(hits / len(relevant_ids), 6)


def average_precision_at_k(ranked_ids: Sequence[str], relevant_ids: set[str], k: int) -> float:
    if k < 1:
        raise ValueError("k phải >= 1")
    if not relevant_ids:
        raise ValueError("relevant_ids không được rỗng")
    seen: set[str] = set()
    hits = 0
    prec_sum = 0.0
    for rank, item_id in enumerate(ranked_ids[:k], start=1):
        if item_id in seen:
            continue
        seen.add(item_id)
        if item_id in relevant_ids:
            hits += 1
            prec_sum += hits / rank
    denom = min(len(relevant_ids), k)
    return round(prec_sum / denom, 6) if denom > 0 else 0.0


def _percentile(sorted_vals: list[float], q: float) -> float:
    if not sorted_vals:
        return 0.0
    if len(sorted_vals) == 1:
        return float(sorted_vals[0])
    pos = q * (len(sorted_vals) - 1)
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    frac = pos - lo
    return float(sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac)


def evaluate_retrieval_queries(
    predictions_by_query: Sequence[Sequence[str]],
    ground_truth_by_query: Sequence[set[str]],
    k_values: Sequence[int] = (1, 5),
    latencies_ms: Sequence[float] | None = None,
) -> dict[str, object]:
    if len(predictions_by_query) != len(ground_truth_by_query) or not predictions_by_query:
        raise ValueError("predictions_by_query và ground_truth_by_query phải cùng độ dài và khác rỗng.")
    ks = sorted({int(k) for k in k_values if int(k) >= 1})
    if not ks:
        raise ValueError("k_values phải chứa ít nhất một k >= 1.")

    out: dict[str, object] = {}
    n = len(predictions_by_query)
    for k in ks:
        r_vals = [recall_at_k(preds, gt, k) for preds, gt in zip(predictions_by_query, ground_truth_by_query)]
        out[f"recall@{k}"] = round(sum(r_vals) / n, 4)

    max_k = ks[-1]
    ap_vals = [average_precision_at_k(preds, gt, max_k) for preds, gt in zip(predictions_by_query, ground_truth_by_query)]
    out[f"map@{max_k}"] = round(sum(ap_vals) / n, 4)

    if latencies_ms:
        s_lat = sorted(float(x) for x in latencies_ms)
        out["p50_ms"] = round(_percentile(s_lat, 0.50), 4)
        out["p95_ms"] = round(_percentile(s_lat, 0.95), 4)
    return out
