import {
  AlertItem,
  ApplicationItem,
  AuditLogItem,
  DeploymentItem,
  IncidentItem,
  InfraResourceItem,
  IntegrationItem,
  InvestigationItem,
  LogRecordItem,
  Organization,
  RemediationPlanItem,
  ServiceDependency,
  ServiceItem,
  TraceSpanItem,
  UserProfile,
} from "./types";

/**
 * Explicitly labeled SYNTHETIC DEMO FIXTURES matching the backend DemoDataSeeder.
 * Used ONLY when NEXT_PUBLIC_DEMO_MODE=true or the user explicitly launches Demo Mode.
 * Never silently mixed with live production API responses.
 */

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const hrsAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export const DEMO_ORGANIZATIONS: Organization[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Meridian FinTech Corp",
    slug: "meridian-fintech",
    planTier: "ENTERPRISE",
    demoModeEnabled: true,
    killSwitchActive: false,
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    name: "Aegis Cloud Logistics",
    slug: "aegis-logistics",
    planTier: "ENTERPRISE",
    demoModeEnabled: true,
    killSwitchActive: false,
  },
  {
    id: "33333333-3333-3333-3333-333333333333",
    name: "NovaHealth Systems",
    slug: "novahealth-systems",
    planTier: "PRO",
    demoModeEnabled: true,
    killSwitchActive: false,
  },
];

export const DEMO_USER: UserProfile = {
  id: "aaaa0000-0000-0000-0000-000000000001",
  email: "admin@vykronis.demo",
  fullName: "Elena Vance",
  organizationId: DEMO_ORGANIZATIONS[0].id,
  organizationName: DEMO_ORGANIZATIONS[0].name,
  roles: ["ORGANIZATION_ADMIN", "SRE_ENGINEER"],
  permissions: [
    "VIEW_DASHBOARD", "VIEW_INCIDENTS", "CREATE_INCIDENT", "ASSIGN_INCIDENT",
    "VIEW_SERVICES", "MANAGE_SERVICES", "VIEW_LOGS", "VIEW_TRACES",
    "RUN_INVESTIGATION", "CREATE_REMEDIATION_PLAN", "APPROVE_REMEDIATION",
    "EXECUTE_REMEDIATION", "MANAGE_KILL_SWITCH", "MANAGE_INTEGRATIONS",
    "MANAGE_USERS", "VIEW_AUDIT_LOGS", "EXPORT_REPORTS",
  ],
};

export const DEMO_APPLICATIONS: ApplicationItem[] = [
  { id: "app-1", name: "Payments Platform", slug: "payments-platform", ownerTeam: "Core Payments", criticality: "CRITICAL", status: "CRITICAL", serviceCount: 3 },
  { id: "app-2", name: "Identity & Access", slug: "identity-access", ownerTeam: "Trust & Auth", criticality: "CRITICAL", status: "HEALTHY", serviceCount: 3 },
  { id: "app-3", name: "Ledger Core", slug: "ledger-core", ownerTeam: "Financial Systems", criticality: "HIGH", status: "DEGRADED", serviceCount: 3 },
  { id: "app-4", name: "Notification Hub", slug: "notification-hub", ownerTeam: "Comms Infra", criticality: "MEDIUM", status: "HEALTHY", serviceCount: 3 },
  { id: "app-5", name: "Analytics Pipeline", slug: "analytics-pipeline", ownerTeam: "Data Platform", criticality: "MEDIUM", status: "HEALTHY", serviceCount: 3 },
];

