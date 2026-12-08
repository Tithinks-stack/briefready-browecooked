"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Lock,
  Mail,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { BriefReadyLogo } from "@/components/shared/BriefReadyLogo";
import { DemoAccessPanel } from "@/components/auth/DemoAccessPanel";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { supabaseSignIn, supabaseSignUp } from "@/services/supabaseClient";
import { useMidnightToast } from "@/components/ui/toast";
import { resolveDestinationForSession } from "@/lib/demoAccounts";
import { warmRoutes } from "@/lib/routeWarmup";
import { UserRole } from "@/types";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const registerSchema = z
  .object({
    fullName: z.string().min(2, "Enter your full name"),
    companyOrTitle: z.string().min(2, "Required"),
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

function CommonLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const initialMode: "login" | "register" | "demo" =
    modeParam === "register"
      ? "register"
      : modeParam === "demo"
        ? "demo"
        : "login";
  const initialRole: UserRole =
    searchParams.get("role") === "freelancer" ? "freelancer" : "client";

  const [authMode, setAuthMode] = useState<"login" | "register" | "demo">(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const { supabaseConfigured, setAuthenticatedSession } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  useEffect(() => {
    return warmRoutes(
      router,
      [
        "/client/dashboard",
        "/freelancer/dashboard",
        "/freelancer/onboarding",
        "/admin/freelancers",
        "/demo",
      ],
      { staggerMs: 60, maxConcurrent: 1 }
    );
  }, [router]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const isClient = selectedRole === "client";

  const onLoginSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const result = await supabaseSignIn(values.email, values.password);
    if (result.error || !result.session) {
      setAuthError(result.error || "Sign-in failed.");
      return;
    }

    await setAuthenticatedSession(result.session);
    const dest = resolveDestinationForSession(result.session);

    notify({
      title: `Signed in as ${
        result.session.role === "admin"
          ? "Administrator"
          : result.session.role === "freelancer"
            ? "Developer / Freelancer"
            : "Client"
      }`,
      description: `Welcome back, ${result.session.displayName}. Redirecting to your workspace.`,
      variant: "success",
    });
    router.push(dest);
  };

  const onRegisterSubmit = async (values: RegisterValues) => {
    setAuthError(null);
    const result = await supabaseSignUp({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
      role: selectedRole === "freelancer" ? "freelancer" : "client",
      companyOrTitle: values.companyOrTitle,
    });

    if (result.error) {
      setAuthError(result.error);
      return;
    }

    if (result.needsEmailConfirmation) {
      setNeedsConfirmation(true);
      return;
    }

    if (result.session) {
      setAuthenticatedSession(result.session);
      notify({
        title: `${isClient ? "Client" : "Developer / Freelancer"} account created`,
        description:
          result.session.role === "freelancer"
            ? "Complete your freelancer onboarding profile to unlock the workspace."
            : "Redirecting to your workspace.",
        variant: "success",
      });
      router.push(
        result.session.role === "freelancer"
          ? "/freelancer/onboarding"
          : "/client/dashboard"
      );
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col midnight-ambient px-4 py-6 sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Landing Page</span>
        </Link>
        <ThemeSelector />
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center text-center space-y-2.5">
            <BriefReadyLogo className="h-9 sm:h-10" priority />
            <h1 className="text-2xl font-bold tracking-tight text-[var(--br-text)]">
              Unlock Your Workspace
            </h1>
            <p className="text-xs text-[var(--br-muted)]">
              Sign in or create an account for Clients &amp; Developers
            </p>
          </div>

          {/* Login / Registration / Demo Mode Switcher */}
          <div
            style={{
              borderColor: "var(--br-border)",
              backgroundColor: "var(--br-surface)",
            }}
            className="grid grid-cols-3 gap-1 rounded-xl border p-1"
          >
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError(null);
                setNeedsConfirmation(false);
              }}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                authMode === "login"
                  ? "bg-[var(--br-accent)] text-[#080D1A]"
                  : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setAuthError(null);
                setNeedsConfirmation(false);
              }}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                authMode === "register"
                  ? "bg-[var(--br-accent-2)] text-[#080D1A]"
                  : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
              }`}
            >
              Registration
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("demo");
                setAuthError(null);
                setNeedsConfirmation(false);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                authMode === "demo"
                  ? "bg-gradient-to-r from-[var(--br-accent)] to-[var(--br-accent-2)] text-[#080D1A] font-semibold"
                  : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Demo</span>
            </button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {authMode === "login"
                  ? "Account Sign In"
                  : authMode === "demo"
                    ? "Live Demo Accounts"
                    : isClient
                      ? "Create Client Account"
                      : "Create Developer / Freelancer Account"}
              </CardTitle>
              <CardDescription>
                {authMode === "login"
                  ? "Enter your email and password. You will be routed automatically to your Client or Developer workspace."
                  : authMode === "demo"
                    ? "Launch a preloaded Client or Freelancer account to view existing projects and live dashboard data."
                    : "Choose your role and create your account to access your workspace."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {!supabaseConfigured && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/[0.08] p-3 text-xs text-[var(--br-text)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                  <p className="text-[var(--br-muted)] leading-relaxed">
                    <strong className="text-[var(--br-text)]">Supabase Auth not configured:</strong>{" "}
                    Real account sign-in and registration activate once{" "}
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

              {authMode === "login" ? (
                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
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
                        {...loginForm.register("email")}
                      />
                    </div>
                    {loginForm.formState.errors.email && (
                      <p className="text-xs text-[#FB7185]">
                        {loginForm.formState.errors.email.message}
                      </p>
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
                        {...loginForm.register("password")}
                      />
                    </div>
                    {loginForm.formState.errors.password && (
                      <p className="text-xs text-[#FB7185]">
                        {loginForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={loginForm.formState.isSubmitting || !supabaseConfigured}
                  >
                    <span>
                      {loginForm.formState.isSubmitting ? "Signing in..." : "Sign In"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>

                  <p className="text-center text-xs text-[var(--br-muted)]">
                    New here?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setAuthError(null);
                      }}
                      className="font-medium text-[var(--br-accent)] hover:underline"
                    >
                      Register a Client or Developer account
                    </button>
                  </p>

                  <DemoAccessPanel variant="compact" />
                </form>
              ) : authMode === "demo" ? (
                <div className="space-y-4">
                  <DemoAccessPanel
                    variant="full"
                    columns={1}
                    showDemoPageLink={false}
                  />
                  <div className="flex items-center justify-between text-xs text-[var(--br-muted)]">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setAuthError(null);
                      }}
                      className="font-medium text-[var(--br-accent)] hover:underline"
                    >
                      &larr; Back to Email Sign In
                    </button>
                    <Link
                      href="/demo"
                      className="font-medium text-[var(--br-accent)] hover:underline"
                    >
                      Open Standalone Demo Page &rarr;
                    </Link>
                  </div>
                </div>
              ) : needsConfirmation ? (
                <div className="space-y-3 rounded-xl border border-[#34D399]/35 bg-[#34D399]/[0.08] p-4 text-xs text-[var(--br-text)]">
                  <div className="flex items-center gap-2 font-semibold text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Check Your Inbox to Confirm Email</span>
                  </div>
                  <p className="text-[var(--br-muted)] leading-relaxed">
                    Supabase sent a confirmation email. Once verified, sign in above and you
                    will be routed directly to your{" "}
                    {isClient ? "Client" : "Developer / Freelancer"} workspace.
                  </p>
                  <Button
                    type="button"
                    variant="glass"
                    className="w-full"
                    onClick={() => {
                      setNeedsConfirmation(false);
                      setAuthMode("login");
                    }}
                  >
                    Back to Sign In
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
                  className="space-y-4"
                >
                  {/* Role Switcher */}
                  <div
                    style={{
                      borderColor: "var(--br-border)",
                      backgroundColor: "var(--br-surface)",
                    }}
                    className="grid grid-cols-2 gap-1 rounded-xl border p-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole("client");
                        setAuthError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        isClient
                          ? "bg-[var(--br-accent)] text-[#080D1A]"
                          : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      <span>Client</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole("freelancer");
                        setAuthError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        !isClient
                          ? "bg-[var(--br-accent-2)] text-[#080D1A]"
                          : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
                      }`}
                    >
                      <Briefcase className="h-3.5 w-3.5" />
                      <span>Developer / Freelancer</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-fullName">Full Name</Label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                      <Input
                        id="reg-fullName"
                        placeholder={isClient ? "Enter your full name" : "Enter your full name"}
                        className="pl-10"
                        {...registerForm.register("fullName")}
                      />
                    </div>
                    {registerForm.formState.errors.fullName && (
                      <p className="text-xs text-[#FB7185]">
                        {registerForm.formState.errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-companyOrTitle">
                      {isClient ? "Company / Organization" : "Primary Specialty"}
                    </Label>
                    <Input
                      id="reg-companyOrTitle"
                      placeholder={
                        isClient
                          ? "Your company or team name"
                          : "e.g., Full-Stack Product Engineer"
                      }
                      {...registerForm.register("companyOrTitle")}
                    />
                    {registerForm.formState.errors.companyOrTitle && (
                      <p className="text-xs text-[#FB7185]">
                        {registerForm.formState.errors.companyOrTitle.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Work Email</Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="you@company.com"
                        className="pl-10"
                        {...registerForm.register("email")}
                      />
                    </div>
                    {registerForm.formState.errors.email && (
                      <p className="text-xs text-[#FB7185]">
                        {registerForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="reg-password">Password</Label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                        <Input
                          id="reg-password"
                          type="password"
                          placeholder="Min. 8 chars"
                          className="pl-10"
                          {...registerForm.register("password")}
                        />
                      </div>
                      {registerForm.formState.errors.password && (
                        <p className="text-xs text-[#FB7185]">
                          {registerForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-confirm">Confirm</Label>
                      <Input
                        id="reg-confirm"
                        type="password"
                        placeholder="Re-enter"
                        {...registerForm.register("confirmPassword")}
                      />
                      {registerForm.formState.errors.confirmPassword && (
                        <p className="text-xs text-[#FB7185]">
                          {registerForm.formState.errors.confirmPassword.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={registerForm.formState.isSubmitting || !supabaseConfigured}
                  >
                    <span>
                      {registerForm.formState.isSubmitting
                        ? "Creating account..."
                        : isClient
                          ? "Sign Up as Client"
                          : "Sign Up as Developer / Freelancer"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>

                  <p className="text-center text-xs text-[var(--br-muted)]">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setAuthError(null);
                      }}
                      className="font-medium text-[var(--br-accent)] hover:underline"
                    >
                      Sign In
                    </button>
                  </p>
                </form>
              )}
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
