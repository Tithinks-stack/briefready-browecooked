"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { FreelancerCandidate } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, getInitials } from "@/lib/utils";

export function RecommendedSpecialistsCarousel({
  freelancers,
}: {
  freelancers: FreelancerCandidate[];
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 270, behavior: "smooth" });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--br-muted)]">
          All registered freelancers ({freelancers.length})
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="glass"
            size="icon"
            onClick={() => scrollBy(-1)}
            className="h-7 w-7"
            aria-label="Previous specialists"
            disabled={freelancers.length === 0}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="glass"
            size="icon"
            onClick={() => scrollBy(1)}
            className="h-7 w-7"
            aria-label="Next specialists"
            disabled={freelancers.length === 0}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {freelancers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--br-border)] bg-[var(--br-surface)] px-4 py-8 text-center">
          <p className="text-xs font-medium text-[var(--br-text)]">
            No registered freelancers yet
          </p>
          <p className="mt-1 text-[11px] text-[var(--br-muted)]">
            Registered freelancers will appear here automatically so you can inspect and appoint them.
          </p>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory"
        >
        {freelancers.map((f) => (
          <Link
            key={f.id}
            href="/freelancers"
            style={{
              borderColor: "var(--br-border)",
              backgroundColor: "var(--br-surface)",
            }}
            className="snap-start shrink-0 w-[245px] rounded-2xl border p-3.5 transition-all hover:border-[var(--br-accent)] space-y-2.5"
          >
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
                  f.avatarColor
                )}
              >
                {getInitials(f.name)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--br-text)]">
                  {f.name}
                </p>
                <p className="truncate text-[11px] text-[var(--br-muted)]">
                  {f.skills.length > 0 ? f.skills.slice(0, 2).join(" · ") : f.title}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <Badge variant="violet" className="px-2 py-0 text-[10px]">
                {f.matchScore}% Fit
              </Badge>
              <Badge
                variant={f.profileStatus === "approved" ? "success" : "secondary"}
                className="px-2 py-0 text-[10px]"
              >
                {f.profileStatus === "approved" ? "Verified" : "Registered"}
              </Badge>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--br-muted)] truncate">
                {f.startingRate !== null && f.startingRate !== undefined
                  ? `${f.currency || "USD"} ${f.startingRate}/${f.pricingType === "Fixed Project" ? "proj" : "hr"}`
                  : `${f.yearsOfExperience ?? 0} yrs exp`}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[var(--br-accent)] shrink-0">
                Inspect &amp; Appoint <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>
          </Link>
        ))}
        </div>
      )}
    </div>
  );
}
