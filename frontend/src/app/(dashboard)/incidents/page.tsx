"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, X } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { DEMO_SERVICES } from "@/lib/demo-data";
import { formatDuration, formatRelativeTime } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  SeverityBadge,
} from "@/components/ui/primitives";

const createSchema = z.object({
  title: z.string().min(5, "Provide a descriptive incident title"),
  description: z.string().min(5, "Description is required"),
  severity: z.enum(["P1", "P2", "P3", "P4"]),
  serviceName: z.string().min(1),
  scenarioType: z.string().min(1),
});
type CreateForm = z.infer<typeof createSchema>;

export default function IncidentsPage() {
  const { incidents, createIncident, updateIncidentStatus } = useAppStore();
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [serviceFilter, setServiceFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { severity: "P2", serviceName: "checkout-service", scenarioType: "API_LATENCY_SPIKE" },
  });

  const filtered = incidents.filter((inc) => {
    const q = search.toLowerCase();
    const matchesQ = !q || inc.title.toLowerCase().includes(q) || inc.incidentKey.toLowerCase().includes(q) || inc.serviceName.toLowerCase().includes(q);
    const matchesSev = severityFilter === "ALL" || inc.severity === severityFilter;
    const matchesStatus = statusFilter === "ALL" || inc.status === statusFilter;
    const matchesSvc = serviceFilter === "ALL" || inc.serviceName === serviceFilter;
    return matchesQ && matchesSev && matchesStatus && matchesSvc;
  });

  const onCreate = (values: CreateForm) => {
    createIncident(values);
    reset();
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Incident Management</h1>
          <p className="text-xs text-text-secondary">
            {filtered.length} of {incidents.length} incidents matching active filters
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Create Incident
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-text-muted" />
            <Input
              placeholder="Search key, title, or service..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} aria-label="Filter severity">
            <option value="ALL">All Severities</option>
            <option value="P1">P1 Critical</option>
            <option value="P2">P2 High</option>
            <option value="P3">P3 Medium</option>
            <option value="P4">P4 Low</option>
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
            <option value="ALL">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
            <option value="INVESTIGATING">INVESTIGATING</option>
            <option value="MITIGATING">MITIGATING</option>
            <option value="ESCALATED">ESCALATED</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
          </Select>
          <Select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} aria-label="Filter service">
            <option value="ALL">All Services</option>
            {DEMO_SERVICES.map((s) => (
              <option key={s.id} value={s.name}>{s.name}</option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-elevated text-[10px] uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-4 py-2.5">Key</th>
                <th className="px-4 py-2.5">Severity</th>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Service</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Assignee</th>
                <th className="px-4 py-2.5">MTTD / MTTR</th>
                <th className="px-4 py-2.5">Detected</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((inc) => (
                <tr key={inc.id} className="hover:bg-surface-elevated/60">
                  <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-accent-cyan">
                    <Link href={`/incidents/${inc.id}`} className="hover:underline">
                      {inc.incidentKey}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5"><SeverityBadge severity={inc.severity} /></td>
                  <td className="px-4 py-2.5 max-w-[300px]">
                    <Link href={`/incidents/${inc.id}`} className="font-medium hover:text-accent-violet-soft">
                      {inc.title}
                    </Link>
                    {inc.isSynthetic && (
                      <span className="ml-1.5 rounded border border-cyan-500/30 bg-cyan-500/10 px-1 text-[9px] text-cyan-500">
                        DEMO
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-text-secondary">{inc.serviceName}</td>
                  <td className="px-4 py-2.5">
                    <Badge className="border-border bg-surface-elevated text-text-secondary">{inc.status}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary">{inc.assigneeName}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] tabular-nums text-text-secondary">
                    {formatDuration(inc.mttdSeconds)} / {formatDuration(inc.mttrSeconds)}
                  </td>
                  <td className="px-4 py-2.5 text-text-muted">{formatRelativeTime(inc.detectedAt)}</td>
                  <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                    {inc.status === "OPEN" && (
                      <Button variant="secondary" size="sm" onClick={() => updateIncidentStatus(inc.id, "ACKNOWLEDGED")}>
                        Ack
                      </Button>
                    )}
                    {!["RESOLVED", "CLOSED"].includes(inc.status) && (
                      <Button variant="ghost" size="sm" onClick={() => updateIncidentStatus(inc.id, "RESOLVED", "Resolved via table action")}>
                        Resolve
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-text-muted">
                    No incidents match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Incident Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Create New Incident</CardTitle>
              <button onClick={() => setModalOpen(false)} aria-label="Close modal" className="text-text-muted hover:text-text-primary">
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onCreate)} className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] text-text-secondary">Title</label>
                  <Input {...register("title")} placeholder="Elevated latency on checkout endpoint" />
                  {errors.title && <p className="mt-1 text-[11px] text-red-400">{errors.title.message}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-text-secondary">Description</label>
                  <Input {...register("description")} placeholder="Observed p95 latency > 1500ms across pods" />
                  {errors.description && <p className="mt-1 text-[11px] text-red-400">{errors.description.message}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-text-secondary">Severity</label>
                    <Select {...register("severity")} className="w-full">
                      <option value="P1">P1 Critical</option>
                      <option value="P2">P2 High</option>
                      <option value="P3">P3 Medium</option>
                      <option value="P4">P4 Low</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-text-secondary">Affected Service</label>
                    <Select {...register("serviceName")} className="w-full">
                      {DEMO_SERVICES.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-text-secondary">Scenario Category</label>
                  <Select {...register("scenarioType")} className="w-full">
                    <option value="API_LATENCY_SPIKE">API Latency Spike</option>
                    <option value="DB_CONNECTION_EXHAUSTION">DB Connection Exhaustion</option>
                    <option value="MEMORY_LEAK">Memory Leak</option>
                    <option value="FAILED_DEPLOYMENT">Failed Deployment</option>
                    <option value="HTTP_500_SPIKE">HTTP 500 Spike</option>
                    <option value="K8S_POD_RESTART_LOOP">K8s Pod Restart Loop</option>
                    <option value="TRAFFIC_SPIKE">Traffic Spike</option>
                  </Select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
                  <Button type="submit">Create Incident</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
