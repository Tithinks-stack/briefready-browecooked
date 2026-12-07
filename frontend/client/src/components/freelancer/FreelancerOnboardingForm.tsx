"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";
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
import {
  computeFreelancerCompletion,
  freelancerDraftSchema,
  freelancerSubmitSchema,
  PROJECT_CATEGORIES,
  SKILL_CATEGORIES,
  SUGGESTED_SKILLS,
  SUPPORTED_CURRENCIES,
} from "@/lib/freelancerOnboarding";
import {
  deleteFreelancerAsset,
  saveMyFreelancerProfile,
  uploadFreelancerAsset,
} from "@/services/freelancerOnboardingService";
import { useMidnightToast } from "@/components/ui/toast";
import {
  FreelancerOnboardingProfile,
  FreelancerProjectExperience,
  PricingType,
} from "@/types";

const STEPS = [
  { id: 0, label: "Personal & Role", icon: UserRound },
  { id: 1, label: "Skills", icon: Sparkles },
  { id: 2, label: "Resume (PDF)", icon: FileText },
  { id: 3, label: "Portfolio", icon: Globe },
  { id: 4, label: "Projects", icon: FolderGit2 },
  { id: 5, label: "Rate & Submit", icon: DollarSign },
] as const;

interface FreelancerOnboardingFormProps {
  initialProfile: FreelancerOnboardingProfile;
  onProfileUpdated: (updated: FreelancerOnboardingProfile) => void;
  readOnly?: boolean;
}

