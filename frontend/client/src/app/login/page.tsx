"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { ArrowRight, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";

const loginSchema = z.object({
  email: z.string().email("Enter a valid work email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function ClientLoginPage() {
  const router = useRouter();
  const { loginClient } = useClientStore();
  const { notify } = useMidnightToast();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "elena.vance@meridianlabs.io",
      password: "••••••••••••",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    loginClient(values.email);
    notify({
      title: "Signed in to Client Portal",
      description: "Mock session activated. Redirecting to your workspace.",
      variant: "success",
    });
    router.push("/dashboard");
  };

  const handleDemoLogin = () => {
    setValue("email", "elena.vance@meridianlabs.io");
    setValue("password", "demo12345");
    loginClient("elena.vance@meridianlabs.io", "Elena Vance");
    notify({
      title: "Demo Client session started",
      description: "Signed in as Elena Vance (Meridian Labs).",
      variant: "success",
    });
    router.push("/dashboard");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080D1A] midnight-ambient px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md space-y-6"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B9CFF] to-[#A78BFA] text-[#080D1A] shadow-[0_10px_30px_rgba(139,156,255,0.35)]">
            <Sparkles className="h-6 w-6" strokeWidth={2.2} />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F6FC]">
              BriefReady
            </h1>
            <Badge variant="default">Client Interface</Badge>
          </div>
          <p className="mt-2 text-sm text-[#929DB3]">
            Sign in to manage briefs, specialist shortlists, and visual milestone reviews.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Client Sign In</CardTitle>
            <CardDescription>
              Dedicated client portal · Specialist workspace is separated for a future release.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Work Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
                  <Input
                    id="email"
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

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-[#8B9CFF] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    className="pl-10"
                    {...register("password")}
                  />
                </div>
                {errors.password && (
                  <p className="text-xs text-[#FB7185]">{errors.password.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                <span>Sign In to Client Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-white/[0.08]" />
              <span className="mx-3 text-[11px] uppercase tracking-wider text-[#929DB3]">
                Prototype Access
              </span>
              <div className="flex-grow border-t border-white/[0.08]" />
            </div>

            <Button
              type="button"
              variant="glass"
              className="w-full"
              onClick={handleDemoLogin}
            >
              <ShieldCheck className="h-4 w-4 text-[#34D399]" />
              <span>Continue as Demo Client (Elena Vance)</span>
            </Button>

            <p className="text-center text-xs text-[#929DB3]">
              New to BriefReady as a client?{" "}
              <Link href="/register" className="font-medium text-[#8B9CFF] hover:underline">
                Create client account
              </Link>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
