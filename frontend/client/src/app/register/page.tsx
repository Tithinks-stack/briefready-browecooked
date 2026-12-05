"use client";

import React, { Suspense, useState } from "react";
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
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { supabaseSignUp } from "@/services/supabaseClient";
import { useMidnightToast } from "@/components/ui/toast";
import { UserRole } from "@/types";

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

type RegisterValues = z.infer<typeof registerSchema>;

function UnifiedRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole: UserRole =
    searchParams.get("role") === "freelancer" ? "freelancer" : "client";

  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const { supabaseConfigured, setAuthenticatedSession, enterDemoSession } =
    useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const isClient = selectedRole === "client";

  const onSubmit = async (values: RegisterValues) => {
    setAuthError(null);
    const result = await supabaseSignUp({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
      role: selectedRole,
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
        title: `${isClient ? "Client" : "Freelancer"} account created`,
        description: "Redirecting to your workspace.",
        variant: "success",
      });
      router.push(
        result.session.role === "freelancer"
          ? "/freelancer/dashboard"
          : "/client/dashboard"
      );
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center midnight-ambient px-4 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Entry Page</span>
          </Link>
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
            {isClient ? "Sign up as Client" : "Sign up as Freelancer"}
          </h1>
          <p className="text-xs text-[var(--br-muted)]">
            Your selected role is stored authoritatively in your BriefReady Supabase profile.
          </p>
        </div>

        {/* Persona Switcher */}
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
                ? "bg-[#8B9CFF] text-[#080D1A]"
                : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Client Account</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedRole("freelancer");
              setAuthError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              !isClient
                ? "bg-[#A78BFA] text-[#080D1A]"
                : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Freelancer Account</span>
          </button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Create {isClient ? "Client" : "Freelancer"} Account
            </CardTitle>
            <CardDescription>
              Powered by Supabase Auth · Real accounts are strictly separated from judging demo sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {needsConfirmation ? (
              <div className="space-y-4 rounded-xl border border-[#34D399]/35 bg-[#34D399]/10 p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#34D399]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Check your inbox to verify your email</span>
                </div>
                <p className="text-[var(--br-muted)] leading-relaxed">
                  Your {isClient ? "Client" : "Freelancer"} account has been created in
                  Supabase Auth. Confirm your email link, then sign in.
                </p>
                <Button asChild className="w-full">
                  <Link href={`/login?role=${selectedRole}`}>Go to Sign In</Link>
                </Button>
              </div>
            ) : (
              <>
                {!supabaseConfigured && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/[0.08] p-3 text-xs text-[var(--br-text)]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                    <p className="text-[var(--br-muted)] leading-relaxed">
                      <strong className="text-[var(--br-text)]">Supabase Auth not configured:</strong>{" "}
                      New account registration requires{" "}
                      <code className="text-[var(--br-text)]">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                      and{" "}
                      <code className="text-[var(--br-text)]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
                      Judges can test immediately using the restricted demo button below.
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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name</Label>
                      <div className="relative">
                        <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                        <Input
                          id="fullName"
                          placeholder={isClient ? "Elena Vance" : "Marcus Lindqvist"}
                          className="pl-10"
                          {...register("fullName")}
                        />
                      </div>
                      {errors.fullName && (
                        <p className="text-xs text-[#FB7185]">{errors.fullName.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="companyOrTitle">
                        {isClient ? "Company / Organization" : "Professional Title"}
                      </Label>
                      <div className="relative">
                        {isClient ? (
                          <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                        ) : (
                          <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                        )}
                        <Input
                          id="companyOrTitle"
                          placeholder={
                            isClient ? "Meridian Labs" : "Principal Frontend Engineer"
                          }
                          className="pl-10"
                          {...register("companyOrTitle")}
                        />
                      </div>
                      {errors.companyOrTitle && (
                        <p className="text-xs text-[#FB7185]">
                          {errors.companyOrTitle.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email Address</Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder={
                          isClient ? "you@company.com" : "specialist@studio.dev"
                        }
                        className="pl-10"
                        {...register("email")}
                      />
                    </div>
                    {errors.email && (
                      <p className="text-xs text-[#FB7185]">{errors.email.message}</p>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="reg-password">Password</Label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                        <Input
                          id="reg-password"
                          type="password"
                          placeholder="Min. 8 characters"
                          className="pl-10"
                          {...register("password")}
                        />
                      </div>
                      {errors.password && (
                        <p className="text-xs text-[#FB7185]">{errors.password.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-confirm">Confirm Password</Label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                        <Input
                          id="reg-confirm"
                          type="password"
                          placeholder="Repeat password"
                          className="pl-10"
                          {...register("confirmPassword")}
                        />
                      </div>
                      {errors.confirmPassword && (
                        <p className="text-xs text-[#FB7185]">
                          {errors.confirmPassword.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting || !supabaseConfigured}
                  >
                    <span>
                      {isSubmitting
                        ? "Creating account..."
                        : isClient
                          ? "Sign Up as Client"
                          : "Sign Up as Freelancer"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[var(--br-border)]" />
                  <span className="mx-3 text-[11px] text-[var(--br-muted)]">
                    Or Explore Judging Demo
                  </span>
                  <div className="flex-grow border-t border-[var(--br-border)]" />
                </div>

                <Button
                  type="button"
                  variant="glass"
                  className="w-full"
                  onClick={() => {
                    enterDemoSession(selectedRole);
                    router.push(
                      selectedRole === "client"
                        ? "/client/dashboard"
                        : "/freelancer/dashboard"
                    );
                  }}
                >
                  <ShieldCheck className="h-4 w-4 text-[#34D399]" />
                  <span>
                    Explore Demo as {isClient ? "Client" : "Freelancer"} (For Judging)
                  </span>
                </Button>
              </>
            )}

            <p className="text-center text-xs text-[var(--br-muted)]">
              Already have a BriefReady account?{" "}
              <Link
                href={`/login?role=${selectedRole}`}
                className="font-medium text-[var(--br-accent)] hover:underline"
              >
                Login as {isClient ? "Client" : "Freelancer"}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function UnifiedRegisterPage() {
  return (
    <Suspense fallback={null}>
      <UnifiedRegisterContent />
    </Suspense>
  );
}
