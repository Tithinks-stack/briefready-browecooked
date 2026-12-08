"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import {
  DEMO_ACCOUNTS,
  DemoAccountKey,
  resolveDestinationForSession,
} from "@/lib/demoAccounts";
import { supabaseSignIn } from "@/services/supabaseClient";

interface DemoAccessPanelProps {
  variant?: "compact" | "full";
  columns?: 1 | 2;
  showDemoPageLink?: boolean;
}

export function DemoAccessPanel({
  variant = "compact",
  columns = 2,
  showDemoPageLink = true,
}: DemoAccessPanelProps) {
  const router = useRouter();
  const { supabaseConfigured, setAuthenticatedSession } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const [loadingRole, setLoadingRole] = useState<DemoAccountKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDemoSignIn = async (key: DemoAccountKey) => {
    if (loadingRole) return;
    const account = DEMO_ACCOUNTS[key];
    setError(null);
    setLoadingRole(key);

    try {
      const result = await supabaseSignIn(account.email, account.password);
      if (result.error || !result.session) {
        setError(result.error || `Unable to open ${account.buttonLabel}.`);
        setLoadingRole(null);
        return;
      }

      await setAuthenticatedSession(result.session);
      const dest = resolveDestinationForSession(result.session);

      notify({
        title: `Entered ${account.buttonLabel}`,
        description: `Signed in as ${result.session.displayName} (${account.email}).`,
        variant: "success",
      });

      router.push(dest);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Unable to open ${account.buttonLabel}.`
      );
      setLoadingRole(null);
    }
  };

  if (variant === "compact") {
    return (
      <div className="space-y-3 pt-1">
        <div className="relative flex items-center py-1">
          <div
            style={{ borderColor: "var(--br-border)" }}
            className="flex-grow border-t"
          />
          <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-[var(--br-muted)]">
            Live Demo
          </span>
          <div
            style={{ borderColor: "var(--br-border)" }}
            className="flex-grow border-t"
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--br-text)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--br-accent)]" />
            <span>Explore with preloaded accounts</span>
          </span>
          {showDemoPageLink && (
            <Link
              href="/demo"
              className="text-[var(--br-accent)] hover:underline font-medium shrink-0"
            >
              Demo Page &rarr;
            </Link>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 p-2.5 text-xs text-[#FB7185]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button
            type="button"
            variant="glass"
            disabled={!supabaseConfigured || loadingRole !== null}
            onClick={() => handleDemoSignIn("client")}
            className="h-auto flex-col items-start gap-0.5 px-3.5 py-2.5 text-left hover:border-[var(--br-accent)]/60"
          >
            <span className="flex w-full items-center justify-between gap-1.5 text-xs font-semibold text-[var(--br-text)]">
              <span className="inline-flex items-center gap-1.5">
                {loadingRole === "client" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--br-accent)]" />
                ) : (
                  <Building2 className="h-3.5 w-3.5 text-[var(--br-accent)]" />
                )}
                <span>
                  {loadingRole === "client" ? "Opening..." : DEMO_ACCOUNTS.client.buttonLabel}
                </span>
              </span>
              <ArrowRight className="h-3 w-3 text-[var(--br-muted)]" />
            </span>
            <span className="w-full truncate text-[10px] font-normal text-[var(--br-muted)]">
              {DEMO_ACCOUNTS.client.email}
            </span>
          </Button>

          <Button
            type="button"
            variant="glass"
            disabled={!supabaseConfigured || loadingRole !== null}
            onClick={() => handleDemoSignIn("freelancer")}
            className="h-auto flex-col items-start gap-0.5 px-3.5 py-2.5 text-left hover:border-[var(--br-accent-2)]/60"
          >
            <span className="flex w-full items-center justify-between gap-1.5 text-xs font-semibold text-[var(--br-text)]">
              <span className="inline-flex items-center gap-1.5">
                {loadingRole === "freelancer" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--br-accent-2)]" />
                ) : (
                  <Briefcase className="h-3.5 w-3.5 text-[var(--br-accent-2)]" />
                )}
                <span>
                  {loadingRole === "freelancer"
                    ? "Opening..."
                    : DEMO_ACCOUNTS.freelancer.buttonLabel}
                </span>
              </span>
              <ArrowRight className="h-3 w-3 text-[var(--br-muted)]" />
            </span>
            <span className="w-full truncate text-[10px] font-normal text-[var(--br-muted)]">
              {DEMO_ACCOUNTS.freelancer.email}
            </span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 p-3 text-xs text-[#FB7185]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div
        className={
          columns === 2
            ? "grid grid-cols-1 gap-4 md:grid-cols-2"
            : "grid grid-cols-1 gap-4"
        }
      >
        {(["client", "freelancer"] as const).map((key) => {
          const account = DEMO_ACCOUNTS[key];
          const isClient = key === "client";
          const isLoading = loadingRole === key;

          return (
            <div
              key={key}
              style={{
                borderColor: "var(--br-border)",
                backgroundColor: "var(--br-surface)",
              }}
              className="flex flex-col justify-between gap-4 rounded-xl border p-4 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isClient
                        ? "bg-[var(--br-accent)]/15 text-[var(--br-accent)]"
                        : "bg-[var(--br-accent-2)]/15 text-[var(--br-accent-2)]"
                    }`}
                  >
                    {isClient ? (
                      <Building2 className="h-3 w-3" />
                    ) : (
                      <Briefcase className="h-3 w-3" />
                    )}
                    <span>{account.roleLabel} Account</span>
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[var(--br-text)]">
                    {account.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--br-muted)]">
                    {account.description}
                  </p>
                </div>

                <div
                  style={{
                    borderColor: "var(--br-border)",
                    backgroundColor: "var(--br-bg)",
                  }}
                  className="rounded-lg border px-3 py-2 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--br-muted)]">Account Email</span>
                    <span className="truncate font-mono text-[var(--br-text)]">
                      {account.email}
                    </span>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                variant={isClient ? "default" : "glass"}
                disabled={!supabaseConfigured || loadingRole !== null}
                onClick={() => handleDemoSignIn(key)}
                className={
                  isClient
                    ? "w-full"
                    : "w-full border-[var(--br-accent-2)]/45 hover:border-[var(--br-accent-2)]"
                }
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in as {account.roleLabel}...</span>
                  </>
                ) : (
                  <>
                    {isClient ? (
                      <Building2 className="h-4 w-4" />
                    ) : (
                      <Briefcase className="h-4 w-4 text-[var(--br-accent-2)]" />
                    )}
                    <span>{account.buttonLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
