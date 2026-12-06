import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/supabaseServer";
import {
  createResumeSignedUrl,
  mapDbRowsToOnboardingProfile,
} from "@/app/api/freelancer/profile/route";

export async function GET(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) return auth.response;

  const { dbClient } = auth;
  const searchParams = req.nextUrl.searchParams;
  const query = (searchParams.get("q") || "").trim().toLowerCase();
  const statusFilter = (searchParams.get("status") || "all").trim();
  const skillFilter = (searchParams.get("skill") || "").trim().toLowerCase();
  const minExpParam = searchParams.get("minExperience");
  const minExp = minExpParam ? Number(minExpParam) : 0;

  const { data: rows, error } = await dbClient
    .from("freelancer_profiles")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: projectRows, error: projErr } = await dbClient
    .from("freelancer_projects")
    .select("*")
    .order("display_order", { ascending: true });

  if (projErr) {
    return NextResponse.json({ error: projErr.message }, { status: 500 });
  }

  const projectsByOwner = new Map<string, Record<string, unknown>[]>();
  for (const proj of projectRows || []) {
    const owner = String(proj.freelancer_user_id);
    const list = projectsByOwner.get(owner) || [];
    list.push(proj);
    projectsByOwner.set(owner, list);
  }

  const mapped = await Promise.all(
    (rows || []).map(async (row) => {
      const signedResumeUrl = await createResumeSignedUrl(
        dbClient,
        row.resume_path as string | null
      );
      return mapDbRowsToOnboardingProfile(
        row,
        projectsByOwner.get(String(row.user_id)) || [],
        signedResumeUrl
      );
    })
  );

  const counts = {
    total: mapped.length,
    draft: mapped.filter((p) => p.status === "draft").length,
    pending_review: mapped.filter((p) => p.status === "pending_review").length,
    approved: mapped.filter((p) => p.status === "approved").length,
    rejected: mapped.filter((p) => p.status === "rejected").length,
    suspended: mapped.filter((p) => p.status === "suspended").length,
  };

  const filtered = mapped.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (Number.isFinite(minExp) && minExp > 0 && p.yearsOfExperience < minExp) {
      return false;
    }
    if (
      skillFilter &&
      !p.skills.some((s) => s.toLowerCase().includes(skillFilter)) &&
      !p.skillCategories.some((c) => c.toLowerCase().includes(skillFilter))
    ) {
      return false;
    }
    if (query) {
      const hay = [
        p.fullName,
        p.professionalHeadline,
        p.contactEmail,
        p.currentRoleTitle || "",
        ...p.skills,
        ...p.skillCategories,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  return NextResponse.json({
    freelancers: filtered,
    counts,
  });
}
