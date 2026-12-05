"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Lock, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/LoadingState";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { UserRole } from "@/types";

export function RoleGuard({
  requiredRole,
  children,
}: {
  requiredRole: UserRole;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { hydrated, authSession, enterDemoSession, switchDemoPersona } =
    useUnifiedWorkspace();

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Loading BriefReady workspace..." rows={2} />
        </div>
      </div>
    );
  }

  if (!authSession) {
    const roleLabel = requiredRole === "client" ? "Client" : "Freelancer";
    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[var(--br-accent)]" />
              <span>{roleLabel} Sign-In Required</span>
            </CardTitle>
            <CardDescription>
              Sign in with a {roleLabel} account or launch the restricted Judging Demo session to access this workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full">
              <Link href={`/login?role=${requiredRole}`}>Login as {roleLabel}</Link>
            </Button>
            <Button
              type="button"
              variant="glass"
              className="w-full"
              onClick={() => {
                enterDemoSession(requiredRole);
                router.refresh();
              }}
            >
              Explore Demo as {roleLabel} (For Judging)
            </Button>
            <div className="pt-1 text-center">
              <Link
                href="/"
                className="text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] underline-offset-4 hover:underline"
              >
                Return to BriefReady Entry Page
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (authSession.role !== requiredRole) {
    const activeLabel = authSession.role === "client" ? "Client" : "Freelancer";
    const requiredLabel = requiredRole === "client" ? "Client" : "Freelancer";
    const ownDashboard =
      authSession.role === "client" ? "/client/dashboard" : "/freelancer/dashboard";

    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#FBBF24]" />
              <span>Role Access Restricted</span>
            </CardTitle>
            <CardDescription>
              You are currently signed in as a <strong>{activeLabel}</strong> ({authSession.displayName}). This area belongs to the{" "}
              <strong>{requiredLabel}</strong> interface.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full">
              <Link href={ownDashboard}>Return to {activeLabel} Dashboard</Link>
            </Button>
            {authSession.isDemo && (
              <Button
                type="button"
                variant="glass"
                className="w-full"
                onClick={() => {
                  switchDemoPersona(requiredRole);
                }}
              >
                <ArrowLeftRight className="h-4 w-4 text-[var(--br-accent)]" />
                <span>Switch Judging Demo to {requiredLabel}</span>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
