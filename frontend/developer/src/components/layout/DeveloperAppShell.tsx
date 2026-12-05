"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { DeveloperSidebar } from "@/components/layout/DeveloperSidebar";
import { DeveloperTopbar } from "@/components/layout/DeveloperTopbar";
import { Button } from "@/components/ui/button";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";

export function DeveloperAppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, switchRoleMode } = useDeveloperStore();

  return (
    <div className="relative flex min-h-screen w-full midnight-ambient text-[var(--br-text)]">
      <DeveloperSidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <DeveloperTopbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          title={title}
          subtitle={subtitle}
        />

        {profile.activeRole === "client" && (
          <div className="border-b border-[#FBBF24]/30 bg-[#FBBF24]/10 px-4 py-2.5 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 text-[#FBBF24] font-medium">
              <AlertCircle className="h-4 w-4" />
              Previewing Client Role Mode. Only Freelancer profiles can accept projects.
            </span>
            <Button
              size="sm"
              variant="glass"
              onClick={() => switchRoleMode("freelancer")}
              className="h-7 text-xs"
            >
              Switch Back to Freelancer
            </Button>
          </div>
        )}

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
