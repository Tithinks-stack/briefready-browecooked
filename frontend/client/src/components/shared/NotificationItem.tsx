"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  CheckCircle2,
  CircleHelp,
  Eye,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { AppNotification, NotificationType } from "@/types";
import { cn, formatRelativeDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const ICON_MAP: Record<NotificationType, React.ElementType> = {
  freelancer_shortlisted: Users,
  proposal_received: Sparkles,
  freelancer_response: Users,
  clarification_answered: CircleHelp,
  milestone_ready: Eye,
  annotation_interpreted: Sparkles,
  change_requested: MessageSquare,
  milestone_approved: CheckCircle2,
  scope_change_requested: ShieldAlert,
  project_appointed: UserCheck,
  appointment_approved: CheckCircle2,
  appointment_declined: XCircle,
  progress_logged: TrendingUp,
};

interface NotificationItemProps {
  notification: AppNotification;
  onMarkRead: (id: string) => void;
}

export function NotificationItem({
  notification,
  onMarkRead,
}: NotificationItemProps) {
  const Icon = ICON_MAP[notification.type] || Bell;

  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 transition-colors backdrop-blur-xl",
        notification.read
          ? "border-white/[0.08] bg-white/[0.03]"
          : "border-[#8B9CFF]/35 bg-[#8B9CFF]/[0.07]"
      )}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
            notification.type === "scope_change_requested"
              ? "border-[#FBBF24]/35 bg-[#FBBF24]/15 text-[#FBBF24]"
              : notification.type === "milestone_approved"
                ? "border-[#34D399]/35 bg-[#34D399]/15 text-[#34D399]"
                : "border-[#8B9CFF]/30 bg-[#8B9CFF]/15 text-[#8B9CFF]"
          )}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-semibold text-[#F4F6FC]">
              {notification.title}
            </h4>
            {!notification.read && (
              <span className="rounded-full bg-[#8B9CFF] px-2 py-0.5 text-[10px] font-bold text-[#080D1A]">
                NEW
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#929DB3] leading-relaxed">
            {notification.description}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#929DB3]/80">
            {notification.projectTitle && <span>{notification.projectTitle}</span>}
            {notification.projectTitle && <span>·</span>}
            <span>{formatRelativeDate(notification.timestamp)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        {!notification.read && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onMarkRead(notification.id)}
          >
            Mark read
          </Button>
        )}
        <Button asChild variant="glass" size="sm">
          <Link
            href={notification.actionHref}
            onClick={() => onMarkRead(notification.id)}
          >
            <span>Open</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
