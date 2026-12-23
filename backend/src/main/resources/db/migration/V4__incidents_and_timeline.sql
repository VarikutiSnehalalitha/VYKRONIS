-- V4__incidents_and_timeline.sql
-- Incident lifecycle, services, alerts, assignments, comments, timeline & status history

CREATE TABLE incidents (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id      UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    environment_id       UUID REFERENCES environments(id) ON DELETE SET NULL,
    incident_key         VARCHAR(40)  NOT NULL,
    title                VARCHAR(255) NOT NULL,
    description          TEXT,
    severity             VARCHAR(8)   NOT NULL,
    status               VARCHAR(32)  NOT NULL DEFAULT 'OPEN',
    scenario_type        VARCHAR(64),
    root_cause_summary   TEXT,
    resolution_summary   TEXT,
    assignee_id          UUID REFERENCES users(id) ON DELETE SET NULL,
    created_by           UUID REFERENCES users(id) ON DELETE SET NULL,
    acknowledged_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    detected_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    acknowledged_at      TIMESTAMPTZ,
    resolved_at          TIMESTAMPTZ,
    closed_at            TIMESTAMPTZ,
    mttd_seconds         INTEGER,
    mttr_seconds         INTEGER,
    is_synthetic         BOOLEAN      NOT NULL DEFAULT FALSE,
    tags                 JSONB        NOT NULL DEFAULT '[]'::jsonb,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, incident_key),
    CONSTRAINT chk_inc_sev CHECK (severity IN ('P1', 'P2', 'P3', 'P4')),
    CONSTRAINT chk_inc_status CHECK (status IN ('OPEN', 'ACKNOWLEDGED', 'INVESTIGATING', 'MITIGATING', 'ESCALATED', 'RESOLVED', 'CLOSED'))
);

CREATE TABLE incident_services (
    incident_id     UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    service_id      UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    impact_level    VARCHAR(24) NOT NULL DEFAULT 'DIRECT',
    PRIMARY KEY (incident_id, service_id)
);

CREATE TABLE incident_alerts (
    incident_id     UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    alert_id        UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    linked_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (incident_id, alert_id)
);

CREATE TABLE incident_assignments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    incident_id     UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    assignee_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    note            TEXT,
    assigned_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE incident_comments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    incident_id     UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    author_id       UUID REFERENCES users(id) ON DELETE SET NULL,
    body            TEXT NOT NULL,
    comment_type    VARCHAR(24) NOT NULL DEFAULT 'COMMENT',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE incident_timeline (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    incident_id     UUID         NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    event_type      VARCHAR(64)  NOT NULL,
    actor_type      VARCHAR(24)  NOT NULL DEFAULT 'SYSTEM',
    actor_id        UUID,
    actor_name      VARCHAR(160),
    summary         TEXT         NOT NULL,
    metadata        JSONB        NOT NULL DEFAULT '{}'::jsonb,
    occurred_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE incident_status_history (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    incident_id     UUID        NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    from_status     VARCHAR(32),
    to_status       VARCHAR(32) NOT NULL,
    changed_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    reason          TEXT,
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_incidents_org_status_sev ON incidents(organization_id, status, severity);
CREATE INDEX idx_incidents_org_detected ON incidents(organization_id, detected_at DESC);
CREATE INDEX idx_timeline_org_incident ON incident_timeline(organization_id, incident_id, occurred_at DESC);
