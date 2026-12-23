-- V3__monitoring_and_telemetry.sql
-- Telemetry sources, alert rules, alerts, correlation, and partitioned short-retention telemetry snapshots

CREATE TABLE telemetry_sources (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name            VARCHAR(140) NOT NULL,
    source_type     VARCHAR(40)  NOT NULL,
    endpoint_url    TEXT,
    status          VARCHAR(32)  NOT NULL DEFAULT 'CONNECTED',
    is_synthetic    BOOLEAN      NOT NULL DEFAULT FALSE,
    last_ingested_at TIMESTAMPTZ,
    config          JSONB        NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_tel_src_type CHECK (source_type IN ('OTEL', 'PROMETHEUS', 'LOKI', 'TEMPO', 'DATADOG', 'SYNTHETIC_GENERATOR'))
);

CREATE TABLE alert_rules (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id    UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    service_id         UUID REFERENCES services(id) ON DELETE CASCADE,
    name               VARCHAR(160) NOT NULL,
    metric_name        VARCHAR(120) NOT NULL,
    detection_method   VARCHAR(40)  NOT NULL DEFAULT 'Z_SCORE',
    operator           VARCHAR(16)  NOT NULL DEFAULT 'GT',
    threshold          NUMERIC(14,4) NOT NULL,
    window_seconds     INTEGER      NOT NULL DEFAULT 300,
    cooldown_seconds   INTEGER      NOT NULL DEFAULT 600,
    severity           VARCHAR(8)   NOT NULL DEFAULT 'P2',
    enabled            BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_alert_rule_sev CHECK (severity IN ('P1', 'P2', 'P3', 'P4')),
    CONSTRAINT chk_alert_method CHECK (detection_method IN ('STATIC_THRESHOLD', 'ROLLING_AVG', 'Z_SCORE', 'ISOLATION_FOREST', 'SEASONAL_BASELINE'))
);

CREATE TABLE alerts (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    rule_id           UUID REFERENCES alert_rules(id) ON DELETE SET NULL,
    service_id        UUID REFERENCES services(id) ON DELETE SET NULL,
    environment_id    UUID REFERENCES environments(id) ON DELETE SET NULL,
    fingerprint       VARCHAR(128) NOT NULL,
    title             VARCHAR(255) NOT NULL,
    description       TEXT,
    severity          VARCHAR(8)   NOT NULL,
    status            VARCHAR(24)  NOT NULL DEFAULT 'FIRING',
    metric_name       VARCHAR(120),
    observed_value    NUMERIC(14,4),
    expected_baseline NUMERIC(14,4),
    detection_method  VARCHAR(40),
    occurrence_count  INTEGER      NOT NULL DEFAULT 1,
    is_synthetic      BOOLEAN      NOT NULL DEFAULT FALSE,
    first_seen_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    last_seen_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    resolved_at       TIMESTAMPTZ,
    labels            JSONB        NOT NULL DEFAULT '{}'::jsonb,
    CONSTRAINT chk_alert_sev CHECK (severity IN ('P1', 'P2', 'P3', 'P4')),
    CONSTRAINT chk_alert_status CHECK (status IN ('FIRING', 'ACKNOWLEDGED', 'RESOLVED', 'SUPPRESSED'))
);

CREATE TABLE alert_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    alert_id        UUID        NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
    event_type      VARCHAR(40) NOT NULL,
    payload         JSONB       NOT NULL DEFAULT '{}'::jsonb,
    idempotency_key VARCHAR(128),
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, idempotency_key)
);

CREATE TABLE alert_correlations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    correlation_key VARCHAR(128) NOT NULL,
    primary_alert_id UUID REFERENCES alerts(id) ON DELETE SET NULL,
    reason          TEXT         NOT NULL,
    score           NUMERIC(5,4) NOT NULL DEFAULT 0.0000,
    alert_ids       JSONB        NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Short-retention metric snapshots (raw high-volume metrics live in Prometheus/OTel storage)
CREATE TABLE metric_snapshots (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID          NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    service_id      UUID REFERENCES services(id) ON DELETE CASCADE,
    metric_name     VARCHAR(120)  NOT NULL,
    metric_value    NUMERIC(16,4) NOT NULL,
    unit            VARCHAR(32),
    labels          JSONB         NOT NULL DEFAULT '{}'::jsonb,
    is_synthetic    BOOLEAN       NOT NULL DEFAULT FALSE,
    recorded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Short-retention curated/indexed log records (raw log stream lives in Loki)
CREATE TABLE log_records (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    service_id      UUID REFERENCES services(id) ON DELETE CASCADE,
    trace_id        VARCHAR(64),
    span_id         VARCHAR(32),
    level           VARCHAR(16)  NOT NULL,
    message         TEXT         NOT NULL,
    attributes      JSONB        NOT NULL DEFAULT '{}'::jsonb,
    is_synthetic    BOOLEAN      NOT NULL DEFAULT FALSE,
    logged_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Short-retention trace summaries (full distributed traces live in Tempo)
CREATE TABLE trace_records (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID          NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    service_id      UUID REFERENCES services(id) ON DELETE CASCADE,
    trace_id        VARCHAR(64)   NOT NULL,
    span_id         VARCHAR(32)   NOT NULL,
    parent_span_id  VARCHAR(32),
    operation_name  VARCHAR(160)  NOT NULL,
    duration_ms     NUMERIC(12,3) NOT NULL,
    status_code     VARCHAR(24)   NOT NULL DEFAULT 'OK',
    attributes      JSONB         NOT NULL DEFAULT '{}'::jsonb,
    is_synthetic    BOOLEAN       NOT NULL DEFAULT FALSE,
    started_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_org_status_sev ON alerts(organization_id, status, severity);
CREATE INDEX idx_alerts_org_fingerprint ON alerts(organization_id, fingerprint);
CREATE INDEX idx_metrics_org_svc_time ON metric_snapshots(organization_id, service_id, metric_name, recorded_at DESC);
CREATE INDEX idx_logs_org_svc_time ON log_records(organization_id, service_id, logged_at DESC);
CREATE INDEX idx_logs_trace_id ON log_records(organization_id, trace_id);
CREATE INDEX idx_traces_org_trace ON trace_records(organization_id, trace_id);
