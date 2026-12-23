from app.agents.graph import investigation_graph
from app.anomaly.correlator import AlertCorrelator


def test_langgraph_workflow_runs_all_eight_agents_with_evidence():
    state = {
        "investigation_id": "inv-test-1",
        "organization_id": "org-test-1",
        "incident_id": "INC-0001",
        "incident_title": "Checkout DB pool exhaustion",
        "scenario_type": "DB_CONNECTION_EXHAUSTION",
        "service_name": "checkout-service",
        "logs": ["ERROR HikariPool-1 connection timeout after 30000ms"],
        "metrics": {"db_pool_used_pct": [42.0, 44.0, 48.0, 97.5]},
        "traces": [{"span_id": "s1", "duration_ms": 1840}],
        "deployments": [{"version": "v2.14.3"}],
        "agent_outputs": [],
        "findings": [],
        "evidence": [],
        "hypotheses": [],
    }
    final = investigation_graph.invoke(state)
    assert len(final["agent_outputs"]) == 8
    assert final["ai_mode"] == "demo_deterministic"
    assert final["recommended_action"] == "RESTART_SERVICE"
    assert len(final["hypotheses"]) >= 1
    assert len(final["evidence"]) >= 4


def test_alert_correlator_enforces_cooldown_and_grouping():
    corr = AlertCorrelator(default_cooldown_seconds=300)
    fp = corr.fingerprint("org1", "api-gateway", "latency_p95_ms")
    assert corr.should_emit(fp, now=1000.0) is True
    assert corr.should_emit(fp, now=1100.0) is False
    assert corr.should_emit(fp, now=1400.0) is True

    groups = corr.correlate_group([
        {"service_name": "api-gateway", "severity": "P1", "metric": "latency_p95_ms"},
        {"service_name": "api-gateway", "severity": "P1", "metric": "error_rate_pct"},
    ])
    assert len(groups) == 1
    assert groups[0]["alert_count"] == 2
