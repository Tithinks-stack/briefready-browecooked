"use client";

import React from "react";
import Link from "next/link";
import {
  Building2,
  Globe,
  Mail,
  MessageSquare,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Project } from "@/types";
import { getInitials } from "@/lib/utils";

export function ClientAppointmentProfileBox({
  project,
  compact = false,
}: {
  project: Project;
  compact?: boolean;
}) {
  const cp = project.clientProfile;
  const clientName = cp?.name || project.clientName || "Client";
  const clientCompany = cp?.company || project.clientCompany;

  return (
    <div className="rounded-xl border border-white/[0.10] bg-[#0D1425]/70 p-3.5 sm:p-4 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A] ${
              cp?.avatarColor || "from-indigo-400 to-violet-500"
            }`}
          >
            {getInitials(clientName)}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8B9CFF]">
                Appointed by Client
              </span>
              {cp?.industry && (
                <Badge variant="violet" className="text-[10px]">
                  {cp.industry}
                </Badge>
              )}
            </div>
            <p className="text-sm font-semibold text-[#F4F6FC] truncate">
              {clientName}
              {cp?.role ? ` · ${cp.role}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#929DB3]">
              {clientCompany && (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3 w-3 text-[#A78BFA]" />
                  {clientCompany}
                </span>
              )}
              {cp?.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3 text-[#8B9CFF]" />
                  {cp.email}
                </span>
              )}
              {cp?.timezone && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3 w-3 text-[#34D399]" />
                  {cp.timezone}
                </span>
              )}
              {!cp?.email && !clientCompany && (
                <span className="inline-flex items-center gap-1">
                  <UserRound className="h-3 w-3" />
                  Registered Client Account
                </span>
              )}
            </div>
          </div>
        </div>

        <Button asChild size="sm" variant="glass" className="shrink-0">
          <Link href={`/freelancer/messages?project=${project.id}`}>
            <MessageSquare className="h-3.5 w-3.5 text-[#8B9CFF]" />
            <span>Chat with Client</span>
          </Link>
        </Button>
      </div>

      {!compact && cp?.bio && (
        <p className="text-xs text-[#929DB3] leading-relaxed border-t border-white/[0.06] pt-2">
          {cp.bio}
        </p>
      )}
    </div>
  );
}
