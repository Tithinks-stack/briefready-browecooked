"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { ClarityAlbumRail } from "@/components/landing/ClarityAlbumRail";

export function ProductIntroSection() {
  return (
    <section
      id="product-intro"
      className="relative overflow-hidden bg-[#080D1B] py-20 sm:py-28 px-4 sm:px-10"
    >
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 h-[420px] w-[780px] rounded-full opacity-25 blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(36, 63, 158, 0.7) 0%, rgba(112, 71, 199, 0.45) 55%, transparent 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center text-center space-y-3"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs font-medium tracking-wide text-white/75">
            <Sparkles className="h-3.5 w-3.5 text-[#7047C7]" />
            <span>Meet BriefReady</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white/95">
            AI Clarity Diagnostic
          </h2>
        </motion.div>

        <ClarityAlbumRail />
      </div>
    </section>
  );
}
