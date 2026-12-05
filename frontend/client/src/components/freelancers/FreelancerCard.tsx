"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Scale,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FreelancerCandidate } from "@/types";
import { cn, getInitials } from "@/lib/utils";

interface FreelancerCardProps {
  freelancer: FreelancerCandidate;
  isSelectedForProject?: boolean;
  isCompared: boolean;
  onToggleCompare: (id: string) => void;
  onPreviewProfile: (freelancer: FreelancerCandidate) => void;
  onSelectSpecialist: (freelancer: FreelancerCandidate) => void;
}

export function FreelancerCard({
  freelancer,
  isSelectedForProject,
  isCompared,
  onToggleCompare,
  onPreviewProfile,
  onSelectSpecialist,
}: FreelancerCardProps) {
  return (
    <Card
      interactive
      className={cn(
        "relative overflow-hidden",
        isSelectedForProject && "border-[#34D399]/45 ring-1 ring-[#34D399]/30"
      )}
    >
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-bold text-[#080D1A] shadow-lg",
                freelancer.avatarColor
              )}
            >
              {getInitials(freelancer.name)}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-[#F4F6FC]">
                  {freelancer.name}
                </h3>
                <Badge variant="violet">
                  <Sparkles className="h-3 w-3" />
                  <span>{freelancer.matchScore}% Match</span>
                </Badge>
                {isSelectedForProject && (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Selected for Project</span>
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#929DB3]">{freelancer.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={isCompared ? "default" : "glass"}
              size="sm"
              onClick={() => onToggleCompare(freelancer.id)}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>{isCompared ? "In Compare" : "Compare"}</span>
            </Button>
          </div>
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border border-white/[0.08] bg-[#0D1425]/60 p-3 text-xs">
          <div>
            <p className="text-[#929DB3]">Rating</p>
            <p className="mt-0.5 font-semibold text-[#F4F6FC] flex items-center gap-1">
              <Star className="h-3.5 w-3.5 text-[#FBBF24] fill-[#FBBF24]" />
              {freelancer.rating.toFixed(2)}{" "}
              <span className="text-[#929DB3] font-normal">
                ({freelancer.ratingCount})
              </span>
            </p>
          </div>
          <div>
            <p className="text-[#929DB3]">Completion Ratio</p>
            <p className="mt-0.5 font-semibold text-[#34D399]">
              {freelancer.completionRatio}%
            </p>
          </div>
          <div>
            <p className="text-[#929DB3]">Projects Delivered</p>
            <p className="mt-0.5 font-semibold text-[#F4F6FC]">
              {freelancer.projectsCompleted} projects
            </p>
          </div>
          <div>
            <p className="text-[#929DB3]">Availability</p>
            <p className="mt-0.5 font-semibold text-[#B4C0FF] truncate">
              {freelancer.availability}
            </p>
          </div>
        </div>

        {/* Intro & Match Explanation */}
        <p className="text-xs sm:text-sm text-[#929DB3] leading-relaxed">
          {freelancer.shortIntro}
        </p>

        <div className="rounded-xl border border-[#8B9CFF]/20 bg-[#8B9CFF]/[0.07] p-3.5 text-xs leading-relaxed">
          <span className="font-semibold text-[#B4C0FF]">Why Shortlisted: </span>
          <span className="text-[#F4F6FC]/90">{freelancer.matchExplanation}</span>
        </div>

        {/* Skills */}
        <div className="flex flex-wrap gap-1.5">
          {freelancer.skills.map((skill) => (
            <Badge key={skill} variant="secondary" className="text-[11px]">
              {skill}
            </Badge>
          ))}
        </div>

        {/* Tailored proposal snippet + actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
          <div className="flex items-center gap-2 text-xs text-[#929DB3]">
            <Clock className="h-3.5 w-3.5 text-[#8B9CFF]" />
            <span>
              Est. {freelancer.tailoredProposal.estimatedTimeline} · {freelancer.responseTime}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={() => onPreviewProfile(freelancer)}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Profile &amp; Proposal</span>
            </Button>

            {!isSelectedForProject && (
              <Button
                type="button"
                size="sm"
                onClick={() => onSelectSpecialist(freelancer)}
              >
                <UserRound className="h-3.5 w-3.5" />
                <span>Select Specialist</span>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
