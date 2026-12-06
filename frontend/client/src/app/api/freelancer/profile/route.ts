import { NextRequest, NextResponse } from "next/server";
import { SupabaseClient } from "@supabase/supabase-js";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import {
  computeFreelancerCompletion,
  createEmptyOnboardingProfile,
  freelancerDraftSchema,
  freelancerSubmitSchema,
} from "@/lib/freelancerOnboarding";
import {
  FreelancerOnboardingProfile,
  FreelancerProjectExperience,
} from "@/types";

export function mapDbRowsToOnboardingProfile(
  row: Record<string, unknown>,
  projectRows: Record<string, unknown>[],
  signedResumeUrl?: string
): FreelancerOnboardingProfile {
  const projects: FreelancerProjectExperience[] = projectRows.map((p) => ({
    id: String(p.id),
    title: String(p.title || ""),
    description: String(p.description || ""),
    technologies: Array.isArray(p.technologies) ? p.technologies.map(String) : [],
    role: String(p.role || ""),
    category: String(p.category || ""),
    clientOrOrganization: p.client_or_organization
      ? String(p.client_or_organization)
      : "",
    liveUrl: p.live_url ? String(p.live_url) : "",
    repositoryUrl: p.repository_url ? String(p.repository_url) : "",
    screenshots: Array.isArray(p.screenshots)
      ? (p.screenshots as FreelancerProjectExperience["screenshots"])
      : [],
  }));

  return {
    userId: String(row.user_id),
    fullName: String(row.full_name || ""),
    professionalHeadline: String(row.professional_headline || ""),
    avatarUrl: undefined,   
    avatarPath: row.avatar_path ? String(row.avatar_path) : undefined,
    contactEmail: String(row.contact_email || ""),
    shortBio: String(row.short_bio || ""),
    yearsOfExperience: Number(row.years_of_experience ?? 0),
    currentRoleTitle: row.current_role_title
      ? String(row.current_role_title)
      : undefined,
    skills: Array.isArray(row.skills) ? row.skills.map(String) : [],
    skillCategories: Array.isArray(row.skill_categories)
      ? row.skill_categories.map(String)
      : [],
    resumeUrl: signedResumeUrl || (row.resume_url ? String(row.resume_url) : undefined),
    resumePath: row.resume_path ? String(row.resume_path) : undefined,
    resumeFilename: row.resume_filename ? String(row.resume_filename) : undefined,
    githubUrl: row.github_url ? String(row.github_url) : "",
    portfolioUrl: row.portfolio_url ? String(row.portfolio_url) : "",
    linkedinUrl: row.linkedin_url ? String(row.linkedin_url) : "",
    otherLinks: Array.isArray(row.other_links)
      ? (row.other_links as FreelancerOnboardingProfile["otherLinks"])
      : [],
    projects,
    pricingType:
      row.pricing_type === "Fixed Project" ? "Fixed Project" : "Hourly",
    startingRate:
      row.starting_rate !== null && row.starting_rate !== undefined
        ? Number(row.starting_rate)
        : null,
    currency: String(row.currency || "USD"),
    status: (row.status as FreelancerOnboardingProfile["status"]) || "draft",
    rejectionReason: row.rejection_reason
      ? String(row.rejection_reason)
      : undefined,
    suspensionReason: row.suspension_reason
      ? String(row.suspension_reason)
      : undefined,
    adminNotes: row.admin_notes ? String(row.admin_notes) : undefined,
    profileCompletion: Number(row.profile_completion ?? 0),
    submittedAt: row.submitted_at ? String(row.submitted_at) : undefined,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : undefined,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function createResumeSignedUrl(
  client: SupabaseClient,
  resumePath?: string | null
): Promise<string | undefined> {
  if (!resumePath) return undefined;
  const { data } = await client.storage
    .from("freelancer-resumes")
    .createSignedUrl(resumePath, 3600);
  return data?.signedUrl || undefined;
}

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  const db = adminClient || userClient;

  if (user.role !== "freelancer" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Only freelancer accounts can access freelancer onboarding" },
      { status: 403 }
    );
  }

  const { data: profileRow, error: profileErr } = await db
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileErr) {
    return NextResponse.json({ error: profileErr.message }, { status: 500 });
  }

  if (!profileRow) {
    const empty = createEmptyOnboardingProfile(
      user.id,
      user.fullName,
      user.email,
      user.professionalTitle || ""
    );
    empty.shortBio = user.bio || "";
    const { percentage } = computeFreelancerCompletion(empty);
    empty.profileCompletion = percentage;
    return NextResponse.json({ profile: empty });
  }

  const { data: projectRows, error: projErr } = await db
    .from("freelancer_projects")
    .select("*")
    .eq("freelancer_user_id", user.id)
    .order("display_order", { ascending: true });

  if (projErr) {
    return NextResponse.json({ error: projErr.message }, { status: 500 });
  }

  const signedResumeUrl = await createResumeSignedUrl(
    db,
    profileRow.resume_path as string | null
  );

  return NextResponse.json({
    profile: mapDbRowsToOnboardingProfile(
      profileRow,
      projectRows || [],
      signedResumeUrl
    ),
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  if (user.role !== "freelancer") {
    return NextResponse.json(
      { error: "Only freelancer accounts can update their onboarding profile" },
      { status: 403 }
    );
  }

  let body: { action?: "save_draft" | "submit_review"; profile?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const action = body.action === "submit_review" ? "submit_review" : "save_draft";
  const schema =
    action === "submit_review" ? freelancerSubmitSchema : freelancerDraftSchema;

  const parsed = schema.safeParse(body.profile);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Validation failed",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const db = adminClient || userClient;

  // Check existing status so suspended accounts cannot self-modify
  const { data: existingRow } = await db
    .from("freelancer_profiles")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingRow?.status === "suspended") {
    return NextResponse.json(
      { error: "Your profile is currently suspended. Contact an administrator." },
      { status: 403 }
    );
  }

  const data = parsed.data;
  const nextStatus = action === "submit_review" ? "pending_review" : "draft";
  const completion = computeFreelancerCompletion({
    ...data,
    userId: user.id,
    status: nextStatus,
  });

  const nowIso = new Date().toISOString();

  const upsertPayload = {
    user_id: user.id,
    full_name: data.fullName,
    professional_headline: data.professionalHeadline,
    // avatar_url: data.avatarUrl || null,
    avatar_path: data.avatarPath || null,
    contact_email: data.contactEmail,
    short_bio: data.shortBio,
    years_of_experience: data.yearsOfExperience,
    current_role_title: data.currentRoleTitle || null,
    skills: data.skills,
    skill_categories: data.skillCategories,
    resume_url: data.resumeUrl || null,
    resume_path: data.resumePath || null,
    resume_filename: data.resumeFilename || null,
    github_url: data.githubUrl || null,
    portfolio_url: data.portfolioUrl || null,
    linkedin_url: data.linkedinUrl || null,
    other_links: data.otherLinks,
    pricing_type: data.pricingType,
    starting_rate: data.startingRate,
    currency: data.currency,
    status: nextStatus,
    profile_completion: completion.percentage,
    submitted_at: action === "submit_review" ? nowIso : undefined,
    updated_at: nowIso,
  };

  // Use user-scoped client so RLS + DB governance triggers always apply
  const { error: upsertErr } = await userClient
    .from("freelancer_profiles")
    .upsert(upsertPayload, { onConflict: "user_id" });

  if (upsertErr) {
    return NextResponse.json({ error: upsertErr.message }, { status: 500 });
  }

  // Sync projects (replace owner's project list atomically)
  const { error: delProjErr } = await userClient
    .from("freelancer_projects")
    .delete()
    .eq("freelancer_user_id", user.id);

  if (delProjErr) {
    return NextResponse.json({ error: delProjErr.message }, { status: 500 });
  }

  if (data.projects.length > 0) {
    const projectInserts = data.projects.map((p, index) => ({
      id: p.id,
      freelancer_user_id: user.id,
      title: p.title,
      description: p.description,
      technologies: p.technologies,
      role: p.role,
      category: p.category,
      client_or_organization: p.clientOrOrganization || null,
      live_url: p.liveUrl || null,
      repository_url: p.repositoryUrl || null,
      screenshots: p.screenshots || [],
      display_order: index,
    }));

    const { error: insProjErr } = await userClient
      .from("freelancer_projects")
      .insert(projectInserts);

    if (insProjErr) {
      return NextResponse.json({ error: insProjErr.message }, { status: 500 });
    }
  }

  // Keep top-level public.profiles metadata synced (onboarded remains false until admin approves)
  await userClient
    .from("profiles")
    .update({
      full_name: data.fullName,
      professional_title: data.professionalHeadline || data.currentRoleTitle || null,
      bio: data.shortBio,
      onboarded: false,
      updated_at: nowIso,
    })
    .eq("id", user.id);

  // Return refreshed record with signed URL
  const { data: refreshedRow } = await db
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  const { data: refreshedProjects } = await db
    .from("freelancer_projects")
    .select("*")
    .eq("freelancer_user_id", user.id)
    .order("display_order", { ascending: true });

  const signedResumeUrl = await createResumeSignedUrl(
    db,
    refreshedRow?.resume_path as string | null
  );

  return NextResponse.json({
    profile: mapDbRowsToOnboardingProfile(
      refreshedRow || upsertPayload,
      refreshedProjects || [],
      signedResumeUrl
    ),
  });
}
