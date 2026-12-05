import React from "react";
import { AlertCircle, CheckCircle2, CircleHelp, Quote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BriefRequirement } from "@/types";
import { cn } from "@/lib/utils";

export function BriefBreakdownCard({ item }: { item: BriefRequirement }) {
  const isConfirmed = item.category === "confirmed";
  const isUnclear = item.category === "unclear";

  return (
    <Card
      className={cn(
        "border-l-2",
        isConfirmed
          ? "border-l-[#34D399]"
          : isUnclear
            ? "border-l-[#FBBF24]"
            : "border-l-[#FB7185]"
      )}
    >
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {isConfirmed ? (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              <span>Confirmed</span>
            </Badge>
          ) : isUnclear ? (
            <Badge variant="warning">
              <CircleHelp className="h-3 w-3" />
              <span>Unclear</span>
            </Badge>
          ) : (
            <Badge variant="destructive">
              <AlertCircle className="h-3 w-3" />
              <span>Missing</span>
            </Badge>
          )}
          <Badge variant="secondary">{item.domainTag}</Badge>
        </div>

        <div>
          <h4 className="text-sm sm:text-base font-semibold text-[#F4F6FC]">
            {item.title}
          </h4>
          <p className="mt-1 text-xs sm:text-sm text-[#929DB3] leading-relaxed">
            {item.description}
          </p>
        </div>

        {isConfirmed && item.supportingQuote && (
          <div className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/[0.06] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#34D399] flex items-center gap-1.5 mb-1">
              <Quote className="h-3 w-3" />
              <span>Exact Supporting Quote from Client Request</span>
            </p>
            <p className="text-xs italic text-[#F4F6FC]">&ldquo;{item.supportingQuote}&rdquo;</p>
          </div>
        )}

        {!isConfirmed && item.clarificationNote && (
          <div className="rounded-xl border border-white/[0.08] bg-[#0D1425]/70 p-3 text-xs text-[#E2E8F0]">
            <span className="font-semibold text-[#FBBF24]">Open Note: </span>
            {item.clarificationNote}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
