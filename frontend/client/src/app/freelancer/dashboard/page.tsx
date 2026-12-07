"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { ClientAppointmentProfileBox } from "@/components/freelancer/ClientAppointmentProfileBox";
import { LogProgressModal } from "@/components/freelancer/LogProgressModal";
import { MilestoneStatusBadge, ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  ProgressTrendLineChart,
  ProjectProgressBarChart,
  StatusDonutChart,
} from "@/components/dashboard/AnalyticsCharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import {
  buildSharedProgressTrend,
  computeProjectLiveProgress,
  computeTotalLoggedHours,
} from "@/lib/projectMetrics";
import { formatRelativeDate, formatShortDate, getGreeting, getInitials } from "@/lib/utils";
import { Project } from "@/types";

export default function FreelancerDashboardPage() {
  const {
    authSession,
    freelancerProfile,
    projects,
    screenshots,
    annotations,
    respondToProjectAppointment,
    refreshWorkspace,
  } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const [responseNotes, setResponseNotes] = useState<Record<string, string>>({});
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [progressModalProject, setProgressModalProject] = useState<Project | null>(null);

  const pendingApprovals = projects.filter(
    (p) => p.appointmentStatus === "pending_freelancer_approval"
  );
  const activeProjects = projects.filter(
    (p) =>
      p.appointmentStatus === "approved" ||
      (p.appointmentStatus !== "pending_freelancer_approval" &&
        p.appointmentStatus !== "declined" &&
        (p.status === "in_progress" ||
          p.status === "awaiting_approval" ||
          p.status === "completed" ||
          p.milestones.length > 0))
  );
  const flagship = activeProjects[0];

  const allMilestones = activeProjects.flatMap((p) => p.milestones);
  const inReviewCount = allMilestones.filter((m) => m.status === "In Review").length;
  const changeRequests = allMilestones.filter(
    (m) => Boolean(m.changeRequestNote) && m.status !== "Approved"
  );
  const openAnnotations = annotations.filter((a) => a.status !== "Resolved");

  const avgProgress =
    activeProjects.length > 0
      ? Math.round(
          activeProjects.reduce((acc, p) => acc + computeProjectLiveProgress(p), 0) /
            activeProjects.length
        )
      : 0;
  const totalLoggedHours = activeProjects.reduce(
    (acc, p) => acc + computeTotalLoggedHours(p),
    0
  );

  // Dashboard graphs synchronized with approvals, milestones & progress updates
  const donutData = [
    {
      name: "Approved & Active",
      value: activeProjects.filter((p) => p.status !== "completed" && p.status !== "awaiting_approval").length,
      color: "var(--br-chart-1)",
    },
    {
      name: "Needs My Approval",
      value: pendingApprovals.length,
      color: "var(--br-chart-4)",
    },
    {
      name: "In Client Review",
      value: activeProjects.filter((p) => p.status === "awaiting_approval").length,
      color: "#A78BFA",
    },
    {
      name: "Completed",
      value: activeProjects.filter((p) => p.status === "completed").length,
      color: "var(--br-chart-3)",
    },
  ];
  const hasDonutValues = donutData.some((d) => d.value > 0);

  const progressBarData = activeProjects.map((p, idx) => ({
    name: p.title.split(" ")[0] || `P${idx + 1}`,
    progress: computeProjectLiveProgress(p),
    hours: computeTotalLoggedHours(p),
  }));

  const trendData = buildSharedProgressTrend(activeProjects);

  const recentProgressUpdates = activeProjects
    .flatMap((p) =>
      (p.progressUpdates || []).map((u) => ({
        ...u,
        projectTitle: p.title,
      }))
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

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

  const handleDecision = async (
    proj: Project,
    decision: "approved" | "declined"
  ) => {
    setBusyProjectId(proj.id);
    try {
      await respondToProjectAppointment(
        proj.id,
        decision,
        responseNotes[proj.id]
      );
      notify({
        title:
          decision === "approved"
            ? `Approved "${proj.title}"`
            : `Declined "${proj.title}"`,
        description:
          decision === "approved"
            ? "Client notified! Milestones are unlocked and you can now log progress & inputs."
            : "Client notified of your decision.",
        variant: decision === "approved" ? "success" : "warning",
      });
    } finally {
      setBusyProjectId(null);
    }
  };

  return (
    <FreelancerAppShell
      title="Freelancer Overview"
      subtitle={`${getGreeting()}, ${displayName} · Client appointments, live progress & execution analytics`}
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
                <Badge
                  variant={
                    authSession?.freelancerStatus === "approved" ? "success" : "violet"
                  }
                  className="text-[10px]"
                >
                  {authSession?.freelancerStatus === "approved"
                    ? "Verified Specialist"
                    : "Registered Freelancer"}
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

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={() => void refreshWorkspace()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </Button>
            <Button asChild variant="glass" size="sm">
              <Link href="/freelancer/messages">
                <MessageSquare className="h-3.5 w-3.5 text-[#8B9CFF]" />
                <span>Project Chat</span>
              </Link>
            </Button>
            {flagship && (
              <Button
                type="button"
                size="sm"
                onClick={() => setProgressModalProject(flagship)}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Log Progress &amp; Input</span>
              </Button>
            )}
            <Button asChild variant="glass" size="sm">
              <Link href="/freelancer/onboarding">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Profile &amp; Portfolio</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Non-blocking Profile Completion Reminder if not yet verified */}
        {authSession?.freelancerStatus !== "approved" && (
          <Card className="border-[#8B9CFF]/30 bg-[#8B9CFF]/[0.06]">
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
              <div className="text-xs sm:text-sm">
                <p className="font-semibold text-[#F4F6FC]">
                  Complete Your Specialist Profile ({authSession?.freelancerStatus || "draft"})
                </p>
                <p className="text-[#929DB3] text-xs">
                  Add your skills, experience, hourly rate, resume, and portfolio projects so clients see all your details when appointing you.
                </p>
              </div>
              <Button asChild size="sm" variant="glass" className="shrink-0">
                <Link href="/freelancer/onboarding">
                  <span>Complete Profile</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Incoming Client Project Requests (Needs Approval) */}
        {pendingApprovals.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#FBBF24] flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>
                  Incoming Client Project Appointments ({pendingApprovals.length} Needs Approval)
                </span>
              </h3>
            </div>

            <div className="grid gap-4">
              {pendingApprovals.map((proj) => (
                <Card
                  key={proj.id}
                  className="border-[#FBBF24]/45 bg-gradient-to-br from-[#FBBF24]/[0.09] via-white/[0.03] to-transparent"
                >
                  <CardContent className="p-5 space-y-4">
                    <ClientAppointmentProfileBox project={proj} />

                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="warning">Needs Your Approval</Badge>
                          <Badge variant="violet">{proj.category}</Badge>
                          <Badge variant="secondary">
                            Client: {proj.clientName || "Client"}
                            {proj.clientCompany ? ` (${proj.clientCompany})` : ""}
                          </Badge>
                        </div>
                        <h4 className="text-lg font-bold text-[#F4F6FC]">{proj.title}</h4>
                        <p className="text-xs sm:text-sm text-[#929DB3] leading-relaxed">
                          {proj.originalBriefText || proj.summary}
                        </p>
                      </div>

                      <div className="text-xs text-[#929DB3] shrink-0 space-y-1">
                        <p className="inline-flex items-center gap-1.5 text-[#F4F6FC]">
                          <CalendarDays className="h-3.5 w-3.5 text-[#8B9CFF]" />
                          {formatShortDate(proj.targetStartDate)} →{" "}
                          {formatShortDate(proj.targetEndDate)}
                        </p>
                        <p>{proj.cadence}</p>
                      </div>
                    </div>

                    {proj.expectedDeliverables.length > 0 && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3.5 space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
                          Client Needs These Deliverables
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {proj.expectedDeliverables.map((del, i) => (
                            <Badge key={i} variant="secondary" className="text-[11px]">
                              {del}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {proj.appointmentNote && (
                      <div className="rounded-xl border border-[#8B9CFF]/25 bg-[#8B9CFF]/[0.07] p-3 text-xs text-[#F4F6FC]">
                        <span className="font-semibold text-[#B4C0FF]">
                          Client Appointment Note:{" "}
                        </span>
                        {proj.appointmentNote}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                      <Input
                        value={responseNotes[proj.id] || ""}
                        onChange={(e) =>
                          setResponseNotes((prev) => ({
                            ...prev,
                            [proj.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional message to client (kickoff note or decline reason)..."
                        className="flex-1"
                      />
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button asChild variant="glass" size="sm">
                          <Link href={`/freelancer/projects/${proj.id}`}>
                            <span>Inspect Full Brief</span>
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyProjectId === proj.id}
                          onClick={() => void handleDecision(proj, "declined")}
                          className="border-[#FB7185]/45 text-[#FB7185] hover:bg-[#FB7185]/15"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Decline</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyProjectId === proj.id}
                          onClick={() => void handleDecision(proj, "approved")}
                          className="bg-emerald-500 text-[#080D1A] hover:bg-emerald-400"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {busyProjectId === proj.id
                              ? "Approving..."
                              : "Approve & Accept Project"}
                          </span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Approved Active Projects</p>
                <p className="mt-1 text-2xl font-bold text-[#F4F6FC]">
                  {activeProjects.length}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B9CFF]/15 text-[#8B9CFF]">
                <FolderKanban className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Pending My Approval</p>
                <p className="mt-1 text-2xl font-bold text-[#FBBF24]">
                  {pendingApprovals.length}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBBF24]/15 text-[#FBBF24]">
                <Clock className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Avg Live Progress</p>
                <p className="mt-1 text-2xl font-bold text-[#34D399]">{avgProgress}%</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#34D399]/15 text-[#34D399]">
                <TrendingUp className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#929DB3]">Hours Logged / In Review</p>
                <p className="mt-1 text-2xl font-bold text-[#A78BFA]">
                  {totalLoggedHours}h · {inReviewCount}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A78BFA]/15 text-[#A78BFA]">
                <Eye className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Synchronized Freelancer Dashboard Graphs */}
        <div className="grid gap-5 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                Project &amp; Approval Breakdown
              </CardTitle>
              <p className="text-xs text-[var(--br-muted)]">
                Live split of approvals, active work &amp; reviews
              </p>
            </CardHeader>
            <CardContent>
              {hasDonutValues ? (
                <StatusDonutChart data={donutData} />
              ) : (
                <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--br-border)] text-xs text-[var(--br-muted)]">
                  Approve a client project to populate status charts.
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                Project Progress &amp; Hours Logged
              </CardTitle>
              <p className="text-xs text-[var(--br-muted)]">
                Synced directly with client dashboard metrics
              </p>
            </CardHeader>
            <CardContent>
              {progressBarData.length > 0 ? (
                <ProjectProgressBarChart data={progressBarData} />
              ) : (
                <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--br-border)] text-xs text-[var(--br-muted)]">
                  No active projects yet.
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                Delivery Progress Trajectory
              </CardTitle>
              <p className="text-xs text-[var(--br-muted)]">
                Updates dynamically as you log progress &amp; inputs
              </p>
            </CardHeader>
            <CardContent>
              {trendData.length > 0 ? (
                <ProgressTrendLineChart data={trendData} />
              ) : (
                <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--br-border)] text-xs text-[var(--br-muted)]">
                  Submit progress updates to view delivery curve.
                </div>
              )}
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
                  <Badge variant="success">
                    {computeProjectLiveProgress(flagship)}% Progress
                  </Badge>
                  <Badge variant="violet">
                    {screenshots.filter((s) => s.projectId === flagship.id).length} Preview Versions
                  </Badge>
                </div>
                <CardTitle className="text-lg sm:text-xl text-[#F4F6FC]">
                  {flagship.title}
                </CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setProgressModalProject(flagship)}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Log Progress &amp; Input</span>
                </Button>
                <Button asChild variant="glass" size="sm">
                  <Link href={`/freelancer/projects/${flagship.id}`}>
                    <span>Open Workspace</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <ClientAppointmentProfileBox project={flagship} compact />

              <p className="text-xs sm:text-sm text-[#929DB3] max-w-3xl leading-relaxed">
                {flagship.originalBriefText || flagship.summary}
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
        ) : pendingApprovals.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No assigned projects yet"
            description="Once a client appoints you for a project, it will appear here for your approval, progress tracking, and visual reviews."
            action={
              <Button asChild variant="glass" size="sm">
                <Link href="/freelancer/onboarding">Review Your Profile</Link>
              </Button>
            }
          />
        ) : null}

        {/* Bottom 2-column Feed: Progress Logs & Visual Feedback */}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#34D399]" />
                <span>Your Progress Updates &amp; Client Inputs</span>
              </CardTitle>
              {flagship && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setProgressModalProject(flagship)}
                >
                  + Log Update
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {recentProgressUpdates.length === 0 ? (
                <p className="text-xs text-[#929DB3]">
                  No progress updates logged yet. Log an update on an approved project to sync progress and inputs to the client dashboard.
                </p>
              ) : (
                recentProgressUpdates.slice(0, 4).map((upd) => (
                  <Link
                    key={upd.id}
                    href={`/freelancer/projects/${upd.projectId}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3.5 hover:border-[#8B9CFF]/45 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F4F6FC] truncate">
                        {upd.projectTitle} · {upd.progressPercent}% ({upd.health})
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#929DB3]">
                        {upd.summary}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#929DB3] shrink-0">
                      {formatRelativeDate(upd.createdAt)}
                    </span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#A78BFA]" />
                <span>Recent Client Visual Feedback ({openAnnotations.length} open)</span>
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/freelancer/reviews">
                  <span>Review Queue</span>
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
      </div>

      {progressModalProject && (
        <LogProgressModal
          open={Boolean(progressModalProject)}
          onOpenChange={(open) => {
            if (!open) setProgressModalProject(null);
          }}
          project={progressModalProject}
        />
      )}
    </FreelancerAppShell>
  );
}
