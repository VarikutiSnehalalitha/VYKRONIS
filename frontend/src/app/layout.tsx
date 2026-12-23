import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "VYKRONIS — Autonomous AI Incident Response & Reliability Intelligence",
  description: "Enterprise AIOps platform for real-time monitoring, LangGraph root-cause investigation, and policy-gated remediation.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
