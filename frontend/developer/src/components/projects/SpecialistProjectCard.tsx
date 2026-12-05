import React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Layers, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SpecialistProject } from "@/types";
import { formatShortDate } from "@/lib/utils";

export function SpecialistProjectCard({ project }: { project: SpecialistProject }) {
  return (
    <Card interactive>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={project.status === "Completed" ? "success" : "default"}>
                {project.status}
              </Badge>
              <Badge variant="violet">{project.briefVersion}</Badge>
            </div>
            <h3 className="truncate text-base font-semibold text-[#F4F6FC]">
              {project.title}
            </h3>
            <p className="text-xs text-[#929DB3]">
              Client: {project.clientName} ({project.clientCompany})
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3 text-xs space-y-1">
          <p className="text-[#929DB3] flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[#8B9CFF]" />
            <span>{project.currentPhase}</span>
          </p>
          <p className="text-[#F4F6FC] font-medium">Next: {project.nextMilestone}</p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#929DB3]">Overall Progress</span>
            <span className="font-semibold text-[#F4F6FC]">{project.progress}%</span>
          </div>
          <Progress value={project.progress} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
          <div className="flex items-center gap-3 text-[11px] text-[#929DB3]">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 text-[#A78BFA]" />
              Due {formatShortDate(project.dueDate)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-[#34D399]" />
              {project.teamMembers.length} members
            </span>
          </div>

          <Button asChild size="sm">
            <Link href={`/projects/${project.id}`}>
              <span>View Workspace</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
