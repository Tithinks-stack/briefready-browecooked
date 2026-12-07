import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import {
  computeFreelancerCompletion,
  createEmptyOnboardingProfile,
  freelancerDraftSchema,
  freelancerSubmitSchema,
} from "@/lib/freelancerOnboarding";
import {
  createResumeSignedUrl,
  mapDbRowsToOnboardingProfile,
} from "@/lib/freelancerProfileMapper";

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
