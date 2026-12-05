import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BriefRequirement } from "@/types";
import { CheckCircle2, CircleHelp, AlertCircle } from "lucide-react";

interface BriefClarityIndicatorProps {
  clarityScore: number;
  requirements: BriefRequirement[];
  isMockedAi?: boolean;
}

export function BriefClarityIndicator({
  clarityScore,
  requirements,
  isMockedAi = true,
}: BriefClarityIndicatorProps) {
  const confirmed = requirements.filter((r) => r.category === "confirmed").length;
  const unclear = requirements.filter((r) => r.category === "unclear").length;
  const missing = requirements.filter((r) => r.category === "missing").length;

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#929DB3]">
              Brief Clarity Ratio {isMockedAi ? "(Prototype Heuristic)" : ""}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-[#F4F6FC]">
              {clarityScore}% Ready for Specialist Handoff
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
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
        </div>
        <Progress value={clarityScore} />
      </CardContent>
    </Card>
  );
}