function createBlankProject(): FreelancerProjectExperience {
  return {
    id: `fproj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "",
    description: "",
    technologies: [],
    role: "",
    category: PROJECT_CATEGORIES[0],
    clientOrOrganization: "",
    liveUrl: "",
    repositoryUrl: "",
    screenshots: [],
  };
}

export function FreelancerOnboardingForm({
  initialProfile,
  onProfileUpdated,
  readOnly = false,
}: FreelancerOnboardingFormProps) {
  const { notify } = useMidnightToast();
  const [profile, setProfile] = useState<FreelancerOnboardingProfile>(initialProfile);
  const [activeStep, setActiveStep] = useState(0);

  const [skillInput, setSkillInput] = useState("");
  const [otherLinkLabel, setOtherLinkLabel] = useState("");
  const [otherLinkUrl, setOtherLinkUrl] = useState("");

  // Project editor state
  const [editingProject, setEditingProject] = useState<FreelancerProjectExperience | null>(
    null
  );
  const [projectTechInput, setProjectTechInput] = useState("");

  const [uploadingKind, setUploadingKind] = useState<string | null>(null);
  const [savingAction, setSavingAction] = useState<"draft" | "submit" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  const completion = useMemo(() => computeFreelancerCompletion(profile), [profile]);

  const updateField = <K extends keyof FreelancerOnboardingProfile>(
    key: K,
    value: FreelancerOnboardingProfile[K]
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  // Skills management
  const addSkill = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (profile.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkillInput("");
      return;
    }
    updateField("skills", [...profile.skills, clean]);
    setSkillInput("");
  };

  const removeSkill = (skill: string) => {
    updateField(
      "skills",
      profile.skills.filter((s) => s !== skill)
    );
  };

  const toggleCategory = (cat: string) => {
    const exists = profile.skillCategories.includes(cat);
    updateField(
      "skillCategories",
      exists
        ? profile.skillCategories.filter((c) => c !== cat)
        : [...profile.skillCategories, cat]
    );
  };

  // Avatar Upload
  const handleAvatarUpload = async (file?: File | null) => {
    if (!file) return;
    setFormError(null);
    setUploadingKind("avatar");
    try {
      if (profile.avatarPath) {
        await deleteFreelancerAsset("freelancer-media", profile.avatarPath).catch(() => {});
      }
      const res = await uploadFreelancerAsset(file, "avatar");
      setProfile((prev) => ({
        ...prev,
        avatarUrl: res.url,
        avatarPath: res.path,
      }));
      notify({ title: "Profile photograph uploaded", variant: "success" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to upload photo";
      setFormError(msg);
    } finally {
      setUploadingKind(null);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!profile.avatarPath) {
      setProfile((prev) => ({ ...prev, avatarUrl: undefined, avatarPath: undefined }));
      return;
    }
    setUploadingKind("avatar");
    try {
      await deleteFreelancerAsset("freelancer-media", profile.avatarPath);
      setProfile((prev) => ({ ...prev, avatarUrl: undefined, avatarPath: undefined }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not remove photo");
    } finally {
      setUploadingKind(null);
    }
  };

  // PDF Resume Upload
  const handleResumeUpload = async (file?: File | null) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFormError("Resume must be a PDF document (.pdf).");
      return;
    }
    setFormError(null);
    setUploadingKind("resume");
    try {
      if (profile.resumePath) {
        await deleteFreelancerAsset("freelancer-resumes", profile.resumePath).catch(() => {});
      }
      const res = await uploadFreelancerAsset(file, "resume");
      setProfile((prev) => ({
        ...prev,
        resumePath: res.path,
        resumeFilename: res.filename,
        resumeUrl: res.url,
      }));
      notify({
        title: "Resume uploaded",
        description: res.filename,
        variant: "success",
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Resume upload failed");
    } finally {
      setUploadingKind(null);
    }
  };

  const handleRemoveResume = async () => {
    if (!profile.resumePath) return;
    setUploadingKind("resume");
    try {
      await deleteFreelancerAsset("freelancer-resumes", profile.resumePath);
      setProfile((prev) => ({
        ...prev,
        resumePath: undefined,
        resumeFilename: undefined,
        resumeUrl: undefined,
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not remove resume");
    } finally {
      setUploadingKind(null);
    }
  };

  // Other portfolio links
  const addOtherLink = () => {
    if (!otherLinkLabel.trim() || !otherLinkUrl.trim()) return;
    try {
      const parsed = new URL(otherLinkUrl.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setFormError("Link URL must start with https:// or http://");
        return;
      }
    } catch {
      setFormError("Enter a valid URL starting with https:// or http://");
      return;
    }

    setFormError(null);
    updateField("otherLinks", [
      ...profile.otherLinks,
      {
        id: `link-${Date.now()}`,
        label: otherLinkLabel.trim(),
        url: otherLinkUrl.trim(),
      },
    ]);
    setOtherLinkLabel("");
    setOtherLinkUrl("");
  };

  // Project experience CRUD
  const handleProjectScreenshotUpload = async (file?: File | null) => {
    if (!file || !editingProject) return;
    setFormError(null);
    setUploadingKind("screenshot");
    try {
      const res = await uploadFreelancerAsset(file, "screenshot", editingProject.id);
      setEditingProject((prev) =>
        prev
          ? {
              ...prev,
              screenshots: [
                ...prev.screenshots,
                {
                  id: `shot-${Date.now()}`,
                  name: res.filename,
                  path: res.path,
                  url: res.url,
                },
              ],
            }
          : null
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Screenshot upload failed");
    } finally {
      setUploadingKind(null);
    }
  };

  const handleSaveProjectEntry = () => {
    if (!editingProject) return;
    if (!editingProject.title.trim() || editingProject.description.trim().length < 10) {
      setFormError("Enter a project title and at least 10 characters for the description.");
      return;
    }
    if (editingProject.technologies.length === 0) {
      setFormError("Add at least one technology used in this project.");
      return;
    }
    if (!editingProject.role.trim()) {
      setFormError("Specify your role on this project.");
      return;
    }

    setFormError(null);
    setProfile((prev) => {
      const exists = prev.projects.some((p) => p.id === editingProject.id);
      return {
        ...prev,
        projects: exists
          ? prev.projects.map((p) => (p.id === editingProject.id ? editingProject : p))
          : [...prev.projects, editingProject],
      };
    });
    setEditingProject(null);
    setProjectTechInput("");
  };

  const handleDeleteProject = (id: string) => {
    updateField(
      "projects",
      profile.projects.filter((p) => p.id !== id)
    );
  };

  // Save Draft or Submit for Review
  const handlePersist = async (mode: "save_draft" | "submit_review") => {
    setFormError(null);

    // If user left a valid project entry open in the Step 4 editor, commit it automatically
    let profileToSave = profile;
    if (editingProject) {
      const hasAnyField =
        editingProject.title.trim() ||
        editingProject.description.trim() ||
        editingProject.role.trim() ||
        editingProject.technologies.length > 0;
      if (hasAnyField) {
        if (
          !editingProject.title.trim() ||
          editingProject.description.trim().length < 10 ||
          editingProject.technologies.length === 0 ||
          !editingProject.role.trim()
        ) {
          const msg =
            "Finish or cancel your open Project Experience entry before saving.";
          setFormError(msg);
          notify({ title: "Unsaved project entry", description: msg, variant: "error" });
          return;
        }
        const exists = profile.projects.some((p) => p.id === editingProject.id);
        profileToSave = {
          ...profile,
          projects: exists
            ? profile.projects.map((p) => (p.id === editingProject.id ? editingProject : p))
            : [...profile.projects, editingProject],
        };
        setProfile(profileToSave);
        setEditingProject(null);
        setProjectTechInput("");
      }
    }

    const schema =
      mode === "submit_review" ? freelancerSubmitSchema : freelancerDraftSchema;
    const parsed = schema.safeParse(profileToSave);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Please check required fields.";
      setFormError(msg);
      notify({ title: "Check profile fields", description: msg, variant: "error" });
      return;
    }

    setSavingAction(mode === "submit_review" ? "submit" : "draft");
    try {
      const updated = await saveMyFreelancerProfile(mode, profileToSave);
      setProfile(updated);
      onProfileUpdated(updated);
      notify({
        title:
          updated.status === "approved"
            ? "Profile 100% complete & verified!"
            : mode === "submit_review"
              ? "Profile submitted for review"
              : "Draft saved",
        description:
          updated.status === "approved"
            ? "Your profile is active and visible to all clients with full details."
            : mode === "submit_review"
              ? "Your profile has been submitted for verification."
              : "Your changes have been safely saved.",
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save profile";
      setFormError(msg);
      notify({ title: "Save failed", description: msg, variant: "error" });
    } finally {
      setSavingAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress & Step Bar */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--br-accent)]">
                Profile Completion
              </p>
              <p className="text-sm font-semibold text-[var(--br-text)]">
                {completion.percentage}% Complete
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="glass"
                size="sm"
                disabled={readOnly || savingAction !== null}
                onClick={() => handlePersist("save_draft")}
              >
                {savingAction === "draft" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>Save Draft</span>
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={readOnly || savingAction !== null}
                onClick={() => handlePersist("submit_review")}
              >
                {savingAction === "submit" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>
                  {profile.status === "approved"
                    ? "Save Profile Changes"
                    : profile.status === "rejected"
                      ? "Resubmit for Review"
                      : "Complete & Activate Profile"}
                </span>
              </Button>
            </div>
          </div>

          <Progress value={completion.percentage} />

          {completion.missingItems.length > 0 && (
            <p className="text-[11px] text-[#FBBF24]">
              Remaining to reach 100%: {completion.missingItems.join(" · ")}
            </p>
          )}

          {/* Step Navigation Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = activeStep === step.id;
              const stepDone =
                (step.id === 0 && completion.sections.personal) ||
                (step.id === 1 && completion.sections.skills) ||
                (step.id === 2 && completion.sections.resume) ||
                (step.id === 3 && completion.sections.portfolio) ||
                (step.id === 4 && completion.sections.projects) ||
                (step.id === 5 && completion.sections.rate);

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveStep(step.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? "border-[var(--br-accent)] bg-[var(--br-accent-soft)] text-[var(--br-text)]"
                      : "border-[var(--br-border)] bg-white/[0.02] text-[var(--br-muted)] hover:text-[var(--br-text)]"
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{step.label}</span>
                  </span>
                  {stepDone && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {formError && (
        <div className="flex items-start gap-2 rounded-xl border border-[#FB7185]/45 bg-[#FB7185]/10 p-3.5 text-xs text-[#FB7185]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{STEPS[activeStep].label}</CardTitle>
          <CardDescription>
            {activeStep === 0 &&
              "Core personal and professional identity visible to clients and reviewers."}
            {activeStep === 1 &&
              "Tag your technical skills and choose relevant service domains."}
            {activeStep === 2 &&
              "Upload your latest resume in PDF format (stored privately in Supabase Storage)."}
            {activeStep === 3 &&
              "Link your GitHub, personal portfolio, LinkedIn, and supporting references."}
            {activeStep === 4 &&
              "Showcase past projects with technologies, role, links, and screenshots."}
            {activeStep === 5 &&
              "Provide indicative pricing for your profile (displayed as informational metadata only) and submit for review."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* STEP 0: PERSONAL & PROFESSIONAL INFO */}
          {activeStep === 0 && (
            <div className="space-y-5">
              {/* Optional Photo Upload */}
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--br-border)] bg-white/[0.02] p-4">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-[var(--br-border)] bg-[var(--br-surface)]">
                  {profile.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName || "Profile photograph"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound className="h-7 w-7 text-[var(--br-muted)]" />
                  )}
                </div>
                <div className="flex-1 min-w-[200px] space-y-1.5">
                  <p className="text-xs font-medium text-[var(--br-text)]">
                    Profile Photograph (Optional)
                  </p>
                  <p className="text-[11px] text-[var(--br-muted)]">
                    PNG, JPEG, or WebP up to 5 MB.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--br-border)] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[var(--br-text)] hover:bg-white/[0.08]">
                      {uploadingKind === "avatar" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                      )}
                      <span>{profile.avatarUrl ? "Replace Photo" : "Upload Photo"}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={readOnly || uploadingKind === "avatar"}
                        className="sr-only"
                        onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                      />
                    </label>
                    {profile.avatarUrl && !readOnly && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRemoveAvatar}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fp-fullName">Full Name *</Label>
                  <Input
                    id="fp-fullName"
                    disabled={readOnly}
                    value={profile.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fp-email">Contact Email *</Label>
                  <Input
                    id="fp-email"
                    type="email"
                    disabled={readOnly}
                    value={profile.contactEmail}
                    onChange={(e) => updateField("contactEmail", e.target.value)}
                    placeholder="you@studio.dev"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fp-headline">Professional Headline *</Label>
                <Input
                  id="fp-headline"
                  disabled={readOnly}
                  value={profile.professionalHeadline}
                  onChange={(e) => updateField("professionalHeadline", e.target.value)}
                  placeholder="Senior Full-Stack Engineer · Next.js, TypeScript & Supabase"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fp-years">Years of Experience *</Label>
                  <Input
                    id="fp-years"
                    type="number"
                    min={0}
                    max={60}
                    disabled={readOnly}
                    value={profile.yearsOfExperience}
                    onChange={(e) =>
                      updateField("yearsOfExperience", Number(e.target.value || 0))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fp-role">Current Role / Designation (Optional)</Label>
                  <Input
                    id="fp-role"
                    disabled={readOnly}
                    value={profile.currentRoleTitle || ""}
                    onChange={(e) => updateField("currentRoleTitle", e.target.value)}
                    placeholder="Staff Product Engineer"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fp-bio">Short Professional Bio * (min 30 chars)</Label>
                <Textarea
                  id="fp-bio"
                  rows={4}
                  disabled={readOnly}
                  value={profile.shortBio}
                  onChange={(e) => updateField("shortBio", e.target.value)}
                  placeholder="Summarize your core strengths, architectural focus, and the types of client products you ship best..."
                />
              </div>
            </div>
          )}

          {/* STEP 1: SKILLS & CATEGORIES */}
          {activeStep === 1 && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <Label>Skill Categories / Domains *</Label>
                <div className="flex flex-wrap gap-2">
                  {SKILL_CATEGORIES.map((cat) => {
                    const selected = profile.skillCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        disabled={readOnly}
                        onClick={() => toggleCategory(cat)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? "border-[var(--br-accent)] bg-[var(--br-accent-soft)] text-[var(--br-text)]"
                            : "border-[var(--br-border)] bg-white/[0.02] text-[var(--br-muted)] hover:text-[var(--br-text)]"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="fp-skill-input">Selected Skill Tags *</Label>
                <div className="flex gap-2">
                  <Input
                    id="fp-skill-input"
                    disabled={readOnly}
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkill(skillInput);
                      }
                    }}
                    placeholder="Type a skill (e.g. Next.js) and press Enter"
                  />
                  <Button
                    type="button"
                    variant="glass"
                    disabled={readOnly || !skillInput.trim()}
                    onClick={() => addSkill(skillInput)}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </Button>
                </div>

                {profile.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {profile.skills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="default"
                        className="gap-1.5 px-3 py-1 text-xs"
                      >
                        <span>{skill}</span>
                        {!readOnly && (
                          <button
                            type="button"
                            aria-label={`Remove ${skill}`}
                            onClick={() => removeSkill(skill)}
                            className="hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs text-[var(--br-muted)]">Quick add popular skills:</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.filter((s) => !profile.skills.includes(s)).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={readOnly}
                      onClick={() => addSkill(s)}
                      className="rounded-lg border border-[var(--br-border)] bg-white/[0.02] px-2.5 py-1 text-[11px] text-[var(--br-muted)] hover:border-[var(--br-accent)] hover:text-[var(--br-text)]"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: RESUME (PDF) */}
          {activeStep === 2 && (
            <div className="space-y-5">
              {profile.resumePath && profile.resumeFilename ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#34D399]/35 bg-[#34D399]/[0.06] p-5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#34D399]/15 text-[#34D399]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--br-text)]">
                        {profile.resumeFilename}
                      </p>
                      <p className="text-xs text-[var(--br-muted)]">
                        Stored securely in Supabase Storage (PDF)
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {profile.resumeUrl && (
                      <Button asChild size="sm" variant="glass">
                        <a
                          href={profile.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>View PDF</span>
                        </a>
                      </Button>
                    )}
                    {!readOnly && (
                      <>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--br-border)] bg-white/[0.05] px-3 py-2 text-xs font-medium text-[var(--br-text)] hover:bg-white/[0.1]">
                          <span>Replace</span>
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            className="sr-only"
                            onChange={(e) => handleResumeUpload(e.target.files?.[0])}
                          />
                        </label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleRemoveResume}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" />
                          <span>Remove</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[var(--br-border)] bg-white/[0.02] p-10 text-center transition hover:border-[var(--br-accent)]">
                  {uploadingKind === "resume" ? (
                    <Loader2 className="h-8 w-8 animate-spin text-[var(--br-accent)]" />
                  ) : (
                    <UploadCloud className="h-8 w-8 text-[var(--br-accent)]" />
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--br-text)]">
                      Upload Resume (PDF only)
                    </p>
                    <p className="text-xs text-[var(--br-muted)]">
                      Maximum file size 10 MB. Stored privately and accessible only to you and BriefReady reviewers.
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={readOnly || uploadingKind === "resume"}
                    className="sr-only"
                    onChange={(e) => handleResumeUpload(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          )}

          {/* STEP 3: PORTFOLIO LINKS */}
          {activeStep === 3 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fp-github">GitHub Profile URL</Label>
                  <Input
                    id="fp-github"
                    type="url"
                    disabled={readOnly}
                    value={profile.githubUrl || ""}
                    onChange={(e) => updateField("githubUrl", e.target.value)}
                    placeholder="https://github.com/username"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fp-portfolio">Personal Portfolio URL</Label>
                  <Input
                    id="fp-portfolio"
                    type="url"
                    disabled={readOnly}
                    value={profile.portfolioUrl || ""}
                    onChange={(e) => updateField("portfolioUrl", e.target.value)}
                    placeholder="https://yourportfolio.dev"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fp-linkedin">LinkedIn Profile URL</Label>
                <Input
                  id="fp-linkedin"
                  type="url"
                  disabled={readOnly}
                  value={profile.linkedinUrl || ""}
                  onChange={(e) => updateField("linkedinUrl", e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                />
              </div>

              <div className="space-y-3 border-t border-[var(--br-border)] pt-4">
                <Label>Other Relevant Links (Optional)</Label>
                <div className="grid gap-2 sm:grid-cols-12">
                  <Input
                    className="sm:col-span-4"
                    disabled={readOnly}
                    value={otherLinkLabel}
                    onChange={(e) => setOtherLinkLabel(e.target.value)}
                    placeholder="Label (e.g. Dribbble, Medium)"
                  />
                  <Input
                    className="sm:col-span-6"
                    disabled={readOnly}
                    value={otherLinkUrl}
                    onChange={(e) => setOtherLinkUrl(e.target.value)}
                    placeholder="https://..."
                  />
                  <Button
                    type="button"
                    variant="glass"
                    className="sm:col-span-2"
                    disabled={readOnly || !otherLinkLabel.trim() || !otherLinkUrl.trim()}
                    onClick={addOtherLink}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </Button>
                </div>

                {profile.otherLinks.length > 0 && (
                  <div className="space-y-2">
                    {profile.otherLinks.map((lnk) => (
                      <div
                        key={lnk.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--br-border)] bg-white/[0.02] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--br-text)]">{lnk.label}</p>
                          <p className="truncate text-[var(--br-muted)]">{lnk.url}</p>
                        </div>
                        {!readOnly && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              updateField(
                                "otherLinks",
                                profile.otherLinks.filter((x) => x.id !== lnk.id)
                              )
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: PROJECT EXPERIENCE */}
          {activeStep === 4 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[var(--br-muted)]">
                  Add representative projects showing your technical execution ({profile.projects.length} added).
                </p>
                {!readOnly && !editingProject && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setEditingProject(createBlankProject())}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Project</span>
                  </Button>
                )}
              </div>

              {editingProject && (
                <div className="space-y-4 rounded-2xl border border-[var(--br-accent)]/40 bg-[var(--br-accent)]/[0.04] p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-[var(--br-text)]">
                      Project Details
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingProject(null)}
                    >
                      Cancel
                    </Button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Project Title *</Label>
                      <Input
                        value={editingProject.title}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, title: e.target.value })
                        }
                        placeholder="e.g., Customer Billing Portal"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Project Category *</Label>
                      <Select
                        value={editingProject.category}
                        onValueChange={(val) =>
                          setEditingProject({ ...editingProject, category: val })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PROJECT_CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Your Role *</Label>
                      <Input
                        value={editingProject.role}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, role: e.target.value })
                        }
                        placeholder="Lead Frontend Architect"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Client / Organisation (Optional)</Label>
                      <Input
                        value={editingProject.clientOrOrganization || ""}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            clientOrOrganization: e.target.value,
                          })
                        }
                        placeholder="e.g., Acme Corp"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Short Description *</Label>
                    <Textarea
                      rows={3}
                      value={editingProject.description}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          description: e.target.value,
                        })
                      }
                      placeholder="Describe the problem solved, architecture, and measurable outcomes..."
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Technologies Used *</Label>
                    <div className="flex gap-2">
                      <Input
                        value={projectTechInput}
                        onChange={(e) => setProjectTechInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const clean = projectTechInput.trim();
                            if (clean && !editingProject.technologies.includes(clean)) {
                              setEditingProject({
                                ...editingProject,
                                technologies: [...editingProject.technologies, clean],
                              });
                            }
                            setProjectTechInput("");
                          }
                        }}
                        placeholder="Add technology (e.g. React, PostgreSQL) & press Enter"
                      />
                      <Button
                        type="button"
                        variant="glass"
                        onClick={() => {
                          const clean = projectTechInput.trim();
                          if (clean && !editingProject.technologies.includes(clean)) {
                            setEditingProject({
                              ...editingProject,
                              technologies: [...editingProject.technologies, clean],
                            });
                          }
                          setProjectTechInput("");
                        }}
                      >
                        Add
                      </Button>
                    </div>
                    {editingProject.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {editingProject.technologies.map((tech) => (
                          <Badge key={tech} variant="violet" className="gap-1.5">
                            <span>{tech}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingProject({
                                  ...editingProject,
                                  technologies: editingProject.technologies.filter(
                                    (t) => t !== tech
                                  ),
                                })
                              }
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Live Project URL (Optional)</Label>
                      <Input
                        type="url"
                        value={editingProject.liveUrl || ""}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, liveUrl: e.target.value })
                        }
                        placeholder="https://app.example.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>GitHub / Repository URL (Optional)</Label>
                      <Input
                        type="url"
                        value={editingProject.repositoryUrl || ""}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            repositoryUrl: e.target.value,
                          })
                        }
                        placeholder="https://github.com/org/repo"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Project Screenshots (Optional)</Label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--br-border)] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[var(--br-text)] hover:bg-white/[0.08]">
                        {uploadingKind === "screenshot" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                        )}
                        <span>Upload Screenshot</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploadingKind === "screenshot"}
                          className="sr-only"
                          onChange={(e) =>
                            handleProjectScreenshotUpload(e.target.files?.[0])
                          }
                        />
                      </label>
                    </div>
                    {editingProject.screenshots.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                        {editingProject.screenshots.map((shot) => (
                          <div
                            key={shot.id}
                            className="relative overflow-hidden rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={shot.url}
                              alt={shot.name}
                              className="h-24 w-full object-cover"
                            />
                            <button
                              type="button"
                              aria-label={`Remove ${shot.name}`}
                              onClick={() => {
                                void deleteFreelancerAsset(
                                  "freelancer-media",
                                  shot.path
                                ).catch(() => {});
                                setEditingProject({
                                  ...editingProject,
                                  screenshots: editingProject.screenshots.filter(
                                    (s) => s.id !== shot.id
                                  ),
                                });
                              }}
                              className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" onClick={handleSaveProjectEntry}>
                      Save Project Entry
                    </Button>
                  </div>
                </div>
              )}

              {profile.projects.length === 0 && !editingProject ? (
                <div className="rounded-2xl border border-dashed border-[var(--br-border)] p-8 text-center text-xs text-[var(--br-muted)]">
                  No project experience added yet. Click &ldquo;Add Project&rdquo; to showcase your work.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {profile.projects.map((proj) => (
                    <div
                      key={proj.id}
                      className="flex flex-col justify-between rounded-2xl border border-[var(--br-border)] bg-white/[0.02] p-4 space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--br-accent-2)]">
                              {proj.category}
                            </p>
                            <h3 className="text-sm font-semibold text-[var(--br-text)]">
                              {proj.title}
                            </h3>
                            <p className="text-xs text-[var(--br-muted)]">
                              {proj.role}
                              {proj.clientOrOrganization
                                ? ` · ${proj.clientOrOrganization}`
                                : ""}
                            </p>
                          </div>
                          {!readOnly && (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingProject(proj)}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteProject(proj.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" />
                              </Button>
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-[var(--br-muted)] line-clamp-3 leading-relaxed">
                          {proj.description}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {proj.technologies.map((tech) => (
                            <Badge key={tech} variant="secondary" className="text-[10px]">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: RATE INFO & SUBMIT */}
          {activeStep === 5 && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[var(--br-border)] bg-white/[0.02] p-3.5 text-xs text-[var(--br-muted)]">
                <strong className="text-[var(--br-text)]">Profile Information Only:</strong>{" "}
                Your starting rate helps clients understand project fit during brief matching. BriefReady does not process payments, escrow, or invoices here.
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Pricing Type *</Label>
                  <Select
                    disabled={readOnly}
                    value={profile.pricingType}
                    onValueChange={(val: PricingType) => updateField("pricingType", val)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Hourly">Hourly</SelectItem>
                      <SelectItem value="Fixed Project">Fixed Project</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fp-rate">Starting Rate *</Label>
                  <Input
                    id="fp-rate"
                    type="number"
                    min={0}
                    step="1"
                    disabled={readOnly}
                    value={profile.startingRate ?? ""}
                    onChange={(e) =>
                      updateField(
                        "startingRate",
                        e.target.value === "" ? null : Number(e.target.value)
                      )
                    }
                    placeholder={profile.pricingType === "Hourly" ? "95" : "2500"}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Currency *</Label>
                  <Select
                    disabled={readOnly}
                    value={profile.currency}
                    onValueChange={(val) => updateField("currency", val)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_CURRENCIES.map((cur) => (
                        <SelectItem key={cur} value={cur}>
                          {cur}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Readiness Checklist */}
              <div className="rounded-2xl border border-[var(--br-border)] bg-white/[0.02] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[var(--br-text)]">
                  Submission Readiness Checklist
                </p>
                {completion.missingItems.length === 0 ? (
                  <p className="flex items-center gap-2 text-xs text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>All required profile sections are complete and ready for admin review.</span>
                  </p>
                ) : (
                  <ul className="space-y-1 text-xs text-[var(--br-muted)]">
                    {completion.missingItems.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Step Footer Navigation */}
          <div className="flex items-center justify-between border-t border-[var(--br-border)] pt-5">
            <Button
              type="button"
              variant="glass"
              disabled={activeStep === 0}
              onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>

            {activeStep < STEPS.length - 1 ? (
              <Button
                type="button"
                onClick={() => setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))}
              >
                <span>Next Section</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={readOnly || savingAction !== null}
                onClick={() => handlePersist("submit_review")}
              >
                {savingAction === "submit" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Briefcase className="h-4 w-4" />
                )}
                <span>
                  {profile.status === "approved"
                    ? "Save Profile Changes"
                    : profile.status === "rejected"
                      ? "Resubmit for Review"
                      : "Complete & Activate Profile"}
                </span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