export const DEMO_SERVICES: ServiceItem[] = [
  { id: "svc-1", applicationId: "app-1", applicationName: "Payments Platform", name: "api-gateway", slug: "api-gateway", serviceType: "GATEWAY", language: "Java 21", version: "v3.8.1", healthStatus: "HEALTHY", availabilityPct: 99.98, cpuPct: 48.2, memoryPct: 54.1, requestRateRps: 2480, errorRatePct: 0.12, latencyP95Ms: 112, dbPoolUsedPct: 0, ownerEmail: "edge@vykronis.demo", lastDeployedAt: hrsAgo(14) },
  { id: "svc-2", applicationId: "app-1", applicationName: "Payments Platform", name: "checkout-service", slug: "checkout-service", serviceType: "MICROSERVICE", language: "Java 21", version: "v2.14.3", healthStatus: "CRITICAL", availabilityPct: 97.42, cpuPct: 89.4, memoryPct: 91.2, requestRateRps: 890, errorRatePct: 4.85, latencyP95Ms: 1840, dbPoolUsedPct: 97.5, ownerEmail: "payments@vykronis.demo", lastDeployedAt: minsAgo(38) },
  { id: "svc-3", applicationId: "app-1", applicationName: "Payments Platform", name: "payment-processor", slug: "payment-processor", serviceType: "MICROSERVICE", language: "Go 1.23", version: "v4.2.0", healthStatus: "DEGRADED", availabilityPct: 99.18, cpuPct: 71.2, memoryPct: 74.8, requestRateRps: 610, errorRatePct: 1.42, latencyP95Ms: 620, dbPoolUsedPct: 68.0, ownerEmail: "payments@vykronis.demo", lastDeployedAt: hrsAgo(6) },
  { id: "svc-4", applicationId: "app-2", applicationName: "Identity & Access", name: "auth-service", slug: "auth-service", serviceType: "MICROSERVICE", language: "Java 21", version: "v5.1.2", healthStatus: "HEALTHY", availabilityPct: 99.99, cpuPct: 28.4, memoryPct: 42.0, requestRateRps: 1450, errorRatePct: 0.04, latencyP95Ms: 42, dbPoolUsedPct: 32.0, ownerEmail: "auth@vykronis.demo", lastDeployedAt: hrsAgo(48) },
  { id: "svc-5", applicationId: "app-2", applicationName: "Identity & Access", name: "token-issuer", slug: "token-issuer", serviceType: "MICROSERVICE", language: "Rust", version: "v1.9.4", healthStatus: "HEALTHY", availabilityPct: 99.99, cpuPct: 19.5, memoryPct: 28.1, requestRateRps: 1920, errorRatePct: 0.02, latencyP95Ms: 18, dbPoolUsedPct: 0, ownerEmail: "auth@vykronis.demo", lastDeployedAt: hrsAgo(72) },
  { id: "svc-6", applicationId: "app-2", applicationName: "Identity & Access", name: "rbac-engine", slug: "rbac-engine", serviceType: "MICROSERVICE", language: "Go 1.23", version: "v2.4.0", healthStatus: "HEALTHY", availabilityPct: 99.97, cpuPct: 22.8, memoryPct: 38.4, requestRateRps: 1680, errorRatePct: 0.05, latencyP95Ms: 24, dbPoolUsedPct: 29.0, ownerEmail: "auth@vykronis.demo", lastDeployedAt: hrsAgo(96) },
  { id: "svc-7", applicationId: "app-3", applicationName: "Ledger Core", name: "ledger-writer", slug: "ledger-writer", serviceType: "WORKER", language: "Java 21", version: "v3.1.0", healthStatus: "DEGRADED", availabilityPct: 99.21, cpuPct: 76.1, memoryPct: 82.4, requestRateRps: 440, errorRatePct: 1.18, latencyP95Ms: 495, dbPoolUsedPct: 84.0, ownerEmail: "ledger@vykronis.demo", lastDeployedAt: hrsAgo(3) },
  { id: "svc-8", applicationId: "app-3", applicationName: "Ledger Core", name: "ledger-reader", slug: "ledger-reader", serviceType: "MICROSERVICE", language: "Java 21", version: "v3.0.8", healthStatus: "HEALTHY", availabilityPct: 99.95, cpuPct: 37.9, memoryPct: 49.0, requestRateRps: 980, errorRatePct: 0.09, latencyP95Ms: 68, dbPoolUsedPct: 44.0, ownerEmail: "ledger@vykronis.demo", lastDeployedAt: hrsAgo(29) },
  { id: "svc-9", applicationId: "app-3", applicationName: "Ledger Core", name: "postgres-proxy", slug: "postgres-proxy", serviceType: "DATABASE_PROXY", language: "C / PgBouncer", version: "v1.23.1", healthStatus: "CRITICAL", availabilityPct: 98.12, cpuPct: 84.2, memoryPct: 78.9, requestRateRps: 3120, errorRatePct: 3.45, latencyP95Ms: 1120, dbPoolUsedPct: 98.2, ownerEmail: "dba@vykronis.demo", lastDeployedAt: hrsAgo(120) },
  { id: "svc-10", applicationId: "app-4", applicationName: "Notification Hub", name: "email-dispatcher", slug: "email-dispatcher", serviceType: "WORKER", language: "Node.js 22", version: "v1.12.0", healthStatus: "HEALTHY", availabilityPct: 99.94, cpuPct: 24.3, memoryPct: 44.2, requestRateRps: 180, errorRatePct: 0.14, latencyP95Ms: 195, dbPoolUsedPct: 18.0, ownerEmail: "comms@vykronis.demo", lastDeployedAt: hrsAgo(55) },
  { id: "svc-11", applicationId: "app-4", applicationName: "Notification Hub", name: "slack-bridge", slug: "slack-bridge", serviceType: "MICROSERVICE", language: "Python 3.12", version: "v2.0.5", healthStatus: "HEALTHY", availabilityPct: 99.96, cpuPct: 15.2, memoryPct: 33.7, requestRateRps: 95, errorRatePct: 0.07, latencyP95Ms: 140, dbPoolUsedPct: 0, ownerEmail: "comms@vykronis.demo", lastDeployedAt: hrsAgo(82) },
  { id: "svc-12", applicationId: "app-4", applicationName: "Notification Hub", name: "webhook-relay", slug: "webhook-relay", serviceType: "WORKER", language: "Go 1.23", version: "v1.6.3", healthStatus: "HEALTHY", availabilityPct: 99.93, cpuPct: 31.8, memoryPct: 39.5, requestRateRps: 520, errorRatePct: 0.19, latencyP95Ms: 128, dbPoolUsedPct: 21.0, ownerEmail: "comms@vykronis.demo", lastDeployedAt: hrsAgo(41) },
  { id: "svc-13", applicationId: "app-5", applicationName: "Analytics Pipeline", name: "telemetry-ingest", slug: "telemetry-ingest", serviceType: "STREAM_PROCESSOR", language: "Go 1.23", version: "v2.9.0", healthStatus: "HEALTHY", availabilityPct: 99.97, cpuPct: 58.6, memoryPct: 62.1, requestRateRps: 8420, errorRatePct: 0.03, latencyP95Ms: 36, dbPoolUsedPct: 0, ownerEmail: "data@vykronis.demo", lastDeployedAt: hrsAgo(19) },
  { id: "svc-14", applicationId: "app-5", applicationName: "Analytics Pipeline", name: "anomaly-scorer", slug: "anomaly-scorer", serviceType: "AI_SERVICE", language: "Python 3.12", version: "v1.4.2", healthStatus: "HEALTHY", availabilityPct: 99.92, cpuPct: 61.4, memoryPct: 68.3, requestRateRps: 740, errorRatePct: 0.11, latencyP95Ms: 215, dbPoolUsedPct: 26.0, ownerEmail: "ai@vykronis.demo", lastDeployedAt: hrsAgo(11) },
  { id: "svc-15", applicationId: "app-5", applicationName: "Analytics Pipeline", name: "report-builder", slug: "report-builder", serviceType: "MICROSERVICE", language: "Python 3.12", version: "v1.8.0", healthStatus: "HEALTHY", availabilityPct: 99.91, cpuPct: 29.0, memoryPct: 51.2, requestRateRps: 42, errorRatePct: 0.08, latencyP95Ms: 380, dbPoolUsedPct: 35.0, ownerEmail: "data@vykronis.demo", lastDeployedAt: hrsAgo(64) },
];

