"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, Database, Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import { UserRole } from "@/types";

function mapCrossPersonaRoute(pathname: string, targetRole: UserRole): string {
  const projectMatch = pathname.match(/\/projects\/([^/]+)/);
  const projectId = projectMatch?.[1];

  if (targetRole === "freelancer") {
    if (pathname.includes("/review") || pathname.includes("/visual-review")) {
      return "/freelancer/reviews";
    }
    if (pathname.includes("/milestones")) {
      return "/freelancer/milestones";
    }
    if (projectId && projectId !== "new") {
      return `/freelancer/projects/${projectId}`;
    }
    if (pathname.includes("/projects")) {
      return "/freelancer/projects";
    }
    return "/freelancer/dashboard";
  }

  // Switching to Client
  if (pathname.includes("/reviews")) {
    return "/client/visual-review";
  }
  if (pathname.includes("/milestones")) {
    return "/client/milestones";
  }
  if (projectId) {
    return `/client/projects/${projectId}`;
  }
  if (pathname.includes("/projects")) {
    return "/client/projects";
  }
  return "/client/dashboard";
}

/**
 * Persistent topbar persona switcher restricted strictly to active Judging Demo sessions.
 * Allows judges to move seamlessly between Client and Freelancer views on the same live project.
 */
export function DemoPersonaSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const { authSession, switchDemoPersona } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  if (!authSession?.isDemo) return null;

  const currentRole = authSession.role;
  const targetRole: UserRole = currentRole === "client" ? "freelancer" : "client";

  const handleSwitch = () => {
    const next = switchDemoPersona(targetRole);
    if (!next) return;
    const destination = mapCrossPersonaRoute(pathname, targetRole);
    notify({
      title: `Switched to Demo ${targetRole === "client" ? "Client" : "Freelancer"}`,
      description:
        targetRole === "client"
          ? "Viewing shared Northstar project as Elena Vance (Client)."
          : "Viewing shared Northstar project as Marcus Lindqvist (Lead Specialist).",
      variant: "success",
    });
    router.push(destination);
  };

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[var(--br-muted)] whitespace-nowrap">
        <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
        <span>Judging Demo</span>
        <span aria-hidden="true">·</span>
      </span>
      <Button
        type="button"
        variant="glass"
        size="sm"
        onClick={handleSwitch}
        className="h-9 gap-1.5 border-[var(--br-accent)]/40 bg-[var(--br-accent-soft)] text-[var(--br-text)] hover:opacity-90 whitespace-nowrap shrink-0"
      >
        <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--br-accent)]" />
        <span>
          Switch to {targetRole === "client" ? "Demo Client" : "Demo Freelancer"}
        </span>
      </Button>
    </div>
  );
}

/**
 * Transparent persistence and session banner inside Client & Freelancer workspaces.
 * Clearly discloses Demo-Only Local Fallback limitations when Supabase env vars are unset.
 */
export function PersistenceStatusBanner() {
  const { authSession, persistenceBackend } = useUnifiedWorkspace();

  if (!authSession?.isDemo && persistenceBackend === "supabase") {
    return null;
  }

  if (persistenceBackend === "supabase") {
    return (
      <div
        style={{
          borderColor: "rgba(52, 211, 153, 0.3)",
          backgroundColor: "rgba(52, 211, 153, 0.07)",
        }}
        className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs text-[var(--br-text)]"
      >
        <div className="flex items-center gap-2">
          <Database className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
          <span>
            <strong>Judging Demo · Supabase Live Sync Active:</strong>{" "}
            <span className="text-[var(--br-muted)]">
              Restricted non-privileged demo session ({authSession?.displayName}) sharing persistent Supabase project data across sessions and incognito windows.
            </span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        borderColor: "rgba(251, 191, 36, 0.32)",
        backgroundColor: "rgba(251, 191, 36, 0.07)",
      }}
      className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs text-[var(--br-text)]"
    >
      <div className="flex items-start sm:items-center gap-2">
        <Info className="mt-0.5 sm:mt-0 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
        <span>
          <strong>Development / Local Demo Fallback:</strong>{" "}
          <span className="text-[var(--br-muted)]">
            Supabase environment variables are not configured yet. Demo Client and Demo Freelancer share live changes within this browser (and across tabs); cross-device or incognito persistence requires configuring Supabase.
          </span>
        </span>
      </div>
    </div>
  );
}
