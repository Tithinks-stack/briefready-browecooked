import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TeamMember } from "@/types";
import { cn, getInitials } from "@/lib/utils";
import { Clock } from "lucide-react";

export function TeamMemberCard({ member }: { member: TeamMember }) {
  return (
    <Card>
      <CardContent className="p-4 flex items-start gap-3.5">
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
            member.avatarColor
          )}
        >
          {getInitials(member.name)}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#F4F6FC]">{member.name}</p>
            {member.isLead && <Badge variant="default">Lead Specialist</Badge>}
            <Badge
              variant={member.availabilityStatus === "Online" ? "success" : "secondary"}
            >
              {member.availabilityStatus}
            </Badge>
          </div>
          <p className="text-xs text-[#929DB3]">{member.role}</p>
          <p className="text-xs text-[#B4C0FF]">{member.specialty}</p>
          <p className="text-[11px] text-[#929DB3] flex items-center gap-1 pt-0.5">
            <Clock className="h-3 w-3" />
            <span>{member.timezone}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
