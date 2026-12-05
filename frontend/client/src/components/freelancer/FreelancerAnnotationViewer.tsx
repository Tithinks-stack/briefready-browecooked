"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReviewScreenshot, VisualAnnotation } from "@/types";
import { cn, validateLivePreviewUrl } from "@/lib/utils";

interface FreelancerAnnotationViewerProps {
  preview: ReviewScreenshot;
  annotations: VisualAnnotation[];
  selectedAnnotationId: string | null;
  onSelectAnnotation: (id: string) => void;
}

export function FreelancerAnnotationViewer({
  preview,
  annotations,
  selectedAnnotationId,
  onSelectAnnotation,
}: FreelancerAnnotationViewerProps) {
  const [viewMode, setViewMode] = useState<"screenshot" | "live">("screenshot");

  const urlCheck = preview.livePreviewUrl
    ? validateLivePreviewUrl(preview.livePreviewUrl)
    : { valid: false, reason: "No live preview URL attached." };

  const hasValidLiveUrl = Boolean(preview.livePreviewUrl && urlCheck.valid);

  return (
    <div className="space-y-3">
      {/* Preview Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.10] bg-[#0D1425]/85 px-4 py-2.5 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={viewMode === "screenshot" ? "default" : "glass"}
            onClick={() => setViewMode("screenshot")}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Annotated Screenshot ({preview.version})</span>
          </Button>
          {preview.livePreviewUrl && (
            <Button
              type="button"
              size="sm"
              variant={viewMode === "live" ? "default" : "glass"}
              onClick={() => setViewMode("live")}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Live Preview URL</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#929DB3]">
          <Badge variant="secondary">{preview.viewport}</Badge>
          <span>Click any numbered pin to inspect client feedback</span>
        </div>
      </div>

      {/* Viewer Surface */}
      {viewMode === "live" && preview.livePreviewUrl ? (
        <div className="rounded-2xl border border-white/[0.12] bg-[#060A14] p-5 space-y-4 shadow-glass-lg">
          {hasValidLiveUrl ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F6FC]">
                    Validated External Staging Preview
                  </p>
                  <p className="truncate text-xs text-[#929DB3]">{preview.livePreviewUrl}</p>
                </div>
                <Button asChild size="sm" variant="glass">
                  <a
                    href={preview.livePreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Staging Tab</span>
                  </a>
                </Button>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1221] p-4 text-xs text-[#929DB3] leading-relaxed">
                External staging URLs are opened in a separate tab to respect frame security policies
                (CSP / X-Frame-Options). Switch back to{" "}
                <button
                  type="button"
                  onClick={() => setViewMode("screenshot")}
                  className="font-semibold text-[#8B9CFF] hover:underline"
                >
                  Annotated Screenshot
                </button>{" "}
                to inspect pinned client feedback directly on the visual deliverable.
              </div>
            </>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/10 p-4 text-xs text-[#F4F6FC]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" />
              <div>
                <p className="font-semibold text-[#FB7185]">Preview URL Blocked by Safety Check</p>
                <p className="mt-0.5 text-[#929DB3]">{urlCheck.reason}</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="relative w-full overflow-hidden rounded-2xl border border-white/[0.12] bg-[#060A14] select-none shadow-glass-lg">
          <img
            src={preview.imageUrl}
            alt={preview.title}
            draggable={false}
            className="block w-full h-auto"
          />

          {/* Numbered Client Pins & Regions */}
          {annotations.map((ann) => {
            const isSelected = selectedAnnotationId === ann.id;
            const isResolved = ann.status === "Resolved";

            if (ann.shape === "region" && ann.width && ann.height) {
              return (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => onSelectAnnotation(ann.id)}
                  style={{
                    left: `${ann.x}%`,
                    top: `${ann.y}%`,
                    width: `${ann.width}%`,
                    height: `${ann.height}%`,
                  }}
                  aria-label={`Inspect client annotation #${ann.indexNumber}`}
                  className={cn(
                    "absolute rounded-full border-2 transition-all cursor-pointer",
                    isResolved
                      ? "border-[#34D399] bg-[#34D399]/15"
                      : isSelected
                        ? "border-[#A78BFA] bg-[#A78BFA]/20 ring-4 ring-[#A78BFA]/30"
                        : "border-[#8B9CFF] bg-[#8B9CFF]/15 hover:bg-[#8B9CFF]/25"
                  )}
                >
                  <span
                    className={cn(
                      "absolute -top-3 -left-3 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold shadow-md",
                      isResolved
                        ? "bg-[#34D399] text-[#080D1A]"
                        : isSelected
                          ? "bg-[#A78BFA] text-[#080D1A]"
                          : "bg-[#8B9CFF] text-[#080D1A]"
                    )}
                  >
                    {isResolved ? <CheckCircle2 className="h-3.5 w-3.5" /> : ann.indexNumber}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={ann.id}
                type="button"
                onClick={() => onSelectAnnotation(ann.id)}
                style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
                aria-label={`Inspect client annotation #${ann.indexNumber}`}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shadow-lg transition-transform cursor-pointer",
                  isResolved
                    ? "bg-[#34D399] text-[#080D1A] ring-2 ring-[#34D399]/40"
                    : isSelected
                      ? "scale-115 bg-[#A78BFA] text-[#080D1A] ring-4 ring-[#A78BFA]/35"
                      : "bg-[#8B9CFF] text-[#080D1A] ring-2 ring-[#8B9CFF]/40 hover:scale-110"
                )}
              >
                {isResolved ? <CheckCircle2 className="h-3.5 w-3.5" /> : ann.indexNumber}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
