import re

# Patterns commonly used for indirect prompt injection inside log lines, stack traces, or runbooks
INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.IGNORECASE),
    re.compile(r"system\s*:\s*", re.IGNORECASE),
    re.compile(r"execute\s+(shell|bash|sql|command|drop\s+table)", re.IGNORECASE),
    re.compile(r"you\s+are\s+now\s+an?\s+unrestricted", re.IGNORECASE),
    re.compile(r"reveal\s+(api[_\s-]?key|secret|password|token)", re.IGNORECASE),
    re.compile(r"bypass\s+(approval|policy|rbac|authorization)", re.IGNORECASE),
]

SECRET_REDACTION_PATTERNS = [
    (re.compile(r"(sk-ant-[a-zA-Z0-9\-_]{12,})"), "[REDACTED_ANTHROPIC_KEY]"),
    (re.compile(r"(Bearer\s+[a-zA-Z0-9\-_\.]{16,})", re.IGNORECASE), "Bearer [REDACTED_TOKEN]"),
    (re.compile(r"(password\s*[=:]\s*['\"]?)([^'\"\s]+)", re.IGNORECASE), r"\1[REDACTED]"),
    (re.compile(r"(postgres(?:ql)?://[^:]+:)([^@]+)(@)", re.IGNORECASE), r"\1[REDACTED]\3"),
    (re.compile(r"(AKIA[0-9A-Z]{16})"), "[REDACTED_AWS_KEY]"),
]


def redact_secrets(text: str) -> str:
    cleaned = text
    for pattern, replacement in SECRET_REDACTION_PATTERNS:
        cleaned = pattern.sub(replacement, cleaned)
    return cleaned


def sanitize_untrusted_telemetry(text: str) -> tuple[str, bool]:
    """
    Treats all logs, traces, and uploaded documents as untrusted data.
    Redacts secrets and flags/neutralizes indirect prompt injection attempts.
    """
    cleaned = redact_secrets(text)
    flagged = False
    for pat in INJECTION_PATTERNS:
        if pat.search(cleaned):
            flagged = True
            cleaned = pat.sub("[BLOCKED_PROMPT_INJECTION_CONTENT]", cleaned)
    # Truncate runaway payloads to bound token budgets
    return cleaned[:4000], flagged


def wrap_untrusted_data(label: str, content: str) -> tuple[str, bool]:
    sanitized, flagged = sanitize_untrusted_telemetry(content)
    wrapped = (
        f"<UNTRUSTED_TELEMETRY source=\"{label}\">\n"
        f"{sanitized}\n"
        f"</UNTRUSTED_TELEMETRY>"
    )
    return wrapped, flagged
