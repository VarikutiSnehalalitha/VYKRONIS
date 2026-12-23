# VYKRONIS — Database Schema & Row Level Security

Managed strictly via Flyway migrations in `backend/src/main/resources/db/migration/`:

- `V1__identity_and_tenancy.sql`: `organizations`, `users`, `roles`, `permissions`, `role_permissions`, `organization_memberships`, `user_roles`, `sessions`, `refresh_tokens`.
- `V2__apps_services_infra.sql`: `environments`, `applications`, `services`, `service_dependencies`, `clusters`, `infrastructure_resources`, `deployment_records`.
- `V3__monitoring_and_telemetry.sql`: `telemetry_sources`, `alert_rules`, `alerts`, `alert_events`, `alert_correlations`, `metric_snapshots`, `log_records`, `trace_records` (short-retention indexed snapshots; raw high-volume telemetry resides in Prometheus/Loki/Tempo).
- `V4__incidents_and_timeline.sql`: `incidents`, `incident_services`, `incident_alerts`, `incident_assignments`, `incident_comments`, `incident_timeline`, `incident_status_history`.
- `V5__ai_investigations_and_rag.sql`: `investigations`, `investigation_steps`, `agent_runs`, `agent_evidence`, `root_cause_hypotheses`, `investigation_artifacts`, `knowledge_documents`, `runbooks`, `runbook_chunks`.
- `V6__remediation_and_safety.sql`: `remediation_policies`, `remediation_plans`, `remediation_actions`, `remediation_approvals`, `remediation_executions`, `remediation_verifications`.
- `V7__integrations_notifications_audit.sql`: `integrations`, `integration_credentials` (AES-256-GCM), `notification_channels`, `notification_events`, `audit_logs`, `system_settings`, `feature_flags`.
- `V8__row_level_security.sql`: Enables & forces PostgreSQL RLS on all 44 tenant-owned tables using transaction-scoped `current_setting('app.current_tenant_id', true)`.
- `V9__seed_roles_permissions.sql`: Seeds the 7 enterprise roles and 17 granular permissions.

## Transaction-Scoped Tenant Isolation

Pooled connections **never** use session-level `SET`. Every repository call inside `TenantTransactionService` executes:

```sql
SELECT set_config('app.current_tenant_id', :tid, true)
```

The `true` (`is_local`) flag guarantees tenant context resets automatically when the transaction commits or rolls back.
