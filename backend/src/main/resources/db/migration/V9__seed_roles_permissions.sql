-- V9__seed_roles_permissions.sql
-- Seed the 7 enterprise RBAC roles and granular permissions

INSERT INTO roles (code, name, description, is_system) VALUES
    ('SUPER_ADMIN',        'Super Administrator',   'Platform-wide administrator across all organizations', TRUE),
    ('ORGANIZATION_ADMIN', 'Organization Admin',    'Full control over a tenant organization, users, integrations, and policies', TRUE),
    ('SRE_ENGINEER',       'SRE Engineer',          'Manages incidents, runs AI investigations, creates and approves remediations', TRUE),
    ('DEVOPS_ENGINEER',    'DevOps Engineer',       'Manages services, infrastructure, deployments, and approved remediation execution', TRUE),
    ('DEVELOPER',          'Developer',             'Views service health, telemetry, incidents, and investigates application issues', TRUE),
    ('SECURITY_AUDITOR',   'Security Auditor',      'Read-only access to audit trails, compliance logs, and remediation decisions', TRUE),
    ('VIEWER',             'Viewer',                'Read-only dashboard and incident visibility', TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, module, description) VALUES
    ('VIEW_DASHBOARD',          'dashboard',     'View overview dashboard and KPI metrics'),
    ('VIEW_INCIDENTS',          'incidents',     'View incident list and details'),
    ('CREATE_INCIDENT',         'incidents',     'Create new incidents'),
    ('ASSIGN_INCIDENT',         'incidents',     'Assign, acknowledge, escalate, resolve, and close incidents'),
    ('VIEW_SERVICES',           'services',      'View applications, services, and topology'),
    ('MANAGE_SERVICES',         'services',      'Register, update, and delete applications and services'),
    ('VIEW_LOGS',               'observability', 'Explore indexed logs and telemetry'),
    ('VIEW_TRACES',             'observability', 'Explore distributed traces and waterfall views'),
    ('RUN_INVESTIGATION',       'ai',            'Trigger and cancel AI multi-agent investigations'),
    ('CREATE_REMEDIATION_PLAN', 'remediation',   'Draft remediation plans from investigations'),
    ('APPROVE_REMEDIATION',     'remediation',   'Approve or reject remediation plans'),
    ('EXECUTE_REMEDIATION',     'remediation',   'Execute approved allowlisted remediation actions'),
    ('MANAGE_KILL_SWITCH',      'remediation',   'Activate or release production emergency kill switch'),
    ('MANAGE_INTEGRATIONS',     'integrations',  'Configure and test external integrations'),
    ('MANAGE_USERS',            'identity',      'Invite users, assign roles, and manage organization settings'),
    ('VIEW_AUDIT_LOGS',         'audit',         'Inspect immutable security and compliance audit logs'),
    ('EXPORT_REPORTS',          'analytics',     'Export incident, reliability, and remediation reports')
ON CONFLICT (code) DO NOTHING;

-- SUPER_ADMIN & ORGANIZATION_ADMIN get all permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code IN ('SUPER_ADMIN', 'ORGANIZATION_ADMIN')
ON CONFLICT DO NOTHING;

-- SRE_ENGINEER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'VIEW_DASHBOARD', 'VIEW_INCIDENTS', 'CREATE_INCIDENT', 'ASSIGN_INCIDENT',
    'VIEW_SERVICES', 'VIEW_LOGS', 'VIEW_TRACES', 'RUN_INVESTIGATION',
    'CREATE_REMEDIATION_PLAN', 'APPROVE_REMEDIATION', 'EXECUTE_REMEDIATION',
    'MANAGE_KILL_SWITCH', 'VIEW_AUDIT_LOGS', 'EXPORT_REPORTS'
)
WHERE r.code = 'SRE_ENGINEER'
ON CONFLICT DO NOTHING;

-- DEVOPS_ENGINEER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'VIEW_DASHBOARD', 'VIEW_INCIDENTS', 'CREATE_INCIDENT', 'ASSIGN_INCIDENT',
    'VIEW_SERVICES', 'MANAGE_SERVICES', 'VIEW_LOGS', 'VIEW_TRACES',
    'RUN_INVESTIGATION', 'CREATE_REMEDIATION_PLAN', 'EXECUTE_REMEDIATION',
    'MANAGE_INTEGRATIONS', 'EXPORT_REPORTS'
)
WHERE r.code = 'DEVOPS_ENGINEER'
ON CONFLICT DO NOTHING;

-- DEVELOPER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'VIEW_DASHBOARD', 'VIEW_INCIDENTS', 'CREATE_INCIDENT',
    'VIEW_SERVICES', 'VIEW_LOGS', 'VIEW_TRACES', 'RUN_INVESTIGATION'
)
WHERE r.code = 'DEVELOPER'
ON CONFLICT DO NOTHING;

-- SECURITY_AUDITOR
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'VIEW_DASHBOARD', 'VIEW_INCIDENTS', 'VIEW_SERVICES', 'VIEW_AUDIT_LOGS', 'EXPORT_REPORTS'
)
WHERE r.code = 'SECURITY_AUDITOR'
ON CONFLICT DO NOTHING;

-- VIEWER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'VIEW_DASHBOARD', 'VIEW_INCIDENTS', 'VIEW_SERVICES'
)
WHERE r.code = 'VIEWER'
ON CONFLICT DO NOTHING;
