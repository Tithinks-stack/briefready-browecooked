"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCode2,
  MessageCircleQuestion,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FreelancerProgressUpdate, ProgressHealth } from "@/types";
import { formatRelativeDate } from "@/lib/utils";

function healthVariant(
  health: ProgressHealth
): "success" | "default" | "warning" | "destructive" {
  if (health === "Ahead of Schedule" || health === "On Track") return "success";
  if (health === "Needs Client Input") return "warning";
  return "destructive";
}

export function ProgressFeedCard({
  updates,
  overallProgress,
  title = "Freelancer Progress Updates & Inputs",
  emptyDescription = "No progress updates logged yet. Once the approved freelancer submits progress and inputs, they appear here in real time.",
}: {
  updates: FreelancerProgressUpdate[];
  overallProgress: number;
  title?: string;
  emptyDescription?: string;
}) {
  const totalHours = updates.reduce((acc, u) => acc + (u.hoursSpent || 0), 0);

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#8B9CFF]" />
            <span>{title}</span>
          </CardTitle>
          <p className="text-xs text-[#929DB3]">
            {updates.length} update{updates.length === 1 ? "" : "s"} · {totalHours} hrs logged
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="violet">{overallProgress}% Live Progress</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#929DB3]">Overall Execution Progress</span>
            <span className="font-semibold text-[#F4F6FC]">{overallProgress}%</span>
          </div>
          <Progress value={overallProgress} />
        </div>

        {updates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#0D1425]/45 p-5 text-center text-xs text-[#929DB3]">
            {emptyDescription}
          </div>
        ) : (
          <div className="space-y-3">
            {updates.map((upd) => (
              <div
                key={upd.id}
                className="rounded-xl border border-white/[0.08] bg-[#0D1425]/65 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#F4F6FC]">
                      {upd.freelancerName}
                    </span>
                    <Badge variant="default">{upd.progressPercent}%</Badge>
                    <Badge variant={healthVariant(upd.health)}>{upd.health}</Badge>
                    {upd.milestoneTitle && (
                      <Badge variant="secondary">{upd.milestoneTitle}</Badge>
                    )}
                    {upd.hoursSpent !== undefined && upd.hoursSpent > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#929DB3]">
                        <Clock className="h-3 w-3 text-[#8B9CFF]" />
                        {upd.hoursSpent}h logged
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#929DB3]">
                    {formatRelativeDate(upd.createdAt)}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#F4F6FC]/95 leading-relaxed">
                  {upd.summary}
                </p>

                {(upd.deliverableInputUrl || upd.deliverableInputNote) && (
                  <div className="rounded-lg border border-[#8B9CFF]/25 bg-[#8B9CFF]/[0.07] p-3 space-y-1.5 text-xs">
                    <p className="font-semibold text-[#B4C0FF] flex items-center gap-1.5">
                      <FileCode2 className="h-3.5 w-3.5" />
                      <span>Deliverable / Work Input</span>
                    </p>
                    {upd.deliverableInputNote && (
                      <p className="text-[#F4F6FC]/90">{upd.deliverableInputNote}</p>
                    )}
                    {upd.deliverableInputUrl && (
                      <a
                        href={upd.deliverableInputUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#8B9CFF] hover:underline break-all"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span>{upd.deliverableInputUrl}</span>
                      </a>
                    )}
                  </div>
                )}

                {upd.clientInputNeeded && (
                  <div className="rounded-lg border border-[#FBBF24]/35 bg-[#FBBF24]/[0.08] p-3 text-xs flex items-start gap-2">
                    {upd.health === "At Risk" ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FB7185]" />
                    ) : (
                      <MessageCircleQuestion className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                    )}
                    <div>
                      <p className="font-semibold text-[#FBBF24]">
                        Input Needed from Client
                      </p>
                      <p className="text-[#F4F6FC]/90 mt-0.5">
                        {upd.clientInputNeeded}
                      </p>
                    </div>
                  </div>
                )}

                {!upd.clientInputNeeded && upd.health === "On Track" && (
                  <p className="text-[11px] text-[#34D399] inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>No blockers reported</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
