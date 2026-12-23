from datetime import datetime
from enum import Enum
from typing import Any, Literal
from pydantic import BaseModel, Field


class EvidenceClassification(str, Enum):
    OBSERVED_FACT = "OBSERVED_FACT"
    AI_HYPOTHESIS = "AI_HYPOTHESIS"
    VERIFIED_CONCLUSION = "VERIFIED_CONCLUSION"
    UNVERIFIED_RECOMMENDATION = "UNVERIFIED_RECOMMENDATION"


class AllowedRemediationAction(str, Enum):
    RESTART_SERVICE = "RESTART_SERVICE"
    SCALE_DEPLOYMENT = "SCALE_DEPLOYMENT"
    ROLLBACK_DEPLOYMENT = "ROLLBACK_DEPLOYMENT"
    CLEAR_CACHE = "CLEAR_CACHE"
    DISABLE_FEATURE_FLAG = "DISABLE_FEATURE_FLAG"
    RUN_DIAGNOSTICS = "RUN_DIAGNOSTICS"
    REVERT_CONFIG = "REVERT_CONFIG"


class EvidenceItem(BaseModel):
    evidence_type: Literal["LOG", "METRIC", "TRACE", "DEPLOYMENT", "CONFIG", "RUNBOOK", "INFRA"]
    classification: EvidenceClassification = EvidenceClassification.OBSERVED_FACT
    source_ref: str
    title: str
    content: str
    observed_at: str | None = None


class HypothesisOutput(BaseModel):
    title: str
    description: str = ""
    confidence_score: float = Field(ge=0.0, le=1.0)
    confidence_note: str = "Model-estimated ranking score — NOT calibrated statistical certainty."
    supporting_evidence: list[str] = Field(default_factory=list)
    contradicting_evidence: list[str] = Field(default_factory=list)
    missing_evidence: list[str] = Field(default_factory=list)


class AgentStructuredOutput(BaseModel):
    agent: str
    incident_id: str
    status: Literal["completed", "inconclusive", "failed"] = "completed"
    ai_mode: Literal["claude", "demo_deterministic"] = "demo_deterministic"
    summary: str
    findings: list[str] = Field(default_factory=list)
    evidence: list[EvidenceItem] = Field(default_factory=list)
    hypotheses: list[HypothesisOutput] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    recommended_action: AllowedRemediationAction | None = None
    prompt_injection_flagged: bool = False


class InvestigationRunRequest(BaseModel):
    investigation_id: str
    organization_id: str
    incident_id: str
    incident_title: str = "Synthetic latency anomaly"
    scenario_type: str | None = "DB_CONNECTION_EXHAUSTION"
    service_name: str = "checkout-service"
    logs: list[str] = Field(default_factory=list)
    metrics: dict[str, list[float]] = Field(default_factory=dict)
    traces: list[dict[str, Any]] = Field(default_factory=list)
    deployments: list[dict[str, Any]] = Field(default_factory=list)


class AnomalyDetectRequest(BaseModel):
    service_name: str
    metric_name: str
    values: list[float] = Field(min_length=5)
    timestamps: list[str] | None = None
    method: Literal["STATIC_THRESHOLD", "ROLLING_AVG", "Z_SCORE", "ISOLATION_FOREST", "SEASONAL_BASELINE"] = "Z_SCORE"
    threshold: float | None = None
    severity_hint: Literal["P1", "P2", "P3", "P4"] = "P2"
    cooldown_seconds: int = 300
    is_synthetic: bool = False


class AnomalyResult(BaseModel):
    metric: str
    service_name: str
    observed_value: float
    expected_baseline: float
    score: float
    detection_method: str
    is_anomaly: bool
    severity: Literal["P1", "P2", "P3", "P4"]
    timestamp: str
    evidence: str
    is_synthetic: bool = False
