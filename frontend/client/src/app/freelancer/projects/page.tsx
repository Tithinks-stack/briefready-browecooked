"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Eye, FolderKanban } from "lucide-react";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { ProjectStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { formatShortDate } from "@/lib/utils";

export default function FreelancerProjectsPage() {
  const { projects, screenshots, annotations } = useUnifiedWorkspace();

  const sharedProjects = projects.filter(
    (p) => p.milestones.length > 0 || p.status === "in_progress" || p.status === "awaiting_approval"
  );

  return (
    <FreelancerAppShell
      title="Active Projects"
      subtitle="Shared workspaces synchronized with Client milestones, previews, and annotations"
    >
      {sharedProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No active shared projects"
          description="Projects assigned to you will appear here with their milestones and visual review artifacts."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {sharedProjects.map((project) => {
            const approved = project.milestones.filter((m) => m.status === "Approved").length;
            const pct = project.milestones.length
              ? Math.round((approved / project.milestones.length) * 100)
              : 0;
            const projectScreens = screenshots.filter((s) => s.projectId === project.id);
            const openAnns = annotations.filter(
              (a) => a.projectId === project.id && a.status !== "Resolved"
            ).length;

            return (
              <Link
                key={project.id}
                href={`/freelancer/projects/${project.id}`}
                className="block group"
              >
                <Card interactive className="h-full">
                  <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6 gap-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-[#A78BFA]">
                            {project.category}
                          </p>
                          <h2 className="truncate text-base font-semibold text-[#F4F6FC] group-hover:text-[#B4C0FF] transition-colors">
                            {project.title}
                          </h2>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#929DB3] group-hover:text-[#8B9CFF]" />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <ProjectStatusBadge status={project.status} />
                        <Badge variant="secondary">
                          {projectScreens.length} preview{" "}
                          {projectScreens.length === 1 ? "version" : "versions"}
                        </Badge>
                        {openAnns > 0 && (
                          <Badge variant="warning">
                            <Eye className="h-3 w-3" />
                            <span>{openAnns} open feedback</span>
                          </Badge>
                        )}
                      </div>

                      <p className="line-clamp-2 text-xs text-[#929DB3] leading-relaxed">
                        {project.summary}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/[0.07]">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#929DB3]">
                            Milestones ({approved}/{project.milestones.length} approved)
                          </span>
                          <span className="font-semibold text-[#F4F6FC]">{pct}%</span>
                        </div>
                        <Progress value={pct} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#929DB3]">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-[#8B9CFF]" />
                          Target {formatShortDate(project.targetEndDate)}
                        </span>
                        <span className="text-[#F4F6FC]">
                          Client: {project.clientName || "Assigned Client"}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </FreelancerAppShell>
  );
}
