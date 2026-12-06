"use client";

import React from "react";
import { AlertCircle, CheckCircle2, ShieldAlert, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScopeChangeRequest } from "@/types";
import { formatRelativeDate } from "@/lib/utils";

interface ScopeChangeAlertCardProps {
  request: ScopeChangeRequest;
  onRespond: (requestId: string, decision: "accepted" | "rejected") => void;
}

export function ScopeChangeAlertCard({
  request,
  onRespond,
}: ScopeChangeAlertCardProps) {
  return (
    <Card className="border-[#FBBF24]/40 bg-[#FBBF24]/[0.04]">
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning">
                <ShieldAlert className="h-3 w-3" />
                <span>Scope Protection Warning</span>
              </Badge>
              {request.status === "accepted" && (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Accepted as Explicit Addendum</span>
                </Badge>
              )}
              {request.status === "rejected" && (
                <Badge variant="destructive">
                  <XCircle className="h-3 w-3" />
                  <span>Rejected · Original Scope Preserved</span>
                </Badge>
              )}
            </div>
            <h4 className="text-base font-semibold text-[#F4F6FC]">{request.title}</h4>
            <p className="text-xs text-[#929DB3]">
              {request.requestedBy} · {formatRelativeDate(request.requestedAt)}
            </p>
          </div>
          <Badge variant="secondary">{request.timelineImpact}</Badge>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/[0.05] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
              Affected Confirmed Requirement: {request.affectedRequirementTitle}
            </p>
            <p className="text-xs italic text-[#F4F6FC] leading-relaxed">
              &ldquo;{request.originalConfirmedText}&rdquo;
            </p>
          </div>

          <div className="rounded-xl border border-[#FBBF24]/30 bg-[#0D1425]/70 p-3.5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FBBF24]">
              Requested Addition Beyond Confirmed Scope
            </p>
            <p className="text-xs text-[#F4F6FC] leading-relaxed">
              {request.proposedChangeText}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#929DB3]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
          <span>{request.impactSummary}</span>
        </div>

        {request.status === "pending" && (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => onRespond(request.id, "rejected")}
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Reject Scope Change</span>
            </Button>
            <Button
              type="button"
              variant="success"
              size="sm"
              onClick={() => onRespond(request.id, "accepted")}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Accept as Addendum</span>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
