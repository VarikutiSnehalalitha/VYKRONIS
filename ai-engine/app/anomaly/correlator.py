import hashlib
import time
from typing import Any


class AlertCorrelator:
    """
    Groups, deduplicates, and applies cooldown windows to anomaly alerts
    so individual noisy samples never flood incident management.
    """

    def __init__(self, default_cooldown_seconds: int = 300):
        self.default_cooldown_seconds = default_cooldown_seconds
        self._cooldowns: dict[str, float] = {}

    def fingerprint(self, organization_id: str, service_name: str, metric_name: str) -> str:
        raw = f"{organization_id}:{service_name}:{metric_name}".lower()
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]

    def should_emit(self, fp: str, cooldown_seconds: int | None = None, now: float | None = None) -> bool:
        ts = now if now is not None else time.time()
        cd = cooldown_seconds if cooldown_seconds is not None else self.default_cooldown_seconds
        last = self._cooldowns.get(fp)
        if last is not None and (ts - last) < cd:
            return False
        self._cooldowns[fp] = ts
        return True

    def correlate_group(self, alerts: list[dict[str, Any]]) -> list[dict[str, Any]]:
        buckets: dict[str, list[dict[str, Any]]] = {}
        for alert in alerts:
            key = f"{alert.get('service_name', 'unknown')}:{alert.get('severity', 'P3')}"
            buckets.setdefault(key, []).append(alert)
        groups = []
        for key, items in buckets.items():
            service_name, severity = key.split(":", 1)
            groups.append({
                "correlation_key": key,
                "service_name": service_name,
                "severity": severity,
                "alert_count": len(items),
                "metrics": sorted({str(a.get("metric", "")) for a in items}),
                "primary_alert": items[0],
            })
        return groups
