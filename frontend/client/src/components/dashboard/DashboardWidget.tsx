"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Maximize2,
  MoreHorizontal,
  MoveHorizontal,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface WidgetLayoutConfig {
  id: string;
  title: string;
  subtitle?: string;
  visible: boolean;
  span: 1 | 2;
}

export function DashboardWidget({
  config,
  children,
  onToggleSpan,
  onMove,
  onHide,
  loading,
  canMoveUp,
  canMoveDown,
}: {
  config: WidgetLayoutConfig;
  children: React.ReactNode;
  onToggleSpan: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onHide: (id: string) => void;
  loading?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className={cn(
          config.span === 2 ? "lg:col-span-2" : "lg:col-span-1",
          "min-w-0"
        )}
      >
        <Card className="h-full flex flex-col">
          <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2 space-y-0">
            <div className="min-w-0">
              <CardTitle className="text-sm sm:text-base truncate">
                {config.title}
              </CardTitle>
              {config.subtitle && (
                <p className="text-[11px] text-[var(--br-muted)] truncate mt-0.5">
                  {config.subtitle}
                </p>
              )}
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Widget actions for ${config.title}`}
                  className="h-7 w-7 shrink-0"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => setExpanded(true)}>
                  <Maximize2 className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                  <span>Expand View</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onToggleSpan(config.id)}>
                  <MoveHorizontal className="h-3.5 w-3.5" />
                  <span>{config.span === 2 ? "Compact Width (1×)" : "Wide Width (2×)"}</span>
                </DropdownMenuItem>
                {canMoveUp && (
                  <DropdownMenuItem onClick={() => onMove(config.id, -1)}>
                    <ArrowUp className="h-3.5 w-3.5" />
                    <span>Move Up</span>
                  </DropdownMenuItem>
                )}
                {canMoveDown && (
                  <DropdownMenuItem onClick={() => onMove(config.id, 1)}>
                    <ArrowDown className="h-3.5 w-3.5" />
                    <span>Move Down</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => onHide(config.id)}
                  className="text-[#FB7185] focus:text-[#FB7185]"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide Widget</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardHeader>

          <CardContent className="flex-1 pt-2">
            {loading ? (
              <div className="h-36 rounded-xl bg-white/[0.05] animate-pulse" />
            ) : (
              children
            )}
          </CardContent>
        </Card>
      </motion.div>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{config.title}</DialogTitle>
            {config.subtitle && <DialogDescription>{config.subtitle}</DialogDescription>}
          </DialogHeader>
          <div className="pt-2">{children}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function CustomizeDashboardPanel({
  widgets,
  onToggleVisible,
  onToggleSpan,
  onMove,
  onResetDefault,
}: {
  widgets: WidgetLayoutConfig[];
  onToggleVisible: (id: string) => void;
  onToggleSpan: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onResetDefault: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="glass" size="sm" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--br-accent)]" />
        <span>Customize Dashboard</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Customize Dashboard Layout</DialogTitle>
            <DialogDescription>
              Show, hide, resize, or reorder widgets. Saved independently for your account.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 py-2">
            {widgets.map((w, idx) => (
              <div
                key={w.id}
                style={{
                  borderColor: "var(--br-border)",
                  backgroundColor: "var(--br-card-bg)",
                }}
                className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--br-text)] truncate">
                    {w.title}
                  </p>
                  <p className="text-[11px] text-[var(--br-muted)]">
                    Width: {w.span === 2 ? "Wide (2 cols)" : "Standard (1 col)"}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={idx === 0}
                    onClick={() => onMove(w.id, -1)}
                    className="h-7 w-7"
                    aria-label={`Move ${w.title} up`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={idx === widgets.length - 1}
                    onClick={() => onMove(w.id, 1)}
                    className="h-7 w-7"
                    aria-label={`Move ${w.title} down`}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() => onToggleSpan(w.id)}
                    className="h-7 px-2 text-[11px]"
                  >
                    {w.span === 2 ? "2×" : "1×"}
                  </Button>
                  <Switch
                    checked={w.visible}
                    onCheckedChange={() => onToggleVisible(w.id)}
                    aria-label={`Toggle ${w.title}`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={onResetDefault}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Default</span>
            </Button>
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              <Eye className="h-3.5 w-3.5" />
              <span>Done</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
