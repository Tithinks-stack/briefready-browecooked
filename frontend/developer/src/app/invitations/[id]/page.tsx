"use client";

import React, { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  FileText,
  Paperclip,
  Sparkles,
} from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { BriefBreakdownCard } from "@/components/invitations/BriefBreakdownCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { useMidnightToast } from "@/components/ui/toast";
import { formatRelativeDate } from "@/lib/utils";

export default function InvitationBriefDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { invitations, createOrRegenerateProposalDraft } = useDeveloperStore();
  const { notify } = useMidnightToast();

  const invitation = invitations.find((i) => i.id === id);

  if (!invitation) {
    return (
      <DeveloperAppShell title="Invitation Not Found">
        <EmptyState
          icon={FileText}
          title="Invitation not found"
          description="Return to your invitations list."
          action={
            <Button asChild>
              <Link href="/invitations">Back to Invitations</Link>
            </Button>
          }
        />
      </DeveloperAppShell>
    );
  }

  const handleOpenProposalBuilder = () => {
    createOrRegenerateProposalDraft(invitation.id);
    notify({
      title: "Proposal draft prepared",
      description: "Preserves all Confirmed quotes and open clarification items.",
      variant: "success",
    });
    router.push("/proposals");
  };

  return (
    <DeveloperAppShell
      title={invitation.projectTitle}
      subtitle={`Client: ${invitation.clientName} (${invitation.clientCompany}) · ${invitation.category}`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/invitations">
              <ArrowLeft className="h-4 w-4" />
              <span>All Invitations</span>
            </Link>
          </Button>

          <Button onClick={handleOpenProposalBuilder}>
            <Sparkles className="h-4 w-4" />
            <span>Open Grounded Proposal Builder</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Summary & Clarity Indicator */}
        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="violet">{invitation.category}</Badge>
                <Badge variant="default">{invitation.projectStatus}</Badge>
                <Badge variant="secondary">Target: {invitation.targetTimeline}</Badge>
              </div>
              <span className="text-sm font-semibold text-[#F4F6FC]">
                Brief Clarity: {invitation.clarityScore}%
              </span>
            </div>
            <Progress value={invitation.clarityScore} />
            <div className="flex flex-wrap gap-1.5">
              {invitation.requiredSkills.map((s) => (
                <Badge key={s} variant="secondary">
                  {s}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Original Client Request (Kept strictly separate from structured brief) */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Original Client Request (Verbatim Source Text)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <blockquote className="rounded-xl border border-white/[0.09] bg-[#0D1425]/75 p-4 text-sm text-[#F4F6FC] leading-relaxed">
              {invitation.originalClientRequest}
            </blockquote>
          </CardContent>
        </Card>

        {/* Structured Brief: Confirmed, Unclear, Missing */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#34D399] uppercase tracking-wider">
              Confirmed ({invitation.confirmedRequirements.length})
            </h3>
            {invitation.confirmedRequirements.map((item) => (
              <BriefBreakdownCard key={item.id} item={item} />
            ))}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#FBBF24] uppercase tracking-wider">
              Unclear ({invitation.unclearRequirements.length})
            </h3>
            {invitation.unclearRequirements.length === 0 ? (
              <Card>
                <CardContent className="p-4 text-xs text-[#929DB3]">
                  No unclear items flagged.
                </CardContent>
              </Card>
            ) : (
              invitation.unclearRequirements.map((item) => (
                <BriefBreakdownCard key={item.id} item={item} />
              ))
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#FB7185] uppercase tracking-wider">
              Missing ({invitation.missingInformation.length})
            </h3>
            {invitation.missingInformation.length === 0 ? (
              <Card>
                <CardContent className="p-4 text-xs text-[#929DB3]">
                  No missing specs flagged.
                </CardContent>
              </Card>
            ) : (
              invitation.missingInformation.map((item) => (
                <BriefBreakdownCard key={item.id} item={item} />
              ))
            )}
          </div>
        </div>

        {/* Deliverables, Clarifications, Attachments */}
        <div className="grid gap-5 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Deliverables Checklist</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs sm:text-sm">
              {invitation.deliverablesChecklist.map((d, idx) => (
                <div key={idx} className="flex items-start gap-2 text-[#F4F6FC]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                  <span>{d}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <CircleHelp className="h-4 w-4 text-[#8B9CFF]" />
                <span>Client Clarification Answers</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {invitation.clarifications.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3 text-xs space-y-1"
                >
                  <p className="font-semibold text-[#F4F6FC]">{c.question}</p>
                  {c.answer ? (
                    <p className="text-[#34D399]">
                      Answer: {c.answer}{" "}
                      {c.answeredAt && (
                        <span className="text-[#929DB3]">
                          ({formatRelativeDate(c.answeredAt)})
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-[#FBBF24]">Awaiting client response</p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">References &amp; Attachments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {invitation.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[#F4F6FC]"
                >
                  <Paperclip className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>
                    {att.name} ({att.size})
                  </span>
                </div>
              ))}
              {invitation.references.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-[#8B9CFF] hover:underline"
                >
                  ↗ {r.label}
                </a>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </DeveloperAppShell>
  );
}
