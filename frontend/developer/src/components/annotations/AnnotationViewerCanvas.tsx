"use client";

import React, { useState } from "react";
import { AlertTriangle, ExternalLink, Globe, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClientAnnotation, ReviewPreviewAsset } from "@/types";
import { cn, validateLivePreviewUrl } from "@/lib/utils";

export function AnnotationViewerCanvas({
  preview,
  annotations,
  selectedId,
  onSelectAnnotation,
}: {
  preview: ReviewPreviewAsset;
  annotations: ClientAnnotation[];
  selectedId: string | null;
  onSelectAnnotation: (id: string) => void;
}) {
  const [viewMode, setViewMode] = useState<"screenshot" | "live">("screenshot");
  const [iframeFailed, setIframeFailed] = useState(false);

  const liveUrlCheck = preview.livePreviewUrl
    ? validateLivePreviewUrl(preview.livePreviewUrl)
    : { valid: false };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.10] bg-[#0D1425]/85 px-4 py-2.5 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={viewMode === "screenshot" ? "default" : "glass"}
            onClick={() => setViewMode("screenshot")}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Screenshot &amp; Pins (Primary)</span>
          </Button>
          {preview.livePreviewUrl && (
            <Button
              type="button"
              size="sm"
              variant={viewMode === "live" ? "default" : "glass"}
              onClick={() => {
                setIframeFailed(false);
                setViewMode("live");
              }}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Live Preview URL (P1)</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#929DB3]">
          <Badge variant="secondary">{preview.version}</Badge>
          <span>{annotations.length} client annotation(s)</span>
        </div>
      </div>

      {viewMode === "screenshot" ? (
        <div className="relative w-full overflow-hidden rounded-2xl border border-white/[0.12] bg-[#060A14] shadow-glass-lg">
          <img
            src={preview.imageUrl}
            alt={preview.title}
            className="block w-full h-auto"
          />
          {annotations.map((ann) => {
            const isSelected = selectedId === ann.id;
            const ringStyle =
              ann.status === "Resolved"
                ? "border-[#34D399] bg-[#34D399]/20 text-[#34D399]"
                : ann.status === "Accepted"
                  ? "border-[#8B9CFF] bg-[#8B9CFF]/25 text-[#F4F6FC]"
                  : ann.status === "Interpreted"
                    ? "border-[#A78BFA] bg-[#A78BFA]/25 text-[#F4F6FC]"
                    : "border-[#FBBF24] bg-[#FBBF24]/25 text-[#FBBF24]";

            if (ann.shape === "region") {
              return (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => onSelectAnnotation(ann.id)}
                  style={{
                    left: `${ann.x}%`,
                    top: `${ann.y}%`,
                    width: `${ann.width || 16}%`,
                    height: `${ann.height || 14}%`,
                  }}
                  className={cn(
                    "absolute rounded-full border-2 transition-all focus:outline-none",
                    ringStyle,
                    isSelected ? "ring-4 ring-[#8B9CFF]/45 z-20" : "z-10 hover:ring-2 hover:ring-white/40"
                  )}
                >
                  <span className="absolute -left-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#080D1A] border border-current text-[11px] font-bold">
                    {ann.indexNumber}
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
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold shadow-lg backdrop-blur-md transition-transform focus:outline-none",
                  ringStyle,
                  isSelected ? "scale-125 ring-4 ring-[#8B9CFF]/45 z-20" : "z-10 hover:scale-110"
                )}
              >
                {ann.indexNumber}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.12] bg-[#0D1425] overflow-hidden">
          {!liveUrlCheck.valid || iframeFailed ? (
            <div className="p-8 text-center space-y-3">
              <AlertTriangle className="mx-auto h-8 w-8 text-[#FBBF24]" />
              <h4 className="text-sm font-semibold text-[#F4F6FC]">
                Live Tunnelled Preview Unavailable or Blocked by Frame Policy
              </h4>
              <p className="mx-auto max-w-md text-xs text-[#929DB3] leading-relaxed">
                {liveUrlCheck.reason ||
                  "The external preview tunnel is offline or disallows iframe embedding. Switch back to the Screenshot & Pins tab—uploaded image review is the primary Round 2 workflow."}
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <Button size="sm" variant="glass" onClick={() => setViewMode("screenshot")}>
                  Switch to Screenshot Viewer
                </Button>
                {liveUrlCheck.valid && preview.livePreviewUrl && (
                  <Button asChild size="sm" variant="secondary">
                    <a href={preview.livePreviewUrl} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open URL Externally</span>
                    </a>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2 p-3">
              <div className="flex items-center justify-between text-xs text-[#929DB3] px-1">
                <span className="truncate">Sandboxed Frame: {preview.livePreviewUrl}</span>
                <button
                  type="button"
                  onClick={() => setIframeFailed(true)}
                  className="text-[#FBBF24] hover:underline"
                >
                  Tunnel offline? Show fallback
                </button>
              </div>
              <iframe
                src={preview.livePreviewUrl}
                title={preview.title}
                sandbox="allow-scripts allow-same-origin"
                onError={() => setIframeFailed(true)}
                className="h-[480px] w-full rounded-xl border border-white/[0.08] bg-[#080D1A]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
