"use client";

import { useState } from "react";
import { Plug, RefreshCw } from "lucide-react";
import { DEMO_INTEGRATIONS } from "@/lib/demo-data";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function IntegrationsPage() {
  const [tested, setTested] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Integrations &amp; Notifications</h1>
        <p className="text-xs text-text-secondary">
          Secrets are encrypted at rest with AES-256-GCM envelope encryption. Never stored in plaintext.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {DEMO_INTEGRATIONS.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-accent-cyan" />
                <CardTitle>{item.category}</CardTitle>
              </div>
              <Badge
                className={
                  item.status === "CONNECTED"
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                    : item.status === "CONFIGURED"
                    ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-400"
                    : "border-amber-500/40 bg-amber-500/15 text-amber-400"
                }
              >
                {item.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <div className="text-sm font-semibold">{item.name}</div>
                <div className="font-mono text-[10px] text-text-muted">{item.provider}</div>
              </div>
              <p className="text-text-secondary">{tested[item.id] || item.lastTestMsg}</p>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() =>
                  setTested((prev) => ({
                    ...prev,
                    [item.id]: `Connectivity probe verified at ${new Date().toLocaleTimeString()} (DEMO check).`,
                  }))
                }
              >
                <RefreshCw className="h-3.5 w-3.5" /> Test Connection
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
