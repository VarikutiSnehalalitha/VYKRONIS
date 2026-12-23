"use client";

import { useState } from "react";
import { DEMO_LOGS, DEMO_TRACES, DEMO_TREND_SERIES } from "@/lib/demo-data";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, CardContent, CardHeader, CardTitle, Input, Select } from "@/components/ui/primitives";

export default function ObservabilityPage() {
  const [tab, setTab] = useState<"logs" | "metrics" | "traces">("logs");
  const [level, setLevel] = useState("ALL");
  const [traceFilter, setTraceFilter] = useState("");
  const [logSearch, setLogSearch] = useState("");

  const filteredLogs = DEMO_LOGS.filter((l) => {
    const okLvl = level === "ALL" || l.level === level;
    const okTrace = !traceFilter || l.traceId.includes(traceFilter);
    const okQ = !logSearch || l.message.toLowerCase().includes(logSearch.toLowerCase()) || l.serviceName.includes(logSearch.toLowerCase());
    return okLvl && okTrace && okQ;
  });

  const filteredSpans = DEMO_TRACES.filter((t) => !traceFilter || t.traceId.includes(traceFilter));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Observability Explorer</h1>
          <p className="text-xs text-text-secondary">
            Unified logs, metrics, and distributed trace waterfalls correlated by trace ID.
          </p>
        </div>
        <div className="flex rounded-md border border-border bg-surface p-0.5 text-xs">
          {(["logs", "metrics", "traces"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded px-3 py-1 font-medium capitalize transition-colors ${
                tab === t ? "bg-accent-violet text-white" : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Correlation Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <Input
            placeholder="Correlate by trace ID (e.g. tr-9a81f2c4)"
            value={traceFilter}
            onChange={(e) => setTraceFilter(e.target.value)}
            className="w-64 font-mono"
          />
          {tab === "logs" && (
            <>
              <Input
                placeholder="Search log message or service..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="flex-1 min-w-[200px]"
              />
              <Select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="ALL">All Levels</option>
                <option value="ERROR">ERROR</option>
                <option value="WARN">WARN</option>
                <option value="INFO">INFO</option>
              </Select>
            </>
          )}
        </CardContent>
      </Card>

      {tab === "logs" && (
        <Card>
          <CardHeader><CardTitle>Logs Explorer ({filteredLogs.length})</CardTitle></CardHeader>
          <div className="divide-y divide-border font-mono text-[11px]">
            {filteredLogs.map((l) => (
              <div key={l.id} className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3">
                <Badge
                  className={
                    l.level === "ERROR"
                      ? "border-red-500/40 bg-red-500/15 text-red-400"
                      : l.level === "WARN"
                      ? "border-amber-500/40 bg-amber-500/15 text-amber-400"
                      : "border-cyan-500/40 bg-cyan-500/10 text-cyan-400"
                  }
                >
                  {l.level}
                </Badge>
                <span className="w-36 shrink-0 text-accent-cyan">{l.serviceName}</span>
                <button
                  className="w-28 shrink-0 text-left text-accent-violet-soft hover:underline"
                  onClick={() => {
                    setTraceFilter(l.traceId);
                    setTab("traces");
                  }}
                >
                  {l.traceId}
                </button>
                <span className="flex-1 text-text-primary">{l.message}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "metrics" && (
        <Card>
          <CardHeader><CardTitle>Metrics Explorer — Latency &amp; Availability</CardTitle></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DEMO_TREND_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="time" stroke="#6e7b94" fontSize={11} />
                <YAxis stroke="#6e7b94" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--border)", fontSize: "12px" }} />
                <Area type="monotone" dataKey="latencyP95" name="p95 Latency (ms)" stroke="#8b5cf6" fill="rgba(139,92,246,0.25)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {tab === "traces" && (
        <Card>
          <CardHeader>
            <CardTitle>Distributed Trace Waterfall</CardTitle>
            <span className="font-mono text-[10px] text-accent-cyan">Total duration: 1,840ms</span>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {filteredSpans.map((sp) => (
              <div key={sp.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                <div className="col-span-4 truncate font-mono text-[11px]">
                  <span className="text-accent-cyan">{sp.serviceName}</span>
                  <span className="ml-1.5 text-text-muted">{sp.operationName}</span>
                </div>
                <div className="col-span-6 relative h-5 rounded bg-surface-elevated overflow-hidden">
                  <div
                    className={`absolute top-0 h-full rounded ${sp.statusCode === "ERROR" ? "bg-red-500/75" : "bg-accent-violet/75"}`}
                    style={{
                      left: `${(sp.startOffsetMs / 1840) * 100}%`,
                      width: `${Math.max(2, (sp.durationMs / 1840) * 100)}%`,
                    }}
                  />
                </div>
                <div className="col-span-2 text-right font-mono text-[11px] tabular-nums">
                  {sp.durationMs}ms {sp.statusCode === "ERROR" && <span className="text-red-400">ERR</span>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
