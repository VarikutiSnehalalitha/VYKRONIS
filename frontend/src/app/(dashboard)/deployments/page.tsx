"use client";

import Link from "next/link";
import { GitBranch, GitPullRequest } from "lucide-react";
import { DEMO_DEPLOYMENTS } from "@/lib/demo-data";
import { formatRelativeTime } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, HealthBadge } from "@/components/ui/primitives";

export default function DeploymentsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Deployment Intelligence</h1>
        <p className="text-xs text-text-secondary">
          GitHub/GitLab change history correlated temporally with incidents. Correlation never implies causation without supporting telemetry evidence.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Deployments ({DEMO_DEPLOYMENTS.length})</CardTitle></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-elevated text-[10px] uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-4 py-2.5">Service</th>
                <th className="px-4 py-2.5">Version</th>
                <th className="px-4 py-2.5">Commit / PR</th>
                <th className="px-4 py-2.5">Author</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Correlated Incident</th>
                <th className="px-4 py-2.5">Rollback</th>
                <th className="px-4 py-2.5">Deployed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {DEMO_DEPLOYMENTS.map((d) => (
                <tr key={d.id} className="hover:bg-surface-elevated/60">
                  <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-accent-cyan">{d.serviceName}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">
                    {d.versionTag} <span className="text-text-muted">← {d.previousVersion}</span>
                  </td>
                  <td className="px-4 py-2.5 max-w-[300px]">
                    <div className="flex items-center gap-1.5 font-medium truncate">
                      <GitPullRequest className="h-3.5 w-3.5 text-accent-violet-soft shrink-0" />
                      <span className="truncate">{d.commitMessage}</span>
                    </div>
                    <div className="font-mono text-[10px] text-text-muted">
                      {d.scmProvider} #{d.prNumber} · {d.commitSha}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary">{d.authorName}</td>
                  <td className="px-4 py-2.5"><HealthBadge status={d.status === "FAILED" ? "CRITICAL" : "HEALTHY"} /></td>
                  <td className="px-4 py-2.5">
                    {d.correlatedIncidentKey ? (
                      <Link href="/incidents" className="font-mono text-[11px] text-amber-400 hover:underline">
                        {d.correlatedIncidentKey}
                      </Link>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                      {d.rollbackEligible ? "ELIGIBLE" : "N/A"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-text-muted">{formatRelativeTime(d.deployedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
