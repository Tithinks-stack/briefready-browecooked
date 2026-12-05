"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Chrome,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { useMidnightToast } from "@/components/ui/toast";
import { AccountRole } from "@/types";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const registerSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  title: z.string().min(3, "Enter your professional title"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export default function DeveloperLoginPage() {
  const router = useRouter();
  const {
    loginFreelancer,
    registerFreelancer,
    verifyEmailMock,
    switchRoleMode,
    emailVerified,
  } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [authTab, setAuthTab] = useState<"login" | "register" | "forgot">("login");
  const [selectedRole, setSelectedRole] = useState<AccountRole>("freelancer");
  const [verificationPendingEmail, setVerificationPendingEmail] = useState<string | null>(
    null
  );
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "marcus.lindqvist@studio-nord.dev",
      password: "••••••••••••",
    },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  const handleLoginSubmit = (values: z.infer<typeof loginSchema>) => {
    loginFreelancer(values.email);
    switchRoleMode(selectedRole);
    notify({
      title: "Signed in to Developer Portal",
      description: `Active role: ${selectedRole === "freelancer" ? "Freelancer" : "Client preview"}.`,
      variant: "success",
    });
    router.push("/dashboard");
  };

  const handleRegisterSubmit = (values: z.infer<typeof registerSchema>) => {
    registerFreelancer({
      fullName: values.fullName,
      email: values.email,
      title: values.title,
    });
    switchRoleMode(selectedRole);
    setVerificationPendingEmail(values.email);
  };

  const handleGoogleMock = () => {
    loginFreelancer("marcus.lindqvist@studio-nord.dev", "Marcus Lindqvist");
    switchRoleMode(selectedRole);
    notify({
      title: "Google OAuth simulated",
      description: "Ready for Supabase Auth Google provider in production.",
      variant: "success",
    });
    router.push("/dashboard");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080D1A] midnight-ambient px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-lg space-y-6"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B9CFF] to-[#A78BFA] text-[#080D1A] shadow-[0_10px_30px_rgba(139,156,255,0.35)]">
            <Briefcase className="h-6 w-6" strokeWidth={2.2} />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F6FC]">BriefReady</h1>
            <Badge variant="violet">Developer &amp; Specialist Portal</Badge>
          </div>
          <p className="mt-2 text-sm text-[#929DB3]">
            Review structured client briefs, submit grounded proposals, and deliver gated milestones.
          </p>
        </div>

        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>
                {authTab === "login"
                  ? "Specialist Sign In"
                  : authTab === "register"
                    ? "Create Specialist Account"
                    : "Reset Password"}
              </CardTitle>

              {/* Role Mode Switcher */}
              <div className="flex items-center gap-1 rounded-xl border border-white/[0.10] bg-[#0D1425] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedRole("freelancer")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                    selectedRole === "freelancer"
                      ? "bg-[#8B9CFF] text-[#080D1A]"
                      : "text-[#929DB3] hover:text-[#F4F6FC]"
                  }`}
                >
                  Freelancer
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole("client")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                    selectedRole === "client"
                      ? "bg-[#A78BFA] text-[#080D1A]"
                      : "text-[#929DB3] hover:text-[#F4F6FC]"
                  }`}
                >
                  Client Mode
                </button>
              </div>
            </div>

            <CardDescription>
              {selectedRole === "freelancer"
                ? "Freelancer mode enables proposal submission and project acceptance."
                : "Note: One account supports both roles, but only Freelancer profiles can accept projects."}
            </CardDescription>

            {!verificationPendingEmail && (
              <Tabs
                value={authTab}
                onValueChange={(v) => {
                  setAuthTab(v as typeof authTab);
                  setForgotSent(false);
                }}
              >
                <TabsList className="w-full grid grid-cols-3">
                  <TabsTrigger value="login">Sign In</TabsTrigger>
                  <TabsTrigger value="register">Register</TabsTrigger>
                  <TabsTrigger value="forgot">Forgot Password</TabsTrigger>
                </TabsList>
              </Tabs>
            )}
          </CardHeader>

          <CardContent className="space-y-4">
            {verificationPendingEmail ? (
              <div className="space-y-4 rounded-xl border border-[#8B9CFF]/30 bg-[#8B9CFF]/[0.08] p-5">
                <div className="flex items-center gap-2 font-semibold text-[#F4F6FC]">
                  <Mail className="h-4 w-4 text-[#8B9CFF]" />
                  <span>Verify Your Email Address</span>
                </div>
                <p className="text-xs text-[#929DB3] leading-relaxed">
                  We simulated dispatching a verification link to{" "}
                  <span className="text-[#F4F6FC] font-medium">
                    {verificationPendingEmail}
                  </span>
                  . Confirm below to activate your verified email badge and proceed to onboarding.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      verifyEmailMock();
                      notify({
                        title: "Email verified",
                        description: "Continuing to freelancer onboarding.",
                        variant: "success",
                      });
                      router.push("/onboarding");
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm Verification &amp; Continue</span>
                  </Button>
                </div>
              </div>
            ) : authTab === "login" ? (
              <>
                <form
                  onSubmit={loginForm.handleSubmit(handleLoginSubmit)}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="dev-email">Email</Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
                      <Input
                        id="dev-email"
                        type="email"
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
                    <Label htmlFor="dev-pw">Password</Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
                      <Input
                        id="dev-pw"
                        type="password"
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

                  <Button type="submit" className="w-full">
                    <span>Sign In as {selectedRole === "freelancer" ? "Freelancer" : "Client"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>

                <div className="grid gap-2 sm:grid-cols-2 pt-1">
                  <Button type="button" variant="glass" onClick={handleGoogleMock}>
                    <Chrome className="h-4 w-4 text-[#8B9CFF]" />
                    <span>Google Sign-In (Supabase)</span>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      loginFreelancer("marcus.lindqvist@studio-nord.dev", "Marcus Lindqvist");
                      switchRoleMode("freelancer");
                      router.push("/dashboard");
                    }}
                  >
                    <ShieldCheck className="h-4 w-4 text-[#34D399]" />
                    <span>Demo Lead (Marcus)</span>
                  </Button>
                </div>

                {emailVerified && (
                  <p className="text-center text-[11px] text-[#34D399]">
                    Demo account email pre-verified for immediate access.
                  </p>
                )}
              </>
            ) : authTab === "register" ? (
              <form
                onSubmit={registerForm.handleSubmit(handleRegisterSubmit)}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="reg-name">Full Name</Label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929DB3]" />
                      <Input
                        id="reg-name"
                        placeholder="Marcus Lindqvist"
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
                    <Label htmlFor="reg-title">Professional Title</Label>
                    <Input
                      id="reg-title"
                      placeholder="Senior Product Engineer"
                      {...registerForm.register("title")}
                    />
                    {registerForm.formState.errors.title && (
                      <p className="text-xs text-[#FB7185]">
                        {registerForm.formState.errors.title.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="you@studio.dev"
                    {...registerForm.register("email")}
                  />
                  {registerForm.formState.errors.email && (
                    <p className="text-xs text-[#FB7185]">
                      {registerForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-pw">Password</Label>
                  <Input
                    id="reg-pw"
                    type="password"
                    placeholder="Minimum 8 characters"
                    {...registerForm.register("password")}
                  />
                  {registerForm.formState.errors.password && (
                    <p className="text-xs text-[#FB7185]">
                      {registerForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <Button type="submit" className="w-full">
                  <span>Create Account &amp; Verify Email</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            ) : forgotSent ? (
              <div className="rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 p-4 text-xs space-y-2">
                <p className="font-semibold text-[#34D399]">Password reset email simulated</p>
                <p className="text-[#929DB3]">
                  Reset instructions prepared for {forgotEmail}.
                </p>
                <Button variant="glass" size="sm" onClick={() => setAuthTab("login")}>
                  Back to Sign In
                </Button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (forgotEmail.includes("@")) setForgotSent(true);
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="fg-email">Account Email</Label>
                  <Input
                    id="fg-email"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="marcus@studio-nord.dev"
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  Send Reset Instructions
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
