# VYKRONIS — AI Agent Workflows

Implemented in `ai-engine/app/agents/graph.py` using LangGraph `StateGraph`.

## Pipeline Stages

1. `triage_agent` — Identifies affected service, severity, scenario classification, and duplicate correlation.
2. `log_agent` — Clusters error patterns from sanitized logs; flags indirect prompt injection attempts.
3. `metrics_agent` — Compares CPU, memory, latency, error rate, and DB pool metrics against historical baselines.
4. `trace_agent` — Inspects distributed spans to isolate slow dependencies (>500ms).
5. `deployment_agent` — Correlates recent SCM deployments temporally without claiming unproven causation.
6. `root_cause_agent` — Synthesizes competing hypotheses with supporting, contradicting, and missing evidence. Returns `inconclusive` when evidence is insufficient.
7. `remediation_planner` — Selects only from the 7 allowlisted remediation actions and hands off to the Java control plane human approval gate.
8. `verification_agent` — Arms post-action recovery criteria (`error_rate < 1%`, `p95 < 300ms`) for verification after Java-authorized execution.

## Grounding & Safety Rules

- All telemetry is wrapped in `<UNTRUSTED_TELEMETRY>` after secret redaction and prompt-injection filtering (`app/security/prompt_guard.py`).
- Model-reported `confidence_score` is explicitly labeled as a ranking score, not calibrated statistical certainty.
- Outputs are strictly validated against Pydantic `AgentStructuredOutput`.
