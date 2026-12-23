"use client";

import Link from "next/link";
import { useState } from "react";
import { BrainCircuit, ChevronDown, ChevronRight, ShieldAlert } from "lucide-react";
import { DEMO_INVESTIGATIONS } from "@/lib/demo-data";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EvidenceClassBadge,
} from "@/components/ui/primitives";

export default function InvestigationsPage() {
  const inv = DEMO_INVESTIGATIONS[0];
  const [expandedAgent, setExpandedAgent] = useState<string | null>("ag-6");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">AI Investigation Center</h1>
          <p className="text-xs text-text-secondary">
            Stateful 8-agent LangGraph root-cause investigation workspace with strict evidence grounding.
          </p>
        </div>
        <Badge className="border-amber-500/40 bg-amber-500/15 text-amber-400">
          Adapter: {inv.aiMode === "claude" ? "ANTHROPIC CLAUDE" : "DEMO DETERMINISTIC ADAPTER"}
        </Badge>
      </div>

      {/* Investigation Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-accent-violet-soft" />
            <CardTitle>{inv.investigationKey} · {inv.incidentKey}</CardTitle>
          </div>
          <Badge className="border-accent-cyan/40 bg-accent-cyan/15 text-accent-cyan">
            {inv.workflowState}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href={`/incidents/${inv.incidentId}`} className="text-sm font-semibold hover:text-accent-cyan">
              {inv.incidentTitle}
            </Link>
            <span className="font-mono text-[11px] text-text-muted">Model: {inv.modelName}</span>
          </div>
          <p className="text-text-secondary">{inv.summary}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Agent Execution Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>LangGraph Agent Execution Timeline (8 Agents)</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {inv.agents.map((ag) => {
              const open = expandedAgent === ag.id;
              return (
                <div key={ag.id} className="px-4 py-2.5 text-xs">
                  <button
                    onClick={() => setExpandedAgent(open ? null : ag.id)}
                    className="flex w-full items-center justify-between gap-2 text-left"
                  >
                    <div className="flex items-center gap-2">
                      {open ? <ChevronDown className="h-3.5 w-3.5 text-text-muted" /> : <ChevronRight className="h-3.5 w-3.5 text-text-muted" />}
                      <span className="font-mono font-semibold text-accent-cyan">{ag.agentName}</span>
                      {ag.promptInjectionFlagged && (
                        <Badge className="border-amber-500/40 bg-amber-500/15 text-amber-400">
                          <ShieldAlert className="h-3 w-3" /> Injection Neutralized
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-text-muted">{ag.latencyMs}ms</span>
                      <Badge
                        className={
                          ag.status === "COMPLETED"
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                            : "border-border bg-surface-elevated text-text-muted"
                        }
                      >
                        {ag.status}
                      </Badge>
                    </div>
                  </button>
                  {open && (
                    <div className="mt-2 ml-5 space-y-1.5 rounded border border-border bg-surface-elevated p-2.5">
                      <p className="text-text-secondary">{ag.summary}</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-text-primary">
                        {ag.findings.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Hypotheses & Grounded Evidence */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Ranked Root-Cause Hypotheses</CardTitle>
              <span className="text-[10px] text-text-muted">Score ≠ calibrated probability</span>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {inv.hypotheses.map((h) => (
                <div key={h.id} className="rounded-md border border-border bg-surface-elevated p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold">#{h.rankOrder} {h.title}</div>
                    <Badge className="border-violet-500/40 bg-violet-500/15 text-violet-300">
                      Score {h.confidenceScore.toFixed(2)}
                    </Badge>
                  </div>
                  <p className="text-text-secondary">{h.description}</p>
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-emerald-400">Supporting Evidence</div>
                    <ul className="mt-0.5 list-disc pl-4 text-[11px] text-text-secondary">
                      {h.supportingEvidence.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-amber-400">Missing Evidence</div>
                    <ul className="mt-0.5 list-disc pl-4 text-[11px] text-text-secondary">
                      {h.missingEvidence.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Evidence Classification Ledger</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {inv.evidence.map((ev) => (
                <div key={ev.id} className="rounded border border-border bg-surface-elevated p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-medium">{ev.title}</span>
                    <EvidenceClassBadge classification={ev.classification} />
                  </div>
                  <p className="mt-1 text-[11px] text-text-secondary">{ev.content}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
