"use client";

import React from "react";
import { Info } from "lucide-react";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";

/**
 * Demo persona switcher disabled — users authenticate directly via Login / Registration.
 */
export function DemoPersonaSwitcher() {
  return null;
}

/**
 * Persistence status banner shown only when Supabase env vars are unconfigured.
 */
export function PersistenceStatusBanner() {
  const { persistenceBackend } = useUnifiedWorkspace();

  if (persistenceBackend === "supabase") {
    return null;
  }

  return (
    <div
      style={{
        borderColor: "rgba(251, 191, 36, 0.32)",
        backgroundColor: "rgba(251, 191, 36, 0.07)",
      }}
      className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs text-[var(--br-text)]"
    >
      <div className="flex items-start sm:items-center gap-2">
        <Info className="mt-0.5 sm:mt-0 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
        <span>
          <strong>Local Persistence Active:</strong>{" "}
          <span className="text-[var(--br-muted)]">
            Configure Supabase environment variables for cross-device persistence.
          </span>
        </span>
      </div>
    </div>
  );
}
