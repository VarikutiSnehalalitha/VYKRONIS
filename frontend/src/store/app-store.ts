"use client";

import { create } from "zustand";
import {
  DEMO_INCIDENTS,
  DEMO_ORGANIZATIONS,
  DEMO_REMEDIATIONS,
  DEMO_USER,
} from "@/lib/demo-data";
import { IncidentItem, Organization, RemediationPlanItem, UserProfile } from "@/lib/types";

interface NotificationToast {
  id: string;
  title: string;
  severity: "INFO" | "WARNING" | "CRITICAL" | "SUCCESS";
  timestamp: string;
  read: boolean;
}

interface AppState {
  theme: "dark" | "light";
  demoMode: boolean;
  user: UserProfile | null;
  organizations: Organization[];
  selectedOrgId: string;
  selectedEnv: string;
  dateRange: string;
  killSwitchActive: boolean;
  killSwitchReason: string | null;
  incidents: IncidentItem[];
  remediations: RemediationPlanItem[];
  notifications: NotificationToast[];
  toggleTheme: () => void;
  setSelectedOrg: (id: string) => void;
  setSelectedEnv: (env: string) => void;
  setDateRange: (range: string) => void;
  setDemoMode: (val: boolean) => void;
  setUser: (user: UserProfile | null) => void;
  enterDemoSession: () => void;
  signOut: () => void;
  toggleKillSwitch: (active: boolean, reason?: string) => void;
  createIncident: (data: Pick<IncidentItem, "title" | "description" | "severity" | "serviceName" | "scenarioType">) => IncidentItem;
  updateIncidentStatus: (id: string, status: IncidentItem["status"], note?: string) => void;
  decideRemediation: (id: string, decision: "APPROVED" | "REJECTED") => void;
  executeRemediation: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const DEFAULT_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

export const useAppStore = create<AppState>((set, get) => ({
  theme: "dark",
  demoMode: DEFAULT_DEMO,
  user: DEFAULT_DEMO ? DEMO_USER : null,
  organizations: DEMO_ORGANIZATIONS,
  selectedOrgId: DEMO_ORGANIZATIONS[0].id,
  selectedEnv: "Production",
  dateRange: "24h",
  killSwitchActive: false,
  killSwitchReason: null,
  incidents: DEMO_INCIDENTS,
  remediations: DEMO_REMEDIATIONS,
  notifications: [
    { id: "n-1", title: "P1 INC-0001: Checkout API latency spiked to 1,840ms", severity: "CRITICAL", timestamp: "28m ago", read: false },
    { id: "n-2", title: "INV-0001 completed — awaiting human approval on rollback", severity: "WARNING", timestamp: "22m ago", read: false },
    { id: "n-3", title: "Prompt injection string blocked in untrusted log stream", severity: "WARNING", timestamp: "25m ago", read: false },
    { id: "n-4", title: "rem-3 executed & verified PASSED on ledger-writer", severity: "SUCCESS", timestamp: "2h ago", read: true },
  ],
  toggleTheme: () => set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
  setSelectedOrg: (id) => set({ selectedOrgId: id }),
  setSelectedEnv: (env) => set({ selectedEnv: env }),
  setDateRange: (range) => set({ dateRange: range }),
  setDemoMode: (val) => set({ demoMode: val }),
  setUser: (user) => set({ user }),
  enterDemoSession: () => set({ demoMode: true, user: DEMO_USER }),
  signOut: () => set({ user: null }),
  toggleKillSwitch: (active, reason) =>
    set((s) => ({
      killSwitchActive: active,
      killSwitchReason: reason || null,
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: active ? "Emergency kill switch ACTIVATED — remediations halted" : "Emergency kill switch released",
          severity: active ? "CRITICAL" : "INFO",
          timestamp: "just now",
          read: false,
        },
        ...s.notifications,
      ],
    })),
  createIncident: (data) => {
    const nextNum = get().incidents.length + 1;
    const item: IncidentItem = {
      id: `inc-${String(nextNum).padStart(4, "0")}`,
      incidentKey: `INC-${String(nextNum).padStart(4, "0")}`,
      title: data.title,
      description: data.description,
      severity: data.severity,
      status: "OPEN",
      scenarioType: data.scenarioType,
      serviceName: data.serviceName,
      applicationName: "Payments Platform",
      environment: get().selectedEnv,
      assigneeName: get().user?.fullName || "Unassigned",
      detectedAt: new Date().toISOString(),
      mttdSeconds: 12,
      isSynthetic: get().demoMode,
      tags: ["manual", data.severity.toLowerCase()],
    };
    set((s) => ({
      incidents: [item, ...s.incidents],
      notifications: [
        { id: `n-${Date.now()}`, title: `Created ${item.incidentKey}: ${item.title}`, severity: item.severity === "P1" ? "CRITICAL" : "INFO", timestamp: "just now", read: false },
        ...s.notifications,
      ],
    }));
    return item;
  },
  updateIncidentStatus: (id, status, note) =>
    set((s) => ({
      incidents: s.incidents.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status,
              resolvedAt: status === "RESOLVED" ? new Date().toISOString() : inc.resolvedAt,
              resolutionSummary: status === "RESOLVED" ? note || "Resolved via command center" : inc.resolutionSummary,
            }
          : inc
      ),
    })),
  decideRemediation: (id, decision) =>
    set((s) => ({
      remediations: s.remediations.map((r) => (r.id === id ? { ...r, status: decision } : r)),
    })),
  executeRemediation: (id) => {
    if (get().killSwitchActive) return;
    set((s) => ({
      remediations: s.remediations.map((r) =>
        r.id === id
          ? {
              ...r,
              status: "COMPLETED",
              verificationPassed: true,
              executionLogs: `[SAFE-DEMO] Executed allowlisted action ${r.actionType} on ${r.targetServiceName}. Post-action verification PASSED (error_rate=0.14%, latency_p95=136ms).`,
            }
          : r
      ),
      notifications: [
        { id: `n-${Date.now()}`, title: `Remediation ${id} executed & verified PASSED`, severity: "SUCCESS", timestamp: "just now", read: false },
        ...s.notifications,
      ],
    }));
  },
  markAllNotificationsRead: () =>
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
}));
