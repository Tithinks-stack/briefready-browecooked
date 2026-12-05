import {
  initialDeveloperProjects,
  initialFreelancerProfile,
  initialInvitations,
  initialProposals,
  platformDirectoryUsers,
} from "@/data/mockDeveloperData";
import {
  initialActivityLog,
  initialClientAnnotations,
  initialDeveloperNotifications,
  initialMessageThreads,
  initialPreviews,
  initialScopeWatchRecords,
} from "@/data/mockReviewAndCommsData";
import { DEV_API_CONFIG } from "@/services/apiConfig";

/**
 * Developer Workspace Service Adapter
 *
 * Prepared to integrate with FastAPI endpoints & Supabase tables:
 * - GET/PATCH /api/v1/freelancers/me
 * - GET /api/v1/invitations & /api/v1/proposals
 * - POST /api/v1/proposals/{id}/accept | /decline
 * - GET/POST/PATCH /api/v1/projects/{id}/team, /milestones, /previews, /annotations
 * - POST /api/v1/scope-watch/classify & /change-requests/{id}/decision
 * - Supabase Realtime channels for messages & notifications
 */
export function loadDeveloperWorkspaceSnapshot() {
  return {
    profile: initialFreelancerProfile,
    invitations: initialInvitations,
    proposals: initialProposals,
    projects: initialDeveloperProjects,
    previews: initialPreviews,
    annotations: initialClientAnnotations,
    scopeWatch: initialScopeWatchRecords,
    threads: initialMessageThreads,
    notifications: initialDeveloperNotifications,
    activityLog: initialActivityLog,
    directoryUsers: platformDirectoryUsers,
    isMockMode: DEV_API_CONFIG.useMockFallback,
  };
}
