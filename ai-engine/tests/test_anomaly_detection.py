from app.anomaly.algorithms import detect_anomaly
from app.schemas import AnomalyDetectRequest


def test_z_score_detects_latency_spike():
    req = AnomalyDetectRequest(
        service_name="api-gateway",
        metric_name="latency_p95_ms",
        values=[80, 82, 79, 81, 84, 78, 83, 80, 81, 85, 1840],
        method="Z_SCORE",
    )
    res = detect_anomaly(req)
    assert res.is_anomaly is True
    assert res.severity == "P1"
    assert res.score > 5.0


def test_static_threshold_normal_value():
    req = AnomalyDetectRequest(
        service_name="auth-service",
        metric_name="error_rate_pct",
        values=[0.1, 0.12, 0.09, 0.11, 0.15],
        method="STATIC_THRESHOLD",
        threshold=2.0,
    )
    res = detect_anomaly(req)
    assert res.is_anomaly is False


def test_isolation_forest_flags_outlier():
    values = [42.0, 41.5, 43.0, 40.8, 42.2, 41.9, 43.1, 42.5, 41.7, 42.8, 42.1, 98.9]
    req = AnomalyDetectRequest(
        service_name="ledger-writer",
        metric_name="cpu_pct",
        values=values,
        method="ISOLATION_FOREST",
    )
    res = detect_anomaly(req)
    assert res.is_anomaly is True
