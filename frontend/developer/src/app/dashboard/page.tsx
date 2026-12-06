"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  FolderKanban,
  MailCheck,
  Star,
} from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { ProgressRing } from "@/components/dashboard/ProgressRing";
import {
  CustomizeDashboardPanel,
  DashboardWidget,
  WidgetLayoutConfig,
} from "@/components/dashboard/DashboardWidget";
import {
  ProgressTrendLineChart,
  StackedWorkloadChart,
  StatusDonutChart,
} from "@/components/dashboard/AnalyticsCharts";
import { MiniKanbanBoard } from "@/components/dashboard/MiniKanbanBoard";
import { StickyNotesBoard } from "@/components/dashboard/StickyNotesBoard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { formatShortDate, getGreeting, getInitials } from "@/lib/utils";

const DEFAULT_DEV_WIDGETS: WidgetLayoutConfig[] = [
  {
    id: "work-overview",
    title: "Work Overview",
    subtitle: "Completion ratio, invitations, proposals & milestones",
    visible: true,
    span: 2,
  },
  {
    id: "workload",
    title: "Workload Visualization",
    subtitle: "Tasks completed, pending & urgent deadlines",
    visible: true,
    span: 1,
  },
  {
    id: "performance",
    title: "Project Status & Rating",
    subtitle: "Status breakdown & verified client rating",
    visible: true,
    span: 1,
  },
  {
    id: "kanban",
    title: "Sprint Task Board",
    subtitle: "Add tasks, drag across columns, or advance status",
    visible: true,
    span: 2,
  },
  {
    id: "velocity",
    title: "Milestone Velocity",
    subtitle: "Project completion progress",
    visible: true,
    span: 1,
  },
  {
    id: "deadlines",
    title: "Upcoming Deadlines",
    subtitle: "Milestones, reviews & approvals",
    visible: true,
    span: 1,
  },
  {
    id: "notes",
    title: "My Workspace Notes",
    subtitle: "Floating notes saved to your specialist account",
    visible: true,
    span: 1,
  },
  {
    id: "team-activity",
    title: "Team Activity",
    subtitle: "Recent updates across your workspace",
    visible: true,
    span: 1,
  },
];

