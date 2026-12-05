"use client";

import React, { useRef, useState } from "react";
import { CircleDot, MapPin, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AnnotationPin } from "@/components/annotations/AnnotationPin";
import { AnnotationShape, ReviewScreenshot, VisualAnnotation } from "@/types";
import { cn } from "@/lib/utils";

interface PendingDraft {
  shape: AnnotationShape;
  x: number;
  y: number;
  width?: number;
  height?: number;
}

interface AnnotationCanvasProps {
  screenshot: ReviewScreenshot;
  annotations: VisualAnnotation[];
  selectedAnnotationId: string | null;
  onSelectAnnotation: (id: string) => void;
  onCreateAnnotation: (draft: PendingDraft & { comment: string }) => void;
}

export function AnnotationCanvas({
  screenshot,
  annotations,
  selectedAnnotationId,
  onSelectAnnotation,
  onCreateAnnotation,
}: AnnotationCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<AnnotationShape>("pin");
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingDraft | null>(null);
  const [comment, setComment] = useState("");

  const getRelativePercent = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    const x = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(2, Math.min(98, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, textarea, form")) return;
    const coords = getRelativePercent(e.clientX, e.clientY);

    if (tool === "pin") {
      setPendingDraft({ shape: "pin", x: coords.x, y: coords.y });
      setComment("");
      return;
    }

    setDragStart(coords);
    setDragCurrent(coords);
    setPendingDraft(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tool !== "region" || !dragStart) return;
    setDragCurrent(getRelativePercent(e.clientX, e.clientY));
  };

  const handlePointerUp = () => {
    if (tool !== "region" || !dragStart || !dragCurrent) return;
    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const width = Math.max(6, Math.abs(dragCurrent.x - dragStart.x));
    const height = Math.max(6, Math.abs(dragCurrent.y - dragStart.y));

    setPendingDraft({ shape: "region", x, y, width, height });
    setDragStart(null);
    setDragCurrent(null);
    setComment("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingDraft || !comment.trim()) return;
    onCreateAnnotation({ ...pendingDraft, comment: comment.trim() });
    setPendingDraft(null);
    setComment("");
  };

  const activeRect =
    dragStart && dragCurrent
      ? {
          x: Math.min(dragStart.x, dragCurrent.x),
          y: Math.min(dragStart.y, dragCurrent.y),
          width: Math.abs(dragCurrent.x - dragStart.x),
          height: Math.abs(dragCurrent.y - dragStart.y),
        }
      : null;

  return (
    <div className="space-y-3">
      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.10] bg-[#0D1425]/85 px-4 py-2.5 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={tool === "pin" ? "default" : "glass"}
            onClick={() => {
              setTool("pin");
              setPendingDraft(null);
            }}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Pin Point</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tool === "region" ? "default" : "glass"}
            onClick={() => {
              setTool("region");
              setPendingDraft(null);
            }}
          >
            <CircleDot className="h-3.5 w-3.5" />
            <span>Draw Circle / Region</span>
          </Button>
        </div>

        <p className="text-xs text-[#929DB3]">
          {tool === "pin"
            ? "Click anywhere on the deliverable preview to drop a feedback pin."
            : "Click and drag across the preview to highlight a region or circle."}
        </p>
      </div>

      {/* Interactive Image Canvas */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border border-white/[0.12] bg-[#060A14] select-none shadow-glass-lg",
          tool === "pin" ? "cursor-crosshair" : "cursor-cell"
        )}
      >
        <img
          src={screenshot.imageUrl}
          alt={screenshot.title}
          draggable={false}
          className="block w-full h-auto"
        />

        {/* Existing Annotations */}
        {annotations.map((ann) => (
          <AnnotationPin
            key={ann.id}
            annotation={ann}
            selected={selectedAnnotationId === ann.id}
            onSelect={onSelectAnnotation}
          />
        ))}

        {/* Live Region Drag Preview */}
        {activeRect && (
          <div
            style={{
              left: `${activeRect.x}%`,
              top: `${activeRect.y}%`,
              width: `${activeRect.width}%`,
              height: `${activeRect.height}%`,
            }}
            className="pointer-events-none absolute rounded-full border-2 border-dashed border-[#8B9CFF] bg-[#8B9CFF]/15"
          />
        )}

        {/* Pending Draft Indicator */}
        {pendingDraft && (
          <div
            style={
              pendingDraft.shape === "pin"
                ? {
                    left: `${pendingDraft.x}%`,
                    top: `${pendingDraft.y}%`,
                  }
                : {
                    left: `${pendingDraft.x}%`,
                    top: `${pendingDraft.y}%`,
                    width: `${pendingDraft.width}%`,
                    height: `${pendingDraft.height}%`,
                  }
            }
            className={cn(
              "pointer-events-none absolute border-2 border-[#34D399] bg-[#34D399]/20",
              pendingDraft.shape === "pin"
                ? "-translate-x-1/2 -translate-y-1/2 h-7 w-7 rounded-full"
                : "rounded-full"
            )}
          />
        )}
      </div>

      {/* Inline Comment Composer when Pin/Region placed */}
      {pendingDraft && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#8B9CFF]/40 bg-[#0D1425]/95 p-4 space-y-3 backdrop-blur-xl shadow-glass"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#B4C0FF]">
              New {pendingDraft.shape === "pin" ? "Point Pin" : "Circle Region"} Annotation at (
              {pendingDraft.x.toFixed(0)}%, {pendingDraft.y.toFixed(0)}%)
            </p>
            <button
              type="button"
              onClick={() => setPendingDraft(null)}
              className="rounded-md p-1 text-[#929DB3] hover:bg-white/10 hover:text-[#F4F6FC]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Explain the requested change clearly (AI will draft an interpretation suggestion for specialist review)..."
            rows={3}
            autoFocus
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPendingDraft(null)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!comment.trim()}>
              <Send className="h-3.5 w-3.5" />
              <span>Post Annotation</span>
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
