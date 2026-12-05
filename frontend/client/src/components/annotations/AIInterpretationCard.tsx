"use client";

import React, { useState } from "react";
import { CheckCircle2, Edit3, Sparkles, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AnnotationAIInterpretation } from "@/types";

interface AIInterpretationCardProps {
  interpretation: AnnotationAIInterpretation;
  onSpecialistAction: (
    action: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => void;
}

export function AIInterpretationCard({
  interpretation,
  onSpecialistAction,
}: AIInterpretationCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftSummary, setDraftSummary] = useState(interpretation.summary);

  const reviewBadge =
    interpretation.specialistReviewState === "accepted" ? (
      <Badge variant="success">Specialist Accepted</Badge>
    ) : interpretation.specialistReviewState === "edited" ? (
      <Badge variant="default">Specialist Edited</Badge>
    ) : interpretation.specialistReviewState === "rejected" ? (
      <Badge variant="destructive">Specialist Rejected</Badge>
    ) : (
      <Badge variant="warning">Awaiting Specialist Review</Badge>
    );

  return (
    <div className="rounded-xl border border-[#A78BFA]/30 bg-[#A78BFA]/[0.07] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C4B5FD]">
          <Sparkles className="h-3 w-3" />
          <span>AI Interpretation Suggestion (Mocked)</span>
        </span>
        {reviewBadge}
      </div>

      {editing ? (
        <div className="space-y-2">
          <Textarea
            value={draftSummary}
            onChange={(e) => setDraftSummary(e.target.value)}
            rows={2}
            className="text-xs"
          />
          <div className="flex justify-end gap-2">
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
              onClick={() => {
                onSpecialistAction("edited", draftSummary.trim());
                setEditing(false);
              }}
            >
              Save Interpretation
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5 text-xs">
          <p className="text-[#F4F6FC] font-medium leading-relaxed">
            {interpretation.summary}
          </p>
          <p className="text-[#929DB3] leading-relaxed">
            <span className="text-[#B4C0FF] font-medium">Proposed Action: </span>
            {interpretation.proposedAction}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-[#929DB3]">
            <span>Target: {interpretation.affectedComponent}</span>
            <span>·</span>
            <span>Impact: {interpretation.impactLevel}</span>
          </div>
        </div>
      )}

      {/* Specialist Human-in-the-loop Preview Controls */}
      {!editing && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
          <span className="text-[10px] text-[#929DB3]">
            Specialist Gate (Prototype Demo):
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing(true)}
              className="h-7 px-2 text-[11px]"
            >
              <Edit3 className="h-3 w-3" />
              <span>Edit</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onSpecialistAction("rejected")}
              className="h-7 px-2 text-[11px] text-[#FB7185] hover:text-[#FB7185]"
            >
              <XCircle className="h-3 w-3" />
              <span>Reject</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="success"
              onClick={() => onSpecialistAction("accepted")}
              className="h-7 px-2.5 text-[11px]"
            >
              <CheckCircle2 className="h-3 w-3" />
              <span>Accept</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
