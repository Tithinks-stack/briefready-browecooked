"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { BriefReadyLogo } from "@/components/shared/BriefReadyLogo";
import { warmRoutes } from "@/lib/routeWarmup";

export function LandingNavbar() {
  const router = useRouter();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    return warmRoutes(router, ["/login", "/register"], { staggerMs: 60 });
  }, [router]);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const next = latest > 32;
    setScrolled((prev) => (prev !== next ? next : prev));
  });

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/[0.08] bg-[#080D1B]/75 backdrop-blur-xl shadow-[0_8px_32px_rgba(2,6,23,0.45)]"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 sm:px-10 py-4">
        <Link
          href="/"
          aria-label="BriefReady Home"
          className="flex items-center whitespace-nowrap shrink-0"
        >
          <BriefReadyLogo className="h-7 sm:h-8" priority />
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-8 text-sm text-white/65"
        >
          <a
            href="#journey"
            className="transition-colors hover:text-white/95 whitespace-nowrap"
          >
            Journey
          </a>
          <a
            href="#product-intro"
            className="transition-colors hover:text-white/95 whitespace-nowrap"
          >
            Platform
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#243F9E] to-[#7047C7] px-5 py-2 text-xs font-medium text-white shadow-[0_0_24px_rgba(112,71,199,0.38)] transition hover:brightness-110"
          >
            <span>Unlock Your Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#080D1B]/70 text-white/85 backdrop-blur-md md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#080D1B]/95 px-6 py-5 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-3 text-sm text-white/80">
            <a
              href="#journey"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 transition-colors hover:text-white"
            >
              Journey
            </a>
            <a
              href="#product-intro"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 transition-colors hover:text-white"
            >
              Platform
            </a>
            <div className="mt-2 flex flex-col gap-2.5 border-t border-white/10 pt-4">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#243F9E] to-[#7047C7] py-2.5 text-center text-xs font-medium text-white"
              >
                <span>Unlock Your Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
