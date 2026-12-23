"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BrainCircuit } from "lucide-react";
import { useState } from "react";
import { Button, Card, CardContent, Input } from "@/components/ui/primitives";
import { apiClient } from "@/lib/api-client";
import { useAppStore } from "@/store/app-store";

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  organizationName: z.string().min(2, "Organization name is required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(10, "Password must be at least 10 characters"),
});
type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { setUser, setDemoMode } = useAppStore();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterForm) => {
    setError(null);
    try {
      const res = await apiClient.request<{ accessToken: string; refreshToken: string; user: any }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(values),
      });
      apiClient.setTokens(res.accessToken, res.refreshToken);
      setDemoMode(false);
      setUser(res.user);
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <BrainCircuit className="h-5 w-5 text-accent-violet-soft" />
            <h1 className="text-sm font-bold tracking-wider">Create VYKRONIS Organization</h1>
          </div>
          {error && <div className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</div>}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] text-text-secondary">Full Name</label>
              <Input {...register("fullName")} placeholder="Elena Vance" />
              {errors.fullName && <p className="mt-1 text-[11px] text-red-400">{errors.fullName.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-text-secondary">Organization Name</label>
              <Input {...register("organizationName")} placeholder="Acme Cloud Corp" />
              {errors.organizationName && <p className="mt-1 text-[11px] text-red-400">{errors.organizationName.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-text-secondary">Work Email</label>
              <Input type="email" {...register("email")} placeholder="admin@acme.com" />
              {errors.email && <p className="mt-1 text-[11px] text-red-400">{errors.email.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-text-secondary">Password (min 10 chars)</label>
              <Input type="password" {...register("password")} placeholder="••••••••••••" />
              {errors.password && <p className="mt-1 text-[11px] text-red-400">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? "Provisioning tenant..." : "Create Tenant"}
            </Button>
          </form>
          <p className="text-center text-xs text-text-muted">
            Already registered? <Link href="/login" className="text-accent-cyan hover:underline">Sign in</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
