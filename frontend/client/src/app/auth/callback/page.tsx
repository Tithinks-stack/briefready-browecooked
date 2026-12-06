"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/LoadingState";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import {
  getSupabaseClient,
  supabaseGetActiveSession,
} from "@/services/supabaseClient";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthenticatedSession } = useUnifiedWorkspace();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      const client = getSupabaseClient();
      if (!client) {
        if (active) setErrorMsg("Supabase is not configured in this environment.");
        return;
      }

      const code = searchParams.get("code");
      const errorDesc = searchParams.get("error_description");
      if (errorDesc) {
        if (active) setErrorMsg(errorDesc);
        return;
      }

      if (code) {
        const { error } = await client.auth.exchangeCodeForSession(code);
        if (error && active) {
          setErrorMsg(error.message);
          return;
        }
      }

      const session = await supabaseGetActiveSession();
      if (!active) return;

      if (!session) {
        setErrorMsg("Email verified. Please sign in to continue.");
        return;
      }

      setAuthenticatedSession(session);

      if (session.role === "admin") {
        router.replace("/admin/freelancers");
        return;
      }
      if (session.role === "freelancer") {
        router.replace(
          session.freelancerStatus === "approved"
            ? "/freelancer/dashboard"
            : "/freelancer/onboarding"
        );
        return;
      }

      router.replace("/client/dashboard");
    }

    void completeAuth();
    return () => {
      active = false;
    };
  }, [router, searchParams, setAuthenticatedSession]);

  if (errorMsg) {
    return (
      <div className="flex min-h-screen items-center justify-center midnight-ambient px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-4 w-4 text-[#FB7185]" />
              <span>Email Verification Notice</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-[var(--br-muted)] leading-relaxed">{errorMsg}</p>
            <Button asChild className="w-full">
              <Link href="/login">Continue to Sign In</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center midnight-ambient px-4">
      <div className="w-full max-w-md">
        <LoadingState label="Verifying your email and preparing your workspace..." rows={2} />
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <AuthCallbackContent />
    </Suspense>
  );
}
