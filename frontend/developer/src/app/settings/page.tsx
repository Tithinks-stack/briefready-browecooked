"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  Lock,
  LogOut,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  UserRound,
} from "lucide-react";
import { ThemeStudio } from "@/components/theme/ThemeStudio";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { useMidnightToast } from "@/components/ui/toast";
import { AvailabilityState, ExperienceLevel } from "@/types";

export default function DeveloperSettingsPage() {
  const router = useRouter();
  const {
    profile,
    updateProfile,
    switchRoleMode,
    logoutFreelancer,
    resetDemoWorkspace,
  } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [fullName, setFullName] = useState(profile.fullName);
  const [title, setTitle] = useState(profile.title);
  const [contactEmail, setContactEmail] = useState(profile.contactEmail);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [bio, setBio] = useState(profile.bio);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    profile.experienceLevel
  );
  const [availability, setAvailability] = useState<AvailabilityState>(
    profile.availability
  );
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [skillInput, setSkillInput] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState(profile.portfolioLinks);
  const [pfTitle, setPfTitle] = useState("");
  const [pfUrl, setPfUrl] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName,
      title,
      contactEmail,
      timezone,
      bio,
      experienceLevel,
      availability,
    });
    notify({ title: "Personal & profile details saved", variant: "success" });
  };

  const handleSaveSkillsPortfolio = () => {
    updateProfile({ skills, portfolioLinks });
    notify({ title: "Skills & portfolio updated", variant: "success" });
  };

  return (
    <DeveloperAppShell
      title="Settings"
      subtitle="Personal information, skills & portfolio, availability, security, notifications, and privacy"
    >
      <div className="space-y-6">
        <Tabs defaultValue="personal">
          <TabsList>
            <TabsTrigger value="personal">
              <UserRound className="h-3.5 w-3.5" />
              <span>Personal &amp; Availability</span>
            </TabsTrigger>
            <TabsTrigger value="appearance">
              <Palette className="h-3.5 w-3.5" />
              <span>Appearance &amp; Themes</span>
            </TabsTrigger>
            <TabsTrigger value="skills">Skills &amp; Portfolio</TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="h-3.5 w-3.5" />
              <span>Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="privacy">
              <Shield className="h-3.5 w-3.5" />
              <span>Privacy</span>
            </TabsTrigger>
            <TabsTrigger value="security">
              <Lock className="h-3.5 w-3.5" />
              <span>Security &amp; Role</span>
            </TabsTrigger>
          </TabsList>

          {/* Personal Info & Availability */}
          <TabsContent value="personal">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information &amp; Availability</CardTitle>
                <CardDescription>
                  Update your specialist details and capacity visible to matched clients.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSavePersonal} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Full Name</Label>
                      <Input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Professional Title</Label>
                      <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Contact Email</Label>
                      <Input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Timezone</Label>
                      <Input
                        value={timezone}
                        onChange={(e) => setTimezone(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Experience Level</Label>
                      <Select
                        value={experienceLevel}
                        onValueChange={(v) => setExperienceLevel(v as ExperienceLevel)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Mid-Level">Mid-Level</SelectItem>
                          <SelectItem value="Senior">Senior</SelectItem>
                          <SelectItem value="Staff / Principal">Staff / Principal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Availability Status</Label>
                      <Select
                        value={availability}
                        onValueChange={(v) => setAvailability(v as AvailabilityState)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Available">Available</SelectItem>
                          <SelectItem value="Limited Capacity">Limited Capacity</SelectItem>
                          <SelectItem value="Booked">Booked</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Bio</Label>
                    <Textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit">
                      <Save className="h-4 w-4" />
                      <span>Save Changes</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance & Themes */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>Appearance &amp; Glassmorphism Themes</CardTitle>
                <CardDescription>
                  Customize your workspace theme independently of other accounts.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ThemeStudio />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Skills & Portfolio */}
          <TabsContent value="skills">
            <Card>
              <CardHeader>
                <CardTitle>Skills &amp; Portfolio References</CardTitle>
                <CardDescription>
                  Manage matching tags and verified case study links.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label>Skills</Label>
                  <div className="flex gap-2">
                    <Input
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      placeholder="Add skill..."
                    />
                    <Button
                      type="button"
                      variant="glass"
                      onClick={() => {
                        if (!skillInput.trim()) return;
                        setSkills((prev) => [...prev, skillInput.trim()]);
                        setSkillInput("");
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skills.map((s, idx) => (
                      <Badge key={idx} variant="secondary" className="gap-1.5">
                        {s}
                        <button
                          type="button"
                          onClick={() =>
                            setSkills((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Portfolio Links</Label>
                  <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                    <Input
                      value={pfTitle}
                      onChange={(e) => setPfTitle(e.target.value)}
                      placeholder="Project title"
                    />
                    <Input
                      value={pfUrl}
                      onChange={(e) => setPfUrl(e.target.value)}
                      placeholder="https://..."
                    />
                    <Button
                      type="button"
                      variant="glass"
                      onClick={() => {
                        if (!pfTitle.trim() || !pfUrl.trim()) return;
                        setPortfolioLinks((prev) => [
                          ...prev,
                          {
                            id: `pf-${Date.now()}`,
                            title: pfTitle.trim(),
                            url: pfUrl.trim(),
                            category: "Case Study",
                          },
                        ]);
                        setPfTitle("");
                        setPfUrl("");
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="space-y-2 pt-1">
                    {portfolioLinks.map((pf) => (
                      <div
                        key={pf.id}
                        className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D1425]/60 px-3.5 py-2.5 text-xs"
                      >
                        <span>
                          <strong className="text-[#F4F6FC]">{pf.title}</strong> —{" "}
                          <span className="text-[#929DB3]">{pf.url}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPortfolioLinks((prev) => prev.filter((x) => x.id !== pf.id))
                          }
                          className="text-[#929DB3] hover:text-[#FB7185]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSaveSkillsPortfolio}>
                    Save Skills &amp; Portfolio
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(
                  [
                    ["invitations", "New Project Invitations"],
                    ["proposalUpdates", "Proposal Selected / Status Updates"],
                    ["annotationAlerts", "Client Visual Annotations & Interpretations"],
                    ["scopeWatchAlerts", "Scope Watch Change Request Alerts"],
                    ["milestoneFeedback", "Milestone Approval & Revision Requests"],
                  ] as const
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-4"
                  >
                    <span className="text-sm text-[#F4F6FC]">{label}</span>
                    <Switch
                      checked={profile.notificationPreferences[key]}
                      onCheckedChange={(checked) => {
                        updateProfile({
                          notificationPreferences: {
                            ...profile.notificationPreferences,
                            [key]: checked,
                          },
                        });
                        notify({ title: "Preference saved", variant: "success" });
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy */}
          <TabsContent value="privacy">
            <Card>
              <CardHeader>
                <CardTitle>Privacy &amp; AI Disclosure</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(
                  [
                    [
                      "showAvailabilityInShortlist",
                      "Show Availability Status in Client Shortlists",
                    ],
                    [
                      "shareTimezoneWithClients",
                      "Share Working Timezone with Matched Clients",
                    ],
                    [
                      "discloseAiDraftingUsage",
                      "Disclose When External AI Services Assist with Drafts",
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-4"
                  >
                    <span className="text-sm text-[#F4F6FC]">{label}</span>
                    <Switch
                      checked={profile.privacySettings[key]}
                      onCheckedChange={(checked) => {
                        updateProfile({
                          privacySettings: {
                            ...profile.privacySettings,
                            [key]: checked,
                          },
                        });
                        notify({ title: "Privacy setting updated", variant: "success" });
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security & Role Mode */}
          <TabsContent value="security" className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Role Switching &amp; Account Security</CardTitle>
                <CardDescription>
                  One account supports Client and Freelancer roles; only Freelancer profiles can accept projects.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.10] bg-[#0D1425]/70 p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#F4F6FC]">
                      Active Role: {profile.activeRole === "freelancer" ? "Freelancer" : "Client"}
                    </p>
                    <p className="text-xs text-[#929DB3]">
                      Switch modes to test project acceptance gating.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="glass"
                    onClick={() => {
                      const next =
                        profile.activeRole === "freelancer" ? "client" : "freelancer";
                      switchRoleMode(next);
                      notify({
                        title: `Switched to ${next} mode`,
                        variant: next === "freelancer" ? "success" : "warning",
                      });
                    }}
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>
                      Switch to {profile.activeRole === "freelancer" ? "Client" : "Freelancer"} Mode
                    </span>
                  </Button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newPassword.length < 8 || newPassword !== confirmPassword) {
                      notify({
                        title: "Password check failed",
                        description: "Enter matching passwords of at least 8 characters.",
                        variant: "error",
                      });
                      return;
                    }
                    setNewPassword("");
                    setConfirmPassword("");
                    notify({
                      title: "Password updated (Prototype)",
                      description: "Syncs with Supabase Auth when connected.",
                      variant: "success",
                    });
                  }}
                  className="space-y-3 max-w-md"
                >
                  <div className="space-y-1.5">
                    <Label>New Password</Label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Confirm Password</Label>
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  <Button type="submit">Update Password</Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border-[#FB7185]/25">
              <CardContent className="p-5 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="glass"
                  onClick={() => {
                    resetDemoWorkspace();
                    notify({ title: "Demo data restored", variant: "success" });
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Demo Data</span>
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    logoutFreelancer();
                    router.push("/login");
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DeveloperAppShell>
  );
}