export const DEMO_DEPENDENCIES: ServiceDependency[] = [
  { id: "dep-1", sourceServiceId: "svc-1", targetServiceId: "svc-2", protocol: "HTTP/2", avgLatencyMs: 1420, errorRatePct: 4.85, isCriticalPath: true },
  { id: "dep-2", sourceServiceId: "svc-1", targetServiceId: "svc-4", protocol: "gRPC", avgLatencyMs: 34, errorRatePct: 0.04, isCriticalPath: true },
  { id: "dep-3", sourceServiceId: "svc-2", targetServiceId: "svc-3", protocol: "gRPC", avgLatencyMs: 580, errorRatePct: 1.42, isCriticalPath: true },
  { id: "dep-4", sourceServiceId: "svc-2", targetServiceId: "svc-9", protocol: "TCP/SQL", avgLatencyMs: 1120, errorRatePct: 3.45, isCriticalPath: true },
  { id: "dep-5", sourceServiceId: "svc-3", targetServiceId: "svc-7", protocol: "Kafka", avgLatencyMs: 210, errorRatePct: 0.6, isCriticalPath: true },
  { id: "dep-6", sourceServiceId: "svc-4", targetServiceId: "svc-5", protocol: "gRPC", avgLatencyMs: 18, errorRatePct: 0.02, isCriticalPath: true },
  { id: "dep-7", sourceServiceId: "svc-4", targetServiceId: "svc-6", protocol: "gRPC", avgLatencyMs: 22, errorRatePct: 0.05, isCriticalPath: true },
  { id: "dep-8", sourceServiceId: "svc-7", targetServiceId: "svc-9", protocol: "TCP/SQL", avgLatencyMs: 840, errorRatePct: 2.1, isCriticalPath: true },
  { id: "dep-9", sourceServiceId: "svc-13", targetServiceId: "svc-14", protocol: "Kafka", avgLatencyMs: 44, errorRatePct: 0.08, isCriticalPath: false },
];

const SCENARIO_TEMPLATES: Array<[string, "P1" | "P2" | "P3" | "P4", string, string, string]> = [
  ["API_LATENCY_SPIKE", "P1", "Checkout API p95 latency spiked to 1,840ms", "checkout-service", "Payments Platform"],
  ["DB_CONNECTION_EXHAUSTION", "P1", "Primary Postgres pool saturated at 97.5% utilization", "postgres-proxy", "Ledger Core"],
  ["MEMORY_LEAK", "P2", "Sustained JVM heap growth on ledger-writer workers", "ledger-writer", "Ledger Core"],
  ["FAILED_DEPLOYMENT", "P1", "Canary rollout v2.14.3 failed readiness probes", "checkout-service", "Payments Platform"],
  ["HTTP_500_SPIKE", "P2", "Elevated HTTP 502/500 error burst on payment-processor", "payment-processor", "Payments Platform"],
  ["K8S_POD_RESTART_LOOP", "P2", "CrashLoopBackOff detected on ledger-writer-7f9b pod", "ledger-writer", "Ledger Core"],
  ["DISK_SPACE_EXHAUSTION", "P3", "EBS volume /var/lib/postgresql reached 91% usage", "postgres-proxy", "Ledger Core"],
  ["EXTERNAL_API_TIMEOUT", "P2", "External card network settlement timeout (>8s)", "payment-processor", "Payments Platform"],
  ["NETWORK_PACKET_LOSS", "P3", "Inter-AZ packet loss between us-east-1a and 1b", "api-gateway", "Payments Platform"],
  ["TRAFFIC_SPIKE", "P2", "Unexpected 2.4x surge exceeded HPA target threshold", "api-gateway", "Payments Platform"],
];

