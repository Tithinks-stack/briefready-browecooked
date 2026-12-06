"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Eye,
  Lock,
  Play,
  Send,
  UploadCloud,
  UserRound,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { MilestoneStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { cn, formatShortDate } from "@/lib/utils";
import { Milestone } from "@/types";

interface FreelancerMilestoneCardProps {
  milestone: Milestone;
  isPhaseLocked: boolean;
  previewVersion?: string;
  openAnnotationCount?: number;
  onToggleDeliverable: (deliverableId: string) => void;
  onStartWork: () => void;
  onMarkReadyForReview: () => void;
  onOpenAttachPreview: () => void;
}

export function FreelancerMilestoneCard({
  milestone,
  isPhaseLocked,
  previewVersion,
  openAnnotationCount = 0,
  onToggleDeliverable,
  onStartWork,
  onMarkReadyForReview,
  onOpenAttachPreview,
}: FreelancerMilestoneCardProps) {
  const isApproved = milestone.status === "Approved";
  const isInReview = milestone.status === "In Review";
  const hasChangeRequest = Boolean(milestone.changeRequestNote);

  return (
    <Card
      className={cn(
        "transition-all",
        isInReview && "border-[#FBBF24]/40 bg-[#FBBF24]/[0.03]",
        isApproved && "border-[#34D399]/35",
        hasChangeRequest && !isApproved && "border-[#FB7185]/35",
        isPhaseLocked && "opacity-75"
      )}
    >
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{milestone.phaseTitle}</Badge>
              <MilestoneStatusBadge status={milestone.status} />
              {previewVersion && (
                <Badge variant="violet">Preview {previewVersion}</Badge>
              )}
              {openAnnotationCount > 0 && (
                <Badge variant="warning">
                  {openAnnotationCount} open client{" "}
                  {openAnnotationCount === 1 ? "annotation" : "annotations"}
                </Badge>
              )}
              {isPhaseLocked && (
                <Badge variant="outline" className="text-[#929DB3]">
                  <Lock className="h-3 w-3" />
                  <span>Locked until prior phase approved by Client</span>
                </Badge>
              )}
            </div>

            <h3 className="text-base font-semibold text-[#F4F6FC]">
              {milestone.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#929DB3] leading-relaxed">
              {milestone.description}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1 text-xs text-[#929DB3]">
            <span className="inline-flex items-center gap-1.5 text-[#F4F6FC]">
              <UserRound className="h-3.5 w-3.5 text-[#8B9CFF]" />
              {milestone.assignedSpecialist}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#A78BFA]" />
              Due {formatShortDate(milestone.dueDate)}
            </span>
          </div>
        </div>

        {/* Deliverable Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#929DB3]">Deliverable Completion</span>
            <span className="font-semibold text-[#F4F6FC]">{milestone.progress}%</span>
          </div>
          <Progress
            value={milestone.progress}
            indicatorClassName={
              isApproved
                ? "from-[#34D399] to-[#34D399]"
                : isInReview
                  ? "from-[#FBBF24] to-[#8B9CFF]"
                  : undefined
            }
          />
        </div>

        {/* Deliverables Checklist */}
        <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
            Deliverables Checklist
          </p>
          <div className="space-y-2">
            {milestone.deliverables.map((del) => (
              <label
                key={del.id}
                className={cn(
                  "flex items-center gap-2.5 text-xs sm:text-sm",
                  isPhaseLocked || isApproved
                    ? "cursor-not-allowed text-[#929DB3]"
                    : "cursor-pointer text-[#F4F6FC]"
                )}
              >
                <Checkbox
                  checked={del.completed}
                  disabled={isPhaseLocked || isApproved}
                  onCheckedChange={() => onToggleDeliverable(del.id)}
                />
                <span className={del.completed ? "line-through text-[#929DB3]" : ""}>
                  {del.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Client Change Request Callout */}
        {milestone.changeRequestNote && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/[0.09] p-3.5 text-xs text-[#F4F6FC]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" />
            <div>
              <p className="font-semibold text-[#FB7185]">Client Requested Changes</p>
              <p className="mt-0.5 text-[#F4F6FC]/90 leading-relaxed">
                {milestone.changeRequestNote}
              </p>
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {milestone.reviewScreenshotId && (
              <Button asChild variant="glass" size="sm">
                <Link href={`/freelancer/reviews?screen=${milestone.reviewScreenshotId}`}>
                  <Eye className="h-3.5 w-3.5 text-[#8B9CFF]" />
                  <span>Inspect Client Feedback</span>
                </Link>
              </Button>
            )}
            {isApproved && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Approved by Client</span>
              </span>
            )}
          </div>

          {!isPhaseLocked && !isApproved && (
            <div className="flex flex-wrap items-center gap-2">
              {milestone.status === "Not Started" && (
                <Button type="button" variant="glass" size="sm" onClick={onStartWork}>
                  <Play className="h-3.5 w-3.5 text-[#8B9CFF]" />
                  <span>Start Phase</span>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenAttachPreview}
              >
                <UploadCloud className="h-3.5 w-3.5 text-[#A78BFA]" />
                <span>
                  {milestone.reviewScreenshotId ? "Upload Updated Preview" : "Attach Preview & Submit"}
                </span>
              </Button>

              {milestone.status !== "In Review" && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onMarkReadyForReview}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Mark Ready for Client Review</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
