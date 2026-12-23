-- V5__ai_investigations_and_rag.sql
-- LangGraph investigations, agent runs, structured evidence, hypotheses, artifacts & runbooks

CREATE TABLE investigations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    incident_id         UUID        NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    investigation_key   VARCHAR(48) NOT NULL,
    workflow_state      VARCHAR(64) NOT NULL DEFAULT 'ALERT_RECEIVED',
    status              VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    ai_mode             VARCHAR(32) NOT NULL DEFAULT 'demo_deterministic',
    model_name          VARCHAR(80),
    triggered_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    summary             TEXT,
    checkpoint_data     JSONB       NOT NULL DEFAULT '{}'::jsonb,
    started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ,
    duration_ms         INTEGER,
    error_message       TEXT,
    UNIQUE (organization_id, investigation_key),
    CONSTRAINT chk_inv_status CHECK (status IN ('QUEUED', 'RUNNING', 'WAITING_APPROVAL', 'COMPLETED', 'INCONCLUSIVE', 'FAILED', 'CANCELLED'))
);

CREATE TABLE investigation_steps (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id  UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    investigation_id UUID        NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
    step_order       INTEGER     NOT NULL,
    state_name       VARCHAR(64) NOT NULL,
    status           VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    started_at       TIMESTAMPTZ,
    completed_at     TIMESTAMPTZ,
    details          JSONB       NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE agent_runs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id  UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    investigation_id UUID         NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
    agent_name       VARCHAR(64)  NOT NULL,
    status           VARCHAR(32)  NOT NULL DEFAULT 'RUNNING',
    input_summary    TEXT,
    output_json      JSONB        NOT NULL DEFAULT '{}'::jsonb,
    tokens_used      INTEGER      DEFAULT 0,
    latency_ms       INTEGER      DEFAULT 0,
    retry_count      INTEGER      NOT NULL DEFAULT 0,
    prompt_injection_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    started_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at     TIMESTAMPTZ,
    error_message    TEXT
);

CREATE TABLE agent_evidence (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id  UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    investigation_id UUID         NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
    agent_run_id     UUID REFERENCES agent_runs(id) ON DELETE SET NULL,
    evidence_type    VARCHAR(32)  NOT NULL,
    classification   VARCHAR(32)  NOT NULL DEFAULT 'OBSERVED_FACT',
    source_ref       VARCHAR(255),
    title            VARCHAR(255) NOT NULL,
    content          TEXT         NOT NULL,
    observed_at      TIMESTAMPTZ,
    metadata         JSONB        NOT NULL DEFAULT '{}'::jsonb,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_ev_type CHECK (evidence_type IN ('LOG', 'METRIC', 'TRACE', 'DEPLOYMENT', 'CONFIG', 'RUNBOOK', 'INFRA')),
    CONSTRAINT chk_ev_class CHECK (classification IN ('OBSERVED_FACT', 'AI_HYPOTHESIS', 'VERIFIED_CONCLUSION', 'UNVERIFIED_RECOMMENDATION'))
);

CREATE TABLE root_cause_hypotheses (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id        UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    investigation_id       UUID         NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
    rank_order             INTEGER      NOT NULL DEFAULT 1,
    title                  VARCHAR(255) NOT NULL,
    description            TEXT,
    confidence_estimate    NUMERIC(4,3) NOT NULL DEFAULT 0.000,
    is_verified            BOOLEAN      NOT NULL DEFAULT FALSE,
    supporting_evidence    JSONB        NOT NULL DEFAULT '[]'::jsonb,
    contradicting_evidence JSONB        NOT NULL DEFAULT '[]'::jsonb,
    missing_evidence       JSONB        NOT NULL DEFAULT '[]'::jsonb,
    recommendations        JSONB        NOT NULL DEFAULT '[]'::jsonb,
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE investigation_artifacts (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id  UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    investigation_id UUID         NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
    file_name        VARCHAR(255) NOT NULL,
    content_type     VARCHAR(120) NOT NULL,
    storage_key      TEXT         NOT NULL,
    size_bytes       BIGINT       NOT NULL,
    uploaded_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knowledge_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    doc_type        VARCHAR(40)  NOT NULL DEFAULT 'POSTMORTEM',
    content         TEXT         NOT NULL,
    tags            JSONB        NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE runbooks (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id     UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title               VARCHAR(255) NOT NULL,
    service_slug        VARCHAR(100),
    scenario_type       VARCHAR(64),
    content_markdown    TEXT         NOT NULL,
    allowed_action_type VARCHAR(48),
    is_approved         BOOLEAN      NOT NULL DEFAULT TRUE,
    approved_by         UUID REFERENCES users(id) ON DELETE SET NULL,
    version             INTEGER      NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE runbook_chunks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    runbook_id      UUID        NOT NULL REFERENCES runbooks(id) ON DELETE CASCADE,
    chunk_index     INTEGER     NOT NULL,
    chunk_text      TEXT        NOT NULL,
    qdrant_point_id VARCHAR(128),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_investigations_org_inc ON investigations(organization_id, incident_id);
CREATE INDEX idx_agent_runs_inv ON agent_runs(investigation_id);
CREATE INDEX idx_evidence_inv ON agent_evidence(investigation_id);
CREATE INDEX idx_hypotheses_inv ON root_cause_hypotheses(investigation_id, rank_order);
