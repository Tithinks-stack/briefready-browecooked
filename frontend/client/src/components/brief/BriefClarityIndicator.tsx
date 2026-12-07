import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BriefRequirement, ClarificationQuestion } from "@/types";
import { CheckCircle2, CircleHelp, AlertCircle } from "lucide-react";

interface BriefClarityIndicatorProps {
  clarityScore: number;
  requirements: BriefRequirement[];
  clarifications?: ClarificationQuestion[];
  isMockedAi?: boolean;
}

export function BriefClarityIndicator({
  clarityScore,
  requirements,
  clarifications = [],
}: BriefClarityIndicatorProps) {
  const confirmed = requirements.filter((r) => r.category === "confirmed").length;
  const unclear = requirements.filter((r) => r.category === "unclear").length;
  const missing = requirements.filter((r) => r.category === "missing").length;

  const openQuestions = clarifications.filter((c) => !c.answer?.trim()).length;
  const answeredQuestions = clarifications.filter((c) => Boolean(c.answer?.trim())).length;

  const statusHeadline =
    openQuestions === 0 && unclear === 0 && missing === 0
      ? `${clarityScore}% Clear — key details look well covered`
      : clarityScore >= 75 && openQuestions <= 2
        ? `${clarityScore}% Clear — core scope is clear with ${openQuestions} quick question${openQuestions === 1 ? "" : "s"}`
        : `${clarityScore}% Clear — a few key details still need confirmation`;

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
              Estimated Brief Completeness
            </p>
            <p className="text-xl sm:text-2xl font-bold text-[#F4F6FC]">
              {statusHeadline}
            </p>
            <p className="text-xs text-[#929DB3]">
              Estimate of how clearly your goals and key features are described before a specialist begins work.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
                Requirements:
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#34D399]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {confirmed} Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#FBBF24]">
                <CircleHelp className="h-3.5 w-3.5" />
                {unclear} Unclear
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#FB7185]">
                <AlertCircle className="h-3.5 w-3.5" />
                {missing} Missing
              </span>
            </div>

            {clarifications.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[#B4C0FF]">
                <span className="inline-flex items-center gap-1.5">
                  <CircleHelp className="h-3.5 w-3.5 text-[#8B9CFF]" />
                  <span>
                    Clarification Q&amp;A: <strong>{openQuestions} open</strong>
                    {answeredQuestions > 0 ? ` · ${answeredQuestions} answered` : ""}
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>

        <Progress value={clarityScore} />

        <p className="text-[11px] text-[#929DB3]">
          Requirements count what is clear or missing in your brief; Clarification Questions are separate prompts to resolve open uncertainties.
        </p>
      </CardContent>
    </Card>
  );
}
