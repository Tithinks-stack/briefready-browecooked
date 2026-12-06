"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { OrbitalTypeGlobe } from "@/components/landing/OrbitalTypeGlobe";

export function FinalCtaSection() {
  return (
    <section
      id="get-started"
      className="relative overflow-hidden bg-[#080D1B] py-24 sm:py-32 px-6 sm:px-10 border-t border-white/[0.06]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[480px] w-[820px] rounded-full opacity-30 blur-[140px]"
        style={{
          background:
            "radial-gradient(circle, rgba(36, 63, 158, 0.75) 0%, rgba(112, 71, 199, 0.65) 55%, transparent 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Side: Vertical Rectangular CTA Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="mx-auto flex min-h-[480px] max-w-md flex-col justify-between rounded-[2rem] border border-white/15 bg-white/[0.03] p-8 sm:p-10 text-left backdrop-blur-xl shadow-[0_30px_100px_rgba(2,6,23,0.75)]">
              <div className="space-y-6">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-1 text-xs font-medium tracking-wide text-white/80">
                  <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>Start With Clarity</span>
                </p>

                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.1] text-white/95 [text-wrap:balance]">
                  Bring clarity to your next project before a single task begins.
                </h2>

                <p className="text-sm sm:text-base leading-relaxed text-white/60">
                  Create your BriefReady account or sign in to access your Client and
                  Specialist workspaces.
                </p>
              </div>

              <div className="mt-8 flex flex-col gap-3">
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#243F9E] via-[#4B4FD1] to-[#7047C7] px-7 py-3.5 text-sm font-medium text-white shadow-[0_0_32px_rgba(112,71,199,0.5)] transition hover:brightness-110"
                >
                  <span>Unlock Your Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-7 py-3.5 text-sm font-medium text-white/90 transition hover:border-white/35 hover:bg-white/10"
                >
                  <span>Create Account</span>
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Right Side: Interactive Orbital Type Turning Globe */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 flex flex-col items-center justify-center"
          >
            <OrbitalTypeGlobe />
            <p className="mt-2 text-center text-[11px] uppercase tracking-[0.2em] text-white/40">
              Drag to spin · Click to twist rings
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
