from fastapi import FastAPI, Header, HTTPException, Response
from prometheus_client import CONTENT_TYPE_LATEST, Counter, generate_latest
from app.agents.graph import investigation_graph
from app.anomaly.algorithms import detect_anomaly
from app.anomaly.correlator import AlertCorrelator
from app.config import settings
from app.schemas import AnomalyDetectRequest, AnomalyResult, InvestigationRunRequest

app = FastAPI(
    title="VYKRONIS AI Intelligence Engine",
    version="1.0.0",
    description="FastAPI + LangGraph multi-agent investigation, anomaly detection, and evidence correlation engine.",
)

correlator = AlertCorrelator(default_cooldown_seconds=300)

INVESTIGATIONS_TOTAL = Counter("vykronis_investigations_total", "Total AI investigations executed", ["ai_mode"])
ANOMALIES_DETECTED = Counter("vykronis_anomalies_detected_total", "Total anomalies flagged", ["method"])


def _verify_internal_token(x_internal_token: str | None) -> None:
    if not x_internal_token or x_internal_token != settings.internal_service_token:
        raise HTTPException(status_code=401, detail="Invalid or missing internal service token")


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "service": "vykronis-ai-engine",
        "ai_mode": "claude" if settings.is_live_claude else "demo_deterministic",
        "model": settings.anthropic_model if settings.is_live_claude else "deterministic-demo-adapter",
    }


@app.get("/metrics")
def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


@app.post("/api/v1/anomaly/detect", response_model=AnomalyResult)
def anomaly_detect(req: AnomalyDetectRequest):
    result = detect_anomaly(req)
    if result.is_anomaly:
        ANOMALIES_DETECTED.labels(method=req.method).inc()
    return result


@app.post("/api/v1/anomaly/correlate")
def anomaly_correlate(alerts: list[dict]):
    return {"groups": correlator.correlate_group(alerts)}


@app.post("/api/v1/investigations/run")
def run_investigation(
    req: InvestigationRunRequest,
    x_internal_token: str | None = Header(default=None),
):
    _verify_internal_token(x_internal_token)
    initial_state = {
        "investigation_id": req.investigation_id,
        "organization_id": req.organization_id,
        "incident_id": req.incident_id,
        "incident_title": req.incident_title,
        "scenario_type": req.scenario_type or "DB_CONNECTION_EXHAUSTION",
        "service_name": req.service_name,
        "logs": req.logs,
        "metrics": req.metrics,
        "traces": req.traces,
        "deployments": req.deployments,
        "workflow_state": "ALERT_RECEIVED",
        "status": "RUNNING",
        "agent_outputs": [],
        "findings": [],
        "evidence": [],
        "hypotheses": [],
        "prompt_injection_flagged": False,
    }
    final_state = investigation_graph.invoke(initial_state)
    ai_mode = final_state.get("ai_mode", "demo_deterministic")
    INVESTIGATIONS_TOTAL.labels(ai_mode=ai_mode).inc()
    return {
        "investigation_id": req.investigation_id,
        "incident_id": req.incident_id,
        "workflow_state": final_state.get("workflow_state", "WAITING_APPROVAL"),
        "status": final_state.get("status", "WAITING_APPROVAL"),
        "ai_mode": ai_mode,
        "recommended_action": final_state.get("recommended_action"),
        "prompt_injection_flagged": final_state.get("prompt_injection_flagged", False),
        "hypotheses": final_state.get("hypotheses", []),
        "evidence": final_state.get("evidence", []),
        "agent_outputs": final_state.get("agent_outputs", []),
    }
