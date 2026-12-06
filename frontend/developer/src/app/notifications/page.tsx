"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, CheckCheck } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { useMidnightToast } from "@/components/ui/toast";
import { formatRelativeDate } from "@/lib/utils";

export default function DeveloperNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    useDeveloperStore();
  const { notify } = useMidnightToast();
  const [tab, setTab] = useState<"all" | "unread">("all");

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    tab === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <DeveloperAppShell
      title="Notifications"
      subtitle="Invitations, proposal updates, annotations, scope alerts, and post-completion ratings (Supabase Realtime ready)"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as "all" | "unread")}>
            <TabsList>
              <TabsTrigger value="all">All ({notifications.length})</TabsTrigger>
              <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
            </TabsList>
          </Tabs>

          {unreadCount > 0 && (
            <Button
              variant="glass"
              size="sm"
              onClick={() => {
                markAllNotificationsRead();
                notify({ title: "All notifications marked read", variant: "success" });
              }}
            >
              <CheckCheck className="h-4 w-4 text-[#34D399]" />
              <span>Mark All Read</span>
            </Button>
          )}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="All caught up"
            description="No unread notifications remain."
          />
        ) : (
          <div className="space-y-3">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 backdrop-blur-xl ${
                  n.read
                    ? "border-white/[0.08] bg-white/[0.03]"
                    : "border-[#8B9CFF]/35 bg-[#8B9CFF]/[0.07]"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#F4F6FC]">{n.title}</h3>
                    {!n.read && (
                      <span className="rounded-full bg-[#8B9CFF] px-2 py-0.5 text-[10px] font-bold text-[#080D1A]">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#929DB3]">{n.description}</p>
                  <p className="text-[11px] text-[#929DB3]/80">
                    {n.projectTitle && `${n.projectTitle} · `}
                    {formatRelativeDate(n.timestamp)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Mark read
                    </Button>
                  )}
                  <Button asChild variant="glass" size="sm">
                    <Link href={n.href} onClick={() => markNotificationRead(n.id)}>
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DeveloperAppShell>
  );
}
