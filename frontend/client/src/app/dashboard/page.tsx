"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Eye,
  FolderKanban,
  Plus,
  Sparkles,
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
import {
  StickyNoteItem,
  StickyNotesBoard,
} from "@/components/dashboard/StickyNotesBoard";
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
import { formatRelativeDate, getInitials } from "@/lib/utils";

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
    subtitle: "Portfolio breakdown (demo data)",
    visible: true,
    span: 1,
  },
  {
    id: "analytics-bars",
    title: "Milestones: Completed vs Pending",
    subtitle: "Across active engagements (demo data)",
    visible: true,
    span: 1,
  },
  {
    id: "analytics-trend",
    title: "Delivery Momentum",
    subtitle: "Weekly completion trajectory (demo data)",
    visible: true,
    span: 1,
  },
  {
    id: "upcoming",
    title: "Upcoming Activity Timeline",
    subtitle: "Clarifications, reviews & proposals",
    visible: true,
    span: 1,
  },
  {
    id: "notes",
    title: "My Project Notes",
    subtitle: "Drag, pin, or color-code reminders",
    visible: true,
    span: 1,
  },
  {
    id: "specialists",
    title: "Recommended Specialists",
    subtitle: "Curated shortlist preview",
    visible: true,
    span: 1,
  },
];

const INITIAL_CLIENT_NOTES: StickyNoteItem[] = [
  {
    id: "cn-1",
    text: "Ask for homepage revisions.",
    color: "amber",
    style: "pastel",
    pinned: true,
    rotation: -1.4,
  },
  {
    id: "cn-2",
    text: "Review the second milestone.",
    color: "lavender",
    style: "glass",
    pinned: false,
    reminderDate: "2026-12-06",
    rotation: 1.1,
  },
  {
    id: "cn-3",
    text: "Confirm the launch content.",
    color: "mint",
    style: "pastel",
    pinned: false,
    rotation: -0.7,
  },
  {
    id: "cn-4",
    text: "Check the designer's update.",
    color: "rose",
    style: "paper",
    pinned: false,
    rotation: 1.2,
  },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function ClientDashboardPage() {
  const { authSession, profile, projects, freelancers, notifications } = useClientStore();
  const displayName = authSession?.displayName || profile.name || "User";
  const userKey = (authSession?.userId || profile.id || profile.email || "client").toLowerCase();
  const layoutStorageKey = `briefready_client_layout_${userKey}`;
  const notesStorageKey = `briefready_client_notes_${userKey}`;

  const [widgets, setWidgets] = useState<WidgetLayoutConfig[]>(DEFAULT_CLIENT_WIDGETS);
  const [loadedLayoutKey, setLoadedLayoutKey] = useState("");
  const [timelineProjectId, setTimelineProjectId] = useState(projects[0]?.id || "");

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
  const overallPct = totalMilestones
    ? Math.round((approvedMilestones / totalMilestones) * 100)
    : 65;

  const donutData = [
    { name: "In Progress", value: projects.filter((p) => p.status === "in_progress").length || 1, color: "var(--br-chart-1)" },
    { name: "Awaiting Approval", value: awaitingApproval.length || 1, color: "var(--br-chart-4)" },
    { name: "Matching / Brief", value: projects.filter((p) => p.status === "matching" || p.status === "brief_analysis").length || 1, color: "var(--br-chart-2)" },
    { name: "Completed", value: completedProjects.length || 1, color: "var(--br-chart-3)" },
  ];

  const milestoneBarData = projects
    .filter((p) => p.milestones.length > 0)
    .map((p) => ({
      name: p.title.split(" ")[0],
      completed: p.milestones.filter((m) => m.status === "Approved").length,
      pending: p.milestones.filter((m) => m.status !== "Approved").length,
    }));

  const trendData = [
    { week: "W1", progress: 22 },
    { week: "W2", progress: 38 },
    { week: "W3", progress: 51 },
    { week: "W4", progress: 64 },
    { week: "W5", progress: overallPct },
  ];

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
        ) : null;

      case "analytics-donut":
        return <StatusDonutChart data={donutData} />;

      case "analytics-bars":
        return <MilestoneBarChart data={milestoneBarData} />;

      case "analytics-trend":
        return <ProgressTrendLineChart data={trendData} />;

      case "upcoming":
        return (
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
            initialNotes={INITIAL_CLIENT_NOTES}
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
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-5"
      >
        {/* Compact Visual Welcome Header */}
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
                  {getGreeting()}, {displayName.split(" ")[0]}
                </h2>
                <Badge variant="violet" className="text-[10px]">
                  <Sparkles className="h-3 w-3" />
                  {authSession?.isDemo ? "Judging Demo" : "Verified Account"}
                </Badge>
              </div>
              <p className="text-xs text-[var(--br-muted)] flex items-center gap-1.5 mt-0.5">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                <span>{todayFormatted}</span>
                <span>·</span>
                <span>{profile.company}</span>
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
