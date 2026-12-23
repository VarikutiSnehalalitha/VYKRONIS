export type Severity = "P1" | "P2" | "P3" | "P4";
export type IncidentStatus =
  | "OPEN"
  | "ACKNOWLEDGED"
  | "INVESTIGATING"
  | "MITIGATING"
  | "ESCALATED"
  | "RESOLVED"
  | "CLOSED";
export type HealthStatus = "HEALTHY" | "DEGRADED" | "CRITICAL" | "MAINTENANCE" | "UNKNOWN";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ActionType =
  | "RESTART_SERVICE"
  | "SCALE_DEPLOYMENT"
  | "ROLLBACK_DEPLOYMENT"
  | "CLEAR_CACHE"
  | "DISABLE_FEATURE_FLAG"
  | "RUN_DIAGNOSTICS"
  | "REVERT_CONFIG";

export type EvidenceClassification =
  | "OBSERVED_FACT"
  | "AI_HYPOTHESIS"
  | "VERIFIED_CONCLUSION"
  | "UNVERIFIED_RECOMMENDATION";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  planTier: string;
  demoModeEnabled: boolean;
  killSwitchActive: boolean;
  killSwitchReason?: string | null;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  roles: string[];
  permissions: string[];
}

export interface ApplicationItem {
  id: string;
  name: string;
  slug: string;
  ownerTeam: string;
  criticality: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: HealthStatus;
  serviceCount: number;
}

export interface ServiceItem {
  id: string;
  applicationId: string;
  applicationName: string;
  name: string;
  slug: string;
  serviceType: string;
  language: string;
  version: string;
  healthStatus: HealthStatus;
  availabilityPct: number;
  cpuPct: number;
  memoryPct: number;
  requestRateRps: number;
  errorRatePct: number;
  latencyP95Ms: number;
  dbPoolUsedPct: number;
  ownerEmail: string;
  lastDeployedAt: string;
}

export interface ServiceDependency {
  id: string;
  sourceServiceId: string;
  targetServiceId: string;
  protocol: string;
  avgLatencyMs: number;
  errorRatePct: number;
  isCriticalPath: boolean;
}

export interface IncidentItem {
  id: string;
  incidentKey: string;
  title: string;
  description: string;
  severity: Severity;
  status: IncidentStatus;
  scenarioType: string;
  serviceName: string;
  applicationName: string;
  environment: string;
  assigneeName: string;
  detectedAt: string;
  resolvedAt?: string | null;
  mttdSeconds: number;
  mttrSeconds?: number | null;
  rootCauseSummary?: string;
  resolutionSummary?: string;
  isSynthetic: boolean;
  tags: string[];
}

export interface AgentRunItem {
  id: string;
  agentName: string;
  status: "COMPLETED" | "RUNNING" | "PENDING" | "INCONCLUSIVE" | "FAILED";
  latencyMs: number;
  tokensUsed: number;
  summary: string;
  findings: string[];
  promptInjectionFlagged: boolean;
  startedAt: string;
}

export interface EvidenceItem {
  id: string;
  evidenceType: "LOG" | "METRIC" | "TRACE" | "DEPLOYMENT" | "CONFIG" | "RUNBOOK" | "INFRA";
  classification: EvidenceClassification;
  sourceRef: string;
  title: string;
  content: string;
  observedAt: string;
}

export interface HypothesisItem {
  id: string;
  rankOrder: number;
  title: string;
  description: string;
  confidenceScore: number;
  isVerified: boolean;
  supportingEvidence: string[];
  contradictingEvidence: string[];
  missingEvidence: string[];
  recommendations: string[];
}

export interface InvestigationItem {
  id: string;
  investigationKey: string;
  incidentId: string;
  incidentKey: string;
  incidentTitle: string;
  workflowState: string;
  status: "QUEUED" | "RUNNING" | "WAITING_APPROVAL" | "COMPLETED" | "INCONCLUSIVE" | "FAILED" | "CANCELLED";
  aiMode: "claude" | "demo_deterministic";
  modelName: string;
  summary: string;
  startedAt: string;
  durationMs: number;
  agents: AgentRunItem[];
  evidence: EvidenceItem[];
  hypotheses: HypothesisItem[];
}

export interface RemediationPlanItem {
  id: string;
  incidentId: string;
  incidentKey: string;
  targetServiceName: string;
  environment: string;
  title: string;
  description: string;
  actionType: ActionType;
  parameters: Record<string, string | number | boolean>;
  expectedImpact: string;
  riskLevel: RiskLevel;
  preconditions: string[];
  verificationCriteria: string[];
  rollbackPlan: string;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "EXECUTING" | "COMPLETED" | "FAILED";
  dryRun: boolean;
  approvalExpiresAt: string;
  executionLogs?: string;
  verificationPassed?: boolean;
  createdAt: string;
}

export interface DeploymentItem {
  id: string;
  serviceName: string;
  applicationName: string;
  environment: string;
  versionTag: string;
  previousVersion: string;
  commitSha: string;
  commitMessage: string;
  prNumber: number;
  authorName: string;
  scmProvider: "GITHUB" | "GITLAB";
  status: "SUCCEEDED" | "FAILED" | "ROLLED_BACK" | "IN_PROGRESS";
  rollbackEligible: boolean;
  correlatedIncidentKey?: string;
  deployedAt: string;
  isSynthetic: boolean;
}

export interface InfraResourceItem {
  id: string;
  clusterName: string;
  resourceType: "NODE" | "POD" | "CONTAINER" | "DATABASE" | "CACHE" | "QUEUE";
  name: string;
  status: "RUNNING" | "WARNING" | "CRASHLOOP" | "DEGRADED";
  cpuUtilPct: number;
  memoryUtilPct: number;
  diskUtilPct: number;
  networkInMbps: number;
  networkOutMbps: number;
  restartCount: number;
  isSynthetic: boolean;
}

export interface LogRecordItem {
  id: string;
  serviceName: string;
  traceId: string;
  spanId: string;
  level: "ERROR" | "WARN" | "INFO" | "DEBUG";
  message: string;
  loggedAt: string;
  isSynthetic: boolean;
}

export interface TraceSpanItem {
  id: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  serviceName: string;
  operationName: string;
  startOffsetMs: number;
  durationMs: number;
  statusCode: "OK" | "ERROR";
  isSynthetic: boolean;
}

export interface IntegrationItem {
  id: string;
  name: string;
  provider: string;
  category: "SCM" | "OBSERVABILITY" | "INFRA" | "NOTIFICATIONS" | "AI";
  status: "CONNECTED" | "CONFIGURED" | "DEGRADED" | "NOT_CONFIGURED";
  lastTestedAt: string;
  lastTestMsg: string;
}

export interface AuditLogItem {
  id: string;
  actorEmail: string;
  actorType: "USER" | "AI_AGENT" | "SYSTEM";
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: "SUCCESS" | "DENIED" | "FAILED";
  correlationId: string;
  details: string;
  occurredAt: string;
}

export interface AlertItem {
  id: string;
  title: string;
  serviceName: string;
  severity: Severity;
  status: "FIRING" | "ACKNOWLEDGED" | "RESOLVED";
  metricName: string;
  observedValue: number;
  expectedBaseline: number;
  detectionMethod: string;
  firstSeenAt: string;
  isSynthetic: boolean;
}