export const DEMO_INCIDENTS: IncidentItem[] = Array.from({ length: 32 }, (_, idx) => {
  const [scenarioType, sev, title, svc, app] = SCENARIO_TEMPLATES[idx % SCENARIO_TEMPLATES.length];
  const openStatuses: IncidentItem["status"][] = ["INVESTIGATING", "MITIGATING", "OPEN", "OPEN", "ACKNOWLEDGED", "INVESTIGATING"];
  const status: IncidentItem["status"] = idx < 6 ? openStatuses[idx] : idx % 4 === 0 ? "ESCALATED" : idx % 3 === 0 ? "OPEN" : "RESOLVED";
  const resolved = status === "RESOLVED";
  return {
    id: `inc-${String(idx + 1).padStart(4, "0")}`,
    incidentKey: `INC-${String(idx + 1).padStart(4, "0")}`,
    title: idx < 10 ? title : `${title} (Event #${idx + 1})`,
    description: `Detected by VYKRONIS anomaly scoring pipeline on ${svc}. Synthetic demonstration record flagged is_synthetic=true.`,
    severity: sev,
    status,
    scenarioType,
    serviceName: svc,
    applicationName: app,
    environment: idx % 5 === 0 ? "Staging" : "Production",
    assigneeName: idx % 2 === 0 ? "Marcus Chen" : "Priya Nair",
    detectedAt: idx < 6 ? minsAgo(18 + idx * 14) : hrsAgo(idx * 4 + 2),
    resolvedAt: resolved ? hrsAgo(Math.max(1, idx * 4)) : null,
    mttdSeconds: 28 + ((idx * 11) % 95),
    mttrSeconds: resolved ? 540 + ((idx * 130) % 1800) : null,
    rootCauseSummary: resolved ? `Verified recovery following allowlisted mitigation for ${scenarioType.replaceAll("_", " ").toLowerCase()}.` : undefined,
    resolutionSummary: resolved ? "Health checks and SLA metrics restored below threshold." : undefined,
    isSynthetic: true,
    tags: ["demo", scenarioType.toLowerCase(), idx < 4 ? "active-rca" : "telemetry"],
  };
});

export const DEMO_INVESTIGATIONS: InvestigationItem[] = [
  {
    id: "inv-0001",
    investigationKey: "INV-0001",
    incidentId: "inc-0001",
    incidentKey: "INC-0001",
    incidentTitle: "Checkout API p95 latency spiked to 1,840ms",
    workflowState: "WAITING_APPROVAL",
    status: "WAITING_APPROVAL",
    aiMode: "demo_deterministic",
    modelName: "deterministic-demo-adapter (no live Claude key)",
    summary: "All 8 specialized LangGraph agents completed evidence collection. Primary ranked hypothesis points to Hikari connection pool saturation on checkout-service following v2.14.3 rollout.",
    startedAt: minsAgo(26),
    durationMs: 4820,
    agents: [
      { id: "ag-1", agentName: "triage_agent", status: "COMPLETED", latencyMs: 310, tokensUsed: 420, summary: "Classified P1 critical path impact on checkout-service and correlated duplicate alert INC-0002.", findings: ["Critical path service: checkout-service", "Linked duplicate alert: postgres-proxy pool saturation"], promptInjectionFlagged: false, startedAt: minsAgo(26) },
      { id: "ag-2", agentName: "log_agent", status: "COMPLETED", latencyMs: 680, tokensUsed: 1120, summary: "Grouped 184 HikariPool-1 connection acquisition timeout errors in 6-minute window.", findings: ["184 occurrences of Connection is not available, request timed out after 30000ms", "1 suspicious log string neutralized by prompt_guard"], promptInjectionFlagged: true, startedAt: minsAgo(25) },
      { id: "ag-3", agentName: "metrics_agent", status: "COMPLETED", latencyMs: 540, tokensUsed: 840, summary: "Detected Z-score 7.42 anomaly on latency_p95_ms and 97.5% saturation on db_pool_used_pct.", findings: ["p95 latency rose from 118ms baseline to 1,840ms", "db_pool_used_pct jumped from 41.2% to 97.5%"], promptInjectionFlagged: false, startedAt: minsAgo(25) },
      { id: "ag-4", agentName: "trace_agent", status: "COMPLETED", latencyMs: 790, tokensUsed: 960, summary: "Identified postgres-proxy TCP/SQL span accounting for 61% of total request duration.", findings: ["Span db.query.reserve_inventory averaged 1,120ms vs 28ms baseline"], promptInjectionFlagged: false, startedAt: minsAgo(24) },
      { id: "ag-5", agentName: "deployment_agent", status: "COMPLETED", latencyMs: 420, tokensUsed: 590, summary: "Found deployment checkout-service v2.14.3 occurred 12 minutes before anomaly onset (temporal correlation, not proven causation).", findings: ["PR #482 changed pool maxLifetime & transaction timeout"], promptInjectionFlagged: false, startedAt: minsAgo(24) },
      { id: "ag-6", agentName: "root_cause_agent", status: "COMPLETED", latencyMs: 920, tokensUsed: 1480, summary: "Synthesized 2 competing root-cause hypotheses backed by collected telemetry evidence.", findings: ["Rank #1: Database connection pool saturation post v2.14.3 (0.87 ranking score)", "Rank #2: Downstream lock contention on ledger-writer (0.31 ranking score)"], promptInjectionFlagged: false, startedAt: minsAgo(23) },
      { id: "ag-7", agentName: "remediation_planner", status: "COMPLETED", latencyMs: 610, tokensUsed: 880, summary: "Proposed allowlisted ROLLBACK_DEPLOYMENT to v2.14.2 with dry-run precondition check and human approval gate.", findings: ["Matched approved runbook RB-PAY-004"], promptInjectionFlagged: false, startedAt: minsAgo(23) },
      { id: "ag-8", agentName: "verification_agent", status: "PENDING", latencyMs: 0, tokensUsed: 0, summary: "Armed and waiting for human-approved remediation execution before evaluating recovery SLAs.", findings: ["Criteria: error_rate < 1%, latency_p95 < 300ms for 5m"], promptInjectionFlagged: false, startedAt: minsAgo(22) },
    ],
    evidence: [
      { id: "ev-1", evidenceType: "METRIC", classification: "OBSERVED_FACT", sourceRef: "prometheus/checkout-service", title: "p95 latency anomaly (Z=7.42)", content: "Observed 1,840ms vs 118ms rolling 7-day baseline.", observedAt: minsAgo(28) },
      { id: "ev-2", evidenceType: "LOG", classification: "OBSERVED_FACT", sourceRef: "loki/checkout-service", title: "HikariPool timeout burst", content: "184 error-level events: Connection is not available after 30000ms.", observedAt: minsAgo(27) },
      { id: "ev-3", evidenceType: "TRACE", classification: "OBSERVED_FACT", sourceRef: "tempo/tr-9a81f2", title: "Bottleneck span on postgres-proxy", content: "db.query.reserve_inventory waited 1,120ms waiting for pool connection.", observedAt: minsAgo(26) },
      { id: "ev-4", evidenceType: "DEPLOYMENT", classification: "OBSERVED_FACT", sourceRef: "github/payments-platform#482", title: "Temporal correlation with v2.14.3", content: "Deployed 12m before spike. Temporal correlation alone does not prove causation.", observedAt: minsAgo(38) },
      { id: "ev-5", evidenceType: "RUNBOOK", classification: "AI_HYPOTHESIS", sourceRef: "qdrant/RB-PAY-004", title: "Connection pool saturation hypothesis", content: "Pattern closely matches prior DB pool exhaustion caused by unclosed read transaction.", observedAt: minsAgo(23) },
      { id: "ev-6", evidenceType: "CONFIG", classification: "UNVERIFIED_RECOMMENDATION", sourceRef: "remediation_planner", title: "Proposed rollback to v2.14.2", content: "Requires human SRE approval before Java control plane authorizes execution.", observedAt: minsAgo(22) },
    ],
    hypotheses: [
      {
        id: "hyp-1",
        rankOrder: 1,
        title: "Database connection pool saturation triggered after v2.14.3",
        description: "Hikari pool utilization hit 97.5% alongside 184 timeout logs and prolonged SQL reservation spans shortly after PR #482 altered transaction scoping.",
        confidenceScore: 0.87,
        isVerified: false,
        supportingEvidence: [
          "db_pool_used_pct climbed from 41.2% to 97.5%",
          "184 HikariPool-1 acquisition timeout logs",
          "Tempo trace tr-9a81f2 shows 1,120ms wait on postgres-proxy",
        ],
        contradictingEvidence: ["No surge in total inbound RPS (+4% vs baseline)"],
        missingEvidence: ["PgBouncer active vs idle transaction snapshot prior to deploy"],
        recommendations: ["Approve rollback of checkout-service to v2.14.2", "Verify db_pool_used_pct drops below 50%"],
      },
      {
        id: "hyp-2",
        rankOrder: 2,
        title: "Lock contention on ledger-writer table partitions",
        description: "Slow writes on ledger-writer could hold shared database locks and cascade back to checkout-service.",
        confidenceScore: 0.31,
        isVerified: false,
        supportingEvidence: ["ledger-writer latency elevated to 495ms"],
        contradictingEvidence: ["pg_locks wait count remained within normal band"],
        missingEvidence: ["Slow query digest from primary PostgreSQL instance"],
        recommendations: ["Run approved diagnostics action to inspect active lock tree"],
      },
    ],
  },
];

