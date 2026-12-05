"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { supabaseSignIn } from "@/services/supabaseClient";
import { useMidnightToast } from "@/components/ui/toast";
import { UserRole } from "@/types";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function CommonLoginContent() {
  const router = useRouter();
  const [authError, setAuthError] = useState<string | null>(null);
  const { supabaseConfigured, setAuthenticatedSession, enterDemoSession } =
    useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const result = await supabaseSignIn(values.email, values.password);
    if (result.error || !result.session) {
      setAuthError(result.error || "Sign-in failed.");
      return;
    }

    setAuthenticatedSession(result.session);
    const dest =
      result.session.role === "freelancer"
        ? "/freelancer/dashboard"
        : "/client/dashboard";

    notify({
      title: `Signed in as ${result.session.role === "freelancer" ? "Developer / Freelancer" : "Client"}`,
      description: `Welcome back, ${result.session.displayName}. Redirecting to your workspace.`,
      variant: "success",
    });
    router.push(dest);
  };

  const handleDemoAccess = (role: UserRole) => {
    enterDemoSession(role);
    notify({
      title: `Judging Demo started (${role === "client" ? "Client" : "Developer / Freelancer"})`,
      description:
        role === "client"
          ? "Exploring shared project as Elena Vance."
          : "Exploring shared project as Marcus Lindqvist.",
      variant: "success",
    });
    router.push(role === "client" ? "/client/dashboard" : "/freelancer/dashboard");
  };

  return (
    <div className="relative flex min-h-screen flex-col midnight-ambient px-4 py-6 sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Entry Page</span>
        </Link>
        <ThemeSelector />
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div
              style={{
                background:
                  "linear-gradient(135deg, var(--br-accent), var(--br-accent-2))",
              }}
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#080D1A]"
            >
              <Sparkles className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--br-text)]">
              Sign In to BriefReady
            </h1>
            <p className="text-xs text-[var(--br-muted)]">
              One common sign-in for Clients &amp; Developers · Automatic workspace routing via Supabase Auth
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Account Sign In</CardTitle>
              <CardDescription>
                Enter your email and password. You will be routed automatically to your Client or Developer workspace.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {!supabaseConfigured && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/[0.08] p-3 text-xs text-[var(--br-text)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                  <p className="text-[var(--br-muted)] leading-relaxed">
                    <strong className="text-[var(--br-text)]">Supabase Auth not configured:</strong>{" "}
                    Real account sign-in activates once{" "}
                    <code className="text-[var(--br-text)]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                    <code className="text-[var(--br-text)]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                    are set in <code className="text-[var(--br-text)]">frontend/client/.env.local</code>.
                  </p>
                </div>
              )}

              {authError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 p-3 text-xs text-[#FB7185]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@briefready.dev"
                      className="pl-10"
                      {...register("email")}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-[#FB7185]">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-[var(--br-accent)] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                    <Input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="pl-10"
                      {...register("password")}
                    />
                  </div>
                  {errors.password && (
                    <p className="text-xs text-[#FB7185]">{errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting || !supabaseConfigured}
                >
                  <span>{isSubmitting ? "Signing in..." : "Sign In"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[var(--br-border)]" />
                <span className="mx-3 text-[11px] text-[var(--br-muted)]">
                  Judging Demo Access (No Registration)
                </span>
                <div className="flex-grow border-t border-[var(--br-border)]" />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="glass"
                  className="w-full justify-center text-xs"
                  onClick={() => handleDemoAccess("client")}
                >
                  <Building2 className="h-3.5 w-3.5 text-[#8B9CFF]" />
                  <span>Demo Client</span>
                </Button>
                <Button
                  type="button"
                  variant="glass"
                  className="w-full justify-center text-xs"
                  onClick={() => handleDemoAccess("freelancer")}
                >
                  <Briefcase className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>Demo Developer</span>
                </Button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--br-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
                <span>Demo sessions share the Northstar sample project</span>
              </div>

              <p className="text-center text-xs text-[var(--br-muted)]">
                Need an account?{" "}
                <Link
                  href="/register"
                  className="font-medium text-[var(--br-accent)] hover:underline"
                >
                  Create a Client or Developer account
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function UnifiedLoginPage() {
  return (
    <Suspense fallback={null}>
      <CommonLoginContent />
    </Suspense>
  );
}
