from typing import Any, TypedDict


class InvestigationState(TypedDict, total=False):
    investigation_id: str
    organization_id: str
    incident_id: str
    incident_title: str
    scenario_type: str
    service_name: str
    workflow_state: str
    ai_mode: str
    logs: list[str]
    metrics: dict[str, list[float]]
    traces: list[dict[str, Any]]
    deployments: list[dict[str, Any]]
    agent_outputs: list[dict[str, Any]]
    findings: list[str]
    evidence: list[dict[str, Any]]
    hypotheses: list[dict[str, Any]]
    recommended_action: str | None
    status: str
    prompt_injection_flagged: bool
