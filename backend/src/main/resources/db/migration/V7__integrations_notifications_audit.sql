-- V7__integrations_notifications_audit.sql
-- External integrations, encrypted credentials, notifications, immutable audit log, settings & feature flags

CREATE TABLE integrations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name            VARCHAR(140) NOT NULL,
    provider        VARCHAR(48)  NOT NULL,
    category        VARCHAR(40)  NOT NULL,
    status          VARCHAR(32)  NOT NULL DEFAULT 'CONFIGURED',
    config_public   JSONB        NOT NULL DEFAULT '{}'::jsonb,
    last_tested_at  TIMESTAMPTZ,
    last_test_ok    BOOLEAN,
    last_test_msg   TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_int_provider CHECK (provider IN (
        'GITHUB', 'GITLAB', 'PROMETHEUS', 'LOKI', 'TEMPO', 'OTEL',
        'KUBERNETES', 'SLACK', 'TEAMS', 'SMTP', 'PAGERDUTY', 'AWS', 'ANTHROPIC'
    ))
);

-- Encrypted using AES-256-GCM envelope encryption (never plaintext).
CREATE TABLE integration_credentials (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    integration_id  UUID         NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
    secret_name     VARCHAR(100) NOT NULL,
    encrypted_value TEXT         NOT NULL,
    iv_base64       VARCHAR(64)  NOT NULL,
    key_version     VARCHAR(32)  NOT NULL DEFAULT 'v1',
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (integration_id, secret_name)
);

CREATE TABLE notification_channels (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name            VARCHAR(120) NOT NULL,
    channel_type    VARCHAR(32)  NOT NULL,
    target          VARCHAR(255) NOT NULL,
    event_triggers  JSONB        NOT NULL DEFAULT '[]'::jsonb,
    enabled         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_notif_type CHECK (channel_type IN ('IN_APP', 'EMAIL', 'SLACK', 'TEAMS'))
);

CREATE TABLE notification_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    channel_id      UUID REFERENCES notification_channels(id) ON DELETE SET NULL,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type      VARCHAR(64)  NOT NULL,
    title           VARCHAR(255) NOT NULL,
    message         TEXT         NOT NULL,
    severity        VARCHAR(16)  NOT NULL DEFAULT 'INFO',
    delivery_status VARCHAR(24)  NOT NULL DEFAULT 'SENT',
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    reference_type  VARCHAR(40),
    reference_id    UUID,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    actor_id        UUID,
    actor_email     VARCHAR(255),
    actor_type      VARCHAR(24)  NOT NULL DEFAULT 'USER',
    action          VARCHAR(100) NOT NULL,
    resource_type   VARCHAR(64)  NOT NULL,
    resource_id     VARCHAR(128),
    outcome         VARCHAR(24)  NOT NULL DEFAULT 'SUCCESS',
    ip_address      VARCHAR(64),
    correlation_id  VARCHAR(64),
    details         JSONB        NOT NULL DEFAULT '{}'::jsonb,
    occurred_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE system_settings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    setting_key     VARCHAR(120) NOT NULL,
    setting_value   JSONB        NOT NULL DEFAULT '{}'::jsonb,
    updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, setting_key)
);

CREATE TABLE feature_flags (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    service_id      UUID REFERENCES services(id) ON DELETE SET NULL,
    flag_key        VARCHAR(120) NOT NULL,
    description     TEXT,
    enabled         BOOLEAN      NOT NULL DEFAULT TRUE,
    updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, flag_key)
);

CREATE INDEX idx_audit_org_time ON audit_logs(organization_id, occurred_at DESC);
CREATE INDEX idx_audit_org_action ON audit_logs(organization_id, action);
CREATE INDEX idx_notif_org_user_read ON notification_events(organization_id, user_id, is_read);
