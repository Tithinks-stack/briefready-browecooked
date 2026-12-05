import { initialClientProfile, initialProjects, mockFreelancers } from "@/data/mockClientData";
import {
  initialActivityFeed,
  initialAnnotations,
  initialConversations,
  initialNotifications,
  mockScreenshots,
} from "@/data/mockCollaborationData";
import { API_CONFIG } from "@/services/apiConfig";
import {
  ActivityEvent,
  AppNotification,
  ClientProfile,
  Conversation,
  FreelancerCandidate,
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

/**
 * Fetches initial workspace data.
 * Currently backed by structured mock datasets; ready to swap for FastAPI + Supabase queries.
 */
export function loadInitialWorkspaceData(): ClientWorkspaceSnapshot {
  return {
    profile: initialClientProfile,
    projects: initialProjects,
    freelancers: mockFreelancers,
    screenshots: mockScreenshots,
    annotations: initialAnnotations,
    conversations: initialConversations,
    notifications: initialNotifications,
    activityFeed: initialActivityFeed,
    isMockMode: API_CONFIG.useMockServices,
  };
}
