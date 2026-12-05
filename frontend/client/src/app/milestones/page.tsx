"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { MilestoneCard } from "@/components/milestones/MilestoneCard";
import { MilestoneTimeline } from "@/components/milestones/MilestoneTimeline";
import { EmptyState } from "@/components/shared/EmptyState";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { MilestoneStatus } from "@/types";

export default function MilestonesManagementPage() {
  const { projects, toggleDeliverable, updateMilestoneStatus } = useClientStore();
  const { notify } = useMidnightToast();

  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | MilestoneStatus>("all");

  const projectsWithMilestones = projects.filter((p) => p.milestones.length > 0);

  const flattened = useMemo(() => {
    return projectsWithMilestones.flatMap((p) =>
      p.milestones.map((ms, idx) => {
        const prevApproved = idx === 0 || p.milestones[idx - 1].status === "Approved";
        const isLocked = !prevApproved && ms.status === "Not Started";
        return {
          milestone: ms,
          projectTitle: p.title,
          isLocked,
        };
      })
    );
  }, [projectsWithMilestones]);

  const filtered = flattened.filter((item) => {
    const matchesProj =
      projectFilter === "all" || item.milestone.projectId === projectFilter;
    const matchesStatus =
      statusFilter === "all" || item.milestone.status === statusFilter;
    return matchesProj && matchesStatus;
  });

  const focusedProject =
    projectFilter !== "all"
      ? projectsWithMilestones.find((p) => p.id === projectFilter)
      : projectsWithMilestones[0];

  return (
    <ClientAppShell
      title="Milestone Tracking"
      subtitle="Phase-gated deliverables across your active client engagements"
    >
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="w-full lg:w-80">
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by project" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Active Projects</SelectItem>
                {projectsWithMilestones.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.10] bg-white/[0.04] px-3.5 py-2 text-xs text-[#929DB3]">
            <Lock className="h-3.5 w-3.5 text-[#8B9CFF]" />
            <span>
              Phase Gating: Next phase stays locked until current milestone receives approval.
            </span>
          </div>
        </div>

        {focusedProject && <MilestoneTimeline milestones={focusedProject.milestones} />}

        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as "all" | MilestoneStatus)}
        >
          <TabsList>
            <TabsTrigger value="all">All ({flattened.length})</TabsTrigger>
            <TabsTrigger value="In Review">
              In Review ({flattened.filter((i) => i.milestone.status === "In Review").length})
            </TabsTrigger>
            <TabsTrigger value="In Progress">
              In Progress (
              {flattened.filter((i) => i.milestone.status === "In Progress").length})
            </TabsTrigger>
            <TabsTrigger value="Not Started">
              Not Started (
              {flattened.filter((i) => i.milestone.status === "Not Started").length})
            </TabsTrigger>
            <TabsTrigger value="Approved">
              Approved ({flattened.filter((i) => i.milestone.status === "Approved").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {filtered.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No milestones match this filter"
            description="Select a different status tab or project filter to view deliverable phases."
          />
        ) : (
          <div className="space-y-4">
            {filtered.map(({ milestone, projectTitle, isLocked }) => (
              <div key={milestone.id} className="space-y-1.5">
                <div className="flex items-center justify-between px-1 text-xs">
                  <Link
                    href={`/projects/${milestone.projectId}`}
                    className="font-semibold text-[#8B9CFF] hover:underline"
                  >
                    {projectTitle}
                  </Link>
                </div>
                <MilestoneCard
                  milestone={milestone}
                  isPhaseLocked={isLocked}
                  onToggleDeliverable={(msId, delId) =>
                    toggleDeliverable(milestone.projectId, msId, delId)
                  }
                  onApprove={(msId) => {
                    updateMilestoneStatus(milestone.projectId, msId, "Approved");
                    notify({
                      title: "Milestone approved",
                      description: "Next project phase has been unlocked.",
                      variant: "success",
                    });
                  }}
                  onRequestChanges={(msId, note) => {
                    updateMilestoneStatus(milestone.projectId, msId, "In Progress", note);
                    notify({
                      title: "Changes requested",
                      description: "Returned milestone to In Progress.",
                      variant: "warning",
                    });
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </ClientAppShell>
  );
}
