import { API_CONFIG } from "@/services/apiConfig";
import {
  ActivityEvent,
  AppNotification,
  ClientProfile,
  Conversation,
  FreelancerCandidate,
  FreelancerProfile,
  Project,
  ReviewScreenshot,
  VisualAnnotation,
} from "@/types";

export interface ClientWorkspaceSnapshot {
  profile: ClientProfile;
  projects: Project[];
  freelancers: FreelancerCandidate[];
  screenshots: ReviewScreenshot[];
  annotations: VisualAnnotation[];
  conversations: Conversation[];
  notifications: AppNotification[];
  activityFeed: ActivityEvent[];
  isMockMode: boolean;
}

export function createEmptyClientProfile(
  overrides: Partial<ClientProfile> = {}
): ClientProfile {
  return {
    id: "",
    name: "",
    email: "",
    role: "Client",
    company: "",
    industry: "",
    teamSize: "",
    timezone: "UTC",
    preferredCadence: "Weekly milestone review",
    bio: "",
    onboarded: true,
    notificationPreferences: {
      milestoneUpdates: true,
      annotationActivity: true,
      freelancerResponses: true,
      scopeAlerts: true,
      weeklyDigest: false,
    },
    privacySettings: {
      shareCompanyNameInShortlist: false,
      requireNdaBeforeBriefAccess: true,
      allowAiBriefSuggestions: true,
    },
    ...overrides,
  };
}

export function createEmptyFreelancerProfile(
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
    projectsAccepted: 0,
    projectsFinishedAllApproved: 0,
    rating: null,
    ratingCount: 0,
    ...overrides,
  };
}

/**
 * Starts every new or existing user with a completely clean workspace
 * until live records are fetched from Supabase or created by the user.
 */
export function loadInitialWorkspaceData(): ClientWorkspaceSnapshot {
  return {
    profile: createEmptyClientProfile(),
    projects: [],
    freelancers: [],
    screenshots: [],
    annotations: [],
    conversations: [],
    notifications: [],
    activityFeed: [],
    isMockMode: API_CONFIG.useMockServices,
  };
}
