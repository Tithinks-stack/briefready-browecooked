import React from "react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  label?: string;
  rows?: number;
  className?: string;
}

export function LoadingState({
  label = "Loading workspace...",
  rows = 3,
  className,
}: LoadingStateProps) {
  return (
    <div className={cn("space-y-4", className)} role="status" aria-label={label}>
      <div className="flex items-center gap-2.5 text-xs font-medium text-[#929DB3]">
        <span className="h-2 w-2 rounded-full bg-[#8B9CFF] animate-pulse" />
        <span>{label}</span>
      </div>
      <div className="grid gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-white/[0.08] bg-white/[0.04] animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
