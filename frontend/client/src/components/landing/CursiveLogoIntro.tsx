"use client";

import React from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";

interface CursiveLogoIntroProps {
  onComplete: () => void;
  errorMessage?: string | null;
  onRetry?: () => void;
}

const CURSIVE_STROKES = [
  {
    id: "b-stem",
    d: "M 74 46 C 66 86 56 132 48 168",
    length: 132,
    delay: 0.05,
    duration: 0.26,
  },
  {
    id: "b-loops",
    d: "M 54 56 C 78 38 132 36 134 66 C 136 92 92 102 62 104 C 102 104 146 114 140 144 C 134 172 76 174 46 160",
    length: 394,
    delay: 0.28,
    duration: 0.48,
  },
  {
    id: "rief-body",
    d: "M 150 144 C 164 128 176 104 182 95 C 186 89 194 96 202 96 C 208 96 198 130 200 148 C 202 160 218 156 232 136 C 240 122 246 104 246 104 C 240 128 238 148 246 156 C 254 164 272 146 286 130 C 302 114 314 102 304 94 C 292 86 274 108 274 134 C 274 156 296 164 320 144 C 340 126 368 84 378 50 C 385 26 366 26 358 56 C 348 94 338 154 334 188 C 330 206 344 204 358 182 C 368 164 376 144 394 134",
    length: 888,
    delay: 0.72,
    duration: 0.78,
  },
  {
    id: "i-dot",
    d: "M 246 72 C 249 68 253 70 251 75",
    length: 18,
    delay: 1.44,
    duration: 0.14,
  },
  {
    id: "r-stem",
    d: "M 432 48 C 422 90 412 132 404 166",
    length: 129,
    delay: 1.54,
    duration: 0.24,
  },
  {
    id: "ready-body",
    d: "M 416 56 C 442 38 496 38 498 68 C 500 96 448 106 422 106 C 448 112 470 142 484 155 C 496 166 514 152 530 134 C 548 114 562 102 552 94 C 540 86 520 108 520 134 C 520 156 542 164 566 144 C 578 134 594 104 614 98 C 628 94 632 104 628 110 C 614 96 588 104 584 128 C 580 154 598 162 616 144 C 626 134 630 116 628 110 C 626 130 628 150 638 158 C 648 164 664 144 678 126 C 690 110 704 98 718 102 C 704 94 676 104 672 130 C 668 154 686 162 704 142 C 720 124 736 70 744 36 C 732 80 718 134 720 152 C 722 164 738 152 752 128 C 760 114 764 102 764 102 C 758 126 758 152 770 158 C 782 162 796 136 804 104 C 798 138 788 182 772 200 C 758 214 742 202 754 182 C 766 162 794 146 816 134",
    length: 1680,
    delay: 1.74,
    duration: 0.92,
  },
] as const;

export function CursiveLogoIntro({
  onComplete,
  errorMessage,
  onRetry,
}: CursiveLogoIntroProps) {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="BriefReady"
      initial={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 1.09, filter: "blur(24px)" }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080D1B] px-6"
    >
      {/* Subtle ambient glow matching logo.png (#C0B2EF) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-56 w-[80vw] max-w-[640px] rounded-full opacity-25 blur-[110px]"
        style={{ background: "radial-gradient(circle, #C0B2EF 0%, transparent 72%)" }}
      />

      <svg
        viewBox="0 0 850 230"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 h-auto w-[90vw] max-w-[700px] overflow-visible drop-shadow-[0_0_26px_rgba(192,178,239,0.45)]"
      >
        {CURSIVE_STROKES.map((stroke, idx) => {
          const isLast = idx === CURSIVE_STROKES.length - 1;
          return (
            <motion.path
              key={stroke.id}
              d={stroke.d}
              stroke="#C0B2EF"
              strokeWidth={6.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={stroke.length}
              initial={{ strokeDashoffset: stroke.length, opacity: 0 }}
              animate={{ strokeDashoffset: 0, opacity: 1 }}
              transition={{
                strokeDashoffset: {
                  delay: stroke.delay,
                  duration: stroke.duration,
                  ease: [0.33, 1, 0.68, 1],
                },
                opacity: {
                  delay: stroke.delay,
                  duration: 0.08,
                },
              }}
              onAnimationComplete={isLast ? onComplete : undefined}
            />
          );
        })}
      </svg>

      {errorMessage && onRetry && (
        <div className="relative z-10 mt-8 flex flex-col items-center gap-3 text-center">
          <p className="text-xs text-rose-300/90">{errorMessage}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry Sequence</span>
          </button>
        </div>
      )}
    </motion.div>
  );
}