export const DEMO_REMEDIATIONS: RemediationPlanItem[] = [
  {
    id: "rem-1",
    incidentId: "inc-0001",
    incidentKey: "INC-0001",
    targetServiceName: "checkout-service",
    environment: "Production",
    title: "Roll back checkout-service from v2.14.3 to v2.14.2",
    description: "Safe allowlisted rollback to the last verified healthy release tag after connection pool exhaustion.",
    actionType: "ROLLBACK_DEPLOYMENT",
    parameters: { targetVersion: "v2.14.2", strategy: "rolling" },
    expectedImpact: "Brief rolling pod replacement (~45s). Zero expected downtime with PDB enforced.",
    riskLevel: "CRITICAL",
    preconditions: ["Previous image tag v2.14.2 verified in registry", "Emergency kill switch inactive", "Minimum 2 healthy replicas ready"],
    verificationCriteria: ["error_rate_pct < 1.0%", "latency_p95_ms < 300ms", "db_pool_used_pct < 60%"],
    rollbackPlan: "Re-apply v2.14.3 canary only after root-cause patch is validated in Staging.",
    status: "PENDING_APPROVAL",
    dryRun: false,
    approvalExpiresAt: new Date(Date.now() + 42 * 60_000).toISOString(),
    createdAt: minsAgo(21),
  },
  {
    id: "rem-2",
    incidentId: "inc-0002",
    incidentKey: "INC-0002",
    targetServiceName: "postgres-proxy",
    environment: "Production",
    title: "Restart postgres-proxy pooler workers",
    description: "Recycles stale idle connections stuck after upstream timeout burst.",
    actionType: "RESTART_SERVICE",
    parameters: { gracefulDrainSeconds: 30 },
    expectedImpact: "Drops stalled client sockets; active transactions drained safely.",
    riskLevel: "HIGH",
    preconditions: ["Primary database healthy", "Replica failover healthy"],
    verificationCriteria: ["db_pool_used_pct < 65%", "connection_wait_ms < 50ms"],
    rollbackPlan: "Automatic Kubernetes restartPolicy=Always maintains quorum.",
    status: "APPROVED",
    dryRun: true,
    approvalExpiresAt: new Date(Date.now() + 55 * 60_000).toISOString(),
    createdAt: minsAgo(18),
  },
  {
    id: "rem-3",
    incidentId: "inc-0003",
    incidentKey: "INC-0003",
    targetServiceName: "ledger-writer",
    environment: "Staging",
    title: "Scale ledger-writer deployment to 6 replicas",
    description: "Temporary horizontal scaling to absorb memory pressure while leak patch is investigated.",
    actionType: "SCALE_DEPLOYMENT",
    parameters: { replicas: 6 },
    expectedImpact: "Adds 3 additional pods across availability zones.",
    riskLevel: "MEDIUM",
    preconditions: ["Cluster node capacity >= 30% free CPU/RAM"],
    verificationCriteria: ["memory_pct < 70%", "lag_seconds < 10"],
    rollbackPlan: "Scale back to 3 replicas after heap issue resolution.",
    status: "COMPLETED",
    dryRun: false,
    approvalExpiresAt: hrsAgo(1),
    executionLogs: "[SAFE-DEMO] Preconditions verified. Scaled ledger-writer from 3 to 6 replicas. Verification PASSED (error_rate=0.14%, latency_p95=138ms).",
    verificationPassed: true,
    createdAt: hrsAgo(2),
  },
  {
    id: "rem-4",
    incidentId: "inc-0005",
    incidentKey: "INC-0005",
    targetServiceName: "payment-processor",
    environment: "Production",
    title: "Run approved read-only diagnostics bundle",
    description: "Collects heap histogram, active pool counts, and circuit-breaker state.",
    actionType: "RUN_DIAGNOSTICS",
    parameters: { bundle: "pool_and_circuit_state" },
    expectedImpact: "Zero service mutation. Read-only snapshot.",
    riskLevel: "LOW",
    preconditions: ["Target pod reachable"],
    verificationCriteria: ["Artifact uploaded to object storage"],
    rollbackPlan: "No rollback required (read-only).",
    status: "COMPLETED",
    dryRun: false,
    approvalExpiresAt: hrsAgo(3),
    executionLogs: "[SAFE-DEMO] Diagnostics snapshot saved to s3://vykronis-artifacts/diag-rem-4.json.",
    verificationPassed: true,
    createdAt: hrsAgo(4),
  },
];

