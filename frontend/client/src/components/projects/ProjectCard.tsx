"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, CheckCircle2, Clock, Sparkles, Users, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { computeProjectLiveProgress } from "@/lib/projectMetrics";
import { formatShortDate } from "@/lib/utils";
import { Project } from "@/types";

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const totalMilestones = project.milestones.length;
  const approvedMilestones = project.milestones.filter(
    (m) => m.status === "Approved"
  ).length;
  const liveProgress = computeProjectLiveProgress(project);
  const progressPct =
    totalMilestones > 0 || project.appointmentStatus === "approved"
      ? liveProgress
      : project.clarityScore;

  const pendingScope = project.scopeChangeRequests.filter(
    (r) => r.status === "pending"
  ).length;

  const primaryHref =
    project.status === "brief_analysis"
      ? `/projects/${project.id}/brief`
      : project.status === "matching"
        ? `/projects/${project.id}/matching`
        : `/client/projects/${project.id}`;

  return (
    <Link href={primaryHref} className="block group">
      <Card interactive className="h-full">
        <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6 gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B9CFF]">
                  {project.category}
                </p>
                <h3 className="truncate text-base font-semibold text-[#F4F6FC] group-hover:text-[#B4C0FF] transition-colors">
                  {project.title}
                </h3>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#929DB3] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#8B9CFF]" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ProjectStatusBadge status={project.status} />
              {pendingScope > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FBBF24]/35 bg-[#FBBF24]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#FBBF24]">
                  Scope Review ({pendingScope})
                </span>
              )}
            </div>

            <p className="line-clamp-2 text-xs text-[#929DB3] leading-relaxed">
              {project.summary}
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/[0.07]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#929DB3]">
                  {totalMilestones > 0 || project.appointmentStatus === "approved"
                    ? `Live Progress (${approvedMilestones}/${totalMilestones} milestones)`
                    : "Brief Clarity Score"}
                </span>
                <span className="font-semibold text-[#F4F6FC]">{progressPct}%</span>
              </div>
              <Progress value={progressPct} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#929DB3]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-[#8B9CFF]" />
                Target {formatShortDate(project.targetEndDate)}
              </span>

              {project.teamRoster.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-[#F4F6FC]">
                  {project.appointmentStatus === "approved" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                  ) : project.appointmentStatus === "declined" ? (
                    <XCircle className="h-3.5 w-3.5 text-[#FB7185]" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-[#FBBF24]" />
                  )}
                  {project.teamRoster[0].name}
                  {project.appointmentStatus === "pending_freelancer_approval"
                    ? " (Pending)"
                    : project.appointmentStatus === "approved"
                      ? " (Approved)"
                      : ""}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#A78BFA]">
                  {project.status === "matching" ? (
                    <>
                      <Users className="h-3.5 w-3.5" />{" "}
                      {project.shortlistedFreelancerIds.length} Shortlisted
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" /> Review Brief
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
