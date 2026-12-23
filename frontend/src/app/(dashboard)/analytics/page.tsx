"use client";

import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAppStore } from "@/store/app-store";
import { DEMO_TREND_SERIES } from "@/lib/demo-data";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

const PIE_COLORS = ["#ef4444", "#f59e0b", "#06b6d4", "#64748b"];

export default function AnalyticsPage() {
  const { incidents } = useAppStore();

  const severityCounts = ["P1", "P2", "P3", "P4"].map((sev) => ({
    name: sev,
    value: incidents.filter((i) => i.severity === sev).length,
  }));

  const exportCsv = () => {
    const header = "incident_key,title,severity,status,service,mttd_seconds,mttr_seconds\n";
    const rows = incidents
      .map((i) => `${i.incidentKey},"${i.title.replaceAll('"', '""')}",${i.severity},${i.status},${i.serviceName},${i.mttdSeconds},${i.mttrSeconds || ""}`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vykronis-analytics-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Analytics &amp; Reporting</h1>
          <p className="text-xs text-text-secondary">
            Reliability trends, severity distributions, MTTD/MTTR metrics, and remediation effectiveness.
          </p>
        </div>
        <Button onClick={exportCsv}>
          <Download className="h-3.5 w-3.5" /> Export CSV Report
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Incident Severity Distribution</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={severityCounts} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {severityCounts.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--border)", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Hourly Incident Volume</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_TREND_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="time" stroke="#6e7b94" fontSize={11} />
                <YAxis stroke="#6e7b94" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--border)", fontSize: "12px" }} />
                <Bar dataKey="incidents" fill="#06b6d4" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