export const DEMO_DEPLOYMENTS: DeploymentItem[] = [
  { id: "dep-r1", serviceName: "checkout-service", applicationName: "Payments Platform", environment: "Production", versionTag: "v2.14.3", previousVersion: "v2.14.2", commitSha: "a91c4f2", commitMessage: "refactor(db): tighten checkout transaction timeout & pool config", prNumber: 482, authorName: "dev.alex", scmProvider: "GITHUB", status: "FAILED", rollbackEligible: true, correlatedIncidentKey: "INC-0001", deployedAt: minsAgo(38), isSynthetic: true },
  { id: "dep-r2", serviceName: "ledger-writer", applicationName: "Ledger Core", environment: "Production", versionTag: "v3.1.0", previousVersion: "v3.0.9", commitSha: "f4b82e1", commitMessage: "feat(batch): increase partition write buffer size", prNumber: 319, authorName: "dev.maya", scmProvider: "GITHUB", status: "SUCCEEDED", rollbackEligible: true, correlatedIncidentKey: "INC-0003", deployedAt: hrsAgo(3), isSynthetic: true },
  { id: "dep-r3", serviceName: "payment-processor", applicationName: "Payments Platform", environment: "Production", versionTag: "v4.2.0", previousVersion: "v4.1.9", commitSha: "7d3e990", commitMessage: "chore(retry): update settlement gateway backoff schedule", prNumber: 477, authorName: "dev.liam", scmProvider: "GITLAB", status: "SUCCEEDED", rollbackEligible: true, correlatedIncidentKey: "INC-0005", deployedAt: hrsAgo(6), isSynthetic: true },
  { id: "dep-r4", serviceName: "anomaly-scorer", applicationName: "Analytics Pipeline", environment: "Production", versionTag: "v1.4.2", previousVersion: "v1.4.1", commitSha: "2b0e11c", commitMessage: "perf(iforest): vectorize rolling baseline window calc", prNumber: 128, authorName: "ml.nina", scmProvider: "GITHUB", status: "SUCCEEDED", rollbackEligible: true, deployedAt: hrsAgo(11), isSynthetic: true },
  { id: "dep-r5", serviceName: "api-gateway", applicationName: "Payments Platform", environment: "Production", versionTag: "v3.8.1", previousVersion: "v3.8.0", commitSha: "c85a004", commitMessage: "sec(rate-limit): add burst tuning for flash-sale routes", prNumber: 471, authorName: "sre.marcus", scmProvider: "GITHUB", status: "SUCCEEDED", rollbackEligible: true, deployedAt: hrsAgo(14), isSynthetic: true },
];

