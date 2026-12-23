import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EvidenceClassBadge, RiskBadge, SeverityBadge } from "@/components/ui/primitives";

describe("VYKRONIS Enterprise UI Badges", () => {
  it("renders severity, risk, and evidence classification badges accurately", () => {
    render(
      <div>
        <SeverityBadge severity="P1" />
        <RiskBadge risk="CRITICAL" />
        <EvidenceClassBadge classification="OBSERVED_FACT" />
        <EvidenceClassBadge classification="AI_HYPOTHESIS" />
      </div>
    );
    expect(screen.getByText("P1")).toBeInTheDocument();
    expect(screen.getByText("CRITICAL RISK")).toBeInTheDocument();
    expect(screen.getByText("OBSERVED FACT")).toBeInTheDocument();
    expect(screen.getByText("AI HYPOTHESIS")).toBeInTheDocument();
  });
});
