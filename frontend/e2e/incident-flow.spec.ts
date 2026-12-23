import { expect, test } from "@playwright/test";

test("end-to-end demo command center flow", async ({ page }) => {
  await page.goto("http://localhost:3000/");
  await expect(page.getByText("Operations Command Center")).toBeVisible();
  await expect(page.getByText("DEMO DATA MODE")).toBeVisible();

  await page.getByRole("link", { name: "Incidents" }).click();
  await expect(page.getByText("Incident Management")).toBeVisible();
  await expect(page.getByText("INC-0001")).toBeVisible();

  await page.getByRole("link", { name: "AI Investigations" }).click();
  await expect(page.getByText("AI Investigation Center")).toBeVisible();
  await expect(page.getByText("LangGraph Agent Execution Timeline")).toBeVisible();

  await page.getByRole("link", { name: "Remediation Center" }).click();
  await expect(page.getByText("Remediation Safety Center")).toBeVisible();
  await expect(page.getByText("Allowlisted Templates:")).toBeVisible();
});
