"use client";

import React from "react";
import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface DashboardStatCardProps {
  label: string;
  value: number | string;
  helper: string;
  icon: LucideIcon;
  tone?: "primary" | "violet" | "warning" | "success";
}

const TONE_CLASSES: Record<NonNullable<DashboardStatCardProps["tone"]>, string> = {
  primary: "bg-[#8B9CFF]/15 text-[#8B9CFF] border-[#8B9CFF]/25",
  violet: "bg-[#A78BFA]/15 text-[#A78BFA] border-[#A78BFA]/25",
  warning: "bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/25",
  success: "bg-[#34D399]/15 text-[#34D399] border-[#34D399]/25",
};

export function DashboardStatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = "primary",
}: DashboardStatCardProps) {
  return (
    <Card interactive className="overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-[#929DB3]">
              {label}
            </p>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F6FC]">
              {value}
            </p>
          </div>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
              TONE_CLASSES[tone]
            )}
          >
            <Icon className="h-4.5 w-4.5" strokeWidth={1.85} />
          </div>
        </div>
        <p className="mt-3 text-xs text-[#929DB3]">{helper}</p>
      </CardContent>
    </Card>
  );
}
