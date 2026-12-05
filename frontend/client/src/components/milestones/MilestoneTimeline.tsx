import React from "react";
import { CheckCircle2, Clock, Eye, Lock } from "lucide-react";
import { Milestone } from "@/types";
import { cn, formatShortDate } from "@/lib/utils";

interface MilestoneTimelineProps {
  milestones: Milestone[];
}

export function MilestoneTimeline({ milestones }: MilestoneTimelineProps) {
  if (milestones.length === 0) return null;

  return (
    <div className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
        Gated Phase Progression
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        {milestones.map((ms, idx) => {
          const prevApproved = idx === 0 || milestones[idx - 1].status === "Approved";
          const locked = !prevApproved && ms.status === "Not Started";
          const Icon =
            ms.status === "Approved"
              ? CheckCircle2
              : ms.status === "In Review"
                ? Eye
                : locked
                  ? Lock
                  : Clock;

          return (
            <div
              key={ms.id}
              className={cn(
                "rounded-xl border p-3.5 transition-colors",
                ms.status === "Approved"
                  ? "border-[#34D399]/35 bg-[#34D399]/[0.07]"
                  : ms.status === "In Review"
                    ? "border-[#FBBF24]/35 bg-[#FBBF24]/[0.07]"
                    : ms.status === "In Progress"
                      ? "border-[#8B9CFF]/35 bg-[#8B9CFF]/[0.08]"
                      : "border-white/[0.08] bg-[#0D1425]/60 opacity-75"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
                  Phase {ms.phaseNumber}
                </span>
                <Icon
                  className={cn(
                    "h-4 w-4",
                    ms.status === "Approved"
                      ? "text-[#34D399]"
                      : ms.status === "In Review"
                        ? "text-[#FBBF24]"
                        : ms.status === "In Progress"
                          ? "text-[#8B9CFF]"
                          : "text-[#929DB3]"
                  )}
                />
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#F4F6FC] line-clamp-1">
                {ms.title}
              </p>
              <p className="mt-1 text-xs text-[#929DB3]">
                {locked ? "Locked · Awaiting prior approval" : `${ms.status} · Due ${formatShortDate(ms.dueDate)}`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
