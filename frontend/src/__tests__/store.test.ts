import { describe, expect, it, beforeEach } from "vitest";
import { useAppStore } from "@/store/app-store";

describe("VYKRONIS App Store & Safety Workflows", () => {
  beforeEach(() => {
    useAppStore.getState().toggleKillSwitch(false);
  });

  it("creates an incident with synthetic demo label when demo mode is active", () => {
    const initial = useAppStore.getState().incidents.length;
    const created = useAppStore.getState().createIncident({
      title: "Unit test latency anomaly",
      description: "Observed spike during Vitest verification",
      severity: "P1",
      serviceName: "checkout-service",
      scenarioType: "API_LATENCY_SPIKE",
    });
    expect(useAppStore.getState().incidents.length).toBe(initial + 1);
    expect(created.severity).toBe("P1");
    expect(created.isSynthetic).toBe(true);
  });

  it("blocks remediation execution when emergency kill switch is active", () => {
    const store = useAppStore.getState();
    store.decideRemediation("rem-1", "APPROVED");
    store.toggleKillSwitch(true, "Safety test");
    store.executeRemediation("rem-1");
    const plan = useAppStore.getState().remediations.find((r) => r.id === "rem-1");
    expect(plan?.status).toBe("APPROVED");
  });

  it("executes approved remediation when kill switch is inactive", () => {
    const store = useAppStore.getState();
    store.decideRemediation("rem-2", "APPROVED");
    store.executeRemediation("rem-2");
    const plan = useAppStore.getState().remediations.find((r) => r.id === "rem-2");
    expect(plan?.status).toBe("COMPLETED");
    expect(plan?.verificationPassed).toBe(true);
  });
});
