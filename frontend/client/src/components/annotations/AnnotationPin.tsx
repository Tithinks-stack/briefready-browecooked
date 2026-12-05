"use client";

import React from "react";
import { VisualAnnotation } from "@/types";
import { cn } from "@/lib/utils";

interface AnnotationPinProps {
  annotation: VisualAnnotation;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function AnnotationPin({
  annotation,
  selected,
  onSelect,
}: AnnotationPinProps) {
  const colorRing =
    annotation.status === "Resolved"
      ? "border-[#34D399] bg-[#34D399]/20 text-[#34D399]"
      : annotation.status === "Accepted"
        ? "border-[#8B9CFF] bg-[#8B9CFF]/25 text-[#F4F6FC]"
        : annotation.status === "Interpreted"
          ? "border-[#A78BFA] bg-[#A78BFA]/25 text-[#F4F6FC]"
          : "border-[#FBBF24] bg-[#FBBF24]/25 text-[#FBBF24]";

  if (annotation.shape === "region") {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(annotation.id);
        }}
        aria-label={`Select region annotation #${annotation.indexNumber}`}
        style={{
          left: `${annotation.x}%`,
          top: `${annotation.y}%`,
          width: `${annotation.width || 16}%`,
          height: `${annotation.height || 14}%`,
        }}
        className={cn(
          "absolute rounded-full border-2 transition-all focus:outline-none",
          colorRing,
          selected
            ? "ring-4 ring-[#8B9CFF]/45 scale-[1.01] z-20"
            : "hover:ring-2 hover:ring-white/40 z-10"
        )}
      >
        <span className="absolute -left-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#080D1A] border border-current text-[11px] font-bold shadow-lg">
          {annotation.indexNumber}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(annotation.id);
      }}
      aria-label={`Select pin annotation #${annotation.indexNumber}`}
      style={{
        left: `${annotation.x}%`,
        top: `${annotation.y}%`,
      }}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold shadow-[0_6px_18px_rgba(2,6,23,0.7)] backdrop-blur-md transition-transform focus:outline-none",
        colorRing,
        selected ? "scale-125 ring-4 ring-[#8B9CFF]/45 z-20" : "hover:scale-110 z-10"
      )}
    >
      {annotation.indexNumber}
    </button>
  );
}
