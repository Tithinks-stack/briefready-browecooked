"use client";

import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

const warmedRoutes = new Set<string>();

/**
 * Prefetches Next.js routes immediately and (in dev mode) gently pre-warms
 * uncompiled pages in small staggered batches so subsequent navigation feels instant.
 */
export function warmRoutes(
  router: AppRouterInstance,
  routes: string[],
  options?: { staggerMs?: number; maxConcurrent?: number }
): () => void {
  if (typeof window === "undefined") return () => {};

  let cancelled = false;
  const pending = routes.filter((route) => {
    if (!route || warmedRoutes.has(route)) return false;
    warmedRoutes.add(route);
    try {
      router.prefetch(route);
    } catch {
      // ignore prefetch errors
    }
    return true;
  });

  if (process.env.NODE_ENV !== "development" || pending.length === 0) {
    return () => {};
  }

  const staggerMs = options?.staggerMs ?? 100;
  const maxConcurrent = options?.maxConcurrent ?? 1;
  let cursor = 0;
  const timers: number[] = [];

  const runNext = async () => {
    while (!cancelled && cursor < pending.length) {
      const route = pending[cursor++];
      try {
        await fetch(route, {
          method: "GET",
          credentials: "same-origin",
          headers: { "x-briefready-warmup": "1" },
        });
      } catch {
        // ignore transient errors
      }
      if (!cancelled && staggerMs > 0 && cursor < pending.length) {
        await new Promise<void>((resolve) => {
          const id = window.setTimeout(resolve, staggerMs);
          timers.push(id);
        });
      }
    }
  };

  const kickoffTimer = window.setTimeout(() => {
    for (let i = 0; i < Math.min(maxConcurrent, pending.length); i++) {
      void runNext();
    }
  }, 80);
  timers.push(kickoffTimer);

  return () => {
    cancelled = true;
    for (const id of timers) {
      window.clearTimeout(id);
    }
  };
}
