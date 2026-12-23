import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { EvidenceClassification, HealthStatus, RiskLevel, Severity } from "@/lib/types";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-accent-violet text-white hover:bg-accent-violet-soft",
        secondary: "bg-surface-elevated text-text-primary border border-border hover:bg-border/40",
        ghost: "text-text-secondary hover:text-text-primary hover:bg-surface-elevated",
        danger: "bg-status-critical text-white hover:bg-red-600",
        cyan: "bg-accent-cyan text-slate-950 hover:bg-accent-cyan-bright font-semibold",
      },
      size: {
        sm: "h-7 px-2.5 text-[11px]",
        md: "h-8 px-3",
        lg: "h-9 px-4 text-sm",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = "Button";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-md border border-border bg-surface text-text-primary", className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center justify-between border-b border-border px-4 py-3", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-xs font-semibold uppercase tracking-wider text-text-secondary", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-4", className)} {...props} />;
}

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide border",
        className
      )}
    >
      {children}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    P1: "border-red-500/40 bg-red-500/15 text-red-500 dark:text-red-400",
    P2: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400",
    P3: "border-cyan-500/40 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
    P4: "border-slate-400/40 bg-slate-500/10 text-text-secondary",
  };
  return <Badge className={styles[severity]}>{severity}</Badge>;
}

export function HealthBadge({ status }: { status: HealthStatus }) {
  const styles: Record<HealthStatus, string> = {
    HEALTHY: "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    DEGRADED: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400",
    CRITICAL: "border-red-500/40 bg-red-500/15 text-red-500 dark:text-red-400",
    MAINTENANCE: "border-violet-500/40 bg-violet-500/15 text-violet-500",
    UNKNOWN: "border-border bg-surface-elevated text-text-muted",
  };
  return <Badge className={styles[status]}>{status}</Badge>;
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const styles: Record<RiskLevel, string> = {
    LOW: "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    MEDIUM: "border-cyan-500/40 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
    HIGH: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400",
    CRITICAL: "border-red-500/40 bg-red-500/15 text-red-500 dark:text-red-400",
  };
  return <Badge className={styles[risk]}>{risk} RISK</Badge>;
}

export function EvidenceClassBadge({ classification }: { classification: EvidenceClassification }) {
  const styles: Record<EvidenceClassification, string> = {
    OBSERVED_FACT: "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    AI_HYPOTHESIS: "border-violet-500/40 bg-violet-500/15 text-violet-600 dark:text-violet-300",
    VERIFIED_CONCLUSION: "border-cyan-500/40 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300",
    UNVERIFIED_RECOMMENDATION: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400",
  };
  return <Badge className={styles[classification]}>{classification.replaceAll("_", " ")}</Badge>;
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-8 w-full rounded-md border border-border bg-surface-elevated px-2.5 text-xs text-text-primary placeholder:text-text-muted focus:border-accent-violet focus:outline-none focus:ring-1 focus:ring-accent-violet",
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-8 rounded-md border border-border bg-surface-elevated px-2.5 text-xs text-text-primary focus:border-accent-violet focus:outline-none",
        className
      )}
      {...props}
    />
  );
}
