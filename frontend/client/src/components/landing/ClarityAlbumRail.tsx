"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  HelpCircle,
  Layers,
} from "lucide-react";

interface ClaritySleeve {
  id: string;
  index: string;
  eyebrow: string;
  headline: string;
  highlightMetric?: string;
  status: string;
  detail: string;
  badgeClass: string;
  glowGradient: string;
  discAccent: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}

const CLARITY_SLEEVES: readonly ClaritySleeve[] = [
  {
    id: "diagnostic-score",
    index: "01",
    eyebrow: "AI Clarity Diagnostic",
    headline: "Structured brief readiness analysis",
    highlightMetric: "88/100",
    status: "Clarity Score",
    detail: "Real-time readiness scoring before kickoff.",
    badgeClass: "border-[#8B9CFF]/40 bg-[#243F9E]/30 text-[#C7D2FE]",
    glowGradient: "from-[#243F9E]/45 via-[#7047C7]/30 to-[#0B1224]",
    discAccent: "rgba(139, 156, 255, 0.55)",
    icon: FileSearch,
    iconColor: "text-[#8B9CFF]",
  },
  {
    id: "confirmed",
    index: "02",
    eyebrow: "Confirmed Requirement",
    headline: "Multi-currency treasury reporting module",
    status: "Confirmed",
    detail: "Scope, API endpoints, and Phase 1 deliverables locked with client sign-off.",
    badgeClass: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
    glowGradient: "from-emerald-500/25 via-[#243F9E]/30 to-[#0B1224]",
    discAccent: "rgba(52, 211, 153, 0.5)",
    icon: CheckCircle2,
    iconColor: "text-emerald-400",
  },
  {
    id: "unclear",
    index: "03",
    eyebrow: "Needs Alignment",
    headline: "Role-based audit export retention window",
    status: "Unclear",
    detail: "Prompted for clarification before sprint allocation to avoid mid-build rework.",
    badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-300",
    glowGradient: "from-amber-500/25 via-[#7047C7]/30 to-[#0B1224]",
    discAccent: "rgba(251, 191, 36, 0.5)",
    icon: HelpCircle,
    iconColor: "text-amber-400",
  },
  {
    id: "missing",
    index: "04",
    eyebrow: "Launch Dependency",
    headline: "SSO identity provider & staging sandbox credentials",
    status: "Missing",
    detail: "Flagged as a launch dependency and assigned to Milestone 2 readiness.",
    badgeClass: "border-rose-400/40 bg-rose-500/15 text-rose-300",
    glowGradient: "from-rose-500/25 via-[#7047C7]/30 to-[#0B1224]",
    discAccent: "rgba(251, 113, 133, 0.5)",
    icon: AlertCircle,
    iconColor: "text-rose-400",
  },
  {
    id: "execution",
    index: "05",
    eyebrow: "Execution Sync",
    headline: "Gated milestones & visual review pins synced automatically",
    status: "Ready for execution",
    detail: "Structured brief, specialist alignment, and milestone sign-offs in one hub.",
    badgeClass: "border-[#A78BFA]/45 bg-[#7047C7]/25 text-[#DDD6FE]",
    glowGradient: "from-[#7047C7]/45 via-[#243F9E]/35 to-[#0B1224]",
    discAccent: "rgba(167, 139, 250, 0.6)",
    icon: Layers,
    iconColor: "text-[#A78BFA]",
  },
] as const;

