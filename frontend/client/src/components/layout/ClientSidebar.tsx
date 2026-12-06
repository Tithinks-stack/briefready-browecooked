"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  CircleHelp,
  Eye,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { warmRoutes } from "@/lib/routeWarmup";
import { useClientStore } from "@/hooks/useClientStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BriefReadyLogo } from "@/components/shared/BriefReadyLogo";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badgeCount?: number;
  matchPrefix?: string;
}

export function ClientSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { authSession, profile, notifications, conversations, signOutSession } = useClientStore();

  useEffect(() => {
    return warmRoutes(
      router,
      [
        "/client/dashboard",
        "/client/projects",
        "/projects/new",
        "/brief-analysis",
        "/clarifications",
        "/freelancers",
        "/client/milestones",
        "/client/visual-review",
        "/messages",
        "/notifications",
        "/settings",
      ],
      { staggerMs: 60, maxConcurrent: 1 }
    );
  }, [router]);

  const displayName =
    profile.name?.trim() ||
    authSession?.displayName?.trim() ||
    authSession?.email?.split("@")[0] ||
    "User";
  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const unreadMessages = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  const primaryNav: NavItem[] = [
    { label: "Dashboard", href: "/client/dashboard", icon: LayoutDashboard },
    { label: "Projects", href: "/client/projects", icon: FolderKanban, matchPrefix: "/client/projects" },
    { label: "Create Brief", href: "/projects/new", icon: Plus },
  ];

  const workflowNav: NavItem[] = [
    { label: "AI Brief Analysis", href: "/brief-analysis", icon: Sparkles },
    { label: "Clarifications", href: "/clarifications", icon: CircleHelp },
    { label: "Specialist Shortlist", href: "/freelancers", icon: Users },
    { label: "Milestones", href: "/client/milestones", icon: CheckCircle2 },
    { label: "Visual Review", href: "/client/visual-review", icon: Eye },
  ];

  const commsNav: NavItem[] = [
    { label: "Messages", href: "/messages", icon: MessageSquare, badgeCount: unreadMessages },
    { label: "Notifications", href: "/notifications", icon: Bell, badgeCount: unreadNotifications },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  const isRouteActive = (item: NavItem) => {
    if (item.href === "/projects/new") return pathname === "/projects/new";
    if (item.href === "/client/dashboard") {
      return pathname === "/client/dashboard" || pathname === "/dashboard";
    }
    if (item.matchPrefix === "/client/projects") {
      return (
        pathname === "/client/projects" ||
        pathname === "/projects" ||
        ((pathname.startsWith("/client/projects/") || pathname.startsWith("/projects/")) &&
          pathname !== "/projects/new" &&
          !pathname.endsWith("/brief") &&
          !pathname.endsWith("/clarifications") &&
          !pathname.endsWith("/matching") &&
          !pathname.endsWith("/review"))
      );
    }
    if (item.href === "/brief-analysis") return pathname === "/brief-analysis" || pathname.endsWith("/brief");
    if (item.href === "/clarifications") return pathname === "/clarifications" || pathname.endsWith("/clarifications");
    if (item.href === "/freelancers") return pathname === "/freelancers" || pathname.endsWith("/matching");
    if (item.href === "/client/milestones") return pathname === "/client/milestones" || pathname === "/milestones";
    if (item.href === "/client/visual-review") {
      return pathname === "/client/visual-review" || pathname === "/visual-review" || pathname.endsWith("/review");
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderNavSection = (title: string, items: NavItem[]) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--br-muted)] opacity-75">
        {title}
      </p>
      {items.map((item) => {
        const Icon = item.icon;
        const active = isRouteActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onCloseMobile}
            style={
              active
                ? {
                    background: "var(--br-accent-soft)",
                    borderColor: "var(--br-accent)",
                    color: "var(--br-text)",
                  }
                : undefined
            }
            className={cn(
              "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 border",
              active
                ? "shadow-sm"
                : "text-[var(--br-muted)] border-transparent hover:bg-[var(--br-accent-soft)] hover:text-[var(--br-text)]"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon
                className={cn(
                  "h-4 w-4 transition-colors",
                  active ? "text-[var(--br-accent)]" : "text-[var(--br-muted)] group-hover:text-[var(--br-text)]"
                )}
                strokeWidth={1.8}
              />
              <span>{item.label}</span>
            </span>
            {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
              <span
                style={{
                  backgroundColor: "var(--br-accent-soft)",
                  color: "var(--br-accent)",
                  borderColor: "var(--br-border)",
                }}
                className="flex h-5 min-w-5 items-center justify-center rounded-full border px-1.5 text-[11px] font-semibold"
              >
                {item.badgeCount}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  const sidebarBody = (
    <aside
      style={{
        backgroundColor: "var(--br-sidebar)",
        borderColor: "var(--br-border)",
      }}
      className="flex h-full w-[264px] flex-col border-r backdrop-blur-2xl transition-colors duration-300"
    >
      <div
        style={{ borderColor: "var(--br-border)" }}
        className="flex items-center justify-between px-5 pt-5 pb-4 border-b"
      >
        <Link href="/client/dashboard" className="flex flex-col items-start gap-1.5" onClick={onCloseMobile}>
          <BriefReadyLogo className="h-6" />
          <Badge variant="default" className="px-2 py-0 text-[10px] uppercase tracking-wider">
            Client Portal
          </Badge>
        </Link>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[var(--br-muted)] hover:bg-[var(--br-accent-soft)] hover:text-[var(--br-text)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-5" aria-label="Client navigation">
        {renderNavSection("Workspace", primaryNav)}
        {renderNavSection("Brief & Delivery", workflowNav)}
        {renderNavSection("Collaboration", commsNav)}
      </nav>

      <div style={{ borderColor: "var(--br-border)" }} className="border-t p-3.5">
        <div
          style={{
            borderColor: "var(--br-border)",
            backgroundColor: "var(--br-card-bg)",
          }}
          className="flex items-center gap-3 rounded-xl border p-2.5"
        >
          <div
            style={{
              background: "linear-gradient(135deg, var(--br-accent), var(--br-accent-2))",
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-[#080D1A]"
          >
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--br-text)]">{displayName}</p>
            <p className="truncate text-[11px] text-[var(--br-muted)]">
              {profile.company || authSession?.email || "Client Account"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            asChild
            title="Sign out"
            className="h-8 w-8 text-[var(--br-muted)] hover:text-[#FB7185]"
          >
            <Link href="/" onClick={() => void signOutSession()}>
              <LogOut className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{sidebarBody}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
