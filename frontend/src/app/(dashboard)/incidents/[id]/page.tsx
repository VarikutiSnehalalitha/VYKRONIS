"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BrainCircuit, CheckCircle2, Wrench } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { DEMO_INVESTIGATIONS, DEMO_LOGS, DEMO_TRACES } from "@/lib/demo-data";
import { formatDuration, formatRelativeTime } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EvidenceClassBadge,
  RiskBadge,
  SeverityBadge,
} from "@/components/ui/primitives";

export default function IncidentDetailPage() {
  const params = useParams<{ id: string }>();
  const { incidents, remediations, updateIncidentStatus } = useAppStore();
  const incident = incidents.find((i) => i.id === params.id) || incidents[0];
  const investigation = DEMO_INVESTIGATIONS[0];
  const relatedPlans = remediations.filter((r) => r.incidentId === incident.id || r.incidentKey === "INC-0001").slice(0, 2);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Link href="/incidents" className="rounded border border-border p-1.5 hover:bg-surface-elevated">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-accent-cyan">{incident.incidentKey}</span>
              <SeverityBadge severity={incident.severity} />
              <Badge className="border-border bg-surface-elevated text-text-secondary">{incident.status}</Badge>
            </div>
            <h1 className="mt-1 text-base font-semibold">{incident.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {incident.status === "OPEN" && (
            <Button variant="secondary" onClick={() => updateIncidentStatus(incident.id, "ACKNOWLEDGED")}>
              Acknowledge
            </Button>
          )}
          <Button variant="secondary" onClick={() => updateIncidentStatus(incident.id, "ESCALATED")}>
            Escalate
          </Button>
          {!["RESOLVED", "CLOSED"].includes(incident.status) ? (
            <Button onClick={() => updateIncidentStatus(incident.id, "RESOLVED", "Mitigation verified")}>
              <CheckCircle2 className="h-3.5 w-3.5" /> Resolve Incident
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => updateIncidentStatus(incident.id, "CLOSED")}>
              Close
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Incident Summary &amp; AI Findings</CardTitle>
              <Link href="/investigations/inv-0001" className="inline-flex items-center gap-1 text-[11px] text-accent-cyan hover:underline">
                <BrainCircuit className="h-3.5 w-3.5" /> Open Investigation
              </Link>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-text-secondary">{incident.description}</p>
              <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-surface-elevated p-3 sm:grid-cols-4">
                <div><div className="text-[10px] text-text-muted">SERVICE</div><div className="font-mono">{incident.serviceName}</div></div>
                <div><div className="text-[10px] text-text-muted">ENVIRONMENT</div><div>{incident.environment}</div></div>
                <div><div className="text-[10px] text-text-muted">MTTD</div><div className="font-mono">{formatDuration(incident.mttdSeconds)}</div></div>
                <div><div className="text-[10px] text-text-muted">MTTR</div><div className="font-mono">{formatDuration(incident.mttrSeconds)}</div></div>
              </div>
              <div className="space-y-2 pt-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">Collected Evidence</div>
                {investigation.evidence.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="rounded border border-border bg-surface-elevated p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{ev.title}</span>
                      <EvidenceClassBadge classification={ev.classification} />
                    </div>
                    <p className="mt-1 text-[11px] text-text-secondary">{ev.content}</p>
                    <div className="mt-1 font-mono text-[10px] text-text-muted">{ev.sourceRef}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Correlated Logs &amp; Trace Spans</CardTitle>
              <span className="font-mono text-[10px] text-accent-cyan">trace_id=tr-9a81f2c4</span>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1 font-mono text-[11px]">
                {DEMO_LOGS.slice(0, 3).map((l) => (
                  <div key={l.id} className="rounded border border-border bg-surface-elevated px-2.5 py-1.5">
                    <span className={l.level === "ERROR" ? "text-red-400" : "text-amber-400"}>[{l.level}]</span>{" "}
                    <span className="text-accent-cyan">{l.serviceName}</span>: {l.message}
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 pt-2">
                {DEMO_TRACES.slice(0, 4).map((sp) => (
                  <div key={sp.id} className="flex items-center gap-2 text-[11px]">
                    <span className="w-32 truncate font-mono text-text-secondary">{sp.serviceName}</span>
                    <div className="relative h-4 flex-1 rounded bg-surface-elevated overflow-hidden">
                      <div
                        className={`absolute top-0 h-full rounded ${sp.statusCode === "ERROR" ? "bg-red-500/70" : "bg-accent-cyan/70"}`}
                        style={{
                          left: `${(sp.startOffsetMs / 1840) * 100}%`,
                          width: `${Math.max(2, (sp.durationMs / 1840) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="w-16 text-right font-mono tabular-nums">{sp.durationMs}ms</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {[
                { label: "Anomaly detected (Z-score > 7.0)", time: formatRelativeTime(incident.detectedAt), actor: "Detection Engine" },
                { label: "Incident opened & correlated", time: "26m ago", actor: "VYKRONIS Control Plane" },
                { label: "LangGraph 8-agent investigation started", time: "25m ago", actor: "ai-engine" },
                { label: "Remediation plan submitted for approval", time: "21m ago", actor: "remediation_planner" },
              ].map((t, idx) => (
                <div key={idx} className="border-l-2 border-accent-violet/50 pl-3">
                  <div className="font-medium">{t.label}</div>
                  <div className="text-[10px] text-text-muted">{t.actor} · {t.time}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Remediation Plans</CardTitle>
              <Link href="/remediation" className="inline-flex items-center gap-1 text-[11px] text-accent-cyan hover:underline">
                <Wrench className="h-3.5 w-3.5" /> Center
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {relatedPlans.map((p) => (
                <div key={p.id} className="rounded border border-border bg-surface-elevated p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-accent-cyan">{p.actionType}</span>
                    <RiskBadge risk={p.riskLevel} />
                  </div>
                  <div className="font-medium">{p.title}</div>
                  <div className="text-[10px] text-text-muted">Status: {p.status}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
