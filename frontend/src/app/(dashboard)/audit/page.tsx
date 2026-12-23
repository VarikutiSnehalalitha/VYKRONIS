"use client";

import { useState } from "react";
import { DEMO_AUDIT_LOGS } from "@/lib/demo-data";
import { formatRelativeTime } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

export default function AuditPage() {
  const [filter, setFilter] = useState("");
  const rows = DEMO_AUDIT_LOGS.filter(
    (a) =>
      !filter ||
      a.action.toLowerCase().includes(filter.toLowerCase()) ||
      a.actorEmail.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Audit &amp; Compliance Log</h1>
        <p className="text-xs text-text-secondary">
          Immutable trail of authentication events, RBAC denials, AI prompt-injection blocks, and remediation decisions.
        </p>
      </div>

      <Card>
        <CardContent className="p-3">
          <Input
            placeholder="Filter by action or actor email..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="max-w-sm"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Audit Events ({rows.length})</CardTitle></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-elevated text-[10px] uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Resource</th>
                <th className="px-4 py-2.5">Outcome</th>
                <th className="px-4 py-2.5">Correlation ID</th>
                <th className="px-4 py-2.5">Details</th>
                <th className="px-4 py-2.5">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((a) => (
                <tr key={a.id} className="hover:bg-surface-elevated/60">
                  <td className="px-4 py-2.5 font-mono text-[11px] font-semibold">{a.action}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{a.actorEmail}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-accent-cyan">{a.resourceType}/{a.resourceId}</td>
                  <td className="px-4 py-2.5">
                    <Badge
                      className={
                        a.outcome === "SUCCESS"
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                          : "border-red-500/40 bg-red-500/15 text-red-400"
                      }
                    >
                      {a.outcome}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[10px] text-text-muted">{a.correlationId}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{a.details}</td>
                  <td className="px-4 py-2.5 text-text-muted whitespace-nowrap">{formatRelativeTime(a.occurredAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
