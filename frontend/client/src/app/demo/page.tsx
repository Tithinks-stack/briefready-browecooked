"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { BriefReadyLogo } from "@/components/shared/BriefReadyLogo";
import { DemoAccessPanel } from "@/components/auth/DemoAccessPanel";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { warmRoutes } from "@/lib/routeWarmup";

export default function DemoLoginPage() {
  const router = useRouter();
  const { supabaseConfigured } = useUnifiedWorkspace();

  useEffect(() => {
    return warmRoutes(
      router,
      ["/client/dashboard", "/freelancer/dashboard", "/login"],
      { staggerMs: 60, maxConcurrent: 1 }
    );
  }, [router]);

  return (
    <div className="relative flex min-h-screen flex-col midnight-ambient px-4 py-6 sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Login</span>
          </Link>
          <span className="text-xs text-[var(--br-border)]">|</span>
          <Link
            href="/"
            className="text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] transition-colors"
          >
            Landing Page
          </Link>
        </div>
        <ThemeSelector />
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-2.5">
            <BriefReadyLogo className="h-9 sm:h-10" priority />
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--br-border)] bg-[var(--br-surface)] px-3 py-1 text-[11px] font-medium text-[var(--br-accent)]">
              <Sparkles className="h-3 w-3" />
              <span>Live Demo Portal</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--br-text)]">
              Demo Workspace Access
            </h1>
            <p className="max-w-lg text-xs text-[var(--br-muted)] leading-relaxed">
              Select a role below to open that preloaded account and inspect its
              existing projects, milestones, messages, and dashboard metrics.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Choose a Demo Account</CardTitle>
              <CardDescription>
                Each button signs into its live account and routes directly to the
                corresponding dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!supabaseConfigured && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/[0.08] p-3 text-xs text-[var(--br-text)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                  <p className="text-[var(--br-muted)] leading-relaxed">
                    <strong className="text-[var(--br-text)]">
                      Supabase Auth not configured:
                    </strong>{" "}
                    Configure{" "}
                    <code className="text-[var(--br-text)]">
                      NEXT_PUBLIC_SUPABASE_URL
                    </code>{" "}
                    and{" "}
                    <code className="text-[var(--br-text)]">
                      NEXT_PUBLIC_SUPABASE_ANON_KEY
                    </code>{" "}
                    in{" "}
                    <code className="text-[var(--br-text)]">
                      frontend/client/.env.local
                    </code>
                    .
                  </p>
                </div>
              )}

              <DemoAccessPanel
                variant="full"
                columns={2}
                showDemoPageLink={false}
              />

              <p className="pt-1 text-center text-xs text-[var(--br-muted)]">
                Have your own credentials?{" "}
                <Link
                  href="/login"
                  className="font-medium text-[var(--br-accent)] hover:underline"
                >
                  Sign in with email &amp; password
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
