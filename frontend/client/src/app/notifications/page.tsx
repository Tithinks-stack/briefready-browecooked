"use client";

import React, { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { NotificationItem } from "@/components/shared/NotificationItem";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClientStore } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";

export default function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    useClientStore();
  const { notify } = useMidnightToast();
  const [tab, setTab] = useState<"all" | "unread">("all");

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    tab === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <ClientAppShell
      title="Notification Centre"
      subtitle="Stay updated on specialist responses, milestone submissions, annotations, and scope alerts"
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
                notify({
                  title: "All notifications marked as read",
                  variant: "success",
                });
              }}
            >
              <CheckCheck className="h-4 w-4 text-[#34D399]" />
              <span>Mark All as Read</span>
            </Button>
          )}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="No unread notifications remain in your Client Portal inbox."
          />
        ) : (
          <div className="space-y-3">
            {visible.map((notif) => (
              <NotificationItem
                key={notif.id}
                notification={notif}
                onMarkRead={markNotificationRead}
              />
            ))}
          </div>
        )}
      </div>
    </ClientAppShell>
  );
}
