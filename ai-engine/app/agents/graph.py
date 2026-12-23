from langgraph.graph import END, StateGraph
from app.agents.state import InvestigationState
from app.llm.provider import get_llm_provider


def _make_node(agent_name: str, next_state_label: str):
    def node(state: InvestigationState) -> dict:
        provider = get_llm_provider()
        ctx = {
            "service_name": state.get("service_name", "unknown-service"),
            "scenario_type": state.get("scenario_type", "DB_CONNECTION_EXHAUSTION"),
            "logs": state.get("logs", []),
            "metrics": state.get("metrics", {}),
            "traces": state.get("traces", []),
            "deployments": state.get("deployments", []),
            "prior_findings": state.get("findings", []),
        }
        out = provider.run_agent(agent_name, state["incident_id"], ctx)

        agent_outputs = list(state.get("agent_outputs", []))
        agent_outputs.append(out.model_dump())

        findings = list(state.get("findings", []))
        findings.extend(out.findings)

        evidence = list(state.get("evidence", []))
        evidence.extend([e.model_dump() for e in out.evidence])

        hypotheses = list(state.get("hypotheses", []))
        hypotheses.extend([h.model_dump() for h in out.hypotheses])

        update: dict = {
            "workflow_state": next_state_label,
            "ai_mode": out.ai_mode,
            "agent_outputs": agent_outputs,
            "findings": findings,
            "evidence": evidence,
            "hypotheses": hypotheses,
            "prompt_injection_flagged": bool(
                state.get("prompt_injection_flagged", False) or out.prompt_injection_flagged
            ),
        }
        if out.recommended_action is not None:
            update["recommended_action"] = out.recommended_action.value
        if out.status == "inconclusive":
            update["status"] = "INCONCLUSIVE"
        return update

    return node


def build_investigation_graph():
    """
    Stateful LangGraph workflow:
    TRIAGE -> LOG_ANALYSIS -> METRICS_ANALYSIS -> TRACE_ANALYSIS -> DEPLOYMENT_ANALYSIS
    -> ROOT_CAUSE_ANALYSIS -> REMEDIATION_PLANNING -> HUMAN_APPROVAL_GATE (handoff to Java control plane)
    -> POST_ACTION_VERIFICATION
    """
    graph = StateGraph(InvestigationState)
    graph.add_node("triage", _make_node("triage_agent", "TRIAGE"))
    graph.add_node("log_analysis", _make_node("log_agent", "LOG_ANALYSIS"))
    graph.add_node("metrics_analysis", _make_node("metrics_agent", "METRICS_ANALYSIS"))
    graph.add_node("trace_analysis", _make_node("trace_agent", "TRACE_ANALYSIS"))
    graph.add_node("deployment_analysis", _make_node("deployment_agent", "DEPLOYMENT_ANALYSIS"))
    graph.add_node("root_cause_analysis", _make_node("root_cause_agent", "ROOT_CAUSE_ANALYSIS"))
    graph.add_node("remediation_planning", _make_node("remediation_planner", "REMEDIATION_PLANNING"))
    graph.add_node("verification_arm", _make_node("verification_agent", "WAITING_APPROVAL"))

    graph.set_entry_point("triage")
    graph.add_edge("triage", "log_analysis")
    graph.add_edge("log_analysis", "metrics_analysis")
    graph.add_edge("metrics_analysis", "trace_analysis")
    graph.add_edge("trace_analysis", "deployment_analysis")
    graph.add_edge("deployment_analysis", "root_cause_analysis")
    graph.add_edge("root_cause_analysis", "remediation_planning")
    graph.add_edge("remediation_planning", "verification_arm")
    graph.add_edge("verification_arm", END)
    return graph.compile()


investigation_graph = build_investigation_graph()