export const DEMO_INFRA: InfraResourceItem[] = [
  { id: "inf-1", clusterName: "eks-prod-us-east-1", resourceType: "NODE", name: "ip-10-20-14-101.ec2", status: "RUNNING", cpuUtilPct: 68.4, memoryUtilPct: 74.2, diskUtilPct: 58.1, networkInMbps: 412, networkOutMbps: 388, restartCount: 0, isSynthetic: true },
  { id: "inf-2", clusterName: "eks-prod-us-east-1", resourceType: "NODE", name: "ip-10-20-14-102.ec2", status: "WARNING", cpuUtilPct: 86.2, memoryUtilPct: 89.5, diskUtilPct: 91.0, networkInMbps: 620, networkOutMbps: 590, restartCount: 0, isSynthetic: true },
  { id: "inf-3", clusterName: "eks-prod-us-east-1", resourceType: "POD", name: "checkout-service-6c8f9-x2", status: "WARNING", cpuUtilPct: 91.4, memoryUtilPct: 93.1, diskUtilPct: 24.0, networkInMbps: 145, networkOutMbps: 132, restartCount: 2, isSynthetic: true },
  { id: "inf-4", clusterName: "eks-prod-us-east-1", resourceType: "POD", name: "ledger-writer-7f9b2-k9", status: "CRASHLOOP", cpuUtilPct: 78.0, memoryUtilPct: 96.4, diskUtilPct: 31.2, networkInMbps: 42, networkOutMbps: 38, restartCount: 7, isSynthetic: true },
  { id: "inf-5", clusterName: "eks-prod-us-east-1", resourceType: "DATABASE", name: "rds-postgres-primary-01", status: "DEGRADED", cpuUtilPct: 82.6, memoryUtilPct: 79.4, diskUtilPct: 72.5, networkInMbps: 890, networkOutMbps: 740, restartCount: 0, isSynthetic: true },
  { id: "inf-6", clusterName: "eks-prod-us-east-1", resourceType: "CACHE", name: "elasticache-redis-cluster", status: "RUNNING", cpuUtilPct: 34.2, memoryUtilPct: 48.9, diskUtilPct: 12.0, networkInMbps: 310, networkOutMbps: 295, restartCount: 0, isSynthetic: true },
];

export const DEMO_ALERTS: AlertItem[] = [
  { id: "alt-1", title: "p95 latency Z-score exceeded 7.0", serviceName: "checkout-service", severity: "P1", status: "FIRING", metricName: "latency_p95_ms", observedValue: 1840, expectedBaseline: 118, detectionMethod: "Z_SCORE", firstSeenAt: minsAgo(28), isSynthetic: true },
  { id: "alt-2", title: "DB pool utilization > 95%", serviceName: "postgres-proxy", severity: "P1", status: "FIRING", metricName: "db_pool_used_pct", observedValue: 97.5, expectedBaseline: 41.2, detectionMethod: "STATIC_THRESHOLD", firstSeenAt: minsAgo(27), isSynthetic: true },
  { id: "alt-3", title: "Heap growth anomaly detected", serviceName: "ledger-writer", severity: "P2", status: "ACKNOWLEDGED", metricName: "memory_pct", observedValue: 82.4, expectedBaseline: 51.0, detectionMethod: "ISOLATION_FOREST", firstSeenAt: minsAgo(55), isSynthetic: true },
  { id: "alt-4", title: "HTTP 5xx rate spiked > 1%", serviceName: "payment-processor", severity: "P2", status: "FIRING", metricName: "error_rate_pct", observedValue: 1.42, expectedBaseline: 0.08, detectionMethod: "ROLLING_AVG", firstSeenAt: minsAgo(40), isSynthetic: true },
  { id: "alt-5", title: "EBS volume > 90% full", serviceName: "postgres-proxy", severity: "P3", status: "FIRING", metricName: "disk_util_pct", observedValue: 91.0, expectedBaseline: 64.0, detectionMethod: "STATIC_THRESHOLD", firstSeenAt: hrsAgo(2), isSynthetic: true },
];

export const DEMO_LOGS: LogRecordItem[] = [
  { id: "log-1", serviceName: "checkout-service", traceId: "tr-9a81f2c4", spanId: "sp-202", level: "ERROR", message: "HikariPool-1 - Connection is not available, request timed out after 30000ms (total=20, active=20, waiting=48)", loggedAt: minsAgo(4), isSynthetic: true },
  { id: "log-2", serviceName: "postgres-proxy", traceId: "tr-9a81f2c4", spanId: "sp-203", level: "ERROR", message: "max client connections reached (pool_mode=transaction, waiting=48, cl_active=198)", loggedAt: minsAgo(4), isSynthetic: true },
  { id: "log-3", serviceName: "checkout-service", traceId: "tr-9a81f2c4", spanId: "sp-201", level: "WARN", message: "Order reservation retry 2/3 triggered due to upstream latency", loggedAt: minsAgo(5), isSynthetic: true },
  { id: "log-4", serviceName: "ledger-writer", traceId: "tr-4b11d8a9", spanId: "sp-301", level: "ERROR", message: "java.lang.OutOfMemoryError: Java heap space in PartitionFlushWorker", loggedAt: minsAgo(9), isSynthetic: true },
  { id: "log-5", serviceName: "payment-processor", traceId: "tr-7c55a0e2", spanId: "sp-401", level: "WARN", message: "External settlement gateway returned 504 after 8000ms; circuit breaker half-open", loggedAt: minsAgo(12), isSynthetic: true },
  { id: "log-6", serviceName: "api-gateway", traceId: "tr-9a81f2c4", spanId: "sp-101", level: "INFO", message: "POST /api/v2/checkout routed to checkout-service v2.14.3", loggedAt: minsAgo(13), isSynthetic: true },
];

