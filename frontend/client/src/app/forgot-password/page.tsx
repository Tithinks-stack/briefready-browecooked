"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckCircle2, Mail, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

const forgotSchema = z.object({
  email: z.string().email("Enter the email associated with your client account"),
});

export default function ForgotPasswordPage() {
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = (data: z.infer<typeof forgotSchema>) => {
    setSubmittedEmail(data.email);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080D1A] midnight-ambient px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B9CFF] to-[#A78BFA] text-[#080D1A]">
            <Sparkles className="h-6 w-6" />
          </div>
          <Badge variant="default">Client Account Recovery</Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Reset Password</CardTitle>
            <CardDescription>
              We will send a password reset link via Resend / SMTP once backend auth is connected.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {submittedEmail ? (
              <div className="space-y-4 rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 p-4 text-sm">
                <div className="flex items-center gap-2 font-semibold text-[#34D399]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Recovery Link Simulated</span>
                </div>
                <p className="text-xs text-[#929DB3] leading-relaxed">
                  In production, a reset email would be dispatched to{" "}
                  <span className="font-medium text-[#F4F6FC]">{submittedEmail}</span>.
                </p>
                <Button asChild variant="glass" className="w-full">
                  <Link href="/login">Return to Client Sign In</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-email">Work Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="elena@meridianlabs.io"
                      className="pl-10"
                      {...register("email")}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-[#FB7185]">{errors.email.message}</p>
                  )}
                </div>
                <Button type="submit" className="w-full">
                  Send Reset Link
                </Button>
              </form>
            )}

            <div className="pt-1 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs text-[#929DB3] hover:text-[#F4F6FC]"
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
