-- V6__remediation_and_safety.sql
-- Remediation plans, allowlisted actions, policies, approvals, executions & verifications

CREATE TABLE remediation_policies (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id          UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    action_type              VARCHAR(48) NOT NULL,
    environment_tier         VARCHAR(32) NOT NULL DEFAULT 'PRODUCTION',
    risk_level               VARCHAR(24) NOT NULL DEFAULT 'MEDIUM',
    requires_approval        BOOLEAN     NOT NULL DEFAULT TRUE,
    min_approvers            INTEGER     NOT NULL DEFAULT 1,
    approval_ttl_minutes     INTEGER     NOT NULL DEFAULT 60,
    max_retries              INTEGER     NOT NULL DEFAULT 1,
    execution_timeout_secs   INTEGER     NOT NULL DEFAULT 120,
    allowed_in_demo_only     BOOLEAN     NOT NULL DEFAULT FALSE,
    enabled                  BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, action_type, environment_tier),
    CONSTRAINT chk_rem_action_type CHECK (action_type IN (
        'RESTART_SERVICE', 'SCALE_DEPLOYMENT', 'ROLLBACK_DEPLOYMENT',
        'CLEAR_CACHE', 'DISABLE_FEATURE_FLAG', 'RUN_DIAGNOSTICS', 'REVERT_CONFIG'
    )),
    CONSTRAINT chk_rem_risk CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
);

CREATE TABLE remediation_plans (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    incident_id         UUID         NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    investigation_id    UUID REFERENCES investigations(id) ON DELETE SET NULL,
    target_service_id   UUID REFERENCES services(id) ON DELETE SET NULL,
    environment_id      UUID REFERENCES environments(id) ON DELETE SET NULL,
    title               VARCHAR(255) NOT NULL,
    description         TEXT,
    action_type         VARCHAR(48)  NOT NULL,
    parameters          JSONB        NOT NULL DEFAULT '{}'::jsonb,
    expected_impact     TEXT,
    risk_level          VARCHAR(24)  NOT NULL DEFAULT 'MEDIUM',
    preconditions       JSONB        NOT NULL DEFAULT '[]'::jsonb,
    verification_rules  JSONB        NOT NULL DEFAULT '[]'::jsonb,
    rollback_plan       TEXT,
    status              VARCHAR(32)  NOT NULL DEFAULT 'PENDING_APPROVAL',
    dry_run             BOOLEAN      NOT NULL DEFAULT TRUE,
    requested_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    idempotency_key     VARCHAR(128),
    approval_expires_at TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, idempotency_key),
    CONSTRAINT chk_plan_action_type CHECK (action_type IN (
        'RESTART_SERVICE', 'SCALE_DEPLOYMENT', 'ROLLBACK_DEPLOYMENT',
        'CLEAR_CACHE', 'DISABLE_FEATURE_FLAG', 'RUN_DIAGNOSTICS', 'REVERT_CONFIG'
    )),
    CONSTRAINT chk_plan_status CHECK (status IN (
        'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXECUTING',
        'VERIFYING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED'
    ))
);

CREATE TABLE remediation_actions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan_id         UUID        NOT NULL REFERENCES remediation_plans(id) ON DELETE CASCADE,
    step_order      INTEGER     NOT NULL DEFAULT 1,
    action_type     VARCHAR(48) NOT NULL,
    target_resource VARCHAR(255) NOT NULL,
    parameters      JSONB       NOT NULL DEFAULT '{}'::jsonb,
    timeout_seconds INTEGER     NOT NULL DEFAULT 120,
    status          VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE remediation_approvals (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan_id         UUID        NOT NULL REFERENCES remediation_plans(id) ON DELETE CASCADE,
    approver_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    decision        VARCHAR(24) NOT NULL,
    comment         TEXT,
    decided_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_approval_decision CHECK (decision IN ('APPROVED', 'REJECTED'))
);

CREATE TABLE remediation_executions (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id    UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan_id            UUID         NOT NULL REFERENCES remediation_plans(id) ON DELETE CASCADE,
    executed_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    execution_lock_key VARCHAR(128) NOT NULL,
    dry_run            BOOLEAN      NOT NULL DEFAULT TRUE,
    status             VARCHAR(32)  NOT NULL DEFAULT 'RUNNING',
    precondition_check JSONB        NOT NULL DEFAULT '{}'::jsonb,
    execution_logs     TEXT,
    retry_count        INTEGER      NOT NULL DEFAULT 0,
    started_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at       TIMESTAMPTZ,
    error_message      TEXT
);

CREATE TABLE remediation_verifications (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    execution_id      UUID        NOT NULL REFERENCES remediation_executions(id) ON DELETE CASCADE,
    plan_id           UUID        NOT NULL REFERENCES remediation_plans(id) ON DELETE CASCADE,
    status            VARCHAR(32) NOT NULL DEFAULT 'PASSED',
    before_metrics    JSONB       NOT NULL DEFAULT '{}'::jsonb,
    after_metrics     JSONB       NOT NULL DEFAULT '{}'::jsonb,
    checks_passed     JSONB       NOT NULL DEFAULT '[]'::jsonb,
    checks_failed     JSONB       NOT NULL DEFAULT '[]'::jsonb,
    summary           TEXT,
    verified_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rem_plans_org_status ON remediation_plans(organization_id, status);
CREATE INDEX idx_rem_plans_incident ON remediation_plans(incident_id);
CREATE INDEX idx_rem_exec_plan ON remediation_executions(plan_id);
