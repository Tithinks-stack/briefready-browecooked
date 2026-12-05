"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, CircleDot, ArrowRight } from "lucide-react";
import { Project } from "@/types";
import { cn } from "@/lib/utils";

interface StageStep {
  key: string;
  label: string;
  href: string;
  state: "done" | "current" | "upcoming";
}

export function ProjectStageTimeline({ project }: { project: Project }) {
  const stageIndex =
    project.status === "brief_analysis" || project.status === "clarification_needed"
      ? 0
      : project.status === "matching"
        ? 1
        : project.status === "in_progress"
          ? 2
          : project.status === "awaiting_approval"
            ? 3
            : 4;

  const stages: StageStep[] = [
    {
      key: "clarify",
      label: "Clarify Brief",
      href: `/projects/${project.id}/clarifications`,
      state: stageIndex > 0 ? "done" : "current",
    },
    {
      key: "match",
      label: "Match Talent",
      href: `/projects/${project.id}/matching`,
      state: stageIndex > 1 ? "done" : stageIndex === 1 ? "current" : "upcoming",
    },
    {
      key: "collaborate",
      label: "Collaborate",
      href: `/projects/${project.id}`,
      state: stageIndex > 2 ? "done" : stageIndex === 2 ? "current" : "upcoming",
    },
    {
      key: "review",
      label: "Review",
      href: `/projects/${project.id}/review`,
      state: stageIndex > 3 ? "done" : stageIndex === 3 ? "current" : "upcoming",
    },
    {
      key: "signoff",
      label: "Sign-off",
      href: `/projects/${project.id}`,
      state: stageIndex === 4 ? "done" : "upcoming",
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[var(--br-text)] truncate">
          {project.title}
        </span>
        <Link
          href={`/projects/${project.id}`}
          className="text-[var(--br-accent)] hover:underline shrink-0 inline-flex items-center gap-1"
        >
          <span>Open</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {stages.map((s, idx) => (
          <Link
            key={s.key}
            href={s.href}
            style={
              s.state === "current"
                ? {
                    borderColor: "var(--br-accent)",
                    backgroundColor: "var(--br-accent-soft)",
                  }
                : { borderColor: "var(--br-border)" }
            }
            className={cn(
              "group flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs transition-all hover:brightness-110",
              s.state === "done"
                ? "border-[#34D399]/35 bg-[#34D399]/10 text-[#10B981]"
                : s.state === "current"
                  ? "text-[var(--br-text)] font-semibold shadow-sm"
                  : "bg-white/[0.02] text-[var(--br-muted)]"
            )}
          >
            {s.state === "done" ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
            ) : (
              <CircleDot
                className="h-3.5 w-3.5 shrink-0"
                style={{
                  color: s.state === "current" ? "var(--br-accent)" : "var(--br-muted)",
                }}
              />
            )}
            <span className="truncate">
              {idx + 1}. {s.label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
