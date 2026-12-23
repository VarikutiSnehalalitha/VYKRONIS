"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BrainCircuit, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button, Card, CardContent, Input } from "@/components/ui/primitives";
import { apiClient } from "@/lib/api-client";
import { useAppStore } from "@/store/app-store";

const loginSchema = z.object({
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { enterDemoSession, setUser, setDemoMode } = useAppStore();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    setError(null);
    try {
      const res = await apiClient.request<{
        accessToken: string;
        refreshToken: string;
        user: {
          id: string;
          email: string;
          fullName: string;
          organizationId: string;
          organizationName: string;
          roles: string[];
          permissions: string[];
        };
      }>("/auth/login", { method: "POST", body: JSON.stringify(values) });
      apiClient.setTokens(res.accessToken, res.refreshToken);
      setDemoMode(false);
      setUser(res.user);
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed. Backend unreachable or invalid credentials.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-accent-violet/50 bg-accent-violet/15 text-accent-violet-soft">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-[0.16em]">VYKRONIS</h1>
          <p className="mt-1 text-xs text-text-secondary">
            Autonomous AI Incident Response &amp; Application Reliability Intelligence
          </p>
        </div>

        <Card>
          <CardContent className="space-y-4 p-6">
            <div>
              <h2 className="text-sm font-semibold">Sign in to Command Center</h2>
              <p className="text-xs text-text-muted">Multi-tenant enterprise SSO or email credentials</p>
            </div>

            {error && (
              <div className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-text-secondary">Work Email</label>
                <Input type="email" placeholder="sre@company.com" {...register("email")} />
                {errors.email && <p className="mt-1 text-[11px] text-red-400">{errors.email.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-text-secondary">Password</label>
                <Input type="password" placeholder="••••••••••" {...register("password")} />
                {errors.password && <p className="mt-1 text-[11px] text-red-400">{errors.password.message}</p>}
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                {isSubmitting ? "Authenticating..." : "Sign In"}
              </Button>
            </form>

            <div className="relative py-1">
              <div className="border-t border-border" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface px-2 text-[10px] uppercase text-text-muted">
                or
              </span>
            </div>

            <Button
              variant="secondary"
              className="w-full"
              size="lg"
              onClick={() => {
                enterDemoSession();
                router.push("/");
              }}
            >
              <ShieldCheck className="h-4 w-4 text-accent-cyan" />
              Launch Labeled Demo Environment
            </Button>

            <div className="text-center text-xs text-text-muted">
              New organization?{" "}
              <Link href="/register" className="text-accent-cyan hover:underline">
                Register tenant
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
