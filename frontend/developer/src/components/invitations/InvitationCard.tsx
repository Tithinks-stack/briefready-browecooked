import React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Sparkles, UserRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ProjectInvitation } from "@/types";
import { formatShortDate } from "@/lib/utils";

export function InvitationCard({ invitation }: { invitation: ProjectInvitation }) {
  return (
    <Card interactive>
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{invitation.category}</Badge>
              <Badge
                variant={
                  invitation.projectStatus === "Selected"
                    ? "success"
                    : invitation.projectStatus === "Declined"
                      ? "destructive"
                      : "default"
                }
              >
                {invitation.projectStatus}
              </Badge>
            </div>
            <h3 className="text-base font-semibold text-[#F4F6FC]">
              {invitation.projectTitle}
            </h3>
            <p className="text-xs text-[#929DB3] flex items-center gap-1.5">
              <UserRound className="h-3.5 w-3.5 text-[#8B9CFF]" />
              <span>
                {invitation.clientName} · {invitation.clientCompany}
              </span>
            </p>
          </div>

          <span className="text-[11px] text-[#929DB3] inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5 text-[#A78BFA]" />
            Invited {formatShortDate(invitation.invitedAt)}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#929DB3] inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-[#8B9CFF]" />
              Brief Clarity Indicator
            </span>
            <span className="font-semibold text-[#F4F6FC]">{invitation.clarityScore}%</span>
          </div>
          <Progress value={invitation.clarityScore} />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {invitation.requiredSkills.map((skill) => (
            <Badge key={skill} variant="secondary" className="text-[11px]">
              {skill}
            </Badge>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
          <span className="text-xs text-[#929DB3]">
            {invitation.confirmedRequirements.length} Confirmed ·{" "}
            {invitation.unclearRequirements.length + invitation.missingInformation.length} Open
          </span>
          <Button asChild size="sm" variant="glass">
            <Link href={`/invitations/${invitation.id}`}>
              <span>View Details</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
