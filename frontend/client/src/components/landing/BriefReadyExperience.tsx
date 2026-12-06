"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { CursiveLogoIntro } from "@/components/landing/CursiveLogoIntro";

const TOTAL_FRAMES = 50;

// Explicit numerical ordering (001 -> 050) to guarantee exact frame sequence
const FRAME_URLS: readonly string[] = Array.from(
  { length: TOTAL_FRAMES },
  (_, index) => {
    const frameNumber = String(index + 1).padStart(3, "0");
    return `/landing-page/bg_animated/ezgif-frame-${frameNumber}.jpg`;
  }
);

const CHAPTERS = [
  { id: "clarity", label: "Clarity", threshold: 0 },
  { id: "chaos", label: "Chaos", threshold: 0.16 },
  { id: "structure", label: "Structure", threshold: 0.38 },
  { id: "alignment", label: "Alignment", threshold: 0.62 },
  { id: "city", label: "Destination", threshold: 0.84 },
] as const;

type DecodedFrame = ImageBitmap | HTMLImageElement;

function isImageBitmap(frame: DecodedFrame): frame is ImageBitmap {
  return typeof ImageBitmap !== "undefined" && frame instanceof ImageBitmap;
}

function getFrameDimensions(frame: DecodedFrame): { width: number; height: number } {
  if (isImageBitmap(frame)) {
    return { width: frame.width, height: frame.height };
  }
  return {
    width: frame.naturalWidth || 1280,
    height: frame.naturalHeight || 720,
  };
}

