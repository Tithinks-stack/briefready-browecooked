"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, CheckCircle2, Link2, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { computeProfileCompletion } from "@/components/layout/DeveloperTopbar";
import { useMidnightToast } from "@/components/ui/toast";
import { AvailabilityState, ExperienceLevel } from "@/types";

export default function DeveloperOnboardingPage() {
  const router = useRouter();
  const { profile, updateProfile } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const [fullName, setFullName] = useState(profile.fullName);
  const [title, setTitle] = useState(profile.title);
  const [bio, setBio] = useState(profile.bio);
  const [contactEmail, setContactEmail] = useState(profile.contactEmail);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    profile.experienceLevel
  );
  const [availability, setAvailability] = useState<AvailabilityState>(
    profile.availability
  );
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [skillInput, setSkillInput] = useState("");
  const [specializations, setSpecializations] = useState<string[]>(
    profile.specializations
  );
  const [specInput, setSpecInput] = useState("");
  const [preferredCategories, setPreferredCategories] = useState<string[]>(
    profile.preferredCategories
  );
  const [portfolioLinks, setPortfolioLinks] = useState(profile.portfolioLinks);
  const [pfTitle, setPfTitle] = useState("");
  const [pfUrl, setPfUrl] = useState("");
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);

  const completionPct = computeProfileCompletion({
    ...profile,
    fullName,
    title,
    bio,
    skills,
    specializations,
    portfolioLinks,
    contactEmail,
    preferredCategories,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName,
      title,
      bio,
      contactEmail,
      experienceLevel,
      availability,
      skills,
      specializations,
      preferredCategories,
      portfolioLinks,
      avatarColor,
      onboarded: true,
    });
    notify({
      title: "Specialist profile saved",
      description: `Profile completion at ${completionPct}%.`,
      variant: "success",
    });
    router.push("/dashboard");
  };

  const avatarOptions = [
    "from-indigo-400 to-violet-500",
    "from-emerald-400 to-teal-500",
    "from-sky-400 to-indigo-500",
    "from-amber-400 to-rose-500",
  ];

  return (
    <div className="min-h-screen bg-[#080D1A] midnight-ambient px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B9CFF] to-[#A78BFA] text-[#080D1A]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-[#F4F6FC]">
                  Specialist Onboarding &amp; Profile Setup
                </h1>
                <Badge variant="violet">Freelancer Profile</Badge>
              </div>
              <p className="text-xs text-[#929DB3]">
                Complete your profile so BriefReady matches you to high-clarity client briefs.
              </p>
            </div>
          </div>
          <Badge variant="success">{completionPct}% Complete</Badge>
        </div>

        <Progress value={completionPct} />

        <Card>
          <CardHeader>
            <CardTitle>Professional Identity &amp; Capabilities</CardTitle>
            <CardDescription>
              You can edit every field later from Settings or My Profile.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-5">
              {/* Avatar Color / Photo Placeholder */}
              <div className="space-y-2">
                <Label>Profile Photograph / Avatar Accent</Label>
                <div className="flex items-center gap-3">
                  {avatarOptions.map((grad) => (
                    <button
                      key={grad}
                      type="button"
                      onClick={() => setAvatarColor(grad)}
                      className={`h-11 w-11 rounded-xl bg-gradient-to-br ${grad} border-2 transition-transform ${
                        avatarColor === grad
                          ? "border-[#F4F6FC] scale-105"
                          : "border-transparent opacity-65"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="ob-name">Full Name</Label>
                  <Input
                    id="ob-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ob-title">Professional Title</Label>
                  <Input
                    id="ob-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ob-email">Contact Email</Label>
                  <Input
                    id="ob-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="ob-bio">Professional Bio</Label>
                <Textarea
                  id="ob-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  required
                />
              </div>

              {/* Skills & Specializations */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Skills</Label>
                  <div className="flex gap-2">
                    <Input
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      placeholder="Add skill (e.g. Figma)"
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
                  <Label>Specializations</Label>
                  <div className="flex gap-2">
                    <Input
                      value={specInput}
                      onChange={(e) => setSpecInput(e.target.value)}
                      placeholder="Add specialization"
                    />
                    <Button
                      type="button"
                      variant="glass"
                      onClick={() => {
                        if (!specInput.trim()) return;
                        setSpecializations((prev) => [...prev, specInput.trim()]);
                        setSpecInput("");
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {specializations.map((sp, idx) => (
                      <Badge key={idx} variant="violet" className="gap-1.5">
                        {sp}
                        <button
                          type="button"
                          onClick={() =>
                            setSpecializations((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Preferred Categories & Availability */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Availability</Label>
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

                <div className="space-y-2">
                  <Label>Preferred Project Categories</Label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      "Web Application · FinTech SaaS",
                      "Design System · UI Engineering",
                      "Enterprise Portal · Workflow",
                      "Video & Motion Production",
                    ].map((cat) => {
                      const active = preferredCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            setPreferredCategories((prev) =>
                              active ? prev.filter((c) => c !== cat) : [...prev, cat]
                            )
                          }
                          className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                            active
                              ? "border-[#8B9CFF]/50 bg-[#8B9CFF]/15 text-[#F4F6FC]"
                              : "border-white/[0.10] text-[#929DB3]"
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Portfolio Links */}
              <div className="space-y-2">
                <Label>Portfolio Links</Label>
                <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                  <Input
                    value={pfTitle}
                    onChange={(e) => setPfTitle(e.target.value)}
                    placeholder="Case study title"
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
                    Add Link
                  </Button>
                </div>
                <div className="space-y-1.5 pt-1">
                  {portfolioLinks.map((pf) => (
                    <div
                      key={pf.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D1425]/60 px-3 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 text-[#F4F6FC]">
                        <Link2 className="h-3.5 w-3.5 text-[#8B9CFF]" />
                        {pf.title} — <span className="text-[#929DB3]">{pf.url}</span>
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

              <div className="flex justify-end pt-2">
                <Button type="submit">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Save &amp; Enter Developer Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
