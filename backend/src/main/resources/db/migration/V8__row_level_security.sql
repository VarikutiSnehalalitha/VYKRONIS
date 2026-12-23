-- V8__row_level_security.sql
-- PostgreSQL Row Level Security using transaction-scoped tenant context.
-- The backend MUST execute SET LOCAL app.current_tenant_id = '<uuid>' inside each transaction
-- (never session-level SET on pooled connections).

CREATE OR REPLACE FUNCTION current_tenant_uuid() RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_tenant_id', true), '')::uuid;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

DO $$
DECLARE
    tbl TEXT;
    tenant_tables TEXT[] := ARRAY[
        'environments',
        'applications',
        'services',
        'service_dependencies',
        'clusters',
        'infrastructure_resources',
        'deployment_records',
        'telemetry_sources',
        'alert_rules',
        'alerts',
        'alert_events',
        'alert_correlations',
        'metric_snapshots',
        'log_records',
        'trace_records',
        'incidents',
        'incident_services',
        'incident_alerts',
        'incident_assignments',
        'incident_comments',
        'incident_timeline',
        'incident_status_history',
        'investigations',
        'investigation_steps',
        'agent_runs',
        'agent_evidence',
        'root_cause_hypotheses',
        'investigation_artifacts',
        'knowledge_documents',
        'runbooks',
        'runbook_chunks',
        'remediation_policies',
        'remediation_plans',
        'remediation_actions',
        'remediation_approvals',
        'remediation_executions',
        'remediation_verifications',
        'integrations',
        'integration_credentials',
        'notification_channels',
        'notification_events',
        'audit_logs',
        'system_settings',
        'feature_flags'
    ];
BEGIN
    FOREACH tbl IN ARRAY tenant_tables LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
        EXECUTE format(
            'DROP POLICY IF EXISTS tenant_isolation_policy ON %I;', tbl
        );
        EXECUTE format(
            'CREATE POLICY tenant_isolation_policy ON %I
                USING (
                    current_setting(''app.bypass_rls'', true) = ''true''
                    OR organization_id = current_tenant_uuid()
                )
                WITH CHECK (
                    current_setting(''app.bypass_rls'', true) = ''true''
                    OR organization_id = current_tenant_uuid()
                );',
            tbl
        );
    END LOOP;
END $$;
