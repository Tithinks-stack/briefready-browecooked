"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseResetPassword, isSupabaseConfigured } from "@/services/supabaseClient";

const forgotSchema = z.object({
  email: z.string().email("Enter the email associated with your BriefReady account"),
});

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const role = searchParams.get("role") === "freelancer" ? "freelancer" : "client";
  const supabaseConfigured = isSupabaseConfigured();

  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (data: z.infer<typeof forgotSchema>) => {
    setErrorMsg(null);
    const res = await supabaseResetPassword(data.email);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    setSubmittedEmail(data.email);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center midnight-ambient px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div
            style={{
              background:
                "linear-gradient(135deg, var(--br-accent), var(--br-accent-2))",
            }}
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#080D1A]"
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-[var(--br-text)]">
            Account Password Recovery
          </h1>
          <p className="text-xs text-[var(--br-muted)]">
            BriefReady Unified Supabase Auth
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reset Password</CardTitle>
            <CardDescription>
              Enter your account email and Supabase Auth will dispatch a secure password reset link.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!supabaseConfigured && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/[0.08] p-3 text-xs text-[var(--br-muted)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                <span>
                  Supabase Auth is not configured in this environment. Set Supabase
                  environment variables to enable email password recovery.
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 p-3 text-xs text-[#FB7185]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {submittedEmail ? (
              <div className="space-y-4 rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 p-4 text-sm">
                <div className="flex items-center gap-2 font-semibold text-[#34D399]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Reset Email Dispatched</span>
                </div>
                <p className="text-xs text-[var(--br-muted)] leading-relaxed">
                  If an account exists for{" "}
                  <span className="font-medium text-[var(--br-text)]">{submittedEmail}</span>,
                  a password reset email has been sent via Supabase Auth.
                </p>
                <Button asChild variant="glass" className="w-full">
                  <Link href={`/login?role=${role}`}>Return to Sign In</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-email">Account Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="you@company.com"
                      className="pl-10"
                      {...register("email")}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-[#FB7185]">{errors.email.message}</p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting || !supabaseConfigured}
                >
                  {isSubmitting ? "Sending..." : "Send Reset Link"}
                </Button>
              </form>
            )}

            <div className="pt-1 text-center">
              <Link
                href={`/login?role=${role}`}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
