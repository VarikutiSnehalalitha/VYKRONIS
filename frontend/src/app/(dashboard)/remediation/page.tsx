"use client";

import { CheckCircle2, OctagonAlert, Play, ShieldCheck, XCircle } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, RiskBadge } from "@/components/ui/primitives";

const ALLOWED_TEMPLATES = [
  "RESTART_SERVICE",
  "SCALE_DEPLOYMENT",
  "ROLLBACK_DEPLOYMENT",
  "CLEAR_CACHE",
  "DISABLE_FEATURE_FLAG",
  "RUN_DIAGNOSTICS",
  "REVERT_CONFIG",
];

export default function RemediationPage() {
  const {
    remediations,
    decideRemediation,
    executeRemediation,
    killSwitchActive,
    toggleKillSwitch,
  } = useAppStore();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Remediation Safety Center</h1>
          <p className="text-xs text-text-secondary">
            Policy-gated allowlisted actions only. No unrestricted shell commands, raw SQL, or arbitrary infra mutations.
          </p>
        </div>

        <Button
          variant={killSwitchActive ? "cyan" : "danger"}
          onClick={() =>
            toggleKillSwitch(
              !killSwitchActive,
              killSwitchActive ? "Released by authorized SRE" : "Manual emergency stop triggered"
            )
          }
        >
          <OctagonAlert className="h-4 w-4" />
          {killSwitchActive ? "Release Emergency Kill Switch" : "Production Kill Switch"}
        </Button>
      </div>

      {/* Allowlist Strip */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase text-text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Allowlisted Templates:
          </span>
          {ALLOWED_TEMPLATES.map((t) => (
            <Badge key={t} className="border-border bg-surface-elevated font-mono text-text-secondary">
              {t}
            </Badge>
          ))}
        </CardContent>
      </Card>

      {/* Plans */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {remediations.map((plan) => (
          <Card key={plan.id}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-accent-cyan">{plan.incidentKey}</span>
                <RiskBadge risk={plan.riskLevel} />
                {plan.dryRun && (
                  <Badge className="border-cyan-500/40 bg-cyan-500/10 text-cyan-400">DRY RUN</Badge>
                )}
              </div>
              <Badge
                className={
                  plan.status === "COMPLETED"
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                    : plan.status === "PENDING_APPROVAL"
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-400"
                    : plan.status === "REJECTED"
                    ? "border-red-500/40 bg-red-500/15 text-red-400"
                    : "border-violet-500/40 bg-violet-500/15 text-violet-300"
                }
              >
                {plan.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <h3 className="text-sm font-semibold">{plan.title}</h3>
                <p className="mt-0.5 text-text-secondary">{plan.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded border border-border bg-surface-elevated p-2.5 text-[11px]">
                <div><span className="text-text-muted">Action:</span> <span className="font-mono">{plan.actionType}</span></div>
                <div><span className="text-text-muted">Target:</span> <span className="font-mono">{plan.targetServiceName}</span></div>
                <div><span className="text-text-muted">Env:</span> {plan.environment}</div>
                <div><span className="text-text-muted">Params:</span> <span className="font-mono">{JSON.stringify(plan.parameters)}</span></div>
              </div>
              <div className="text-[11px]">
                <span className="font-semibold text-text-secondary">Expected Impact:</span>{" "}
                <span className="text-text-muted">{plan.expectedImpact}</span>
              </div>
              <div className="text-[11px]">
                <span className="font-semibold text-text-secondary">Rollback Plan:</span>{" "}
                <span className="text-text-muted">{plan.rollbackPlan}</span>
              </div>
              {plan.executionLogs && (
                <pre className="overflow-x-auto rounded border border-emerald-500/30 bg-emerald-500/10 p-2 font-mono text-[10px] text-emerald-300">
                  {plan.executionLogs}
                </pre>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5">
                {plan.status === "PENDING_APPROVAL" && (
                  <>
                    <Button variant="secondary" size="sm" onClick={() => decideRemediation(plan.id, "REJECTED")}>
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                    <Button size="sm" onClick={() => decideRemediation(plan.id, "APPROVED")}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve Plan
                    </Button>
                  </>
                )}
                {plan.status === "APPROVED" && (
                  <Button
                    variant="cyan"
                    size="sm"
                    disabled={killSwitchActive}
                    onClick={() => executeRemediation(plan.id)}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {killSwitchActive ? "Blocked by Kill Switch" : "Execute Safe Action"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
