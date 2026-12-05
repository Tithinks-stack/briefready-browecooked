"use client";

import React, { useState } from "react";
import { FreelancerSidebar } from "@/components/freelancer/FreelancerSidebar";
import { FreelancerTopbar } from "@/components/freelancer/FreelancerTopbar";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { PersistenceStatusBanner } from "@/components/shared/DemoPersonaBar";

export function FreelancerAppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <RoleGuard requiredRole="freelancer">
      <div className="relative flex min-h-screen w-full midnight-ambient text-[var(--br-text)]">
        <FreelancerSidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <FreelancerTopbar
            onOpenMobileMenu={() => setMobileOpen(true)}
            title={title}
            subtitle={subtitle}
          />
          <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
            <div className="mx-auto w-full max-w-[1400px]">
              <PersistenceStatusBanner />
              {children}
            </div>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
