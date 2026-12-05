import { FreelancerProfile } from "@/types";

export const initialFreelancerProfile: FreelancerProfile = {
  id: "demo-freelancer-marcus",
  fullName: "Marcus Lindqvist",
  title: "Principal Product Engineer · Next.js & FinTech UI",
  avatarColor: "from-indigo-400 to-violet-500",
  bio: "Former staff frontend architect specializing in multi-entity B2B SaaS portals, gated delivery systems, and accessible dark-mode design systems. Focused on crisp scope alignment and rapid visual signoffs.",
  skills: [
    "Next.js",
    "TypeScript",
    "Tailwind CSS",
    "shadcn/ui",
    "FastAPI",
    "Supabase",
    "Design Systems",
    "Data Visualization",
  ],
  specializations: [
    "B2B FinTech Portals",
    "Design Token Architecture",
    "Compliance & RBAC Flows",
  ],
  experienceLevel: "Staff / Principal",
  portfolioLinks: [
    {
      id: "pf-1",
      title: "NordicLedger Treasury Workspace",
      url: "https://portfolio.example.com/nordicledger",
      category: "FinTech SaaS",
    },
    {
      id: "pf-2",
      title: "Midnight UI Token Kit (Open Spec)",
      url: "https://github.com/example/midnight-tokens",
      category: "Design System",
    },
  ],
  contactEmail: "marcus.lindqvist@studio-nord.dev",
  emailVerified: true,
  preferredCategories: [
    "Web Application · FinTech SaaS",
    "Design System · UI Engineering",
    "Enterprise Portal · Workflow",
  ],
  availability: "Available",
  timezone: "CET (UTC+1)",
  responseTime: "Avg. 1.5 hrs",
  onboarded: true,
  projectsAccepted: 32,
  projectsFinishedAllApproved: 31,
  rating: 4.96,
  ratingCount: 42,
};
