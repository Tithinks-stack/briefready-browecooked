import { supabaseGetAccessToken } from "@/services/supabaseClient";
import { FreelancerOnboardingProfile, FreelancerProfileStatus } from "@/types";

async function authHeaders(): Promise<Record<string, string>> {
  const token = await supabaseGetAccessToken();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchMyFreelancerProfile(): Promise<FreelancerOnboardingProfile> {
  const headers = await authHeaders();
  const res = await fetch("/api/freelancer/profile", {
    method: "GET",
    headers,
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Unable to load freelancer profile");
  }
  return data.profile as FreelancerOnboardingProfile;
}

export async function saveMyFreelancerProfile(
  action: "save_draft" | "submit_review",
  profile: FreelancerOnboardingProfile
): Promise<FreelancerOnboardingProfile> {
  const headers = await authHeaders();
  const res = await fetch("/api/freelancer/profile", {
    method: "PUT",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, profile }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Unable to save freelancer profile");
  }
  return data.profile as FreelancerOnboardingProfile;
}

export async function uploadFreelancerAsset(
  file: File,
  kind: "resume" | "avatar" | "screenshot",
  projectId?: string
): Promise<{ bucket: string; path: string; filename: string; url: string }> {
  const headers = await authHeaders();
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  if (projectId) form.append("projectId", projectId);

  const res = await fetch("/api/freelancer/upload", {
    method: "POST",
    headers,
    body: form,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Upload failed");
  }
  return data;
}

export async function deleteFreelancerAsset(
  bucket: "freelancer-resumes" | "freelancer-media",
  path: string
): Promise<void> {
  const headers = await authHeaders();
  const res = await fetch("/api/freelancer/upload", {
    method: "DELETE",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ bucket, path }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Unable to remove asset");
  }
}

export interface AdminFreelancerCounts {
  total: number;
  draft: number;
  pending_review: number;
  approved: number;
  rejected: number;
  suspended: number;
}

export async function fetchAdminFreelancers(filters: {
  q?: string;
  status?: FreelancerProfileStatus | "all";
  skill?: string;
  minExperience?: number;
}): Promise<{
  freelancers: FreelancerOnboardingProfile[];
  counts: AdminFreelancerCounts;
}> {
  const headers = await authHeaders();
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.skill) params.set("skill", filters.skill);
  if (filters.minExperience && filters.minExperience > 0) {
    params.set("minExperience", String(filters.minExperience));
  }

  const res = await fetch(`/api/admin/freelancers?${params.toString()}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Unable to load freelancer profiles");
  }
  return data;
}

export async function performAdminFreelancerAction(
  userId: string,
  payload:
    | { action: "approve"; notes?: string }
    | { action: "reject"; reason: string; notes?: string }
    | { action: "suspend"; reason: string }
    | { action: "reactivate"; notes?: string }
    | {
        action: "edit";
        profile: FreelancerOnboardingProfile;
        adminNotes?: string;
      }
): Promise<FreelancerOnboardingProfile> {
  const headers = await authHeaders();
  const res = await fetch(`/api/admin/freelancers/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Admin action failed");
  }
  return data.profile as FreelancerOnboardingProfile;
}