async function loadAndDecodeFrame(url: string, signal: AbortSignal): Promise<DecodedFrame> {
  const response = await fetch(url, { signal, cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while loading ${url}`);
  }
  const blob = await response.blob();

  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Fallback to HTMLImageElement decoding below
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = objectUrl;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function BriefReadyExperience() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const framesRef = useRef<(DecodedFrame | null)[]>(
    new Array(TOTAL_FRAMES).fill(null)
  );
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const rafIdRef = useRef<number | null>(null);
  const canvasMetricsRef = useRef({ width: 0, height: 0, dpr: 1 });

  const shouldReduceMotion = useReducedMotion();

  const [loadState, setLoadState] = useState<{
    loaded: number;
    failed: number;
    ready: boolean;
    errorMessage: string | null;
  }>({
    loaded: 0,
    failed: 0,
    ready: false,
    errorMessage: null,
  });

  const [retryToken, setRetryToken] = useState(0);
  const [introAnimDone, setIntroAnimDone] = useState(false);
  const [finalCtaInteractive, setFinalCtaInteractive] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);

  // Safety timeout so background tab animation throttling never blocks entry
  useEffect(() => {
    if (shouldReduceMotion) {
      setIntroAnimDone(true);
      return;
    }
    const timer = window.setTimeout(() => setIntroAnimDone(true), 3000);
    return () => window.clearTimeout(timer);
  }, [shouldReduceMotion]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Draw a specific frame index onto the high-DPI canvas with seamless framing
  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const frame = framesRef.current[frameIndex];
    if (!frame) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const { width: cssWidth, height: cssHeight, dpr } = canvasMetricsRef.current;
    if (cssWidth <= 0 || cssHeight <= 0) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Base midnight navy matches edge pixels seamlessly
    ctx.fillStyle = "#080D1B";
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    const { width: imgW, height: imgH } = getFrameDimensions(frame);
    const imgAspect = imgW / imgH;
    const viewAspect = cssWidth / cssHeight;

    let drawWidth: number;
    let drawHeight: number;
    let offsetX: number;
    let offsetY: number;

    if (viewAspect >= 0.95) {
      // Desktop, laptop, landscape tablet: immersive cover preserving 16:9 ratio
      if (viewAspect > imgAspect) {
        drawWidth = cssWidth;
        drawHeight = cssWidth / imgAspect;
      } else {
        drawHeight = cssHeight;
        drawWidth = cssHeight * imgAspect;
      }
      offsetX = (cssWidth - drawWidth) * 0.5;
      offsetY = (cssHeight - drawHeight) * 0.48;
    } else {
      // Narrow portrait mobile: balanced hybrid scale so tunnel & city remain visible
      const minReadableWidth = cssHeight * imgAspect * 0.58;
      drawWidth = Math.max(cssWidth, minReadableWidth);
      drawHeight = drawWidth / imgAspect;
      offsetX = (cssWidth - drawWidth) * 0.5;
      offsetY = (cssHeight - drawHeight) * 0.46;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(frame, offsetX, offsetY, drawWidth, drawHeight);

    // Subtle soft blend on portrait top/bottom if letterboxed within hybrid fit
    if (offsetY > 1) {
      const topFade = ctx.createLinearGradient(0, offsetY, 0, offsetY + 56);
      topFade.addColorStop(0, "#080D1B");
      topFade.addColorStop(1, "rgba(8, 13, 27, 0)");
      ctx.fillStyle = topFade;
      ctx.fillRect(0, offsetY, cssWidth, 56);

      const bottomEdge = offsetY + drawHeight;
      const bottomFade = ctx.createLinearGradient(0, bottomEdge - 64, 0, bottomEdge);
      bottomFade.addColorStop(0, "rgba(8, 13, 27, 0)");
      bottomFade.addColorStop(1, "#080D1B");
      ctx.fillStyle = bottomFade;
      ctx.fillRect(0, bottomEdge - 64, cssWidth, 64);
    }

    ctx.restore();
    lastDrawnFrameRef.current = frameIndex;
  }, []);

  // Preload & decode all 50 frames before enabling the scroll sequence
  useEffect(() => {
    if (shouldReduceMotion) {
      const controller = new AbortController();
      loadAndDecodeFrame(FRAME_URLS[TOTAL_FRAMES - 1], controller.signal)
        .then((frame) => {
          framesRef.current[TOTAL_FRAMES - 1] = frame;
          setLoadState({
            loaded: TOTAL_FRAMES,
            failed: 0,
            ready: true,
            errorMessage: null,
          });
          drawFrame(TOTAL_FRAMES - 1);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setLoadState({
              loaded: TOTAL_FRAMES,
              failed: 0,
              ready: true,
              errorMessage: null,
            });
          }
        });
      return () => controller.abort();
    }

    const controller = new AbortController();
    const frameCache = framesRef.current;
    let active = true;
    let completed = 0;
    let failed = 0;

    // Release any previously decoded bitmaps before re-fetching
    frameCache.forEach((f, idx) => {
      if (f && isImageBitmap(f)) {
        f.close();
      }
      frameCache[idx] = null;
    });
    lastDrawnFrameRef.current = -1;

    setLoadState({
      loaded: 0,
      failed: 0,
      ready: false,
      errorMessage: null,
    });

    const CONCURRENCY = 3;
    let nextIndex = 0;

    const loadWithRetry = async (index: number): Promise<DecodedFrame | null> => {
      const url = FRAME_URLS[index];
      for (let attempt = 0; attempt < 3; attempt++) {
        if (controller.signal.aborted) return null;
        try {
          return await loadAndDecodeFrame(url, controller.signal);
        } catch {
          if (attempt < 2 && !controller.signal.aborted) {
            await new Promise((r) => setTimeout(r, 180 * (attempt + 1)));
          }
        }
      }
      return null;
    };

    const runWorker = async () => {
      while (active && !controller.signal.aborted) {
        const index = nextIndex++;
        if (index >= TOTAL_FRAMES) break;

        const frame = await loadWithRetry(index);
        if (!active || controller.signal.aborted) {
          if (frame && isImageBitmap(frame)) frame.close();
          break;
        }

        if (frame) {
          frameCache[index] = frame;
        } else {
          failed += 1;
        }
        completed += 1;

        const allDone = completed === TOTAL_FRAMES;
        if (allDone && failed === 0) {
          setLoadState({
            loaded: completed,
            failed: 0,
            ready: true,
            errorMessage: null,
          });
        } else if (allDone && failed > 0) {
          setLoadState({
            loaded: completed - failed,
            failed,
            ready: false,
            errorMessage: `${failed} animation frame${failed > 1 ? "s" : ""} failed to load. Please retry.`,
          });
        } else {
          setLoadState((prev) => ({
            ...prev,
            loaded: completed - failed,
            failed,
          }));
        }
      }
    };

    Promise.all(Array.from({ length: CONCURRENCY }, () => runWorker()));

    return () => {
      active = false;
      controller.abort();
      frameCache.forEach((f, idx) => {
        if (f && isImageBitmap(f)) {
          f.close();
        }
        frameCache[idx] = null;
      });
    };
  }, [drawFrame, retryToken, shouldReduceMotion]);

  // Keep canvas crisp on high-DPI displays and responsive resizes
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const updateCanvasSize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvasMetricsRef.current = { width, height, dpr };

      const targetIndex = shouldReduceMotion
        ? TOTAL_FRAMES - 1
        : Math.min(
            TOTAL_FRAMES - 1,
            Math.max(0, Math.round(currentProgressRef.current * (TOTAL_FRAMES - 1)))
          );

      if (framesRef.current[targetIndex]) {
        drawFrame(targetIndex);
      }
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(stage);

    return () => observer.disconnect();
  }, [drawFrame, loadState.ready, shouldReduceMotion]);

  // Draw frame 0 immediately once preloading completes
  useEffect(() => {
    if (!loadState.ready) return;
    const initialIndex = shouldReduceMotion
      ? TOTAL_FRAMES - 1
      : Math.min(
          TOTAL_FRAMES - 1,
          Math.max(0, Math.round(targetProgressRef.current * (TOTAL_FRAMES - 1)))
        );
    currentProgressRef.current = targetProgressRef.current;
    drawFrame(initialIndex);
  }, [drawFrame, loadState.ready, shouldReduceMotion]);

  // Smooth rAF interpolation loop that shuts down automatically when settled
  const startRenderLoop = useCallback(() => {
    if (rafIdRef.current !== null || shouldReduceMotion) return;

    const tick = () => {
      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      const diff = target - current;

      if (Math.abs(diff) <= 0.00025) {
        currentProgressRef.current = target;
        const finalIndex = Math.min(
          TOTAL_FRAMES - 1,
          Math.max(0, Math.round(target * (TOTAL_FRAMES - 1)))
        );
        if (finalIndex !== lastDrawnFrameRef.current) {
          drawFrame(finalIndex);
        }
        rafIdRef.current = null;
        return;
      }

      const next = current + diff * 0.22;
      currentProgressRef.current = next;

      const frameIndex = Math.min(
        TOTAL_FRAMES - 1,
        Math.max(0, Math.round(next * (TOTAL_FRAMES - 1)))
      );

      if (frameIndex !== lastDrawnFrameRef.current) {
        drawFrame(frameIndex);
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [drawFrame, shouldReduceMotion]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (shouldReduceMotion) return;

    const clamped = Math.min(1, Math.max(0, latest));
    targetProgressRef.current = clamped;

    if (loadState.ready) {
      startRenderLoop();
    }

    // Flip interactive CTA pointer-events only across the 0.80 threshold
    const shouldEnableCta = clamped >= 0.8;
    setFinalCtaInteractive((prev) => (prev !== shouldEnableCta ? shouldEnableCta : prev));

    // Update chapter indicator only when active chapter index changes
    let chapterIdx = 0;
    for (let i = CHAPTERS.length - 1; i >= 0; i--) {
      if (clamped >= CHAPTERS[i].threshold) {
        chapterIdx = i;
        break;
      }
    }
    setActiveChapter((prev) => (prev !== chapterIdx ? chapterIdx : prev));
  });

  // Scroll-linked storytelling transforms (GPU-composited opacity, y, scale)
  const openingOpacity = useTransform(scrollYProgress, [0, 0.085, 0.14], [1, 1, 0]);
  const openingY = useTransform(scrollYProgress, [0, 0.14], [0, -28]);
  const openingScale = useTransform(scrollYProgress, [0, 0.14], [1, 0.97]);
  const scrollCueOpacity = useTransform(scrollYProgress, [0, 0.05], [1, 0]);

  const problemOpacity = useTransform(
    scrollYProgress,
    [0.13, 0.18, 0.28, 0.33],
    [0, 1, 1, 0]
  );
  const problemY = useTransform(
    scrollYProgress,
    [0.13, 0.18, 0.28, 0.33],
    [28, 0, 0, -24]
  );

  const transformOpacity = useTransform(
    scrollYProgress,
    [0.34, 0.4, 0.51, 0.57],
    [0, 1, 1, 0]
  );
  const transformY = useTransform(
    scrollYProgress,
    [0.34, 0.4, 0.51, 0.57],
    [28, 0, 0, -24]
  );

  const connectionOpacity = useTransform(
    scrollYProgress,
    [0.58, 0.64, 0.73, 0.78],
    [0, 1, 1, 0]
  );
  const connectionY = useTransform(
    scrollYProgress,
    [0.58, 0.64, 0.73, 0.78],
    [26, 0, 0, -22]
  );

  const destinationOpacity = useTransform(scrollYProgress, [0.8, 0.87, 1], [0, 1, 1]);
  const destinationY = useTransform(scrollYProgress, [0.8, 0.87, 1], [24, 0, 0]);
  const destinationScale = useTransform(scrollYProgress, [0.8, 0.87, 1], [0.98, 1, 1]);

  const showIntro = !(introAnimDone && loadState.ready);

  const handleExploreClick = () => {
    const el = document.getElementById("product-intro");
    if (el) {
      el.scrollIntoView({ behavior: shouldReduceMotion ? "auto" : "smooth" });
    }
  };

  // Accessible static fallback when user prefers reduced motion
  if (shouldReduceMotion) {
    return (
      <section
        id="journey"
        className="relative min-h-[100dvh] w-full overflow-hidden bg-[#080D1B] pt-28 pb-20"
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-55"
          style={{
            backgroundImage: `url('/landing-page/bg_animated/ezgif-frame-050.jpg')`,
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(8,13,27,0.82) 0%, rgba(8,13,27,0.45) 50%, #080D1B 100%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 space-y-16">
          <div className="max-w-2xl space-y-6 pt-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#080D1B]/70 px-3.5 py-1 text-xs font-medium tracking-wide text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-[#7047C7]" />
              From Chaos to Clarity
            </span>
            <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.05] text-white/95">
              From ideas to completed projects.
            </h1>
            <p className="text-base sm:text-lg text-white/70 leading-relaxed">
              Every great project starts with clarity. Turn scattered ideas, unclear
              requirements, and disconnected feedback into structured briefs and completed
              milestones with BriefReady.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#243F9E] to-[#7047C7] px-7 py-3.5 text-sm font-medium text-white shadow-[0_0_30px_rgba(112,71,199,0.45)] transition hover:brightness-110"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleExploreClick}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-medium text-white/90 backdrop-blur-md transition hover:bg-white/10"
              >
                <span>Explore BriefReady</span>
              </button>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 pt-4">
            {[
              {
                step: "01",
                title: "Every great project starts with clarity.",
                body: "Turn scattered ideas into something extraordinary.",
              },
              {
                step: "02",
                title: "Great ideas. Unclear beginnings.",
                body: "Vague requirements, missing details, and disconnected communication slow projects down.",
              },
              {
                step: "03",
                title: "Clarity changes everything.",
                body: "Understand what's confirmed, identify what's missing, and turn uncertainty into a structured project brief.",
              },
              {
                step: "04",
                title: "Bring the right people together.",
                body: "Connect talent, collaboration, and execution in one organized workspace.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-[#080D1B]/75 p-5 backdrop-blur-md space-y-2"
              >
                <p className="text-xs font-mono text-[#8B9CFF]">{item.step}</p>
                <h2 className="text-base font-semibold tracking-tight text-white/90">
                  {item.title}
                </h2>
                <p className="text-sm text-white/60 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="journey"
      ref={containerRef}
      aria-label="BriefReady Journey Through Clarity"
      className="relative h-[440vh] md:h-[520vh] w-full bg-[#080D1B]"
    >
      {/* Animated Cursive BriefReady Intro Curtain */}
      <AnimatePresence>
        {showIntro && (
          <CursiveLogoIntro
            onComplete={() => setIntroAnimDone(true)}
            errorMessage={loadState.errorMessage}
            onRetry={() => setRetryToken((t) => t + 1)}
          />
        )}
      </AnimatePresence>

      {/* Sticky Full-Screen Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#080D1B]"
      >
        <motion.div
          initial={false}
          animate={
            showIntro
              ? { opacity: 0.2, scale: 1.06, filter: "blur(22px)" }
              : { opacity: 1, scale: 1, filter: "blur(0px)" }
          }
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          style={{ willChange: showIntro ? "filter, transform, opacity" : "auto" }}
          className="relative h-full w-full"
        >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full block"
        />

        {/* Seamless Edge Feathers & Ambient Vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 94% 88% at 50% 48%, transparent 56%, rgba(8, 13, 27, 0.72) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32"
          style={{
            background:
              "linear-gradient(to bottom, rgba(8, 13, 27, 0.76) 0%, rgba(8, 13, 27, 0) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36"
          style={{
            background:
              "linear-gradient(to top, #080D1B 0%, rgba(8, 13, 27, 0.55) 38%, rgba(8, 13, 27, 0) 100%)",
          }}
        />

        {/* Minimal Chapter Indicator (Right Margin, Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-6 top-1/2 z-20 hidden -translate-y-1/2 xl:flex flex-col items-end gap-3"
        >
          {CHAPTERS.map((chapter, idx) => {
            const isActive = activeChapter === idx;
            return (
              <div key={chapter.id} className="flex items-center gap-2.5">
                <span
                  className={`text-[10px] font-medium uppercase tracking-[0.18em] transition-all duration-300 ${
                    isActive ? "text-white/90 translate-x-0" : "text-white/30 translate-x-1"
                  }`}
                >
                  {chapter.label}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? "h-5 w-1 bg-gradient-to-b from-[#243F9E] to-[#7047C7] shadow-[0_0_12px_rgba(112,71,199,0.7)]"
                      : "h-1.5 w-1 bg-white/25"
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* STORY BEATS OVERLAY LAYER */}
        <div className="pointer-events-none relative z-10 h-full w-full">
          {/* 1. OPENING — 0% (Centered, Editorial) */}
          <motion.div
            style={{
              opacity: openingOpacity,
              y: openingY,
              scale: openingScale,
            }}
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="max-w-3xl rounded-3xl px-6 py-8 sm:px-10 sm:py-10 bg-[radial-gradient(ellipse_at_center,rgba(8,13,27,0.68)_0%,rgba(8,13,27,0.28)_60%,transparent_100%)]">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#080D1B]/65 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-white/75 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#7047C7]" />
                BriefReady · Journey Through Clarity
              </p>
              <h1 className="text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-tight leading-[1.06] text-white/95 drop-shadow-[0_6px_30px_rgba(8,13,27,0.9)] [text-wrap:balance]">
                Every great project starts with clarity.
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base sm:text-xl font-normal leading-relaxed text-white/70 drop-shadow-[0_2px_16px_rgba(8,13,27,0.9)]">
                Turn scattered ideas into something extraordinary.
              </p>
            </div>

            <motion.div
              style={{ opacity: scrollCueOpacity }}
              className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/55"
            >
              <span className="text-[11px] uppercase tracking-[0.22em]">
                Scroll to begin
              </span>
              <ArrowDown className="h-4 w-4 animate-bounce" />
            </motion.div>
          </motion.div>

          {/* 2. THE PROBLEM — 15–30% (Left-aligned) */}
          <motion.div
            style={{
              opacity: problemOpacity,
              y: problemY,
            }}
            className="absolute inset-y-0 left-0 flex items-center px-6 sm:px-12 lg:px-20"
          >
            <div className="max-w-lg rounded-2xl border border-white/10 bg-[#080D1B]/65 p-6 sm:p-8 backdrop-blur-md shadow-[0_20px_60px_rgba(2,6,23,0.65)]">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#8B9CFF]">
                02 · The Chaos
              </p>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white/95 [text-wrap:balance]">
                Great ideas. Unclear beginnings.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-white/65">
                Vague requirements, missing details, and disconnected communication slow
                projects down.
              </p>
            </div>
          </motion.div>

          {/* 3. THE TRANSFORMATION — 35–55% (Right-aligned) */}
          <motion.div
            style={{
              opacity: transformOpacity,
              y: transformY,
            }}
            className="absolute inset-y-0 right-0 flex items-center justify-end px-6 sm:px-12 lg:px-20"
          >
            <div className="max-w-lg rounded-2xl border border-white/10 bg-[#080D1B]/65 p-6 sm:p-8 text-left sm:text-right backdrop-blur-md shadow-[0_20px_60px_rgba(2,6,23,0.65)]">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#A78BFA]">
                03 · The Transformation
              </p>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white/95 [text-wrap:balance]">
                Clarity changes everything.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-white/65">
                Understand what&apos;s confirmed, identify what&apos;s missing, and turn
                uncertainty into a structured project brief.
              </p>
            </div>
          </motion.div>

          {/* 4. THE CONNECTION — 60–75% (Lower-left balanced so portal center stays open) */}
          <motion.div
            style={{
              opacity: connectionOpacity,
              y: connectionY,
            }}
            className="absolute inset-x-0 bottom-14 sm:bottom-20 flex justify-start px-6 sm:px-12 lg:px-20"
          >
            <div className="max-w-lg rounded-2xl border border-white/10 bg-[#080D1B]/70 p-6 sm:p-8 backdrop-blur-md shadow-[0_20px_60px_rgba(2,6,23,0.7)]">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#8B9CFF]">
                04 · The Connection
              </p>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white/95 [text-wrap:balance]">
                Bring the right people together.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-white/65">
                Connect talent, collaboration, and execution in one organized workspace.
              </p>
            </div>
          </motion.div>

          {/* 5. THE FINAL DESTINATION — 85–100% (Upper-left in sky, leaving City of Completed Projects open) */}
          <motion.div
            style={{
              opacity: destinationOpacity,
              y: destinationY,
              scale: destinationScale,
            }}
            className={`absolute top-20 sm:top-24 lg:top-28 left-0 px-6 sm:px-12 lg:px-20 ${
              finalCtaInteractive ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="max-w-xl rounded-3xl p-6 sm:p-8 bg-[radial-gradient(ellipse_at_top_left,rgba(8,13,27,0.82)_0%,rgba(8,13,27,0.52)_68%,transparent_100%)] backdrop-blur-[2px]">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#080D1B]/70 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                City of Completed Projects
              </p>
              <h2 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight leading-[1.05] text-white/95 drop-shadow-[0_4px_24px_rgba(8,13,27,0.9)] [text-wrap:balance]">
                From ideas to completed projects.
              </h2>
              <p className="mt-4 max-w-md text-sm sm:text-lg leading-relaxed text-white/75 drop-shadow-[0_2px_14px_rgba(8,13,27,0.9)]">
                Your next great project starts with BriefReady.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/register"
                  tabIndex={finalCtaInteractive ? 0 : -1}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#243F9E] via-[#4B4FD1] to-[#7047C7] px-7 py-3.5 text-sm font-medium text-white shadow-[0_0_32px_rgba(112,71,199,0.5)] transition duration-200 hover:brightness-110 hover:shadow-[0_0_40px_rgba(112,71,199,0.7)]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleExploreClick}
                  tabIndex={finalCtaInteractive ? 0 : -1}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#080D1B]/65 px-7 py-3.5 text-sm font-medium text-white/90 backdrop-blur-md transition duration-200 hover:border-white/35 hover:bg-white/10"
                >
                  <span>Explore BriefReady</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
        </motion.div>
      </div>
    </section>
  );
}
