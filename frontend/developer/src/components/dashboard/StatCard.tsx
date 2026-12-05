import React from "react";
import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string | number;
  helper: string;
  icon: LucideIcon;
  tone?: "primary" | "violet" | "warning" | "success";
}) {
  const toneClass =
    tone === "success"
      ? "bg-[#34D399]/15 text-[#34D399] border-[#34D399]/25"
      : tone === "warning"
        ? "bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/25"
        : tone === "violet"
          ? "bg-[#A78BFA]/15 text-[#A78BFA] border-[#A78BFA]/25"
          : "bg-[#8B9CFF]/15 text-[#8B9CFF] border-[#8B9CFF]/25";

  return (
    <Card interactive>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
              {label}
            </p>
            <p className="text-2xl font-bold tracking-tight text-[#F4F6FC]">{value}</p>
          </div>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
              toneClass
            )}
          >
            <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
          </div>
        </div>
        <p className="mt-2.5 text-xs text-[#929DB3]">{helper}</p>
      </CardContent>
    </Card>
  );
}
