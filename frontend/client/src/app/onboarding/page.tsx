"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";

const onboardingSchema = z.object({
  role: z.string().min(2, "Enter your role"),
  industry: z.string().min(2, "Select or enter your industry"),
  teamSize: z.string().min(1, "Select team size"),
  timezone: z.string().min(2, "Enter your timezone"),
  preferredCadence: z.string().min(3, "Specify preferred review cadence"),
  bio: z.string().min(10, "Add a brief overview of your product goals"),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

export default function ClientOnboardingPage() {
  const router = useRouter();
  const { profile, updateProfile } = useClientStore();
  const { notify } = useMidnightToast();
  const [step, setStep] = useState<1 | 2>(1);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      role: profile.role || "VP of Product",
      industry: profile.industry || "B2B SaaS & FinTech",
      teamSize: profile.teamSize || "25–60 employees",
      timezone: profile.timezone || "America/New_York (EST)",
      preferredCadence:
        profile.preferredCadence || "Twice-weekly async updates + Friday milestone review",
      bio:
        profile.bio ||
        "Shipping client-facing web products with clear specifications and visual milestone signoffs.",
    },
  });

  const teamSizeValue = watch("teamSize");

  const onSubmit = (values: OnboardingValues) => {
    updateProfile({
      ...values,
      onboarded: true,
    });
    notify({
      title: "Client profile configured",
      description: "Welcome to BriefReady! Your workspace is ready.",
      variant: "success",
    });
    router.push("/dashboard");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080D1A] midnight-ambient px-4 py-10">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B9CFF] to-[#A78BFA] text-[#080D1A]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-[#F4F6FC]">
                  Client Onboarding & Profile Setup
                </h1>
                <Badge variant="default">Client Portal</Badge>
              </div>
              <p className="text-xs text-[#929DB3]">
                Step {step} of 2 · Tailor BriefReady for {profile.company}
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#8B9CFF]">
            {step === 1 ? "50% Complete" : "100% Ready"}
          </span>
        </div>

        <Progress value={step === 1 ? 50 : 100} />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {step === 1 ? (
                <>
                  <UserRound className="h-5 w-5 text-[#8B9CFF]" />
                  <span>Organization & Role Context</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5 text-[#34D399]" />
                  <span>Collaboration & Scope Protection Preferences</span>
                </>
              )}
            </CardTitle>
            <CardDescription>
              {step === 1
                ? "Help matched specialists understand your team context and decision-making structure."
                : "Define how you review milestones and confirm brief clarifications."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {step === 1 ? (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="role">Your Role / Title</Label>
                      <Input id="role" {...register("role")} />
                      {errors.role && (
                        <p className="text-xs text-[#FB7185]">{errors.role.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="industry">Industry Focus</Label>
                      <Input id="industry" {...register("industry")} />
                      {errors.industry && (
                        <p className="text-xs text-[#FB7185]">{errors.industry.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Organization Size</Label>
                      <Select
                        value={teamSizeValue}
                        onValueChange={(val) => setValue("teamSize", val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select size" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1–10 employees">1–10 employees</SelectItem>
                          <SelectItem value="11–24 employees">11–24 employees</SelectItem>
                          <SelectItem value="25–60 employees">25–60 employees</SelectItem>
                          <SelectItem value="60+ employees">60+ employees</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone">Primary Timezone</Label>
                      <Input id="timezone" {...register("timezone")} />
                      {errors.timezone && (
                        <p className="text-xs text-[#FB7185]">{errors.timezone.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button type="button" onClick={() => setStep(2)}>
                      <span>Next: Collaboration Setup</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="preferredCadence">Preferred Review Cadence</Label>
                    <Input id="preferredCadence" {...register("preferredCadence")} />
                    {errors.preferredCadence && (
                      <p className="text-xs text-[#FB7185]">
                        {errors.preferredCadence.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Product & Delivery Focus</Label>
                    <Textarea id="bio" rows={3} {...register("bio")} />
                    {errors.bio && (
                      <p className="text-xs text-[#FB7185]">{errors.bio.message}</p>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#8B9CFF]/25 bg-[#8B9CFF]/[0.07] p-4 text-xs text-[#929DB3] space-y-1.5">
                    <p className="font-semibold text-[#F4F6FC] flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                      BriefReady Scope Guardrail Active
                    </p>
                    <p>
                      Confirmed requirements require exact quotes from your brief, and any new
                      out-of-scope requests trigger an explicit review card before changing project plans.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                      Back
                    </Button>
                    <Button type="submit">
                      <span>Complete Client Setup</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