export default function DeveloperDashboardPage() {
  const { profile, invitations, proposals, projects, activityLog } =
    useDeveloperStore();
  const userKey = (profile.contactEmail || profile.id || "dev").toLowerCase();
  const layoutStorageKey = `briefready_dev_layout_v2_${userKey}`;
  const notesStorageKey = `briefready_dev_notes_v2_${userKey}`;
  const kanbanStorageKey = `briefready_dev_kanban_v2_${userKey}`;

  const [widgets, setWidgets] = useState<WidgetLayoutConfig[]>(DEFAULT_DEV_WIDGETS);
  const [loadedLayoutKey, setLoadedLayoutKey] = useState("");

  const displayName =
    profile.fullName?.trim() ||
    profile.contactEmail?.split("@")[0] ||
    "Specialist";

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(layoutStorageKey);
      if (saved) setWidgets(JSON.parse(saved));
      else setWidgets(DEFAULT_DEV_WIDGETS);
    } catch {
      setWidgets(DEFAULT_DEV_WIDGETS);
    } finally {
      setLoadedLayoutKey(layoutStorageKey);
    }
  }, [layoutStorageKey]);

  useEffect(() => {
    if (loadedLayoutKey !== layoutStorageKey) return;
    try {
      window.localStorage.setItem(layoutStorageKey, JSON.stringify(widgets));
    } catch {
      // ignore
    }
  }, [widgets, layoutStorageKey, loadedLayoutKey]);

  const pendingInvites = invitations.filter(
    (i) => i.projectStatus === "Shortlisting" || i.projectStatus === "Awaiting Proposal"
  ).length;
  const submittedProposals = proposals.filter(
    (p) => p.status === "Submitted" || p.status === "Selected"
  ).length;
  const upcomingMilestones = projects
    .flatMap((p) => p.milestones.map((m) => ({ ...m, projectTitle: p.title })))
    .filter((m) => m.status !== "Approved");

  const completionRatio =
    profile.projectsAccepted > 0
      ? Math.round(
          (profile.projectsFinishedAllApproved / profile.projectsAccepted) * 100
        )
      : 0;

  const workloadData = projects.map((p) => ({
    project: p.title.split(" ")[0],
    completed: p.milestones.reduce(
      (s, m) => s + m.deliverables.filter((d) => d.completed).length,
      0
    ),
    pending: p.milestones.reduce(
      (s, m) => s + m.deliverables.filter((d) => !d.completed).length,
      0
    ),
    urgent: p.milestones.filter((m) => m.status === "In review").length,
  }));

  const statusDonutData = [
    {
      name: "Active",
      value: projects.filter((p) => p.status === "Active").length,
      color: "var(--br-chart-1)",
    },
    {
      name: "Awaiting Signoff",
      value: projects.filter((p) => p.status === "Awaiting Client Approval").length,
      color: "var(--br-chart-4)",
    },
    {
      name: "Completed",
      value: profile.projectsFinishedAllApproved,
      color: "var(--br-chart-3)",
    },
  ];
  const hasDonutData = statusDonutData.some((d) => d.value > 0);

  const velocityData = projects.map((p, idx) => {
    const total = p.milestones.length;
    const approved = p.milestones.filter((m) => m.status === "Approved").length;
    return {
      week: p.title.split(" ")[0] || `P${idx + 1}`,
      progress: total > 0 ? Math.round((approved / total) * 100) : 0,
    };
  });

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const toggleVisible = (id: string) =>
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  const toggleSpan = (id: string) =>
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, span: w.span === 2 ? 1 : 2 } : w))
    );
  const moveWidget = (id: string, dir: -1 | 1) => {
    setWidgets((prev) => {
      const idx = prev.findIndex((w) => w.id === id);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const renderEmptyStateBox = (title: string, subtitle: string) => (
    <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--br-border)] bg-[var(--br-surface)] px-4 text-center">
      <p className="text-xs font-medium text-[var(--br-text)]">{title}</p>
      <p className="mt-1 text-[11px] text-[var(--br-muted)]">{subtitle}</p>
    </div>
  );

  const renderWidgetBody = (id: string) => {
    switch (id) {
      case "work-overview":
        return (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5 items-center">
            <div className="flex items-center justify-center rounded-2xl border border-[var(--br-border)] bg-[var(--br-surface)] p-4">
              <ProgressRing
                value={completionRatio}
                size={84}
                color="#34D399"
                label="Completion Ratio"
                sublabel={`${profile.projectsFinishedAllApproved}/${profile.projectsAccepted} finished`}
              />
            </div>

            {[
              {
                label: "Active Projects",
                value: projects.length,
                dot: "var(--br-accent)",
                icon: FolderKanban,
                href: "/projects",
              },
              {
                label: "Pending Invitations",
                value: pendingInvites,
                dot: "var(--br-accent-2)",
                icon: MailCheck,
                href: "/invitations",
              },
              {
                label: "Submitted Proposals",
                value: submittedProposals,
                dot: "#34D399",
                icon: FileText,
                href: "/proposals",
              },
              {
                label: "Upcoming Milestones",
                value: upcomingMilestones.length,
                dot: "#FBBF24",
                icon: Clock,
                href: "/milestones",
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <Link
                  key={stat.label}
                  href={stat.href}
                  style={{
                    borderColor: "var(--br-border)",
                    backgroundColor: "var(--br-surface)",
                  }}
                  className="group rounded-2xl border p-4 transition-all hover:border-[var(--br-accent)] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-[var(--br-muted)]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: stat.dot }}
                      />
                      <span>{stat.label}</span>
                    </div>
                    <p className="mt-1.5 text-2xl font-bold text-[var(--br-text)]">
                      {stat.value}
                    </p>
                  </div>
                  <div
                    style={{ backgroundColor: "var(--br-accent-soft)" }}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--br-accent)] group-hover:scale-105 transition-transform"
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        );

      case "workload":
        return workloadData.length > 0
          ? <StackedWorkloadChart data={workloadData} />
          : renderEmptyStateBox(
              "No active workload yet",
              "Accept a project to track milestone deliverable workload."
            );

      case "performance":
        return (
          <div className="space-y-4">
            {hasDonutData ? (
              <StatusDonutChart data={statusDonutData} />
            ) : (
              renderEmptyStateBox(
                "No project metrics yet",
                "Project status breakdown will populate as you start work."
              )
            )}
            <div
              style={{
                borderColor: "var(--br-border)",
                backgroundColor: "var(--br-surface)",
              }}
              className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
            >
              <span className="inline-flex items-center gap-1.5 text-[var(--br-text)] font-semibold">
                <Star className="h-4 w-4 text-[#FBBF24] fill-[#FBBF24]" />
                {profile.rating ? `${profile.rating.toFixed(2)} / 5.0` : "New"}
              </span>
              <span className="text-[var(--br-muted)]">
                {profile.ratingCount} verified client ratings
              </span>
            </div>
          </div>
        );

      case "kanban":
        return <MiniKanbanBoard storageKey={kanbanStorageKey} />;

      case "velocity":
        return velocityData.length > 0
          ? <ProgressTrendLineChart data={velocityData} />
          : renderEmptyStateBox(
              "No milestone velocity yet",
              "Completed milestones will appear on this trajectory chart."
            );

      case "deadlines":
        return upcomingMilestones.length === 0 ? (
          renderEmptyStateBox(
            "No upcoming deadlines",
            "Active project milestones and due dates will appear here."
          )
        ) : (
          <div className="space-y-2.5">
            {upcomingMilestones.map((ms) => {
              const urgent = ms.status === "In review";
              return (
                <Link
                  key={ms.id}
                  href="/milestones"
                  style={{
                    borderColor: urgent ? "#FBBF24" : "var(--br-border)",
                    backgroundColor: "var(--br-surface)",
                  }}
                  className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors hover:border-[var(--br-accent)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: urgent ? "#FBBF24" : "var(--br-accent)",
                        }}
                      />
                      <p className="truncate text-xs font-semibold text-[var(--br-text)]">
                        {ms.name}
                      </p>
                    </div>
                    <p className="truncate text-[11px] text-[var(--br-muted)] pl-4">
                      {ms.projectTitle} · {ms.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-[var(--br-muted)]">
                    <span>{formatShortDate(ms.dueDate)}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                  </div>
                </Link>
              );
            })}
          </div>
        );

      case "notes":
        return <StickyNotesBoard storageKey={notesStorageKey} />;

      case "team-activity":
        return activityLog.length === 0 ? (
          renderEmptyStateBox(
            "No recent activity",
            "Workspace events will appear here as you collaborate."
          )
        ) : (
          <div className="space-y-2.5">
            {activityLog.slice(0, 4).map((act) => (
              <div
                key={act.id}
                style={{
                  borderColor: "var(--br-border)",
                  backgroundColor: "var(--br-surface)",
                }}
                className="flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
              >
                <div
                  style={{ backgroundColor: "var(--br-accent-soft)" }}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-[var(--br-accent)]"
                >
                  {getInitials(act.actor)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[var(--br-text)]">
                    {act.actor}: <span className="font-normal">{act.action}</span>
                  </p>
                  <p className="truncate text-[11px] text-[var(--br-muted)]">{act.detail}</p>
                </div>
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  const visibleWidgets = widgets.filter((w) => w.visible);

  return (
    <DeveloperAppShell>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-5"
      >
        {/* Dynamic Profile Welcome Header */}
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
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${profile.avatarColor} text-sm font-bold text-[#080D1A] shadow-md`}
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
                <Badge variant="success" className="text-[10px]">
                  <CheckCircle2 className="h-3 w-3" />
                  {profile.availability}
                </Badge>
              </div>
              <p className="text-xs text-[var(--br-muted)] flex flex-wrap items-center gap-1.5 mt-0.5">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                <span>{todayFormatted}</span>
                {profile.title && (
                  <>
                    <span>·</span>
                    <span>{profile.title}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CustomizeDashboardPanel
              widgets={widgets}
              onToggleVisible={toggleVisible}
              onToggleSpan={toggleSpan}
              onMove={moveWidget}
              onResetDefault={() => setWidgets(DEFAULT_DEV_WIDGETS)}
            />
            <Button asChild size="sm">
              <Link href="/invitations">
                <MailCheck className="h-4 w-4" />
                <span>View Invitations ({pendingInvites})</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Asymmetric Creative Workspace Grid */}
        <div className="grid gap-5 lg:grid-cols-2">
          {visibleWidgets.map((cfg, idx) => (
            <DashboardWidget
              key={cfg.id}
              config={cfg}
              onToggleSpan={toggleSpan}
              onMove={moveWidget}
              onHide={toggleVisible}
              canMoveUp={idx > 0}
              canMoveDown={idx < visibleWidgets.length - 1}
            >
              {renderWidgetBody(cfg.id)}
            </DashboardWidget>
          ))}
        </div>
      </motion.div>
    </DeveloperAppShell>
  );
}
