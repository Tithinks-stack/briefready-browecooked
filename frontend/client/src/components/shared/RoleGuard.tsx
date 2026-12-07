"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/LoadingState";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { fetchMyFreelancerProfile } from "@/services/freelancerOnboardingService";
import { FreelancerProfileStatus, UserRole } from "@/types";

const verifiedStatusCache = new Map<string, FreelancerProfileStatus>();

export function RoleGuard({
  requiredRole,
  requireApprovedFreelancer = true,
  children,
}: {
  requiredRole: UserRole;
  requireApprovedFreelancer?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, authSession, setAuthenticatedSession } = useUnifiedWorkspace();

  const cachedOrSessionStatus =
    (authSession?.userId ? verifiedStatusCache.get(authSession.userId) : undefined) ||
    authSession?.freelancerStatus;

  const isBlockedStatus = (s?: FreelancerProfileStatus) =>
    s === "suspended" || s === "rejected";

  const [checkingFreelancer, setCheckingFreelancer] = useState(
    requiredRole === "freelancer" &&
      requireApprovedFreelancer &&
      isBlockedStatus(cachedOrSessionStatus)
  );
  const [liveStatus, setLiveStatus] = useState<FreelancerProfileStatus | undefined>(
    cachedOrSessionStatus
  );

  useEffect(() => {
    if (!hydrated || !authSession) return;
    if (requiredRole !== "freelancer" || !requireApprovedFreelancer) {
      setCheckingFreelancer(false);
      return;
    }
    if (authSession.role !== "freelancer") {
      setCheckingFreelancer(false);
      return;
    }

    const knownStatus =
      verifiedStatusCache.get(authSession.userId) || authSession.freelancerStatus;
    if (knownStatus && !isBlockedStatus(knownStatus)) {
      setLiveStatus(knownStatus);
      setCheckingFreelancer(false);
    }

    let active = true;

    fetchMyFreelancerProfile()
      .then((profile) => {
        if (!active) return;
        verifiedStatusCache.set(authSession.userId, profile.status);
        setLiveStatus(profile.status);
        if (authSession.freelancerStatus !== profile.status) {
          setAuthenticatedSession({
            ...authSession,
            freelancerStatus: profile.status,
          });
        }
        if (isBlockedStatus(profile.status) && pathname !== "/freelancer/onboarding") {
          router.replace("/freelancer/onboarding");
          return;
        }
        setCheckingFreelancer(false);
      })
      .catch(() => {
        if (!active) return;
        const fallbackStatus = knownStatus || "draft";
        setLiveStatus(fallbackStatus);
        if (isBlockedStatus(fallbackStatus) && pathname !== "/freelancer/onboarding") {
          router.replace("/freelancer/onboarding");
          return;
        }
        setCheckingFreelancer(false);
      });

    return () => {
      active = false;
    };
  }, [
    authSession,
    hydrated,
    pathname,
    requireApprovedFreelancer,
    requiredRole,
    router,
    setAuthenticatedSession,
  ]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Loading workspace..." rows={2} />
        </div>
      </div>
    );
  }

  if (!authSession) {
    const roleLabel =
      requiredRole === "admin"
        ? "Admin"
        : requiredRole === "client"
          ? "Client"
          : "Freelancer";
    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[var(--br-accent)]" />
              <span>{roleLabel} Sign-In Required</span>
            </CardTitle>
            <CardDescription>
              Sign in with an authorized {roleLabel} account to access this area.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full">
              <Link href={`/login?role=${requiredRole}`}>Unlock Your Workspace</Link>
            </Button>
            {requiredRole !== "admin" && (
              <Button asChild variant="glass" className="w-full">
                <Link href={`/register?role=${requiredRole}`}>
                  Create {roleLabel} Account
                </Link>
              </Button>
            )}
            <div className="pt-1 text-center">
              <Link
                href="/"
                className="text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] underline-offset-4 hover:underline"
              >
                Return to Landing Page
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (authSession.role !== requiredRole) {
    const activeLabel =
      authSession.role === "admin"
        ? "Administrator"
        : authSession.role === "client"
          ? "Client"
          : "Freelancer";
    const requiredLabel =
      requiredRole === "admin"
        ? "Administrator"
        : requiredRole === "client"
          ? "Client"
          : "Freelancer";
    const ownDashboard =
      authSession.role === "admin"
        ? "/admin/freelancers"
        : authSession.role === "client"
          ? "/client/dashboard"
          : authSession.freelancerStatus === "approved"
            ? "/freelancer/dashboard"
            : "/freelancer/onboarding";

    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#FBBF24]" />
              <span>Role Access Restricted</span>
            </CardTitle>
            <CardDescription>
              You are currently signed in as <strong>{activeLabel}</strong> ({authSession.displayName}). This area belongs to the{" "}
              <strong>{requiredLabel}</strong> portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full">
              <Link href={ownDashboard}>Return to {activeLabel} Workspace</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (
    requiredRole === "freelancer" &&
    requireApprovedFreelancer &&
    (checkingFreelancer || isBlockedStatus(liveStatus))
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Verifying freelancer approval status..." rows={2} />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
