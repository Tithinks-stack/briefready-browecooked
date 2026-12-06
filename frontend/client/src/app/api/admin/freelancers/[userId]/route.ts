import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/supabaseServer";
import {
  computeFreelancerCompletion,
  freelancerDraftSchema,
} from "@/lib/freelancerOnboarding";
import {
  createResumeSignedUrl,
  mapDbRowsToOnboardingProfile,
} from "@/app/api/freelancer/profile/route";

const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    notes: z.string().max(1000).optional(),
  }),
  z.object({
    action: z.literal("reject"),
    reason: z.string().trim().min(5, "A rejection reason is required (min 5 characters)").max(1500),
    notes: z.string().max(1000).optional(),
  }),
  z.object({
    action: z.literal("suspend"),
    reason: z.string().trim().min(5, "Provide a suspension reason (min 5 characters)").max(1500),
  }),
  z.object({
    action: z.literal("reactivate"),
    notes: z.string().max(1000).optional(),
  }),
  z.object({
    action: z.literal("edit"),
    profile: freelancerDraftSchema,
    adminNotes: z.string().max(1000).optional(),
  }),
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) return auth.response;

  const { userId } = await context.params;
  if (!userId) {
    return NextResponse.json({ error: "Freelancer userId is required" }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = adminActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid admin request" },
      { status: 400 }
    );
  }

  const { dbClient, user: adminUser } = auth;
  const nowIso = new Date().toISOString();

  const { data: existing, error: fetchErr } = await dbClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchErr) {
    return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Freelancer profile not found" }, { status: 404 });
  }

  const payload = parsed.data;
  let auditAction: "approved" | "rejected" | "suspended" | "reactivated" | "edited" = "edited";
  let auditReason: string | null = null;

  if (payload.action === "approve") {
    auditAction = "approved";
    const { error: updErr } = await dbClient
      .from("freelancer_profiles")
      .update({
        status: "approved",
        rejection_reason: null,
        suspension_reason: null,
        admin_notes: payload.notes ?? existing.admin_notes,
        reviewed_at: nowIso,
        reviewed_by: adminUser.id,
        updated_at: nowIso,
      })
      .eq("user_id", userId);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    await dbClient
      .from("profiles")
      .update({ onboarded: true, updated_at: nowIso })
      .eq("id", userId);
  } else if (payload.action === "reject") {
    auditAction = "rejected";
    auditReason = payload.reason;
    const { error: updErr } = await dbClient
      .from("freelancer_profiles")
      .update({
        status: "rejected",
        rejection_reason: payload.reason,
        admin_notes: payload.notes ?? existing.admin_notes,
        reviewed_at: nowIso,
        reviewed_by: adminUser.id,
        updated_at: nowIso,
      })
      .eq("user_id", userId);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    await dbClient
      .from("profiles")
      .update({ onboarded: false, updated_at: nowIso })
      .eq("id", userId);
  } else if (payload.action === "suspend") {
    auditAction = "suspended";
    auditReason = payload.reason;
    const { error: updErr } = await dbClient
      .from("freelancer_profiles")
      .update({
        status: "suspended",
        suspension_reason: payload.reason,
        reviewed_at: nowIso,
        reviewed_by: adminUser.id,
        updated_at: nowIso,
      })
      .eq("user_id", userId);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    await dbClient
      .from("profiles")
      .update({ onboarded: false, updated_at: nowIso })
      .eq("id", userId);
  } else if (payload.action === "reactivate") {
    auditAction = "reactivated";
    const { error: updErr } = await dbClient
      .from("freelancer_profiles")
      .update({
        status: "approved",
        suspension_reason: null,
        rejection_reason: null,
        admin_notes: payload.notes ?? existing.admin_notes,
        reviewed_at: nowIso,
        reviewed_by: adminUser.id,
        updated_at: nowIso,
      })
      .eq("user_id", userId);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    await dbClient
      .from("profiles")
      .update({ onboarded: true, updated_at: nowIso })
      .eq("id", userId);
  } else if (payload.action === "edit") {
    auditAction = "edited";
    const p = payload.profile;
    const completion = computeFreelancerCompletion({
      ...p,
      userId,
    });

    const { error: updErr } = await dbClient
      .from("freelancer_profiles")
      .update({
        full_name: p.fullName,
        professional_headline: p.professionalHeadline,
        avatar_url: p.avatarUrl || null,
        avatar_path: p.avatarPath || null,
        contact_email: p.contactEmail,
        short_bio: p.shortBio,
        years_of_experience: p.yearsOfExperience,
        current_role_title: p.currentRoleTitle || null,
        skills: p.skills,
        skill_categories: p.skillCategories,
        resume_url: p.resumeUrl || null,
        resume_path: p.resumePath || null,
        resume_filename: p.resumeFilename || null,
        github_url: p.githubUrl || null,
        portfolio_url: p.portfolioUrl || null,
        linkedin_url: p.linkedinUrl || null,
        other_links: p.otherLinks,
        pricing_type: p.pricingType,
        starting_rate: p.startingRate,
        currency: p.currency,
        admin_notes: payload.adminNotes ?? existing.admin_notes,
        profile_completion: completion.percentage,
        updated_at: nowIso,
      })
      .eq("user_id", userId);

    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    await dbClient
      .from("freelancer_projects")
      .delete()
      .eq("freelancer_user_id", userId);

    if (p.projects.length > 0) {
      await dbClient.from("freelancer_projects").insert(
        p.projects.map((proj, idx) => ({
          id: proj.id,
          freelancer_user_id: userId,
          title: proj.title,
          description: proj.description,
          technologies: proj.technologies,
          role: proj.role,
          category: proj.category,
          client_or_organization: proj.clientOrOrganization || null,
          live_url: proj.liveUrl || null,
          repository_url: proj.repositoryUrl || null,
          screenshots: proj.screenshots || [],
          display_order: idx,
        }))
      );
    }

    await dbClient
      .from("profiles")
      .update({
        full_name: p.fullName,
        professional_title: p.professionalHeadline || p.currentRoleTitle || null,
        bio: p.shortBio,
        updated_at: nowIso,
      })
      .eq("id", userId);
  }

  await dbClient.from("freelancer_admin_audit_logs").insert({
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    freelancer_user_id: userId,
    admin_user_id: adminUser.id,
    action: auditAction,
    reason: auditReason,
  });

  const { data: updatedRow } = await dbClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  const { data: updatedProjects } = await dbClient
    .from("freelancer_projects")
    .select("*")
    .eq("freelancer_user_id", userId)
    .order("display_order", { ascending: true });

  const signedResumeUrl = await createResumeSignedUrl(
    dbClient,
    updatedRow?.resume_path as string | null
  );

  return NextResponse.json({
    profile: mapDbRowsToOnboardingProfile(
      updatedRow || existing,
      updatedProjects || [],
      signedResumeUrl
    ),
  });
}
