import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import {
  FreelancerCandidate,
  FreelancerOtherLink,
  FreelancerProfileStatus,
  FreelancerProjectExperience,
  PricingType,
} from "@/types";

const AVATAR_GRADIENTS = [
  "from-indigo-400 to-violet-500",
  "from-violet-400 to-emerald-400",
  "from-sky-400 to-indigo-500",
  "from-emerald-400 to-cyan-500",
];

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  if (user.role !== "client" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Only client or admin accounts can browse registered freelancers" },
      { status: 403 }
    );
  }

  const db = adminClient || userClient;

  const [profilesRes, fpRes, fpProjectsRes, projStatsRes] = await Promise.all([
    db
      .from("profiles")
      .select("id, email, full_name, company, professional_title, avatar_color, timezone, bio, created_at")
      .eq("role", "freelancer")
      .eq("is_demo", false)
      .order("created_at", { ascending: false }),
    db
      .from("freelancer_profiles")
      .select("*")
      .order("updated_at", { ascending: false }),
    db
      .from("freelancer_projects")
      .select("*")
      .order("display_order", { ascending: true }),
    db
      .from("projects")
      .select("id, status, lead_freelancer_id")
      .eq("is_demo", false)
      .not("lead_freelancer_id", "is", null),
  ]);

  if (profilesRes.error) {
    return NextResponse.json({ error: profilesRes.error.message }, { status: 500 });
  }

  const fpByUserId = new Map<string, Record<string, unknown>>();
  for (const row of (fpRes.data as Record<string, unknown>[]) || []) {
    fpByUserId.set(String(row.user_id), row);
  }

  const portfolioByUserId = new Map<string, FreelancerProjectExperience[]>();
  for (const p of (fpProjectsRes.data as Record<string, unknown>[]) || []) {
    const owner = String(p.freelancer_user_id);
    const list = portfolioByUserId.get(owner) || [];
    list.push({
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
    });
    portfolioByUserId.set(owner, list);
  }

  const completedCounts = new Map<string, number>();
  const assignedCounts = new Map<string, number>();
  for (const proj of (projStatsRes.data as Record<string, unknown>[]) || []) {
    const fid = proj.lead_freelancer_id ? String(proj.lead_freelancer_id) : "";
    if (!fid) continue;
    assignedCounts.set(fid, (assignedCounts.get(fid) || 0) + 1);
    if (proj.status === "completed") {
      completedCounts.set(fid, (completedCounts.get(fid) || 0) + 1);
    }
  }

  const profileRows = (profilesRes.data as Record<string, unknown>[]) || [];
  const candidates: FreelancerCandidate[] = [];

  profileRows.forEach((pRow, idx) => {
    const userId = String(pRow.id);
    const fp = fpByUserId.get(userId);
    const rawStatus = fp?.status
      ? (String(fp.status) as FreelancerProfileStatus)
      : "registered";

    if (rawStatus === "suspended" || rawStatus === "rejected") {
      return;
    }

    const skills = Array.isArray(fp?.skills) ? fp.skills.map(String) : [];
    const skillCategories = Array.isArray(fp?.skill_categories)
      ? fp.skill_categories.map(String)
      : [];
    const years = Number(fp?.years_of_experience ?? 0);
    const portfolioProjects = portfolioByUserId.get(userId) || [];
    const otherLinks: FreelancerOtherLink[] = Array.isArray(fp?.other_links)
      ? (fp.other_links as { id?: string; label?: string; url?: string }[]).map((l, i) => ({
          id: l.id || `link-${i}`,
          label: l.label || "Link",
          url: l.url || "",
        }))
      : [];

    const name = String(
      fp?.full_name || pRow.full_name || (pRow.email as string)?.split("@")[0] || "Freelancer"
    );
    const title = String(
      fp?.professional_headline ||
        fp?.current_role_title ||
        pRow.professional_title ||
        "Registered Freelancer"
    );
    const bio = String(fp?.short_bio || pRow.bio || "");
    const pricingType: PricingType =
      fp?.pricing_type === "Fixed Project" ? "Fixed Project" : "Hourly";
    const startingRate =
      fp?.starting_rate !== null && fp?.starting_rate !== undefined
        ? Number(fp.starting_rate)
        : null;
    const currency = String(fp?.currency || "USD");

    const completed = completedCounts.get(userId) || 0;
    const assigned = assignedCounts.get(userId) || 0;
    const completionRatio =
      assigned > 0 ? Math.round((completed / assigned) * 100) : 100;

    const statusBonus = rawStatus === "approved" ? 12 : rawStatus === "pending_review" ? 6 : 2;
    const matchScore = Math.min(
      99,
      70 + statusBonus + Math.min(years, 8) + Math.min(skills.length, 6) + Math.min(portfolioProjects.length * 2, 4)
    );

    const statusLabel =
      rawStatus === "approved"
        ? "Verified & Approved Specialist"
        : rawStatus === "pending_review"
          ? "Registered · Profile Under Review"
          : "Registered Freelancer";

    candidates.push({
      id: userId,
      name,
      email: String(fp?.contact_email || pRow.email || ""),
      title,
      avatarColor:
        (pRow.avatar_color as string | undefined) ||
        AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length],
      avatarUrl: fp?.avatar_url ? String(fp.avatar_url) : undefined,
      location: pRow.company ? String(pRow.company) : "Remote",
      timezone: String(pRow.timezone || "UTC"),
      skills: skills.length > 0 ? skills : skillCategories,
      skillCategories,
      rating: 5.0,
      ratingCount: completed,
      completionRatio,
      projectsCompleted: completed,
      shortIntro:
        bio ||
        `${name} is a registered specialist on BriefReady${title ? ` (${title})` : ""}.`,
      availability: assigned > 2 ? "Limited Capacity" : "Available",
      responseTime: statusLabel,
      matchScore,
      matchExplanation:
        skillCategories.length > 0
          ? `${statusLabel} specializing in ${skillCategories.slice(0, 3).join(", ")}.`
          : `${statusLabel} available for direct project appointment.`,
      profileStatus: rawStatus,
      yearsOfExperience: years,
      currentRoleTitle: fp?.current_role_title
        ? String(fp.current_role_title)
        : pRow.professional_title
          ? String(pRow.professional_title)
          : undefined,
      pricingType,
      startingRate,
      currency,
      githubUrl: fp?.github_url ? String(fp.github_url) : undefined,
      portfolioUrl: fp?.portfolio_url ? String(fp.portfolio_url) : undefined,
      linkedinUrl: fp?.linkedin_url ? String(fp.linkedin_url) : undefined,
      otherLinks,
      resumeFilename: fp?.resume_filename ? String(fp.resume_filename) : undefined,
      portfolioProjects,
      tailoredProposal: {
        summary:
          bio ||
          "Available to review your project requirements, confirm milestones, and begin structured delivery.",
        proposedApproach:
          skillCategories.length > 0
            ? skillCategories.slice(0, 3)
            : ["Confirmed brief review", "Milestone-gated delivery", "Visual preview signoff"],
        estimatedTimeline:
          startingRate !== null
            ? `${pricingType} · ${currency} ${startingRate}`
            : "Flexible sprint cadence",
        firstMilestoneFocus: "Architecture & confirmed brief foundation",
      },
      invitationStatus: "pending",
    });
  });

  return NextResponse.json({ freelancers: candidates });
}
