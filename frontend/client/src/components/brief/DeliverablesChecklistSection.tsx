"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
  Quote,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeliverableChecklistItem, DeliverableChecklistStatus } from "@/types";
import { cn } from "@/lib/utils";

interface DeliverablesChecklistSectionProps {
  projectId: string;
  items: DeliverableChecklistItem[];
  clarificationsHref?: string;
}

const STATUS_META: Record<
  DeliverableChecklistStatus,
  {
    label: string;
    badgeVariant: "success" | "warning" | "violet";
    borderAccent: string;
    icon: React.ElementType;
    helperLabel: string;
  }
> = {
  confirmed: {
    label: "Confirmed",
    badgeVariant: "success",
    borderAccent: "border-l-[#34D399]",
    icon: CheckCircle2,
    helperLabel: "Directly requested in your brief or confirmed in Q&A",
  },
  needs_confirmation: {
    label: "Needs Confirmation",
    badgeVariant: "warning",
    borderAccent: "border-l-[#FBBF24]",
    icon: CircleHelp,
    helperLabel: "Mentioned in your brief, but needs detail before work begins",
  },
  suggested: {
    label: "Suggested",
    badgeVariant: "violet",
    borderAccent: "border-l-[#A78BFA]",
    icon: Sparkles,
    helperLabel: "Recommended by BriefReady — not confirmed unless you agree",
  },
};

export function DeliverablesChecklistSection({
  projectId,
  items,
  clarificationsHref,
}: DeliverablesChecklistSectionProps) {
  const confirmed = items.filter((i) => i.status === "confirmed");
  const needsConfirmation = items.filter((i) => i.status === "needs_confirmation");
  const suggested = items.filter((i) => i.status === "suggested");

  const qaLink = clarificationsHref || `/projects/${projectId}/clarifications`;

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardCheck className="h-4.5 w-4.5 text-[#34D399]" />
            <span>Deliverables Checklist</span>
          </CardTitle>
          <p className="text-xs text-[#929DB3] mt-0.5">
            Practical list of what the specialist should deliver, separating confirmed commitments from open items and suggestions.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <Badge variant="success">{confirmed.length} Confirmed</Badge>
            {needsConfirmation.length > 0 && (
              <Badge variant="warning">{needsConfirmation.length} To Confirm</Badge>
            )}
            {suggested.length > 0 && (
              <Badge variant="violet">{suggested.length} Suggested</Badge>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#0D1425]/60 p-5 text-center space-y-2">
            <p className="text-sm font-medium text-[#F4F6FC]">
              Not enough detail yet to list deliverables
            </p>
            <p className="text-xs text-[#929DB3] max-w-lg mx-auto leading-relaxed">
              Your brief is still high-level. Edit your brief above or answer a clarification question to describe what you want built, and we&apos;ll turn it into a clear checklist.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {[...confirmed, ...needsConfirmation, ...suggested].map((item) => {
              const meta = STATUS_META[item.status];
              const StatusIcon = meta.icon;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "rounded-xl border border-white/[0.08] border-l-2 bg-[#0D1425]/65 p-4 space-y-2.5",
                    meta.borderAccent
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.badgeVariant}>
                          <StatusIcon className="h-3 w-3" />
                          <span>{meta.label}</span>
                        </Badge>
                        <Badge variant="secondary">{item.category}</Badge>
                        {item.requiresClarification && item.status === "confirmed" && (
                          <Badge variant="warning">Details to clarify</Badge>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-[#F4F6FC]">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#929DB3] leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {(item.status === "needs_confirmation" || item.requiresClarification) && (
                      <Button asChild variant="glass" size="sm" className="shrink-0">
                        <Link href={qaLink}>
                          <CircleHelp className="h-3.5 w-3.5 text-[#FBBF24]" />
                          <span>Clarify</span>
                        </Link>
                      </Button>
                    )}
                  </div>

                  {item.supportingQuote && (
                    <div className="flex items-start gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] text-[#B4C0FF]">
                      <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[#34D399]" />
                      <span className="italic">
                        &ldquo;{item.supportingQuote}&rdquo;
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
