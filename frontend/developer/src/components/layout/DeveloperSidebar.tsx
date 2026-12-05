"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Briefcase,
  CheckCircle2,
  Eye,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MailCheck,
  MessageSquare,
  Settings,
  ShieldAlert,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badgeCount?: number;
}

export function DeveloperSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}) {
  const pathname = usePathname();
  const { profile, invitations, notifications, threads, logoutFreelancer } =
    useDeveloperStore();

  const pendingInvites = invitations.filter(
    (i) => i.projectStatus === "Shortlisting" || i.projectStatus === "Awaiting Proposal"
  ).length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadMsgs = threads.reduce((acc, t) => acc + t.unreadCount, 0);

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: "Specialist Home",
      items: [
        { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
        {
          label: "Project Invitations",
          href: "/invitations",
          icon: MailCheck,
          badgeCount: pendingInvites,
        },
        { label: "My Proposals", href: "/proposals", icon: FileText },
      ],
    },
    {
      title: "Delivery & Scope",
      items: [
        { label: "Active Projects", href: "/projects", icon: FolderKanban },
        { label: "Team Workspace", href: "/team", icon: Users },
        { label: "Milestones", href: "/milestones", icon: CheckCircle2 },
        { label: "Reviews and Feedback", href: "/reviews", icon: Eye },
        { label: "Scope Watch", href: "/scope-watch", icon: ShieldAlert },
      ],
    },
    {
      title: "Communication & Account",
      items: [
        {
          label: "Messages",
          href: "/messages",
          icon: MessageSquare,
          badgeCount: unreadMsgs,
        },
        {
          label: "Notifications",
          href: "/notifications",
          icon: Bell,
          badgeCount: unreadNotifs,
        },
        { label: "My Profile", href: "/profile", icon: UserRound },
        { label: "Settings", href: "/settings", icon: Settings },
      ],
    },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const content = (
    <aside
      style={{
        backgroundColor: "var(--br-sidebar)",
        borderColor: "var(--br-border)",
      }}
      className="flex h-full w-[268px] flex-col border-r backdrop-blur-2xl transition-colors duration-300"
    >
      <div
        style={{ borderColor: "var(--br-border)" }}
        className="flex items-center justify-between px-5 pt-5 pb-4 border-b"
      >
        <Link href="/dashboard" className="flex items-center gap-3" onClick={onCloseMobile}>
          <div
            style={{
              background: "linear-gradient(135deg, var(--br-accent), var(--br-accent-2))",
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#080D1A] shadow-md"
          >
            <Briefcase className="h-4.5 w-4.5" strokeWidth={2.2} />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-[var(--br-text)]">
              BriefReady
            </span>
            <div>
              <Badge variant="violet" className="mt-0.5 px-2 py-0 text-[10px] uppercase tracking-wider">
                Developer Portal
              </Badge>
            </div>
          </div>
        </Link>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-[var(--br-muted)] hover:bg-[var(--br-accent-soft)] hover:text-[var(--br-text)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-5" aria-label="Developer navigation">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--br-muted)] opacity-75">
              {group.title}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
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
        ))}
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
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
              profile.avatarColor
            )}
          >
            {getInitials(profile.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--br-text)]">
              {profile.fullName}
            </p>
            <p className="truncate text-[11px] text-[#10B981] flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              <span>{profile.availability}</span>
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            asChild
            title="Sign out"
            className="h-8 w-8 text-[var(--br-muted)] hover:text-[#FB7185]"
          >
            <Link href="/login" onClick={() => logoutFreelancer()}>
              <LogOut className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
