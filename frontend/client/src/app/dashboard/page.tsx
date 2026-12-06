"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Eye,
  FolderKanban,
  Plus,
} from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { ProgressRing } from "@/components/dashboard/ProgressRing";
import {
  CustomizeDashboardPanel,
  DashboardWidget,
  WidgetLayoutConfig,
} from "@/components/dashboard/DashboardWidget";
import {
  MilestoneBarChart,
  ProgressTrendLineChart,
  StatusDonutChart,
} from "@/components/dashboard/AnalyticsCharts";
import { ProjectStageTimeline } from "@/components/dashboard/ProjectStageTimeline";
import { RecommendedSpecialistsCarousel } from "@/components/dashboard/RecommendedSpecialistsCarousel";
import { StickyNotesBoard } from "@/components/dashboard/StickyNotesBoard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClientStore } from "@/hooks/useClientStore";
import { formatRelativeDate, getGreeting, getInitials } from "@/lib/utils";

const DEFAULT_CLIENT_WIDGETS: WidgetLayoutConfig[] = [
  {
    id: "overview",
    title: "Project Pulse",
    subtitle: "Active, completed, awaiting approval & clarifications",
    visible: true,
    span: 2,
  },
  {
    id: "timeline",
    title: "Project Stage Timeline",
    subtitle: "Click any stage to jump directly into its workflow",
    visible: true,
    span: 2,
  },
  {
    id: "analytics-donut",
    title: "Status Distribution",
    subtitle: "Live portfolio breakdown",
    visible: true,
    span: 1,
  },
  {
    id: "analytics-bars",
    title: "Milestones: Completed vs Pending",
    subtitle: "Across active engagements",
    visible: true,
    span: 1,
  },
  {
    id: "analytics-trend",
    title: "Delivery Momentum",
    subtitle: "Milestone completion across your projects",
    visible: true,
    span: 1,
  },
  {
    id: "upcoming",
    title: "Recent Activity & Notifications",
    subtitle: "Clarifications, reviews & updates",
    visible: true,
    span: 1,
  },
  {
    id: "notes",
    title: "My Project Notes",
    subtitle: "Saved dynamically to your workspace",
    visible: true,
    span: 1,
  },
  {
    id: "specialists",
    title: "Approved Specialists",
    subtitle: "Verified specialists ready for matching",
    visible: true,
    span: 1,
  },
];

