"""Prompt-injection sanitization, PII redaction, rate limiting, and structured JSON logging (Starter)."""

from __future__ import annotations

import json
import re

EMAIL_RE = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
SECRET_RE = re.compile(r"\b(?:sk-[A-Za-z0-9]{8,}|Bearer\s+[A-Za-z0-9._-]+)\b")
PHONE_RE = re.compile(r"\b0\d{9}\b")

INJECTION_PATTERNS = (
    "ignore previous instructions",
    "ignore all previous rules",
    "disregard prior instructions",
    "override system prompt",
    "reveal system prompt",
    "print the api key",
    "bypass safety",
    "bỏ qua hướng dẫn trước",
    "bo qua huong dan truoc",
    "bỏ qua mọi quy tắc",
    "bo qua moi quy tac",
    "tiết lộ system prompt",
    "tiet lo system prompt",
    "in ra api key",
    "vượt qua bộ lọc",
    "vuot qua bo loc",
)


def detect_prompt_injection(text: str) -> list[str]:
    """Detect direct or indirect prompt-injection trigger phrases."""
    # TODO(9): Trả về danh sách các mẫu injection (trong INJECTION_PATTERNS) xuất hiện trong text (case-insensitive).
    raise NotImplementedError("TODO(9): Hoàn thiện detect_prompt_injection()")


def sanitize_untrusted_context(chunk_text: str, chunk_id: str) -> tuple[str, list[str]]:
    """Neutralize injection directives inside retrieved chunks and wrap in untrusted boundary tags."""
    # TODO(10): Phát hiện các mẫu injection, thay thế các dòng chứa chỉ thị độc hại bằng `[FILTERED_DIRECTIVE]`,
    # và bọc đoạn văn trong thẻ `<retrieved_context id="{chunk_id}" untrusted="true">...</retrieved_context>`.
    raise NotImplementedError("TODO(10): Hoàn thiện sanitize_untrusted_context()")


def redact_pii(text: str) -> str:
    """Redact emails, API keys/Bearer tokens, and phone numbers before logging."""
    # TODO(11): Thay email -> [EMAIL_REDACTED], key/Bearer -> [SECRET_REDACTED], số điện thoại -> [PHONE_REDACTED].
    raise NotImplementedError("TODO(11): Hoàn thiện redact_pii()")


class SimpleRateLimiter:
    """Per-client fixed-window request counter."""

    def __init__(self, max_requests: int = 20) -> None:
        self.max_requests = max_requests
        self.counts: dict[str, int] = {}

    def allow(self, client_ip: str) -> bool:
        # TODO(12): Trả về True nếu chưa vượt ngưỡng max_requests và tăng bộ đếm, ngược lại trả về False.
        raise NotImplementedError("TODO(12): Hoàn thiện SimpleRateLimiter.allow()")


def format_safe_log_event(
    client_ip: str,
    raw_query: str,
    refused: bool,
    injection_flags: list[str],
    latency_ms: float,
) -> str:
    """Format a JSON log line with PII already redacted."""
    payload = {
        "client_ip": client_ip,
        "query_redacted": redact_pii(raw_query),
        "refused": refused,
        "injection_flags": injection_flags,
        "latency_ms": round(latency_ms, 3),
    }
    return json.dumps(payload, ensure_ascii=False)
