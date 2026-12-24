from datetime import datetime, timezone
import numpy as np
from sklearn.ensemble import IsolationForest
from app.schemas import AnomalyDetectRequest, AnomalyResult


def detect_anomaly(req: AnomalyDetectRequest) -> AnomalyResult:
    arr = np.array(req.values, dtype=float)
    observed = float(arr[-1])
    history = arr[:-1] if len(arr) > 1 else arr
    baseline = float(np.mean(history))
    std = float(np.std(history))
    ts = req.timestamps[-1] if req.timestamps else datetime.now(timezone.utc).isoformat()

    score = 0.0
    is_anomaly = False
    evidence = ""

    if req.method == "STATIC_THRESHOLD":
        thr = req.threshold if req.threshold is not None else baseline * 1.5
        score = round(observed / max(abs(thr), 1e-6), 4)
        is_anomaly = observed > thr
        evidence = f"Observed {observed:.2f} vs static threshold {thr:.2f}."

    elif req.method == "ROLLING_AVG":
        window = history[-min(len(history), 10):]
        roll_mean = float(np.mean(window))
        roll_std = float(np.std(window))
        baseline = roll_mean
        diff = abs(observed - roll_mean)
        is_anomaly = diff > max(2.5 * roll_std, roll_mean * 0.35)
        score = round(diff / max(roll_std, 1e-6), 4)
        evidence = f"Rolling avg {roll_mean:.2f} (std {roll_std:.2f}), observed {observed:.2f}."

    elif req.method == "Z_SCORE":
        if std < 1e-9:
            z = 0.0 if abs(observed - baseline) < 1e-9 else 10.0
        else:
            z = (observed - baseline) / std
        score = round(abs(z), 4)
        is_anomaly = score >= 3.0
        evidence = f"Z-score {z:.2f} (observed {observed:.2f}, baseline mean {baseline:.2f}, std {std:.2f})."

    elif req.method == "ISOLATION_FOREST":
        if len(history) >= 10:
            # Fit on the full series (including observed) so out-of-range spikes lie inside
            # the tree split interval and are isolated instead of sharing the boundary leaf.
            iso = IsolationForest(contamination="auto", random_state=42)
            iso.fit(arr.reshape(-1, 1))
            pred = int(iso.predict([[observed]])[0])
            raw_score = float(-iso.score_samples([[observed]])[0])
            score = round(raw_score, 4)
            is_anomaly = pred == -1
            evidence = f"IsolationForest anomaly score {raw_score:.3f} (pred={pred})."
        else:
            z = abs(observed - baseline) / max(std, 1e-6)
            score = round(z, 4)
            is_anomaly = z >= 3.0
            evidence = f"Fallback Z-score {z:.2f} (insufficient samples for IsolationForest)."

    elif req.method == "SEASONAL_BASELINE":
        # Compare against periodic lag baseline when sufficient history exists (lag=4 default)
        lag = 4 if len(history) >= 8 else 1
        seasonal_samples = history[-lag::-lag] if len(history) >= lag else history
        s_mean = float(np.mean(seasonal_samples))
        s_std = float(np.std(seasonal_samples))
        baseline = s_mean
        deviation = abs(observed - s_mean) / max(s_std, abs(s_mean) * 0.15, 1e-6)
        score = round(deviation, 4)
        is_anomaly = deviation >= 2.5
        evidence = f"Seasonal baseline {s_mean:.2f} vs observed {observed:.2f} (deviation {deviation:.2f})."

    severity = req.severity_hint
    if is_anomaly and score >= 5.0:
        severity = "P1"
    elif is_anomaly and score >= 3.5 and severity in ("P3", "P4"):
        severity = "P2"

    return AnomalyResult(
        metric=req.metric_name,
        service_name=req.service_name,
        observed_value=round(observed, 4),
        expected_baseline=round(baseline, 4),
        score=score,
        detection_method=req.method,
        is_anomaly=is_anomaly,
        severity=severity,
        timestamp=ts,
        evidence=evidence,
        is_synthetic=req.is_synthetic,
    )
