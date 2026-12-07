"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  FileEdit,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FreelancerOnboardingProfile } from "@/types";
import { formatShortDate } from "@/lib/utils";

interface FreelancerStatusBannerProps {
  profile: FreelancerOnboardingProfile;
  onEditResubmit?: () => void;
}

export function FreelancerStatusBanner({
  profile,
  onEditResubmit,
}: FreelancerStatusBannerProps) {
  if (profile.status === "pending_review") {
    return (
      <Card className="border-[#FBBF24]/40 bg-[#FBBF24]/[0.07]">
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#FBBF24]" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--br-text)]">
                  Profile Submitted for Admin Review
                </p>
                <Badge variant="warning">
                  pending_review · {profile.profileCompletion}%
                </Badge>
              </div>
              <p className="text-xs text-[var(--br-muted)] leading-relaxed">
                Your profile ({profile.profileCompletion}% complete) is in review
                {profile.submittedAt
                  ? ` (submitted ${formatShortDate(profile.submittedAt)})`
                  : ""}
                . Complete all 6 sections to 100% to auto-activate immediately, or enter your Freelancer Dashboard now to view client appointments.
              </p>
            </div>
          </div>
          {onEditResubmit && (
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={onEditResubmit}
              className="shrink-0"
            >
              <FileEdit className="h-3.5 w-3.5" />
              <span>Edit Draft</span>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (profile.status === "rejected") {
    return (
      <Card className="border-[#FB7185]/45 bg-[#FB7185]/[0.08]">
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--br-text)]">
                  Profile Requires Updates
                </p>
                <Badge variant="destructive">rejected</Badge>
              </div>
              <p className="text-xs text-[var(--br-text)] leading-relaxed">
                <strong>Admin Feedback:</strong>{" "}
                {profile.rejectionReason ||
                  "Please review your profile details, resume, and project experience before resubmitting."}
              </p>
              <p className="text-xs text-[var(--br-muted)]">
                Update the requested sections below and resubmit your profile for review.
              </p>
            </div>
          </div>
          {onEditResubmit && (
            <Button
              type="button"
              size="sm"
              onClick={onEditResubmit}
              className="shrink-0"
            >
              <span>Edit &amp; Resubmit</span>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (profile.status === "suspended") {
    return (
      <Card className="border-[#FB7185]/50 bg-[#FB7185]/[0.1]">
        <CardContent className="flex items-start gap-3 p-5">
          <Ban className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[var(--br-text)]">
                Freelancer Profile Suspended
              </p>
              <Badge variant="destructive">suspended</Badge>
            </div>
            <p className="text-xs text-[var(--br-text)] leading-relaxed">
              {profile.suspensionReason ||
                "Your freelancer profile has been suspended by an administrator. Workspace and project acceptance access are disabled."}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (profile.status === "approved") {
    return (
      <Card className="border-[#34D399]/40 bg-[#34D399]/[0.07]">
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--br-text)]">
                  Freelancer Profile Approved
                </p>
                <Badge variant="success">approved</Badge>
              </div>
              <p className="text-xs text-[var(--br-muted)]">
                Your profile is verified. You can access your freelancer dashboard and accept projects.
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="shrink-0">
            <Link href="/freelancer/dashboard">
              <span>Enter Freelancer Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-[#8B9CFF]/30 bg-[#8B9CFF]/[0.06]">
      <CardContent className="flex items-start gap-3 p-5">
        <FileEdit className="mt-0.5 h-5 w-5 shrink-0 text-[#8B9CFF]" />
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[var(--br-text)]">
              Draft Profile — Complete Onboarding
            </p>
            <Badge variant="default">draft</Badge>
          </div>
          <p className="text-xs text-[var(--br-muted)]">
            Save your progress anytime as a draft, or submit your completed profile for administrator approval.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
