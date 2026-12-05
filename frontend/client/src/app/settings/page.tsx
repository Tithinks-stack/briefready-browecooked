"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Bell,
  Lock,
  LogOut,
  Palette,
  RotateCcw,
  Save,
  Shield,
  UserRound,
} from "lucide-react";
import { ThemeStudio } from "@/components/theme/ThemeStudio";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmationDialog } from "@/components/shared/ConfirmationDialog";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";

const profileSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email required"),
  role: z.string().min(2, "Role is required"),
  company: z.string().min(2, "Company is required"),
  industry: z.string().min(2, "Industry is required"),
  timezone: z.string().min(2, "Timezone is required"),
  preferredCadence: z.string().min(2, "Cadence is required"),
  bio: z.string().min(5, "Bio is required"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const router = useRouter();
  const { authSession, supabaseConfigured, profile, updateProfile, logoutClient, resetDemoWorkspace } =
    useClientStore();
  const { notify } = useMidnightToast();

  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile.name,
      email: profile.email,
      role: profile.role,
      company: profile.company,
      industry: profile.industry,
      timezone: profile.timezone,
      preferredCadence: profile.preferredCadence,
      bio: profile.bio,
    },
  });

  useEffect(() => {
    reset({
      name: profile.name,
      email: profile.email,
      role: profile.role,
      company: profile.company,
      industry: profile.industry,
      timezone: profile.timezone,
      preferredCadence: profile.preferredCadence,
      bio: profile.bio,
    });
  }, [profile, reset]);

  const onSaveProfile = (values: ProfileFormValues) => {
    updateProfile(values);
    notify({
      title: "Client profile saved",
      description:
        supabaseConfigured && !authSession?.isDemo
          ? "Account details saved to your Supabase profile."
          : "Account details updated in demo workspace.",
      variant: "success",
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8 || newPw !== confirmPw) {
      notify({
        title: "Check password fields",
        description: "New password must be 8+ characters and match confirmation.",
        variant: "error",
      });
      return;
    }
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    notify({
      title: "Password updated (Prototype)",
      description: "Password change will sync via Supabase Auth in production.",
      variant: "success",
    });
  };

  return (
    <ClientAppShell
      title="Settings & Client Profile"
      subtitle="Manage your organization profile, notifications, privacy, and session"
    >
      <div className="space-y-6">
        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">
              <UserRound className="h-3.5 w-3.5" />
              <span>Client Profile</span>
            </TabsTrigger>
            <TabsTrigger value="appearance">
              <Palette className="h-3.5 w-3.5" />
              <span>Appearance &amp; Themes</span>
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="h-3.5 w-3.5" />
              <span>Notification Preferences</span>
            </TabsTrigger>
            <TabsTrigger value="privacy">
              <Shield className="h-3.5 w-3.5" />
              <span>Privacy &amp; AI Controls</span>
            </TabsTrigger>
            <TabsTrigger value="security">
              <Lock className="h-3.5 w-3.5" />
              <span>Password &amp; Session</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile & Account Tab */}
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Client Profile &amp; Account Details</CardTitle>
                <CardDescription>
                  Information shared with your selected lead specialist inside active project workspaces.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="s-name">Full Name</Label>
                      <Input id="s-name" {...register("name")} />
                      {errors.name && (
                        <p className="text-xs text-[#FB7185]">{errors.name.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="s-email">Account Email</Label>
                      <Input id="s-email" type="email" {...register("email")} />
                      {errors.email && (
                        <p className="text-xs text-[#FB7185]">{errors.email.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="s-role">Role / Title</Label>
                      <Input id="s-role" {...register("role")} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="s-company">Company</Label>
                      <Input id="s-company" {...register("company")} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="s-industry">Industry</Label>
                      <Input id="s-industry" {...register("industry")} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="s-tz">Timezone</Label>
                      <Input id="s-tz" {...register("timezone")} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="s-cadence">Preferred Review Cadence</Label>
                    <Input id="s-cadence" {...register("preferredCadence")} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="s-bio">Client Bio</Label>
                    <Textarea id="s-bio" rows={3} {...register("bio")} />
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit">
                      <Save className="h-4 w-4" />
                      <span>Save Profile Changes</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance & Themes Tab */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>Appearance &amp; Glassmorphism Themes</CardTitle>
                <CardDescription>
                  Choose from 8 curated themes and adjust glass opacity, accent color, and lighting. Saved per user account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ThemeStudio />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notification Preferences Tab */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Choose which project events trigger real-time alerts and email digests.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(
                  [
                    {
                      key: "milestoneUpdates",
                      title: "Milestone Review & Approvals",
                      desc: "Notify when a specialist submits deliverables for client review.",
                    },
                    {
                      key: "annotationActivity",
                      title: "Visual Annotation Interpretations",
                      desc: "Notify when AI drafts an interpretation or a specialist accepts/resolves a pin.",
                    },
                    {
                      key: "freelancerResponses",
                      title: "Shortlist & Proposal Updates",
                      desc: "Notify when shortlisted specialists accept invites or submit proposals.",
                    },
                    {
                      key: "scopeAlerts",
                      title: "Scope Protection Warnings",
                      desc: "Immediate alert whenever a requested change affects confirmed brief items.",
                    },
                    {
                      key: "weeklyDigest",
                      title: "Weekly Executive Summary",
                      desc: "Monday morning digest of open clarifications and upcoming due dates.",
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#F4F6FC]">{item.title}</p>
                      <p className="text-xs text-[#929DB3] mt-0.5">{item.desc}</p>
                    </div>
                    <Switch
                      checked={profile.notificationPreferences[item.key]}
                      onCheckedChange={(checked) => {
                        updateProfile({
                          notificationPreferences: {
                            ...profile.notificationPreferences,
                            [item.key]: checked,
                          },
                        });
                        notify({
                          title: "Notification preference updated",
                          variant: "success",
                        });
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy Settings Tab */}
          <TabsContent value="privacy">
            <Card>
              <CardHeader>
                <CardTitle>Privacy &amp; Brief Protection</CardTitle>
                <CardDescription>
                  Control how your project briefs and company identity appear to shortlisted specialists.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(
                  [
                    {
                      key: "shareCompanyNameInShortlist",
                      title: "Show Company Name During Initial Shortlist",
                      desc: "When off, specialists only see your industry and brief summary until selected.",
                    },
                    {
                      key: "requireNdaBeforeBriefAccess",
                      title: "Require Mutual NDA Before Attachment Access",
                      desc: "Locks uploaded PDFs and architecture docs until specialist NDA signoff.",
                    },
                    {
                      key: "allowAiBriefSuggestions",
                      title: "Enable AI Clarification & Annotation Suggestions",
                      desc: "AI suggestions are always labeled as unconfirmed drafts requiring human review.",
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#F4F6FC]">{item.title}</p>
                      <p className="text-xs text-[#929DB3] mt-0.5">{item.desc}</p>
                    </div>
                    <Switch
                      checked={profile.privacySettings[item.key]}
                      onCheckedChange={(checked) => {
                        updateProfile({
                          privacySettings: {
                            ...profile.privacySettings,
                            [item.key]: checked,
                          },
                        });
                        notify({
                          title: "Privacy setting updated",
                          variant: "success",
                        });
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Password & Session Tab */}
          <TabsContent value="security" className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Password Management</CardTitle>
                <CardDescription>
                  Update your client portal password (mocked locally in prototype mode).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
                  <div className="space-y-2">
                    <Label htmlFor="pw-curr">Current Password</Label>
                    <Input
                      id="pw-curr"
                      type="password"
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pw-new">New Password</Label>
                    <Input
                      id="pw-new"
                      type="password"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pw-conf">Confirm New Password</Label>
                    <Input
                      id="pw-conf"
                      type="password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                    />
                  </div>
                  <Button type="submit">Update Password</Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border-[#FB7185]/25">
              <CardHeader>
                <CardTitle>Session &amp; Prototype Controls</CardTitle>
                <CardDescription>
                  Reset mock prototype data or sign out to test the authentication screens.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="glass"
                  onClick={() => {
                    resetDemoWorkspace();
                    notify({
                      title: "Demo workspace reset",
                      description: "Restored initial projects, annotations, and notifications.",
                      variant: "success",
                    });
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Demo Data</span>
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setLogoutConfirm(true)}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out of Client Portal</span>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <ConfirmationDialog
        open={logoutConfirm}
        onOpenChange={setLogoutConfirm}
        title="Sign out of BriefReady Client Portal?"
        description="You will be returned to the Client Sign In screen."
        confirmLabel="Sign Out"
        variant="destructive"
        onConfirm={() => {
          logoutClient();
          router.push("/login");
        }}
      />
    </ClientAppShell>
  );
}
