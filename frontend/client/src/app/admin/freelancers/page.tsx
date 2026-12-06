"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  FileEdit,
  FileText,
  FolderGit2,
  Github,
  Globe,
  Linkedin,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { BriefReadyLogo } from "@/components/shared/BriefReadyLogo";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { LoadingState } from "@/components/shared/LoadingState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import {
  AdminFreelancerCounts,
  fetchAdminFreelancers,
  performAdminFreelancerAction,
} from "@/services/freelancerOnboardingService";
import { FreelancerOnboardingProfile, FreelancerProfileStatus, PricingType } from "@/types";
import { SUPPORTED_CURRENCIES } from "@/lib/freelancerOnboarding";
import { formatShortDate } from "@/lib/utils";

function statusBadgeVariant(status: FreelancerProfileStatus) {
  if (status === "approved") return "success";
  if (status === "pending_review") return "warning";
  if (status === "rejected" || status === "suspended") return "destructive";
  return "default";
}

function AdminFreelancersPortalContent() {
  const router = useRouter();
  const { signOutSession } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const [freelancers, setFreelancers] = useState<FreelancerOnboardingProfile[]>([]);
  const [counts, setCounts] = useState<AdminFreelancerCounts>({
    total: 0,
    draft: 0,
    pending_review: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
  });
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FreelancerProfileStatus | "all">("all");
  const [skillFilter, setSkillFilter] = useState("");
  const [minExpFilter, setMinExpFilter] = useState<string>("0");

  // Reject / Suspend dialog
  const [reasonDialog, setReasonDialog] = useState<{
    open: boolean;
    mode: "reject" | "suspend";
    reason: string;
  }>({ open: false, mode: "reject", reason: "" });

  // Admin Edit dialog
  const [editDraft, setEditDraft] = useState<FreelancerOnboardingProfile | null>(null);
  const [editSkillsText, setEditSkillsText] = useState("");

  const loadFreelancers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminFreelancers({
        q: query,
        status: statusFilter,
        skill: skillFilter,
        minExperience: Number(minExpFilter) || 0,
      });
      setFreelancers(res.freelancers);
      setCounts(res.counts);
      setSelectedUserId((prev) => {
        if (prev && res.freelancers.some((f) => f.userId === prev)) return prev;
        return res.freelancers[0]?.userId || null;
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to load profiles");
    } finally {
      setLoading(false);
    }
  }, [minExpFilter, query, skillFilter, statusFilter]);

  useEffect(() => {
    void loadFreelancers();
  }, [loadFreelancers]);

  const selected =
    freelancers.find((f) => f.userId === selectedUserId) || freelancers[0] || null;

  const handleAction = async (
    payload:
      | { action: "approve" }
      | { action: "reactivate" }
      | { action: "reject"; reason: string }
      | { action: "suspend"; reason: string }
  ) => {
    if (!selected) return;
    setActionBusy(true);
    try {
      const updated = await performAdminFreelancerAction(selected.userId, payload);
      setFreelancers((prev) =>
        prev.map((f) => (f.userId === updated.userId ? updated : f))
      );
      setReasonDialog({ open: false, mode: "reject", reason: "" });
      notify({
        title: `Profile ${updated.status}`,
        description: `${updated.fullName} updated successfully.`,
        variant: "success",
      });
      void loadFreelancers();
    } catch (err) {
      notify({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Unable to update profile",
        variant: "error",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const openEditModal = (profile: FreelancerOnboardingProfile) => {
    setEditDraft(profile);
    setEditSkillsText(profile.skills.join(", "));
  };

  const handleSaveAdminEdit = async () => {
    if (!editDraft) return;
    setActionBusy(true);
    const updatedSkills = editSkillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const updated = await performAdminFreelancerAction(editDraft.userId, {
        action: "edit",
        profile: {
          ...editDraft,
          skills: updatedSkills,
        },
        adminNotes: editDraft.adminNotes,
      });
      setFreelancers((prev) =>
        prev.map((f) => (f.userId === updated.userId ? updated : f))
      );
      setEditDraft(null);
      notify({
        title: "Profile updated",
        description: `Saved admin edits for ${updated.fullName}.`,
        variant: "success",
      });
    } catch (err) {
      notify({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not save edits",
        variant: "error",
      });
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="min-h-screen midnight-ambient text-[var(--br-text)]">
      <header
        style={{ borderColor: "var(--br-border)" }}
        className="border-b px-4 sm:px-8 py-4 backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center">
              <BriefReadyLogo className="h-7" priority />
            </Link>
            <Badge variant="violet" className="uppercase tracking-wider text-[10px]">
              <ShieldCheck className="mr-1 h-3 w-3" />
              Admin Portal
            </Badge>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeSelector />
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={async () => {
                await signOutSession();
                router.push("/login");
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--br-text)]">
              Freelancer Verification &amp; Directory
            </h1>
            <p className="text-xs sm:text-sm text-[var(--br-muted)]">
              Review submitted freelancer profiles, verify resumes and project portfolios, and manage approval status.
            </p>
          </div>
          <Button type="button" variant="glass" size="sm" onClick={() => void loadFreelancers()}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </Button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: "Total Profiles", val: counts.total, color: "text-[var(--br-text)]" },
            { label: "Pending Review", val: counts.pending_review, color: "text-[#FBBF24]" },
            { label: "Approved", val: counts.approved, color: "text-[#34D399]" },
            { label: "Rejected", val: counts.rejected, color: "text-[#FB7185]" },
            { label: "Suspended", val: counts.suspended, color: "text-[#FB7185]" },
          ].map((k) => (
            <Card key={k.label}>
              <CardContent className="p-4">
                <p className="text-xs text-[var(--br-muted)]">{k.label}</p>
                <p className={`mt-1 text-2xl font-bold ${k.color}`}>{k.val}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search & Filter Bar */}
        <Card>
          <CardContent className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--br-muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email, headline..."
                className="pl-9"
              />
            </div>

            <Input
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              placeholder="Filter by skill (e.g. Next.js)"
            />

            <Select
              value={statusFilter}
              onValueChange={(val) =>
                setStatusFilter(val as FreelancerProfileStatus | "all")
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending_review">Pending Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>

            <Select value={minExpFilter} onValueChange={setMinExpFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Experience" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Any Experience</SelectItem>
                <SelectItem value="2">2+ Years</SelectItem>
                <SelectItem value="5">5+ Years</SelectItem>
                <SelectItem value="8">8+ Years</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 p-4 text-xs text-[#FB7185]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <LoadingState label="Loading freelancer submissions..." rows={4} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Left List */}
            <div className="lg:col-span-5 space-y-3">
              {freelancers.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-xs text-[var(--br-muted)]">
                    No freelancer profiles match your current filters.
                  </CardContent>
                </Card>
              ) : (
                freelancers.map((item) => {
                  const isSelected = selected?.userId === item.userId;
                  return (
                    <button
                      key={item.userId}
                      type="button"
                      onClick={() => setSelectedUserId(item.userId)}
                      className={`w-full text-left rounded-2xl border p-4 transition ${
                        isSelected
                          ? "border-[var(--br-accent)] bg-[var(--br-accent-soft)]"
                          : "border-[var(--br-border)] bg-white/[0.03] hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)]">
                            {item.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.avatarUrl}
                                alt={item.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <UserRound className="h-5 w-5 text-[var(--br-muted)]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--br-text)]">
                              {item.fullName}
                            </p>
                            <p className="truncate text-xs text-[var(--br-muted)]">
                              {item.professionalHeadline || item.contactEmail}
                            </p>
                          </div>
                        </div>
                        <Badge variant={statusBadgeVariant(item.status)}>
                          {item.status}
                        </Badge>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[var(--br-muted)]">
                        <span>{item.yearsOfExperience} yrs exp</span>
                        <span>·</span>
                        <span>{item.projects.length} projects</span>
                        {item.startingRate !== null && (
                          <>
                            <span>·</span>
                            <span>
                              {item.currency} {item.startingRate} ({item.pricingType})
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Detail Inspector */}
            <div className="lg:col-span-7">
              {selected ? (
                <Card>
                  <CardHeader className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--br-border)] bg-[var(--br-surface)]">
                          {selected.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={selected.avatarUrl}
                              alt={selected.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <UserRound className="h-7 w-7 text-[var(--br-muted)]" />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-xl">{selected.fullName}</CardTitle>
                            <Badge variant={statusBadgeVariant(selected.status)}>
                              {selected.status}
                            </Badge>
                          </div>
                          <CardDescription className="mt-1">
                            {selected.professionalHeadline || "No headline provided"}
                          </CardDescription>
                          <p className="mt-1 text-xs text-[var(--br-muted)]">
                            {selected.contactEmail} · {selected.yearsOfExperience} years experience
                            {selected.currentRoleTitle ? ` · ${selected.currentRoleTitle}` : ""}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="glass"
                        size="sm"
                        onClick={() => openEditModal(selected)}
                      >
                        <FileEdit className="h-3.5 w-3.5" />
                        <span>Edit Profile</span>
                      </Button>
                    </div>

                    {/* Admin Decision Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--br-border)] pt-4">
                      {selected.status !== "approved" && selected.status !== "suspended" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={actionBusy}
                          onClick={() => void handleAction({ action: "approve" })}
                          className="bg-emerald-500 text-[#080D1A] hover:bg-emerald-400"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Approve Profile</span>
                        </Button>
                      )}

                      {selected.status !== "rejected" && selected.status !== "suspended" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={actionBusy}
                          onClick={() =>
                            setReasonDialog({ open: true, mode: "reject", reason: "" })
                          }
                          className="border-[#FB7185]/45 text-[#FB7185] hover:bg-[#FB7185]/15"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Reject with Reason</span>
                        </Button>
                      )}

                      {selected.status === "suspended" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={actionBusy}
                          onClick={() => void handleAction({ action: "reactivate" })}
                        >
                          <RefreshCw className="h-4 w-4" />
                          <span>Reactivate Profile</span>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={actionBusy}
                          onClick={() =>
                            setReasonDialog({ open: true, mode: "suspend", reason: "" })
                          }
                          className="text-[#FB7185] hover:bg-[#FB7185]/10"
                        >
                          <Ban className="h-4 w-4" />
                          <span>Suspend</span>
                        </Button>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    {selected.rejectionReason && (
                      <div className="rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 p-3.5 text-xs text-[#FB7185]">
                        <strong>Rejection Reason:</strong> {selected.rejectionReason}
                      </div>
                    )}

                    {selected.suspensionReason && (
                      <div className="rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 p-3.5 text-xs text-[#FB7185]">
                        <strong>Suspension Reason:</strong> {selected.suspensionReason}
                      </div>
                    )}

                    {/* Bio */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--br-muted)]">
                        Professional Bio
                      </p>
                      <p className="text-sm text-[var(--br-text)] leading-relaxed">
                        {selected.shortBio || "No bio submitted."}
                      </p>
                    </div>

                    {/* Skills & Categories */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--br-muted)]">
                        Skills &amp; Categories
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.skillCategories.map((c) => (
                          <Badge key={c} variant="violet">
                            {c}
                          </Badge>
                        ))}
                        {selected.skills.map((s) => (
                          <Badge key={s} variant="default">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Resume & Rate */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-[var(--br-border)] bg-white/[0.02] p-4 space-y-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--br-muted)]">
                          <FileText className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                          <span>Resume (PDF)</span>
                        </p>
                        {selected.resumeUrl && selected.resumeFilename ? (
                          <div className="space-y-2">
                            <p className="truncate text-xs font-medium text-[var(--br-text)]">
                              {selected.resumeFilename}
                            </p>
                            <Button asChild size="sm" variant="glass">
                              <a
                                href={selected.resumeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Open Signed PDF</span>
                              </a>
                            </Button>
                          </div>
                        ) : (
                          <p className="text-xs text-[var(--br-muted)]">No resume uploaded</p>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[var(--br-border)] bg-white/[0.02] p-4 space-y-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--br-muted)]">
                          <DollarSign className="h-3.5 w-3.5 text-[#34D399]" />
                          <span>Rate Information (Profile Only)</span>
                        </p>
                        <p className="text-base font-bold text-[var(--br-text)]">
                          {selected.startingRate !== null
                            ? `${selected.currency} ${selected.startingRate} · ${selected.pricingType}`
                            : "Not specified"}
                        </p>
                        {selected.submittedAt && (
                          <p className="flex items-center gap-1 text-[11px] text-[var(--br-muted)]">
                            <Clock className="h-3 w-3" />
                            <span>Submitted {formatShortDate(selected.submittedAt)}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Portfolio Links */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--br-muted)]">
                        Portfolio &amp; Links
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selected.githubUrl && (
                          <Button asChild size="sm" variant="glass">
                            <a
                              href={selected.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Github className="h-3.5 w-3.5" />
                              <span>GitHub</span>
                            </a>
                          </Button>
                        )}
                        {selected.portfolioUrl && (
                          <Button asChild size="sm" variant="glass">
                            <a
                              href={selected.portfolioUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              <span>Portfolio</span>
                            </a>
                          </Button>
                        )}
                        {selected.linkedinUrl && (
                          <Button asChild size="sm" variant="glass">
                            <a
                              href={selected.linkedinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Linkedin className="h-3.5 w-3.5" />
                              <span>LinkedIn</span>
                            </a>
                          </Button>
                        )}
                        {selected.otherLinks.map((lnk) => (
                          <Button key={lnk.id} asChild size="sm" variant="glass">
                            <a
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>{lnk.label}</span>
                            </a>
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Project Experience */}
                    <div className="space-y-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--br-muted)]">
                        <FolderGit2 className="h-3.5 w-3.5 text-[var(--br-accent-2)]" />
                        <span>Project Experience ({selected.projects.length})</span>
                      </p>

                      {selected.projects.length === 0 ? (
                        <p className="text-xs text-[var(--br-muted)]">
                          No project experience entries submitted.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {selected.projects.map((proj) => (
                            <div
                              key={proj.id}
                              className="rounded-2xl border border-[var(--br-border)] bg-white/[0.02] p-4 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-semibold text-[var(--br-text)]">
                                    {proj.title}
                                  </p>
                                  <p className="text-xs text-[var(--br-muted)]">
                                    {proj.role} · {proj.category}
                                    {proj.clientOrOrganization
                                      ? ` · ${proj.clientOrOrganization}`
                                      : ""}
                                  </p>
                                </div>
                                <div className="flex gap-2">
                                  {proj.liveUrl && (
                                    <a
                                      href={proj.liveUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-[var(--br-accent)] hover:underline"
                                    >
                                      Live
                                    </a>
                                  )}
                                  {proj.repositoryUrl && (
                                    <a
                                      href={proj.repositoryUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-[var(--br-accent-2)] hover:underline"
                                    >
                                      Repo
                                    </a>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-[var(--br-muted)] leading-relaxed">
                                {proj.description}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {proj.technologies.map((t) => (
                                  <Badge key={t} variant="secondary" className="text-[10px]">
                                    {t}
                                  </Badge>
                                ))}
                              </div>
                              {proj.screenshots.length > 0 && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                                  {proj.screenshots.map((shot) => (
                                    <a
                                      key={shot.id}
                                      href={shot.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block overflow-hidden rounded-lg border border-[var(--br-border)]"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={shot.url}
                                        alt={shot.name}
                                        className="h-20 w-full object-cover"
                                      />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-10 text-center text-xs text-[var(--br-muted)]">
                    Select a freelancer profile from the list to inspect details.
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Reject / Suspend Reason Dialog */}
      <Dialog
        open={reasonDialog.open}
        onOpenChange={(open) => setReasonDialog((prev) => ({ ...prev, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reasonDialog.mode === "reject"
                ? "Reject Freelancer Profile"
                : "Suspend Freelancer Profile"}
            </DialogTitle>
            <DialogDescription>
              {reasonDialog.mode === "reject"
                ? "Provide a clear reason so the freelancer can update and resubmit their profile."
                : "Explain why this profile is being suspended. Access to workspace and projects will be blocked immediately."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="admin-reason">Reason *</Label>
            <Textarea
              id="admin-reason"
              rows={4}
              value={reasonDialog.reason}
              onChange={(e) =>
                setReasonDialog((prev) => ({ ...prev, reason: e.target.value }))
              }
              placeholder="Specify missing portfolio evidence, resume updates needed, or policy details..."
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="glass"
              onClick={() => setReasonDialog({ open: false, mode: "reject", reason: "" })}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={actionBusy || reasonDialog.reason.trim().length < 5}
              onClick={() =>
                void handleAction({
                  action: reasonDialog.mode,
                  reason: reasonDialog.reason.trim(),
                })
              }
              className="bg-[#FB7185] text-[#080D1A] hover:bg-[#FB7185]/90"
            >
              {actionBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {reasonDialog.mode === "reject" ? "Confirm Rejection" : "Confirm Suspension"}
              </span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Edit Dialog */}
      <Dialog
        open={Boolean(editDraft)}
        onOpenChange={(open) => {
          if (!open) setEditDraft(null);
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Freelancer Profile</DialogTitle>
            <DialogDescription>
              Adjust profile details when necessary before or after review.
            </DialogDescription>
          </DialogHeader>
          {editDraft && (
            <div className="space-y-4 py-2 max-h-[65vh] overflow-y-auto pr-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Full Name</Label>
                  <Input
                    value={editDraft.fullName}
                    onChange={(e) =>
                      setEditDraft({ ...editDraft, fullName: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Years of Experience</Label>
                  <Input
                    type="number"
                    min={0}
                    max={60}
                    value={editDraft.yearsOfExperience}
                    onChange={(e) =>
                      setEditDraft({
                        ...editDraft,
                        yearsOfExperience: Number(e.target.value || 0),
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Professional Headline</Label>
                <Input
                  value={editDraft.professionalHeadline}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      professionalHeadline: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Short Bio</Label>
                <Textarea
                  rows={3}
                  value={editDraft.shortBio}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, shortBio: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Skills (comma separated)</Label>
                <Input
                  value={editSkillsText}
                  onChange={(e) => setEditSkillsText(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Pricing Type</Label>
                  <Select
                    value={editDraft.pricingType}
                    onValueChange={(v: PricingType) =>
                      setEditDraft({ ...editDraft, pricingType: v })
                    }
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
                <div className="space-y-1.5">
                  <Label>Starting Rate</Label>
                  <Input
                    type="number"
                    min={0}
                    value={editDraft.startingRate ?? ""}
                    onChange={(e) =>
                      setEditDraft({
                        ...editDraft,
                        startingRate:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Currency</Label>
                  <Select
                    value={editDraft.currency}
                    onValueChange={(v) => setEditDraft({ ...editDraft, currency: v })}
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
              <div className="space-y-1.5">
                <Label>Internal Admin Notes</Label>
                <Textarea
                  rows={2}
                  value={editDraft.adminNotes || ""}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, adminNotes: e.target.value })
                  }
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="glass" onClick={() => setEditDraft(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={actionBusy} onClick={handleSaveAdminEdit}>
              {actionBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Changes</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminFreelancersPage() {
  return (
    <RoleGuard requiredRole="admin">
      <AdminFreelancersPortalContent />
    </RoleGuard>
  );
}
