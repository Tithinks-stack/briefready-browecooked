"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Database,
  Eye,
  Info,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";

export default function UnifiedEntryPage() {
  const router = useRouter();
  const { authSession, persistenceBackend, enterDemoSession } = useUnifiedWorkspace();
  const { notify } = useMidnightToast();

  const handleLaunchDemo = (role: "client" | "freelancer") => {
    enterDemoSession(role);
    notify({
      title:
        role === "client"
          ? "Judging Demo: Client Workspace"
          : "Judging Demo: Freelancer Workspace",
      description:
        role === "client"
          ? "Exploring Northstar Treasury Client Portal v2 as Elena Vance (Client)."
          : "Exploring Northstar Treasury Client Portal v2 as Marcus Lindqvist (Lead Specialist).",
      variant: "success",
    });
    router.push(role === "client" ? "/client/dashboard" : "/freelancer/dashboard");
  };

  return (
    <div className="min-h-screen midnight-ambient text-[var(--br-text)] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header
        style={{ borderColor: "var(--br-border)" }}
        className="border-b px-4 sm:px-8 py-4 backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[var(--br-text)] whitespace-nowrap shrink-0"
          >
            <span
              style={{
                background:
                  "linear-gradient(135deg, var(--br-accent), var(--br-accent-2))",
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#080D1A]"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span>BriefReady</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[var(--br-muted)]">
            <Link
              href="/login"
              className="hover:text-[var(--br-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="hover:text-[var(--br-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Create Account
            </Link>
            <a
              href="#judging-demo"
              className="hover:text-[var(--br-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Judging Demo
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeSelector />
            {authSession && (
              <Button asChild size="sm" className="whitespace-nowrap shrink-0">
                <Link
                  href={
                    authSession.role === "client"
                      ? "/client/dashboard"
                      : "/freelancer/dashboard"
                  }
                >
                  <span>Resume Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-8 py-10 lg:py-14">
        <div className="mx-auto max-w-6xl space-y-10">
          {/* Hero Header */}
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-medium text-[var(--br-accent)]">
              Unified Collaboration Platform · Client &amp; Freelancer Workspaces
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.12] text-[var(--br-text)] [text-wrap:balance]">
              One shared project workspace from structured brief to visual signoff.
            </h1>
            <p className="text-sm sm:text-base text-[var(--br-muted)] leading-relaxed max-w-2xl">
              Clients and Freelancers collaborate on the exact same project milestones,
              versioned previews, and pinned visual annotations—backed by role-based
              permissions and gated phase approvals.
            </p>
          </div>

          {/* Two Persona Entry Cards (All 6 Required Entry Paths) */}
          <div className="grid gap-6 lg:grid-cols-2 items-stretch">
            {/* Client Persona Column */}
            <Card className="flex flex-col justify-between">
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        backgroundColor: "var(--br-accent-soft)",
                        color: "var(--br-accent)",
                      }}
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                    >
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Client Workspace</CardTitle>
                      <p className="text-xs text-[var(--br-muted)]">
                        Product owners · Hiring teams · Stakeholders
                      </p>
                    </div>
                  </div>
                </div>
                <CardDescription className="text-sm leading-relaxed">
                  Structure requirements with AI clarity checks, review uploaded milestone
                  previews on an interactive annotation canvas, request revisions, and
                  approve phases to unlock next deliverables.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="space-y-2 text-xs text-[var(--br-muted)] border-t border-[var(--br-border)] pt-4">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                    <span>Pin &amp; circle visual feedback directly on milestone previews</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                    <span>Approve phases or request changes with sequential phase locking</span>
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button asChild className="w-full whitespace-nowrap">
                      <Link href="/login">Login as Client</Link>
                    </Button>
                    <Button asChild variant="glass" className="w-full whitespace-nowrap">
                      <Link href="/register?role=client">Sign up as Client</Link>
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleLaunchDemo("client")}
                    className="w-full justify-between border-[#8B9CFF]/40 bg-[#8B9CFF]/10 text-[var(--br-text)] hover:bg-[#8B9CFF]/20"
                  >
                    <span className="flex items-center gap-2">
                      <Eye className="h-4 w-4 text-[#8B9CFF]" />
                      <span>Explore Demo as Client (For Judging)</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#8B9CFF]" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Freelancer Persona Column */}
            <Card className="flex flex-col justify-between">
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        backgroundColor: "rgba(167, 139, 250, 0.16)",
                        color: "var(--br-accent-2)",
                      }}
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                    >
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Freelancer Workspace</CardTitle>
                      <p className="text-xs text-[var(--br-muted)]">
                        Lead specialists · Engineers · Product designers
                      </p>
                    </div>
                  </div>
                </div>
                <CardDescription className="text-sm leading-relaxed">
                  Deliver gated project milestones, attach versioned visual previews or
                  validated live URLs, inspect client annotations alongside non-binding AI
                  interpretations, and mark feedback resolved.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="space-y-2 text-xs text-[var(--br-muted)] border-t border-[var(--br-border)] pt-4">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                    <span>Upload versioned previews &amp; submit milestones for Client review</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                    <span>Accept, edit, or reject AI suggestions and resolve client pins</span>
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button asChild className="w-full whitespace-nowrap">
                      <Link href="/login">Login as Freelancer</Link>
                    </Button>
                    <Button asChild variant="glass" className="w-full whitespace-nowrap">
                      <Link href="/register?role=freelancer">Sign up as Freelancer</Link>
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleLaunchDemo("freelancer")}
                    className="w-full justify-between border-[#A78BFA]/40 bg-[#A78BFA]/10 text-[var(--br-text)] hover:bg-[#A78BFA]/20"
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-[#A78BFA]" />
                      <span>Explore Demo as Freelancer (For Judging)</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#A78BFA]" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Judging Demo & Persistence Transparency Section */}
          <Card id="judging-demo">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--br-text)]">
                    <ShieldCheck className="h-4 w-4 text-[#34D399]" />
                    <span>Shared Judging Sample Project: Northstar Treasury Client Portal v2</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--br-muted)]">
                    Both demo personas (<strong className="text-[var(--br-text)]">Elena Vance</strong> as Client and{" "}
                    <strong className="text-[var(--br-text)]">Marcus Lindqvist</strong> as Lead Specialist) access the same live project, milestones, preview versions, and visual annotations. Use the topbar demo switcher to test end-to-end changes between roles without registering.
                  </p>
                </div>
              </div>

              <div
                style={{ borderColor: "var(--br-border)" }}
                className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-[var(--br-muted)]"
              >
                {persistenceBackend === "supabase" ? (
                  <>
                    <Database className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                    <span>
                      <strong className="text-[#34D399]">Supabase Auth &amp; PostgreSQL Connected:</strong>{" "}
                      Real accounts and judging demo mutations persist across separate browser sessions and incognito windows.
                    </span>
                  </>
                ) : (
                  <>
                    <Info className="h-3.5 w-3.5 text-[#FBBF24] shrink-0" />
                    <span>
                      <strong className="text-[#FBBF24]">Development / Local Demo Fallback Active:</strong>{" "}
                      Supabase environment variables are not set in this instance. Demo Client and Demo Freelancer share live mutations within this browser; configure{" "}
                      <code className="text-[var(--br-text)]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                      <code className="text-[var(--br-text)]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> for real accounts and cross-device / incognito persistence.
                    </span>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