export function ClarityAlbumRail() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const dragStartXRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);

  const total = CLARITY_SLEEVES.length;

  const goTo = useCallback(
    (nextIndex: number) => {
      const wrapped = ((nextIndex % total) + total) % total;
      setActiveIndex(wrapped);
    },
    [total]
  );

  // Automatically cycle through sleeves unless reduced motion is enabled or user hovers
  useEffect(() => {
    if (shouldReduceMotion || isHovered) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isHovered, shouldReduceMotion, total]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(delta) > 42) {
      if (delta < 0) {
        goTo(activeIndex + 1);
      } else {
        goTo(activeIndex - 1);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) {
      return;
    }
    const now = Date.now();
    if (now - wheelLockRef.current < 320) return;
    wheelLockRef.current = now;
    if (e.deltaX > 0) {
      goTo(activeIndex + 1);
    } else {
      goTo(activeIndex - 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(activeIndex - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(activeIndex + 1);
    }
  };

  return (
    <div
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="BriefReady AI Clarity Diagnostic sleeves"
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="w-full select-none outline-none"
    >
      {/* Fanned Album Sleeves Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className="relative mx-auto flex h-[370px] sm:h-[400px] w-full max-w-5xl items-center justify-center overflow-visible cursor-grab active:cursor-grabbing"
        style={{ perspective: "1400px" }}
      >
        {CLARITY_SLEEVES.map((sleeve, idx) => {
          let offset = idx - activeIndex;
          if (offset > total / 2) offset -= total;
          if (offset < -total / 2) offset += total;

          const absOffset = Math.abs(offset);
          const isFocused = offset === 0;
          const Icon = sleeve.icon;

          const translateX = offset * 175;
          const translateZ = -absOffset * 90;
          const rotateY = shouldReduceMotion ? 0 : offset * -18;
          const rotateZ = shouldReduceMotion ? 0 : offset * 3.5;
          const scale = isFocused ? 1 : Math.max(0.74, 0.88 - absOffset * 0.08);
          const opacity =
            absOffset > 2 ? 0 : isFocused ? 1 : Math.max(0.35, 0.72 - absOffset * 0.16);
          const zIndex = 30 - absOffset * 10;

          return (
            <motion.div
              key={sleeve.id}
              initial={false}
              animate={{
                x: translateX,
                z: translateZ,
                rotateY,
                rotateZ,
                scale,
                opacity,
              }}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 26,
                mass: 0.9,
              }}
              style={{
                zIndex,
                transformStyle: "preserve-3d",
              }}
              onClick={() => {
                if (!isFocused) {
                  goTo(idx);
                }
              }}
              className={`absolute flex items-center justify-center ${
                isFocused ? "cursor-default" : "cursor-pointer"
              }`}
            >
              <div className="relative h-[295px] w-[285px] sm:h-[320px] sm:w-[320px]">
                {/* Record / Clarity Disc Tucked Inside Sleeve */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{
                    x: isFocused ? 58 : 14,
                    rotate: isFocused && !shouldReduceMotion ? 360 : 0,
                    opacity: isFocused ? 1 : 0.45,
                  }}
                  transition={
                    isFocused && !shouldReduceMotion
                      ? {
                          x: { type: "spring", stiffness: 220, damping: 24 },
                          rotate: { repeat: Infinity, duration: 9, ease: "linear" },
                        }
                      : { type: "spring", stiffness: 220, damping: 24 }
                  }
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-[240px] w-[240px] sm:h-[264px] sm:w-[264px] rounded-full border border-white/15 bg-[#050812] shadow-[0_14px_40px_rgba(0,0,0,0.85)]"
                  style={{
                    backgroundImage: `
                      repeating-radial-gradient(
                        circle at center,
                        rgba(255,255,255,0.04) 0px,
                        rgba(255,255,255,0.04) 1px,
                        transparent 1px,
                        transparent 6px
                      ),
                      radial-gradient(circle at 30% 30%, ${sleeve.discAccent}, transparent 62%)
                    `,
                  }}
                >
                  <div className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-[#243F9E] to-[#7047C7] shadow-inner">
                    <span className="font-mono text-[10px] font-bold tracking-widest text-white/90">
                      {sleeve.index}
                    </span>
                    <span className="absolute h-3 w-3 rounded-full border border-white/30 bg-[#080D1B]" />
                  </div>
                </motion.div>

                {/* Front Bold Typographic Sleeve */}
                <div
                  className={`relative z-10 flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border p-6 backdrop-blur-xl transition-colors duration-300 ${
                    isFocused
                      ? "border-white/25 shadow-[0_26px_70px_rgba(2,6,23,0.9),0_0_36px_rgba(112,71,199,0.22)]"
                      : "border-white/10 shadow-[0_16px_40px_rgba(2,6,23,0.7)]"
                  } bg-gradient-to-br ${sleeve.glowGradient}`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-white/30 via-white/10 to-transparent"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold tracking-widest text-white/45">
                      {sleeve.index}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${sleeve.badgeClass}`}
                    >
                      <Icon className={`h-3 w-3 ${sleeve.iconColor}`} />
                      <span>{sleeve.status}</span>
                    </span>
                  </div>

                  <div className="my-auto space-y-2.5 py-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                      {sleeve.eyebrow}
                    </p>

                    {sleeve.highlightMetric && (
                      <p className="font-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                        {sleeve.highlightMetric}
                      </p>
                    )}

                    <h3
                      className={`font-bold tracking-tight leading-[1.12] text-white/95 ${
                        sleeve.highlightMetric
                          ? "text-lg sm:text-xl"
                          : "text-xl sm:text-2xl"
                      }`}
                    >
                      {sleeve.headline}
                    </h3>
                  </div>

                  <div className="border-t border-white/15 pt-3">
                    <p className="text-xs font-semibold leading-snug text-white/75">
                      {sleeve.detail}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Minimal Tick Scrubber (No Play/Stop Button, No Text Below Cards) */}
      <div className="mx-auto mt-4 flex max-w-xs items-center justify-center gap-3 px-4">
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          aria-label="Previous diagnostic sleeve"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          role="tablist"
          aria-label="Select clarity sleeve"
          className="flex items-center gap-2.5 rounded-full border border-white/10 bg-[#0B1224]/90 px-4 py-2 backdrop-blur-md"
        >
          {CLARITY_SLEEVES.map((sleeve, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={sleeve.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${sleeve.status}: ${sleeve.headline}`}
                onClick={() => goTo(idx)}
                className="group flex h-4 items-center px-0.5"
              >
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? "h-4 w-1.5 bg-gradient-to-b from-[#243F9E] via-[#8B9CFF] to-[#7047C7] shadow-[0_0_10px_rgba(112,71,199,0.8)]"
                      : "h-2 w-1 bg-white/25 group-hover:bg-white/55"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => goTo(activeIndex + 1)}
          aria-label="Next diagnostic sleeve"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
