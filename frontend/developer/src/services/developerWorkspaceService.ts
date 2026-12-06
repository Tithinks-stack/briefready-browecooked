import { DEV_API_CONFIG } from "@/services/apiConfig";
import {
  ClientAnnotation,
  DeveloperNotification,
  DeveloperProposal,
  FreelancerProfile,
  MessageThread,
  ProjectInvitation,
  ReviewPreviewAsset,
  ScopeWatchRecord,
  SpecialistProject,
  TeamMember,
  WorkspaceActivityItem,
} from "@/types";

export type DirectoryUserSummary = Omit<
  TeamMember,
  "assignedPhases" | "assignedTasks" | "progressPct"
>;

export function createEmptyDeveloperProfile(
  overrides: Partial<FreelancerProfile> = {}
): FreelancerProfile {
  return {
    id: "",
    fullName: "",
    title: "",
    avatarColor: "from-indigo-400 to-violet-500",
    bio: "",
    skills: [],
    specializations: [],
    experienceLevel: "Senior",
    portfolioLinks: [],
    contactEmail: "",
    emailVerified: false,
    preferredCategories: [],
    availability: "Available",
    timezone: "UTC",
    responseTime: "",
    onboarded: false,
    activeRole: "freelancer",
    projectsAccepted: 0,
    projectsFinishedAllApproved: 0,
    rating: null,
    ratingCount: 0,
    notificationPreferences: {
      invitations: true,
      proposalUpdates: true,
      annotationAlerts: true,
      scopeWatchAlerts: true,
      milestoneFeedback: true,
    },
    privacySettings: {
      showAvailabilityInShortlist: true,
      shareTimezoneWithClients: true,
      discloseAiDraftingUsage: true,
    },
    ...overrides,
  };
}

/**
 * Starts every new or existing developer workspace completely clean
 * with zero preloaded static or demo data.
 */
export function loadDeveloperWorkspaceSnapshot() {
  return {
    profile: createEmptyDeveloperProfile(),
    invitations: [] as ProjectInvitation[],
    proposals: [] as DeveloperProposal[],
    projects: [] as SpecialistProject[],
    previews: [] as ReviewPreviewAsset[],
    annotations: [] as ClientAnnotation[],
    scopeWatch: [] as ScopeWatchRecord[],
    threads: [] as MessageThread[],
    notifications: [] as DeveloperNotification[],
    activityLog: [] as WorkspaceActivityItem[],
    directoryUsers: [] as DirectoryUserSummary[],
    isMockMode: DEV_API_CONFIG.useMockFallback,
  };
}