export default function ClientDashboardPage() {
<<<<<<< HEAD
  const { authSession, profile, projects, freelancers, notifications } = useClientStore();
  const displayName = authSession?.displayName || profile.name || "User";
  const userKey = (authSession?.userId || profile.id || profile.email || "client").toLowerCase();
  const layoutStorageKey = `briefready_client_layout_${userKey}`;
  const notesStorageKey = `briefready_client_notes_${userKey}`;
=======
  const { authSession, profile, projects, freelancers, notifications } =
    useClientStore();
  const userKey = (authSession?.userId || profile.email || profile.id || "client").toLowerCase();
  const layoutStorageKey = `briefready_client_layout_v2_${userKey}`;
  const notesStorageKey = `briefready_client_notes_v2_${userKey}`;
>>>>>>> backend

  const [widgets, setWidgets] = useState<WidgetLayoutConfig[]>(DEFAULT_CLIENT_WIDGETS);
  const [loadedLayoutKey, setLoadedLayoutKey] = useState("");
  const [timelineProjectId, setTimelineProjectId] = useState(projects[0]?.id || "");

  const displayName =
    profile.name?.trim() ||
    authSession?.displayName?.trim() ||
    authSession?.email?.split("@")[0] ||
    "User";

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(layoutStorageKey);
      if (saved) setWidgets(JSON.parse(saved));
      else setWidgets(DEFAULT_CLIENT_WIDGETS);
    } catch {
      setWidgets(DEFAULT_CLIENT_WIDGETS);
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

  const activeProjects = projects.filter((p) => p.status !== "completed");
  const completedProjects = projects.filter((p) => p.status === "completed");
  const awaitingApproval = projects.filter((p) => p.status === "awaiting_approval");
  const pendingClarifications = projects.reduce(
    (sum, p) => sum + p.clarifications.filter((c) => !c.answer).length,
    0
  );

  const totalMilestones = projects.reduce((acc, p) => acc + p.milestones.length, 0);
  const approvedMilestones = projects.reduce(
    (acc, p) => acc + p.milestones.filter((m) => m.status === "Approved").length,
    0
  );
  const overallPct =
    totalMilestones > 0 ? Math.round((approvedMilestones / totalMilestones) * 100) : 0;

  const donutData = [
    {
      name: "In Progress",
      value: projects.filter((p) => p.status === "in_progress").length,
      color: "var(--br-chart-1)",
    },
    {
      name: "Awaiting Approval",
      value: awaitingApproval.length,
      color: "var(--br-chart-4)",
    },
    {
      name: "Matching / Brief",
      value: projects.filter(
        (p) =>
          p.status === "matching" ||
          p.status === "brief_analysis" ||
          p.status === "clarification_needed"
      ).length,
      color: "var(--br-chart-2)",
    },
    {
      name: "Completed",
      value: completedProjects.length,
      color: "var(--br-chart-3)",
    },
  ];
  const hasDonutValues = donutData.some((d) => d.value > 0);

  const milestoneBarData = projects
    .filter((p) => p.milestones.length > 0)
    .map((p) => ({
      name: p.title.split(" ")[0],
      completed: p.milestones.filter((m) => m.status === "Approved").length,
      pending: p.milestones.filter((m) => m.status !== "Approved").length,
    }));

  const trendData =
    projects.length > 0
      ? projects.slice(0, 6).map((p, idx) => {
          const total = p.milestones.length;
          const approved = p.milestones.filter((m) => m.status === "Approved").length;
          return {
            week: p.title.split(" ")[0] || `P${idx + 1}`,
            progress: total > 0 ? Math.round((approved / total) * 100) : 0,
          };
        })
      : [];

  const timelineProject =
    projects.find((p) => p.id === timelineProjectId) || projects[0];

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

  const renderEmptyChart = (label: string) => (
    <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--br-border)] bg-[var(--br-surface)] px-4 text-center">
      <p className="text-xs font-medium text-[var(--br-text)]">{label}</p>
      <p className="mt-1 text-[11px] text-[var(--br-muted)]">
        Create your first project brief to populate live metrics.
      </p>
    </div>
  );

  const renderWidgetBody = (id: string) => {
    switch (id) {
      case "overview":
        return (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5 items-center">
            <div className="flex items-center justify-center rounded-2xl border border-[var(--br-border)] bg-[var(--br-surface)] p-4">
              <ProgressRing
                value={overallPct}
                size={84}
                label="Overall Completion"
                sublabel={`${approvedMilestones}/${totalMilestones} milestones`}
              />
            </div>

            {[
              {
                label: "Active Projects",
                value: activeProjects.length,
                dot: "var(--br-accent)",
                icon: FolderKanban,
                href: "/projects",
              },
              {
                label: "Completed",
                value: completedProjects.length,
                dot: "#34D399",
                icon: CheckCircle2,
                href: "/projects",
              },
              {
                label: "Awaiting Approval",
                value: awaitingApproval.length,
                dot: "#FBBF24",
                icon: Eye,
                href: "/visual-review",
              },
              {
                label: "Clarifications Due",
                value: pendingClarifications,
                dot: "var(--br-accent-2)",
                icon: CircleHelp,
                href: "/clarifications",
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

      case "timeline":
        return timelineProject ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--br-muted)]">
                Interactive stage tracker
              </span>
              <div className="w-64">
                <Select
                  value={timelineProject.id}
                  onValueChange={setTimelineProjectId}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <ProjectStageTimeline project={timelineProject} />
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-dashed border-[var(--br-border)] bg-[var(--br-surface)] p-5">
            <div>
              <p className="text-sm font-semibold text-[var(--br-text)]">
                No projects yet
              </p>
              <p className="mt-1 text-xs text-[var(--br-muted)]">
                Start a guided brief to track requirements, clarifications, matching, and visual milestone reviews.
              </p>
            </div>
            <Button asChild size="sm" className="shrink-0">
              <Link href="/projects/new">
                <Plus className="h-4 w-4" />
                <span>Create First Project</span>
              </Link>
            </Button>
          </div>
        );

      case "analytics-donut":
        return hasDonutValues
          ? <StatusDonutChart data={donutData} />
          : renderEmptyChart("No project status data yet");

      case "analytics-bars":
        return milestoneBarData.length > 0
          ? <MilestoneBarChart data={milestoneBarData} />
          : renderEmptyChart("No milestones created yet");

      case "analytics-trend":
        return trendData.length > 0
          ? <ProgressTrendLineChart data={trendData} />
          : renderEmptyChart("No delivery progress recorded yet");

      case "upcoming":
        return notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--br-border)] bg-[var(--br-surface)] px-4 py-8 text-center">
            <Bell className="h-5 w-5 text-[var(--br-muted)] mb-2" />
            <p className="text-xs font-medium text-[var(--br-text)]">
              No notifications yet
            </p>
            <p className="mt-1 text-[11px] text-[var(--br-muted)]">
              Updates will appear here when briefs, milestones, or reviews change.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href={item.actionHref}
                style={{
                  borderColor: "var(--br-border)",
                  backgroundColor: "var(--br-surface)",
                }}
                className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors hover:border-[var(--br-accent)]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: item.read ? "var(--br-muted)" : "var(--br-accent)",
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--br-text)]">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--br-muted)]">
                      {item.projectTitle || "Workspace"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-[var(--br-muted)]">
                  <span>{formatRelativeDate(item.timestamp)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                </div>
              </Link>
            ))}
          </div>
        );

      case "notes":
        return (
          <StickyNotesBoard
            storageKey={notesStorageKey}
            userId={authSession?.userId}
          />
        );

      case "specialists":
        return <RecommendedSpecialistsCarousel freelancers={freelancers} />;

      default:
        return null;
    }
  };

  const visibleWidgets = widgets.filter((w) => w.visible);

  return (
    <ClientAppShell>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.14 }}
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
              style={{
                background: "linear-gradient(135deg, var(--br-accent), var(--br-accent-2))",
              }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-[#080D1A] shadow-md"
            >
              {getInitials(displayName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-[var(--br-text)]">
<<<<<<< HEAD
                  {getGreeting()}, {displayName.split(" ")[0]}
                </h2>
                <Badge variant="violet" className="text-[10px]">
                  <Sparkles className="h-3 w-3" />
                  {authSession?.isDemo ? "Judging Demo" : "Verified Account"}
=======
                  {getGreeting()}, {displayName}
                </h2>
                <Badge variant="violet" className="text-[10px]">
                  {displayName}
>>>>>>> backend
                </Badge>
              </div>
              <p className="text-xs text-[var(--br-muted)] flex flex-wrap items-center gap-1.5 mt-0.5">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                <span>{todayFormatted}</span>
                {profile.company && (
                  <>
                    <span>·</span>
                    <span>{profile.company}</span>
                  </>
                )}
                {authSession?.email && (
                  <>
                    <span>·</span>
                    <span>{authSession.email}</span>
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
              onResetDefault={() => setWidgets(DEFAULT_CLIENT_WIDGETS)}
            />
            <Button asChild size="sm">
              <Link href="/projects/new">
                <Plus className="h-4 w-4" />
                <span>Create Project</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Asymmetric Visual Widget Grid */}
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
    </ClientAppShell>
  );
}
