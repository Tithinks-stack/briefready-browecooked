"use client";

import React from "react";
import { CheckCircle2, CircleDot, MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AIInterpretationCard } from "@/components/annotations/AIInterpretationCard";
import { AnnotationStatus, VisualAnnotation } from "@/types";
import { cn, formatRelativeDate } from "@/lib/utils";

interface AnnotationCommentProps {
  annotation: VisualAnnotation;
  selected: boolean;
  onSelect: () => void;
  onStatusChange: (status: AnnotationStatus) => void;
  onReviewInterpretation: (
    action: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => void;
}

const STATUS_BADGE_MAP: Record<
  AnnotationStatus,
  "warning" | "violet" | "default" | "success"
> = {
  Open: "warning",
  Interpreted: "violet",
  Accepted: "default",
  Resolved: "success",
};

export function AnnotationComment({
  annotation,
  selected,
  onSelect,
  onStatusChange,
  onReviewInterpretation,
}: AnnotationCommentProps) {
  return (
    <Card
      onClick={onSelect}
      className={cn(
        "cursor-pointer transition-all",
        selected
          ? "border-[#8B9CFF]/60 bg-white/[0.08]"
          : "hover:border-white/[0.16]"
      )}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B9CFF]/20 border border-[#8B9CFF]/40 text-xs font-bold text-[#F4F6FC]">
              {annotation.indexNumber}
            </span>
            <Badge variant={STATUS_BADGE_MAP[annotation.status]}>
              {annotation.status}
            </Badge>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#929DB3]">
              {annotation.shape === "pin" ? (
                <MapPin className="h-3 w-3" />
              ) : (
                <CircleDot className="h-3 w-3" />
              )}
              {annotation.shape === "pin" ? "Pin" : "Region"}
            </span>
          </div>

          <span className="text-[11px] text-[#929DB3]">
            {formatRelativeDate(annotation.createdAt)}
          </span>
        </div>

        <p className="text-sm text-[#F4F6FC] leading-relaxed">{annotation.comment}</p>

        {annotation.aiInterpretation && (
          <AIInterpretationCard
            interpretation={annotation.aiInterpretation}
            onSpecialistAction={onReviewInterpretation}
          />
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-[#929DB3]">
            By {annotation.authorName} ({annotation.authorRole})
          </span>
          {annotation.status !== "Resolved" && (
            <Button
              type="button"
              size="sm"
              variant="glass"
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange("Resolved");
              }}
              className="h-7 px-2.5 text-[11px]"
            >
              <CheckCircle2 className="h-3 w-3 text-[#34D399]" />
              <span>Mark Resolved</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
