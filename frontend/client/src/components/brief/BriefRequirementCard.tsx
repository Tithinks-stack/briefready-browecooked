"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Quote,
  Sparkles,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BriefRequirement } from "@/types";
import { cn } from "@/lib/utils";

interface BriefRequirementCardProps {
  requirement: BriefRequirement;
  actionSlot?: React.ReactNode;
}

export function BriefRequirementCard({
  requirement,
  actionSlot,
}: BriefRequirementCardProps) {
  const [expanded, setExpanded] = useState(true);

  const isConfirmed = requirement.category === "confirmed";
  const isUnclear = requirement.category === "unclear";

  return (
    <Card
      className={cn(
        "border-l-2 transition-colors",
        isConfirmed
          ? "border-l-[#34D399]"
          : isUnclear
            ? "border-l-[#FBBF24]"
            : "border-l-[#FB7185]"
      )}
    >
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {isConfirmed ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Confirmed from Brief</span>
                </Badge>
              ) : isUnclear ? (
                <Badge variant="warning">
                  <CircleHelp className="h-3 w-3" />
                  <span>Needs Clarification</span>
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <AlertCircle className="h-3 w-3" />
                  <span>What We Still Need to Know</span>
                </Badge>
              )}
              <Badge variant="secondary">{requirement.domainTag}</Badge>
            </div>
            <h4 className="text-sm sm:text-base font-semibold text-[#F4F6FC]">
              {requirement.title}
            </h4>
            <p className="text-xs sm:text-sm text-[#929DB3] leading-relaxed">
              {requirement.description}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label="Toggle requirement evidence"
            className="rounded-lg p-1.5 text-[#929DB3] hover:bg-white/[0.06] hover:text-[#F4F6FC]"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {expanded && (
          <div className="space-y-2.5 pt-1">
            {isConfirmed && requirement.supportingQuote && (
              <div className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/[0.06] p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                  <Quote className="h-3 w-3" />
                  <span>
                    {requirement.resolvedByClarificationId
                      ? "Confirmed Source / Clarification Evidence"
                      : "Exact Quote from Your Brief"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm italic text-[#F4F6FC] leading-relaxed">
                  &ldquo;{requirement.supportingQuote}&rdquo;
                </p>
              </div>
            )}

            {requirement.clarificationAnswer &&
              requirement.clarificationAnswer !== requirement.supportingQuote && (
                <div className="rounded-xl border border-[#34D399]/20 bg-[#34D399]/[0.04] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#34D399] mb-1">
                    Confirmed in Clarification Q&amp;A
                  </p>
                  <p className="text-xs text-[#F4F6FC] leading-relaxed">
                    {requirement.clarificationAnswer}
                  </p>
                </div>
              )}

            {!isConfirmed && requirement.clarificationNote && (
              <div className="rounded-xl border border-white/[0.09] bg-[#0D1425]/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3] mb-1">
                  Why This Matters
                </p>
                <p className="text-xs text-[#F4F6FC]/90 leading-relaxed">
                  {requirement.clarificationNote}
                </p>
              </div>
            )}

            {!isConfirmed && requirement.aiSuggestion && (
              <div className="rounded-xl border border-[#A78BFA]/25 bg-[#A78BFA]/[0.07] p-3.5">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C4B5FD]">
                  <Sparkles className="h-3 w-3" />
                  <span>Suggested Option (Not Confirmed Yet)</span>
                </p>
                <p className="text-xs text-[#E2E8F0] leading-relaxed">
                  {requirement.aiSuggestion}
                </p>
              </div>
            )}

            {actionSlot && <div className="pt-1">{actionSlot}</div>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
