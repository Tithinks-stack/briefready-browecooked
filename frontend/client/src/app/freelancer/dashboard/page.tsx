"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  UploadCloud,
} from "lucide-react";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { MilestoneStatusBadge, ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { formatRelativeDate, formatShortDate, getGreeting, getInitials } from "@/lib/utils";

export default function FreelancerDashboardPage() {
  const { authSession, freelancerProfile, projects, screenshots, annotations } =
    useUnifiedWorkspace();

  const activeProjects = projects.filter(
    (p) =>
      p.status === "in_progress" ||
      p.status === "awaiting_approval" ||
      p.milestones.length > 0
  );
  const flagship = activeProjects[0];

  const allMilestones = activeProjects.flatMap((p) => p.milestones);
  const inReviewCount = allMilestones.filter((m) => m.status === "In Review").length;
  const approvedCount = allMilestones.filter((m) => m.status === "Approved").length;
  const changeRequests = allMilestones.filter(
    (m) => Boolean(m.changeRequestNote) && m.status !== "Approved"
  );
  const openAnnotations = annotations.filter((a) => a.status !== "Resolved");

  const displayName =
    freelancerProfile.fullName?.trim() ||
    authSession?.displayName?.trim() ||
    authSession?.email?.split("@")[0] ||
    "Freelancer";

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <FreelancerAppShell
      title="Freelancer Overview"
      subtitle={`${getGreeting()}, ${displayName} · Shared project execution & visual review queue`}
    >
      <div className="space-y-6">
        {/* Dynamic Profile Greeting Header */}
        <div
          style={{
            borderColor: "var(--br-border)",
            backgroundColor: "var(--br-card-bg)",
            boxShadow: "var(--br-shadow)",
          }}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4 backdrop-blur-xl"
        >
          <div className="flex items-center gap-3.5">
            <div
              style={{
                background: "linear-gradient(135deg, var(--br-accent-2), var(--br-accent))",
              }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-[#080D1A] shadow-md"
            >
              {getInitials(displayName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-[var(--br-text)]">
                  {getGreeting()}, {displayName}
                </h2>
                <Badge variant="violet" className="text-[10px]">
                  {displayName}
                </Badge>
              </div>
              <p className="text-xs text-[var(--br-muted)] flex flex-wrap items-center gap-1.5 mt-0.5">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                <span>{todayFormatted}</span>
                {freelancerProfile.title && (
                  <>
                    <span>·</span>
                    <span>{freelancerProfile.title}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <Button asChild variant="glass" size="sm">
            <Link href="/freelancer/onboarding">
              <span>View / Edit Profile</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Active Projects</p>
                <p className="mt-1 text-2xl font-bold text-[#F4F6FC]">{activeProjects.length}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B9CFF]/15 text-[#8B9CFF]">
                <FolderKanban className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Milestones In Review</p>
                <p className="mt-1 text-2xl font-bold text-[#FBBF24]">{inReviewCount}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBBF24]/15 text-[#FBBF24]">
                <Clock className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Open Client Annotations</p>
                <p className="mt-1 text-2xl font-bold text-[#A78BFA]">{openAnnotations.length}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A78BFA]/15 text-[#A78BFA]">
                <Eye className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Approved Milestones</p>
                <p className="mt-1 text-2xl font-bold text-[#34D399]">{approvedCount}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#34D399]/15 text-[#34D399]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Client Change Request Alert */}
        {changeRequests.length > 0 && (
          <Card className="border-[#FB7185]/40 bg-[#FB7185]/[0.07]">
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#F4F6FC]">
                    Client Requested Revisions on {changeRequests[0].title}
                  </p>
                  <p className="text-xs text-[#F4F6FC]/85">
                    &ldquo;{changeRequests[0].changeRequestNote}&rdquo;
                  </p>
                </div>
              </div>
              <Button asChild size="sm" variant="glass" className="shrink-0">
                <Link href="/freelancer/milestones">
                  <UploadCloud className="h-4 w-4 text-[#A78BFA]" />
                  <span>Upload Updated Preview</span>
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Active Project Card or Clean Empty State */}
        {flagship ? (
          <Card className="border-[#8B9CFF]/30 bg-gradient-to-br from-[#8B9CFF]/[0.08] via-white/[0.03] to-transparent">
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectStatusBadge status={flagship.status} />
                  {flagship.clientName && (
                    <Badge variant="secondary">
                      Client: {flagship.clientName}
                      {flagship.clientCompany ? ` (${flagship.clientCompany})` : ""}
                    </Badge>
                  )}
                  <Badge variant="violet">
                    {screenshots.filter((s) => s.projectId === flagship.id).length} Preview Versions
                  </Badge>
                </div>
                <CardTitle className="text-lg sm:text-xl text-[#F4F6FC]">
                  {flagship.title}
                </CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="glass" size="sm">
                  <Link href={`/freelancer/projects/${flagship.id}`}>
                    <span>Open Project Workspace</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/freelancer/milestones">
                    <UploadCloud className="h-3.5 w-3.5" />
                    <span>Manage Milestones</span>
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs sm:text-sm text-[#929DB3] max-w-3xl leading-relaxed">
                {flagship.summary}
              </p>

              {flagship.milestones.length > 0 && (
                <div className="grid gap-3 md:grid-cols-3">
                  {flagship.milestones.map((ms) => (
                    <div
                      key={ms.id}
                      className="rounded-xl border border-white/[0.08] bg-[#0D1425]/65 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
                          {ms.phaseTitle}
                        </span>
                        <MilestoneStatusBadge status={ms.status} />
                      </div>
                      <p className="text-sm font-semibold text-[#F4F6FC]">{ms.title}</p>
                      <Progress value={ms.progress} />
                      <div className="flex items-center justify-between text-[11px] text-[#929DB3]">
                        <span>{ms.progress}% deliverables</span>
                        <span>Due {formatShortDate(ms.dueDate)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            icon={FolderKanban}
            title="No assigned projects yet"
            description="Once a client selects you for a project, it will appear here with milestones, deliverables, and visual reviews."
            action={
              <Button asChild variant="glass" size="sm">
                <Link href="/freelancer/onboarding">Review Your Profile</Link>
              </Button>
            }
          />
        )}

        {/* Recent Client Visual Annotations */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#A78BFA]" />
              <span>Recent Client Visual Feedback</span>
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/freelancer/reviews">
                <span>Open Full Review Queue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {annotations.length === 0 ? (
              <p className="text-xs text-[#929DB3]">
                No client annotations yet. Submit a preview to receive pinned visual feedback.
              </p>
            ) : (
              annotations.slice(0, 4).map((ann) => (
                <Link
                  key={ann.id}
                  href={`/freelancer/reviews?screen=${ann.screenshotId}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3.5 hover:border-[#8B9CFF]/45 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#8B9CFF] text-xs font-bold text-[#080D1A]">
                      {ann.indexNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F4F6FC]">
                        {ann.authorName} ·{" "}
                        <span className="font-normal text-[#929DB3]">
                          {formatRelativeDate(ann.createdAt)}
                        </span>
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#929DB3]">
                        &ldquo;{ann.comment}&rdquo;
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={ann.status === "Resolved" ? "success" : "warning"}
                    className="shrink-0 self-start sm:self-center"
                  >
                    {ann.status}
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </FreelancerAppShell>
  );
}
