"use client";

import { useAppStore } from "@/store/app-store";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

const ROLES_MATRIX = [
  ["SUPER_ADMIN", "All organizations, full platform control"],
  ["ORGANIZATION_ADMIN", "Tenant admin, users, integrations, policies, kill switch"],
  ["SRE_ENGINEER", "Incidents, AI investigations, approve/execute remediations, kill switch"],
  ["DEVOPS_ENGINEER", "Services, infra, deployments, execute approved remediations"],
  ["DEVELOPER", "View telemetry, logs, traces, create incidents, run investigations"],
  ["SECURITY_AUDITOR", "Read-only audit logs, compliance reports, incident visibility"],
  ["VIEWER", "Read-only dashboard and incident status"],
];

export default function SettingsPage() {
  const { organizations, selectedOrgId, setSelectedOrg, demoMode, setDemoMode, user } = useAppStore();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Organization &amp; Security Settings</h1>
        <p className="text-xs text-text-secondary">
          Multi-tenant isolation powered by PostgreSQL Row Level Security (transaction-scoped SET LOCAL).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Tenant Organizations</CardTitle></CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {organizations.map((org) => (
              <div
                key={org.id}
                className={`flex items-center justify-between rounded border p-3 ${
                  org.id === selectedOrgId ? "border-accent-violet bg-accent-violet/10" : "border-border bg-surface-elevated"
                }`}
              >
                <div>
                  <div className="font-semibold">{org.name}</div>
                  <div className="font-mono text-[10px] text-text-muted">{org.slug} · {org.planTier}</div>
                </div>
                <Button
                  size="sm"
                  variant={org.id === selectedOrgId ? "primary" : "secondary"}
                  onClick={() => setSelectedOrg(org.id)}
                >
                  {org.id === selectedOrgId ? "Active" : "Switch"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Active Identity &amp; Data Mode</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded border border-border bg-surface-elevated p-3 space-y-1">
              <div className="font-semibold">{user?.fullName || "Guest"}</div>
              <div className="text-text-muted">{user?.email || "Not signed in"}</div>
              <div className="flex flex-wrap gap-1 pt-1">
                {(user?.roles || []).map((r) => (
                  <Badge key={r} className="border-accent-violet/40 bg-accent-violet/15 text-violet-300">{r}</Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between rounded border border-border bg-surface-elevated p-3">
              <div>
                <div className="font-semibold">Synthetic Demo Mode</div>
                <div className="text-[11px] text-text-muted">Explicitly isolates demo telemetry from production APIs.</div>
              </div>
              <Button variant={demoMode ? "cyan" : "secondary"} size="sm" onClick={() => setDemoMode(!demoMode)}>
                {demoMode ? "DEMO ON" : "LIVE API"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Enterprise RBAC Role Matrix</CardTitle></CardHeader>
        <div className="divide-y divide-border text-xs">
          {ROLES_MATRIX.map(([role, desc]) => (
            <div key={role} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="font-mono font-semibold text-accent-cyan">{role}</span>
              <span className="text-text-secondary">{desc}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
