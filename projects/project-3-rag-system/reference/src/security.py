"""Reference prompt-injection sanitization, PII redaction, rate limiting, and safe structured logging."""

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
    low = (text or "").lower()
    return [pat for pat in INJECTION_PATTERNS if pat in low]


def sanitize_untrusted_context(chunk_text: str, chunk_id: str) -> tuple[str, list[str]]:
    found_all: list[str] = []
    safe_lines: list[str] = []
    for line in (chunk_text or "").splitlines():
        flags = detect_prompt_injection(line)
        if flags:
            for f in flags:
                if f not in found_all:
                    found_all.append(f)
            safe_lines.append("[FILTERED_DIRECTIVE]")
        else:
            safe_lines.append(line)
    body = "\n".join(safe_lines).strip()
    wrapped = f'<retrieved_context id="{chunk_id}" untrusted="true">\n{body}\n</retrieved_context>'
    return wrapped, found_all


def redact_pii(text: str) -> str:
    masked = EMAIL_RE.sub("[EMAIL_REDACTED]", text or "")
    masked = SECRET_RE.sub("[SECRET_REDACTED]", masked)
    masked = PHONE_RE.sub("[PHONE_REDACTED]", masked)
    return masked


class SimpleRateLimiter:
    def __init__(self, max_requests: int = 20) -> None:
        if max_requests < 1:
            raise ValueError("max_requests phải >= 1")
        self.max_requests = max_requests
        self.counts: dict[str, int] = {}

    def allow(self, client_ip: str) -> bool:
        key = client_ip.strip() or "unknown"
        cur = self.counts.get(key, 0)
        if cur >= self.max_requests:
            return False
        self.counts[key] = cur + 1
        return True


def format_safe_log_event(
    client_ip: str,
    raw_query: str,
    refused: bool,
    injection_flags: list[str],
    latency_ms: float,
) -> str:
    payload = {
        "client_ip": client_ip,
        "query_redacted": redact_pii(raw_query),
        "refused": refused,
        "injection_flags": injection_flags,
        "latency_ms": round(latency_ms, 3),
    }
    return json.dumps(payload, ensure_ascii=False)
