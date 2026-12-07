import { SupabaseClient } from "@supabase/supabase-js";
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
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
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
