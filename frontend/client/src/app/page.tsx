"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useClientStore } from "@/hooks/useClientStore";
import { LoadingState } from "@/components/shared/LoadingState";

export default function RootRedirectPage() {
  const router = useRouter();
  const { hydrated, isAuthenticated, profile } = useClientStore();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace("/login");
    } else if (!profile.onboarded) {
      router.replace("/onboarding");
    } else {
      router.replace("/dashboard");
    }
  }, [hydrated, isAuthenticated, profile.onboarded, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080D1A] midnight-ambient p-6">
      <div className="w-full max-w-md">
        <LoadingState label="Initializing BriefReady Client Portal..." rows={2} />
      </div>
    </div>
  );
}
