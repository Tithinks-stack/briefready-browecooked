"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Menu, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { DemoPersonaSwitcher } from "@/components/shared/DemoPersonaBar";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { getInitials } from "@/lib/utils";

export function FreelancerTopbar({
  onOpenMobileMenu,
  title,
  subtitle,
}: {
  onOpenMobileMenu: () => void;
  title?: string;
  subtitle?: string;
}) {
  const router = useRouter();
  const { authSession, freelancerProfile, signOutSession } = useUnifiedWorkspace();

  const displayName =
    freelancerProfile.fullName?.trim() ||
    authSession?.displayName?.trim() ||
    authSession?.email?.split("@")[0] ||
    "Freelancer";
  const displayEmail = freelancerProfile.contactEmail?.trim() || authSession?.email || "";

  return (
    <header
      style={{
        borderColor: "var(--br-border)",
        backgroundColor: "var(--br-bg)",
      }}
      className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6 lg:px-8 backdrop-blur-xl bg-opacity-80 transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="glass"
          size="icon"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden shrink-0"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="min-w-0">
          <h1 className="truncate text-sm sm:text-base font-semibold text-[var(--br-text)]">
            {title || "Freelancer Studio"}
          </h1>
          {subtitle && (
            <p className="hidden sm:block truncate text-xs text-[var(--br-muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <DemoPersonaSwitcher />
        <ThemeSelector />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="glass" size="sm" className="gap-2 pl-2 pr-2.5">
              <span
                style={{
                  background: "linear-gradient(135deg, var(--br-accent-2), var(--br-accent))",
                }}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold text-[#080D1A]"
              >
                {getInitials(displayName)}
              </span>
              <span className="hidden md:inline max-w-[140px] truncate text-xs font-medium">
                {displayName}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="text-xs font-semibold text-[var(--br-text)]">{displayName}</p>
              <p className="text-[11px] font-normal text-[var(--br-muted)]">{displayEmail}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/freelancer/milestones")}>
              <UploadCloud className="h-4 w-4 text-[var(--br-accent)]" />
              <span>Milestones &amp; Previews</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/freelancer/reviews")}>
              <Eye className="h-4 w-4 text-[var(--br-accent-2)]" />
              <span>Visual Feedback Queue</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={async () => {
                await signOutSession();
                router.push("/");
              }}
              className="text-[#FB7185] focus:text-[#FB7185]"
            >
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button asChild size="sm" className="h-9">
          <Link href="/freelancer/milestones">
            <UploadCloud className="h-4 w-4" />
            <span className="hidden sm:inline">Submit Preview</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}