export const DEMO_TRACES: TraceSpanItem[] = [
  { id: "spn-1", traceId: "tr-9a81f2c4", spanId: "sp-101", serviceName: "api-gateway", operationName: "POST /api/v2/checkout", startOffsetMs: 0, durationMs: 1840, statusCode: "ERROR", isSynthetic: true },
  { id: "spn-2", traceId: "tr-9a81f2c4", spanId: "sp-102", parentSpanId: "sp-101", serviceName: "auth-service", operationName: "gRPC ValidateToken", startOffsetMs: 8, durationMs: 34, statusCode: "OK", isSynthetic: true },
  { id: "spn-3", traceId: "tr-9a81f2c4", spanId: "sp-201", parentSpanId: "sp-101", serviceName: "checkout-service", operationName: "CheckoutOrchestrator.placeOrder", startOffsetMs: 48, durationMs: 1765, statusCode: "ERROR", isSynthetic: true },
  { id: "spn-4", traceId: "tr-9a81f2c4", spanId: "sp-202", parentSpanId: "sp-201", serviceName: "postgres-proxy", operationName: "SQL reserve_inventory", startOffsetMs: 64, durationMs: 1120, statusCode: "ERROR", isSynthetic: true },
  { id: "spn-5", traceId: "tr-9a81f2c4", spanId: "sp-203", parentSpanId: "sp-201", serviceName: "payment-processor", operationName: "gRPC AuthorizeCharge", startOffsetMs: 1190, durationMs: 580, statusCode: "OK", isSynthetic: true },
  { id: "spn-6", traceId: "tr-9a81f2c4", spanId: "sp-204", parentSpanId: "sp-203", serviceName: "ledger-writer", operationName: "Kafka publish ledger.entries", startOffsetMs: 1620, durationMs: 145, statusCode: "OK", isSynthetic: true },
];

export const DEMO_INTEGRATIONS: IntegrationItem[] = [
  { id: "int-1", name: "GitHub Enterprise", provider: "GITHUB", category: "SCM", status: "CONNECTED", lastTestedAt: minsAgo(15), lastTestMsg: "Webhook & commit metadata verified (AES-256-GCM encrypted)." },
  { id: "int-2", name: "Prometheus TSDB", provider: "PROMETHEUS", category: "OBSERVABILITY", status: "CONNECTED", lastTestedAt: minsAgo(5), lastTestMsg: "Remote write & PromQL query endpoint healthy." },
  { id: "int-3", name: "Grafana Loki", provider: "LOKI", category: "OBSERVABILITY", status: "CONNECTED", lastTestedAt: minsAgo(8), lastTestMsg: "Log ingestion stream active." },
  { id: "int-4", name: "Grafana Tempo", provider: "TEMPO", category: "OBSERVABILITY", status: "CONNECTED", lastTestedAt: minsAgo(9), lastTestMsg: "OTLP gRPC trace receiver ready." },
  { id: "int-5", name: "Slack Incident Alerts", provider: "SLACK", category: "NOTIFICATIONS", status: "CONFIGURED", lastTestedAt: hrsAgo(3), lastTestMsg: "Channel #sre-incidents mapped for P1/P2." },
  { id: "int-6", name: "Anthropic Claude API", provider: "ANTHROPIC", category: "AI", status: "NOT_CONFIGURED", lastTestedAt: hrsAgo(1), lastTestMsg: "DEMO mode active — DeterministicDemoLLMClient in use." },
];

export const DEMO_AUDIT_LOGS: AuditLogItem[] = [
  { id: "aud-1", actorEmail: "admin@vykronis.demo", actorType: "USER", action: "REMEDIATION_APPROVED", resourceType: "REMEDIATION_PLAN", resourceId: "rem-2", outcome: "SUCCESS", correlationId: "corr-901a", details: "Approved dry-run restart for postgres-proxy", occurredAt: minsAgo(17) },
  { id: "aud-2", actorEmail: "ai-engine@vykronis.internal", actorType: "AI_AGENT", action: "PROMPT_INJECTION_BLOCKED", resourceType: "LOG_RECORD", resourceId: "log-inj-44", outcome: "DENIED", correlationId: "corr-884b", details: "Neutralized instruction-override attempt inside untrusted log payload", occurredAt: minsAgo(25) },
  { id: "aud-3", actorEmail: "sre@vykronis.demo", actorType: "USER", action: "INVESTIGATION_STARTED", resourceType: "INVESTIGATION", resourceId: "INV-0001", outcome: "SUCCESS", correlationId: "corr-881c", details: "Dispatched LangGraph workflow for INC-0001", occurredAt: minsAgo(26) },
  { id: "aud-4", actorEmail: "viewer@vykronis.demo", actorType: "USER", action: "REMEDIATION_EXECUTE_ATTEMPT", resourceType: "REMEDIATION_PLAN", resourceId: "rem-1", outcome: "DENIED", correlationId: "corr-852d", details: "RBAC denied: VIEWER lacks EXECUTE_REMEDIATION permission", occurredAt: minsAgo(41) },
  { id: "aud-5", actorEmail: "devops@vykronis.demo", actorType: "USER", action: "REMEDIATION_EXECUTED", resourceType: "REMEDIATION_PLAN", resourceId: "rem-3", outcome: "SUCCESS", correlationId: "corr-744e", details: "Scaled ledger-writer to 6 replicas; verification PASSED", occurredAt: hrsAgo(2) },
];

export const DEMO_TREND_SERIES = Array.from({ length: 12 }, (_, i) => ({
  time: `${String(i * 2).padStart(2, "0")}:00`,
  incidents: [2, 1, 3, 2, 1, 4, 3, 5, 6, 4, 3, 2][i],
  errorRate: [0.12, 0.14, 0.18, 0.11, 0.15, 0.48, 0.72, 1.45, 2.84, 1.92, 0.85, 0.42][i],
  latencyP95: [92, 88, 96, 102, 110, 185, 310, 640, 1840, 1120, 480, 210][i],
  availability: [99.98, 99.99, 99.97, 99.98, 99.96, 99.82, 99.64, 99.18, 97.42, 98.45, 99.38, 99.72][i],
}));
