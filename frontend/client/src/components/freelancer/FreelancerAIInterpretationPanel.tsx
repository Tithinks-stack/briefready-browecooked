"use client";

import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Edit3,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AnnotationStatusBadge } from "@/components/shared/ProjectStatusBadge";
import { AnnotationStatus, VisualAnnotation } from "@/types";
import { cn, formatRelativeDate } from "@/lib/utils";

interface FreelancerAIInterpretationPanelProps {
  annotation: VisualAnnotation;
  selected: boolean;
  onSelect: () => void;
  onReviewInterpretation: (
    action: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => void;
  onUpdateStatus: (status: AnnotationStatus) => void;
}

export function FreelancerAIInterpretationPanel({
  annotation,
  selected,
  onSelect,
  onReviewInterpretation,
  onUpdateStatus,
}: FreelancerAIInterpretationPanelProps) {
  const ai = annotation.aiInterpretation;
  const [editing, setEditing] = useState(false);
  const [draftNote, setDraftNote] = useState(
    ai?.specialistEditedNote || ai?.proposedAction || ""
  );

  const reviewState = ai?.specialistReviewState ?? "pending_specialist";

  const handleSaveEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!draftNote.trim()) return;
    onReviewInterpretation("edited", draftNote.trim());
    setEditing(false);
  };

  return (
    <Card
      onClick={onSelect}
      className={cn(
        "cursor-pointer transition-all",
        selected
          ? "border-[#8B9CFF]/60 bg-[#8B9CFF]/[0.07] shadow-glass"
          : "hover:border-white/20"
      )}
    >
      <CardContent className="p-4 space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                annotation.status === "Resolved"
                  ? "bg-[#34D399] text-[#080D1A]"
                  : "bg-[#8B9CFF] text-[#080D1A]"
              )}
            >
              {annotation.indexNumber}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F4F6FC]">
                {annotation.authorName}{" "}
                <span className="font-normal text-[#929DB3]">({annotation.authorRole})</span>
              </p>
              <p className="text-[11px] text-[#929DB3]">
                {formatRelativeDate(annotation.createdAt)} ·{" "}
                {annotation.shape === "pin" ? "Point Pin" : "Region Highlight"}
              </p>
            </div>
          </div>

          <AnnotationStatusBadge status={annotation.status} />
        </div>

        {/* Client Raw Feedback */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0D1425]/70 p-3 text-xs sm:text-sm text-[#F4F6FC] leading-relaxed">
          &ldquo;{annotation.comment}&rdquo;
        </div>

        {/* AI Interpretation Suggestion Box */}
        {ai && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-xl border border-[#A78BFA]/30 bg-[#A78BFA]/[0.06] p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D8C7FF]">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                <span>AI Interpretation Suggestion</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant="outline" className="text-[10px]">
                  Impact: {ai.impactLevel}
                </Badge>
                {reviewState === "accepted" && <Badge variant="success">Accepted</Badge>}
                {reviewState === "edited" && <Badge variant="default">Edited</Badge>}
                {reviewState === "rejected" && <Badge variant="destructive">Rejected</Badge>}
                {reviewState === "pending_specialist" && (
                  <Badge variant="warning">Needs Specialist Review</Badge>
                )}
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <p className="text-[#F4F6FC] font-medium">{ai.summary}</p>
              <p className="text-[#929DB3]">
                <span className="font-semibold text-[#F4F6FC]/80">Proposed Action: </span>
                {ai.specialistEditedNote || ai.proposedAction}
              </p>
              <p className="text-[11px] text-[#929DB3]">
                Component: <span className="text-[#B4C0FF]">{ai.affectedComponent}</span>
                {ai.briefContextRef ? ` · Ref: ${ai.briefContextRef}` : ""}
              </p>
            </div>

            {editing ? (
              <div className="space-y-2 pt-1">
                <Textarea
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  rows={3}
                  placeholder="Write your confirmed implementation plan for the client..."
                  className="text-xs"
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!draftNote.trim()}
                    onClick={handleSaveEdit}
                  >
                    Save Specialist Edit
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant={reviewState === "accepted" ? "success" : "glass"}
                  onClick={() => onReviewInterpretation("accepted")}
                  className="h-7 px-2.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Accept</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  onClick={() => {
                    setDraftNote(ai.specialistEditedNote || ai.proposedAction);
                    setEditing(true);
                  }}
                  className="h-7 px-2.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Plan</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={reviewState === "rejected" ? "destructive" : "ghost"}
                  onClick={() => onReviewInterpretation("rejected")}
                  className="h-7 px-2.5 text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Resolution Footer */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06]"
        >
          <span className="text-[11px] text-[#929DB3]">
            Visible to Client immediately
          </span>

          {annotation.status === "Resolved" ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onUpdateStatus("Open")}
              className="h-7 px-2.5 text-xs text-[#929DB3]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reopen</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="success"
              onClick={() => onUpdateStatus("Resolved")}
              className="h-7 px-2.5 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Mark Feedback Resolved</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
