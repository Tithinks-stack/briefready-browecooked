import { z } from "zod";
import { FreelancerOnboardingProfile } from "@/types";

export const SKILL_CATEGORIES = [
  "Frontend & Design Systems",
  "Full-Stack Web",
  "Backend & APIs",
  "AI & Data Engineering",
  "Mobile Apps",
  "Product & UI/UX Design",
  "Cloud & DevOps",
  "FinTech & Compliance",
] as const;

export const SUGGESTED_SKILLS = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "Node.js",
  "Python",
  "FastAPI",
  "PostgreSQL",
  "Supabase",
  "GraphQL",
  "Figma",
  "Design Systems",
  "AWS",
  "Docker",
  "Stripe",
  "LLM Integration",
] as const;

export const PROJECT_CATEGORIES = [
  "Web Application",
  "SaaS Platform",
  "Design System",
  "AI / Automation Tool",
  "Mobile Application",
  "E-Commerce",
  "Internal Operations Tool",
  "API & Infrastructure",
] as const;

export const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"] as const;

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid URL starting with https:// or http://" }
  );

export const otherLinkSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1, "Link label is required").max(80),
  url: z
    .string()
    .trim()
    .url("Enter a valid URL starting with https:// or http://"),
});

export const projectScreenshotSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  path: z.string().min(1),
  url: z.string().min(1),
});

export const projectExperienceSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(2, "Project title is required").max(120),
  description: z.string().trim().min(10, "Provide a short description (10+ characters)").max(1500),
  technologies: z.array(z.string().trim().min(1)).min(1, "Add at least one technology"),
  role: z.string().trim().min(2, "Specify your role on this project").max(100),
  category: z.string().trim().min(2, "Select a project category").max(80),
  clientOrOrganization: z.string().trim().max(120).optional().default(""),
  liveUrl: optionalUrlSchema.optional().default(""),
  repositoryUrl: optionalUrlSchema.optional().default(""),
  screenshots: z.array(projectScreenshotSchema).optional().default([]),
});

export const freelancerDraftSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  professionalHeadline: z.string().trim().max(160).default(""),
  avatarUrl: z.string().optional(),
  avatarPath: z.string().optional(),
  contactEmail: z.string().trim().email("Enter a valid contact email"),
  shortBio: z.string().trim().max(2000).default(""),
  yearsOfExperience: z.coerce.number().int().min(0).max(60).default(0),
  currentRoleTitle: z.string().trim().max(120).optional().default(""),
  skills: z.array(z.string().trim().min(1)).default([]),
  skillCategories: z.array(z.string().trim().min(1)).default([]),
  resumeUrl: z.string().optional(),
  resumePath: z.string().optional(),
  resumeFilename: z.string().optional(),
  githubUrl: optionalUrlSchema.optional().default(""),
  portfolioUrl: optionalUrlSchema.optional().default(""),
  linkedinUrl: optionalUrlSchema.optional().default(""),
  otherLinks: z.array(otherLinkSchema).default([]),
  projects: z.array(projectExperienceSchema).default([]),
  pricingType: z.enum(["Hourly", "Fixed Project"]).default("Hourly"),
  startingRate: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().min(0).max(1000000).nullable()
  ),
  currency: z.string().trim().min(3).max(5).default("USD"),
});

export const freelancerSubmitSchema = freelancerDraftSchema
  .extend({
    fullName: z.string().trim().min(2, "Full name is required (min 2 characters)"),
    professionalHeadline: z
      .string()
      .trim()
      .min(6, "Add a clear professional headline (min 6 characters)"),
    shortBio: z.string().trim().min(30, "Write a short bio (at least 30 characters)"),
    yearsOfExperience: z.coerce.number().int().min(0).max(60),
    skills: z.array(z.string().trim().min(1)).min(1, "Add at least one skill tag"),
    skillCategories: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one skill category"),
    resumePath: z.string().trim().optional().default(""),
    resumeFilename: z.string().trim().optional().default(""),
    projects: z
      .array(projectExperienceSchema)
      .min(1, "Add at least one project experience entry"),
    startingRate: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z
        .number({ invalid_type_error: "Enter a valid starting rate" })
        .positive("Starting rate must be greater than 0")
    ),
  })
  .refine(
    (data) => Boolean(data.resumePath?.trim() || data.resumeUrl?.trim()),
    {
      message: "Upload your PDF resume before submitting",
      path: ["resumePath"],
    }
  )
  .refine(
    (data) =>
      Boolean(
        data.githubUrl?.trim() ||
          data.portfolioUrl?.trim() ||
          data.linkedinUrl?.trim() ||
          (data.otherLinks?.length || 0) > 0
      ),
    {
      message: "Provide at least one portfolio, GitHub, LinkedIn, or reference URL",
      path: ["portfolioUrl"],
    }
  );

export function computeFreelancerCompletion(
  profile: Partial<FreelancerOnboardingProfile>
): {
  percentage: number;
  missingItems: string[];
  sections: {
    personal: boolean;
    skills: boolean;
    resume: boolean;
    portfolio: boolean;
    projects: boolean;
    rate: boolean;
  };
} {
  const personal = Boolean(
    profile.fullName?.trim() &&
      profile.professionalHeadline?.trim() &&
      profile.contactEmail?.trim() &&
      (profile.shortBio?.trim().length || 0) >= 30
  );
  const skills = Boolean(
    (profile.skills?.length || 0) >= 1 && (profile.skillCategories?.length || 0) >= 1
  );
  const resume = Boolean(
    (profile.resumePath?.trim() && profile.resumeFilename?.trim()) ||
      profile.resumeUrl?.trim()
  );
  const portfolio = Boolean(
    profile.githubUrl?.trim() ||
      profile.portfolioUrl?.trim() ||
      profile.linkedinUrl?.trim() ||
      (profile.otherLinks?.length || 0) >= 1
  );
  const projects = Boolean((profile.projects?.length || 0) >= 1);
  const rate = Boolean(
    profile.pricingType &&
      profile.startingRate !== null &&
      profile.startingRate !== undefined &&
      Number(profile.startingRate) > 0 &&
      profile.currency?.trim()
  );

  const missingItems: string[] = [];
  if (!personal) missingItems.push("Personal & professional info (headline, email, 30+ char bio)");
  if (!skills) missingItems.push("At least 1 skill tag & 1 skill category");
  if (!resume) missingItems.push("PDF resume upload");
  if (!portfolio) missingItems.push("At least 1 link (GitHub, Portfolio, or LinkedIn)");
  if (!projects) missingItems.push("At least 1 project experience entry");
  if (!rate) missingItems.push("Starting rate & pricing type");

  const completedCount = [personal, skills, resume, portfolio, projects, rate].filter(
    Boolean
  ).length;

  return {
    percentage: Math.round((completedCount / 6) * 100),
    missingItems,
    sections: { personal, skills, resume, portfolio, projects, rate },
  };
}

export function createEmptyOnboardingProfile(
  userId = "",
  fullName = "",
  contactEmail = "",
  currentRoleTitle = ""
): FreelancerOnboardingProfile {
  return {
    userId,
    fullName,
    professionalHeadline: currentRoleTitle,
    contactEmail,
    shortBio: "",
    yearsOfExperience: 0,
    currentRoleTitle,
    skills: [],
    skillCategories: [],
    otherLinks: [],
    projects: [],
    pricingType: "Hourly",
    startingRate: null,
    currency: "USD",
    status: "draft",
    profileCompletion: 0,
  };
}
