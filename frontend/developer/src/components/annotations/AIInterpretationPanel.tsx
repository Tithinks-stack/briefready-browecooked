"use client";

import React, { useState } from "react";
import { CheckCircle2, CircleDot, Edit3, MapPin, Sparkles, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AnnotationStatusBadge } from "@/components/shared/StatusBadges";
import { ClientAnnotation } from "@/types";
import { cn, formatRelativeDate } from "@/lib/utils";

export function AIInterpretationPanel({
  annotation,
  selected,
  onSelect,
  onDecision,
  onResolve,
}: {
  annotation: ClientAnnotation;
  selected: boolean;
  onSelect: () => void;
  onDecision: (decision: "accepted" | "edited" | "rejected", editedSummary?: string) => void;
  onResolve: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(annotation.aiInterpretation?.summary || "");

  const interp = annotation.aiInterpretation;

  return (
    <Card
      onClick={onSelect}
      className={cn(
        "cursor-pointer transition-all",
        selected ? "border-[#8B9CFF]/60 bg-white/[0.08]" : "hover:border-white/[0.16]"
      )}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B9CFF]/20 border border-[#8B9CFF]/40 text-xs font-bold text-[#F4F6FC]">
              {annotation.indexNumber}
            </span>
            <AnnotationStatusBadge status={annotation.status} />
            <span className="inline-flex items-center gap-1 text-[11px] text-[#929DB3]">
              {annotation.shape === "pin" ? (
                <MapPin className="h-3 w-3" />
              ) : (
                <CircleDot className="h-3 w-3" />
              )}
              {annotation.shape}
            </span>
          </div>
          <span className="text-[11px] text-[#929DB3]">
            {formatRelativeDate(annotation.createdAt)}
          </span>
        </div>

        <div>
          <p className="text-[11px] font-medium text-[#929DB3]">
            Client Comment ({annotation.clientName}):
          </p>
          <p className="mt-0.5 text-sm text-[#F4F6FC] leading-relaxed">
            {annotation.comment}
          </p>
        </div>

        {interp && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-xl border border-[#A78BFA]/30 bg-[#A78BFA]/[0.07] p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C4B5FD]">
                <Sparkles className="h-3 w-3" />
                <span>VLM Interpretation Suggestion (Non-Binding)</span>
              </span>
              <Badge
                variant={
                  interp.specialistDecision === "accepted"
                    ? "success"
                    : interp.specialistDecision === "edited"
                      ? "default"
                      : interp.specialistDecision === "rejected"
                        ? "destructive"
                        : "warning"
                }
              >
                {interp.specialistDecision === "pending"
                  ? "Awaiting Review"
                  : `Specialist ${interp.specialistDecision}`}
              </Badge>
            </div>

            {editing ? (
              <div className="space-y-2">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={2}
                  className="text-xs"
                />
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!draft.trim()) return;
                      onDecision("edited", draft.trim());
                      setEditing(false);
                    }}
                  >
                    Save &amp; Accept
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 text-xs">
                <p className="text-[#F4F6FC] font-medium leading-relaxed">{interp.summary}</p>
                <p className="text-[#929DB3]">
                  <span className="text-[#B4C0FF] font-medium">Proposed Change: </span>
                  {interp.proposedChange}
                </p>
                <p className="text-[11px] text-[#929DB3]/80">{interp.briefContextRef}</p>
              </div>
            )}

            {!editing && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                <span className="text-[10px] text-[#929DB3]">
                  Never auto-applied without specialist confirmation
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setDraft(interp.summary);
                      setEditing(true);
                    }}
                    className="h-7 px-2 text-[11px]"
                  >
                    <Edit3 className="h-3 w-3" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => onDecision("rejected")}
                    className="h-7 px-2 text-[11px] text-[#FB7185] hover:text-[#FB7185]"
                  >
                    <XCircle className="h-3 w-3" />
                    <span>Reject</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="success"
                    onClick={() => onDecision("accepted")}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Accept</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end pt-1">
          {annotation.status !== "Resolved" ? (
            <Button
              type="button"
              size="sm"
              variant="glass"
              onClick={(e) => {
                e.stopPropagation();
                onResolve();
              }}
              className="h-8 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
              <span>Mark Feedback Resolved</span>
            </Button>
          ) : (
            <span className="text-xs text-[#34D399] font-medium flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Resolved — ready for client re-review
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
