import React from "react";
import Link from "next/link";
import { BriefReadyLogo } from "@/components/shared/BriefReadyLogo";

export function LandingFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#080D1B] px-6 sm:px-10 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Link
            href="/"
            aria-label="BriefReady Home"
            className="inline-flex items-center"
          >
            <BriefReadyLogo className="h-7" />
          </Link>
          <p className="text-xs text-white/50">
            From chaos to clarity. From ideas to completed projects.
          </p>
        </div>

        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center gap-6 text-xs text-white/60"
        >
          <a href="#journey" className="transition hover:text-white/95">
            Journey
          </a>
          <a href="#product-intro" className="transition hover:text-white/95">
            Platform
          </a>
          <Link href="/login" className="transition hover:text-white/95">
            Unlock Your Workspace
          </Link>
          <Link href="/register" className="transition hover:text-white/95">
            Get Started
          </Link>
        </nav>

        <p className="text-xs text-white/40">
          © {new Date().getFullYear()} BriefReady. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
