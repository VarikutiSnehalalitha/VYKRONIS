-- V2__apps_services_infra.sql
-- Environments, Applications, Services, Dependencies, Clusters, Infra & Deployments

CREATE TABLE environments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name            VARCHAR(64) NOT NULL,
    slug            VARCHAR(64) NOT NULL,
    tier            VARCHAR(32) NOT NULL DEFAULT 'PRODUCTION',
    is_protected    BOOLEAN     NOT NULL DEFAULT TRUE,
    region          VARCHAR(64) DEFAULT 'us-east-1',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, slug),
    CONSTRAINT chk_env_tier CHECK (tier IN ('PRODUCTION', 'STAGING', 'DEVELOPMENT', 'DR'))
);

CREATE TABLE applications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name            VARCHAR(140) NOT NULL,
    slug            VARCHAR(100) NOT NULL,
    description     TEXT,
    owner_team      VARCHAR(100),
    criticality     VARCHAR(24)  NOT NULL DEFAULT 'HIGH',
    repo_url        TEXT,
    status          VARCHAR(32)  NOT NULL DEFAULT 'HEALTHY',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, slug),
    CONSTRAINT chk_app_crit CHECK (criticality IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    CONSTRAINT chk_app_status CHECK (status IN ('HEALTHY', 'DEGRADED', 'CRITICAL', 'UNKNOWN'))
);

CREATE TABLE services (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id      UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    application_id       UUID         NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    environment_id       UUID         NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
    name                 VARCHAR(140) NOT NULL,
    slug                 VARCHAR(100) NOT NULL,
    service_type         VARCHAR(40)  NOT NULL DEFAULT 'MICROSERVICE',
    language             VARCHAR(40),
    version              VARCHAR(64),
    health_status        VARCHAR(32)  NOT NULL DEFAULT 'HEALTHY',
    availability_pct     NUMERIC(6,3) NOT NULL DEFAULT 99.950,
    cpu_pct              NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    memory_pct           NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    request_rate_rps     NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    error_rate_pct       NUMERIC(6,3) NOT NULL DEFAULT 0.000,
    latency_p95_ms       NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    db_pool_used_pct     NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    owner_email          VARCHAR(255),
    last_deployed_at     TIMESTAMPTZ,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, environment_id, slug),
    CONSTRAINT chk_svc_health CHECK (health_status IN ('HEALTHY', 'DEGRADED', 'CRITICAL', 'MAINTENANCE', 'UNKNOWN'))
);

CREATE TABLE service_dependencies (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    source_service_id UUID        NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    target_service_id UUID        NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    protocol          VARCHAR(32) NOT NULL DEFAULT 'HTTP',
    dependency_type   VARCHAR(32) NOT NULL DEFAULT 'SYNC',
    avg_latency_ms    NUMERIC(10,2) DEFAULT 0.00,
    error_rate_pct    NUMERIC(6,3)  DEFAULT 0.000,
    is_critical_path  BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, source_service_id, target_service_id),
    CONSTRAINT chk_no_self_dep CHECK (source_service_id <> target_service_id)
);

CREATE TABLE clusters (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    environment_id  UUID         NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
    name            VARCHAR(120) NOT NULL,
    provider        VARCHAR(40)  NOT NULL DEFAULT 'AWS_EKS',
    region          VARCHAR(64)  NOT NULL DEFAULT 'us-east-1',
    k8s_version     VARCHAR(32)  NOT NULL DEFAULT '1.31',
    node_count      INTEGER      NOT NULL DEFAULT 3,
    pod_count       INTEGER      NOT NULL DEFAULT 0,
    cpu_util_pct    NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    memory_util_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    disk_util_pct   NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    status          VARCHAR(32)  NOT NULL DEFAULT 'HEALTHY',
    is_synthetic    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE infrastructure_resources (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    cluster_id      UUID REFERENCES clusters(id) ON DELETE SET NULL,
    service_id      UUID REFERENCES services(id) ON DELETE SET NULL,
    resource_type   VARCHAR(40)  NOT NULL,
    name            VARCHAR(160) NOT NULL,
    status          VARCHAR(32)  NOT NULL DEFAULT 'RUNNING',
    cpu_util_pct    NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    memory_util_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    disk_util_pct   NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    network_in_mbps NUMERIC(10,2) DEFAULT 0.00,
    network_out_mbps NUMERIC(10,2) DEFAULT 0.00,
    restart_count   INTEGER      NOT NULL DEFAULT 0,
    metadata        JSONB        NOT NULL DEFAULT '{}'::jsonb,
    is_synthetic    BOOLEAN      NOT NULL DEFAULT FALSE,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_infra_type CHECK (resource_type IN ('NODE', 'POD', 'CONTAINER', 'DATABASE', 'CACHE', 'QUEUE', 'LOAD_BALANCER'))
);

CREATE TABLE deployment_records (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id  UUID         NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    application_id   UUID         NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    service_id       UUID         NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    environment_id   UUID         NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
    commit_sha       VARCHAR(64)  NOT NULL,
    commit_message   TEXT,
    pr_number        INTEGER,
    pr_title         TEXT,
    author_name      VARCHAR(120),
    scm_provider     VARCHAR(32)  NOT NULL DEFAULT 'GITHUB',
    version_tag      VARCHAR(64)  NOT NULL,
    previous_version VARCHAR(64),
    status           VARCHAR(32)  NOT NULL DEFAULT 'SUCCEEDED',
    rollback_eligible BOOLEAN     NOT NULL DEFAULT TRUE,
    deployed_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    is_synthetic     BOOLEAN      NOT NULL DEFAULT FALSE,
    metadata         JSONB        NOT NULL DEFAULT '{}'::jsonb,
    CONSTRAINT chk_deploy_status CHECK (status IN ('PENDING', 'IN_PROGRESS', 'SUCCEEDED', 'FAILED', 'ROLLED_BACK'))
);

CREATE INDEX idx_services_org_app ON services(organization_id, application_id);
CREATE INDEX idx_services_health ON services(organization_id, health_status);
CREATE INDEX idx_deploys_org_service_time ON deployment_records(organization_id, service_id, deployed_at DESC);
CREATE INDEX idx_infra_org_cluster ON infrastructure_resources(organization_id, cluster_id);
