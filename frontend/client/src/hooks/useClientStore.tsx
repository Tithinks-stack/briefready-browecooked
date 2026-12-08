"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  applyClarificationAnswerToProject,
  generateMockAnnotationInterpretation,
  reanalyzeEditedProjectBrief,
  runMockBriefAnalysis,
} from "@/services/briefAnalysisService";
import {
  createEmptyClientProfile,
  createEmptyFreelancerProfile,
  loadInitialWorkspaceData,
} from "@/services/clientWorkspaceService";
import {
  apiAppointFreelancer,
  apiEnsureConversation,
  apiFetchMessagesAndContacts,
  apiLogFreelancerProgress,
  apiMarkConversationRead,
  apiMessageAction,
  apiRespondToAppointment,
  apiSendMessage,
  apiToggleShortlist,
  fetchDynamicWorkspaceFromSupabase,
  PersistenceBackend,
  syncActivityToSupabase,
  syncAnnotationToSupabase,
  syncClientProfileToSupabase,
  syncMarkNotificationReadInSupabase,
  syncMessageToSupabase,
  syncMilestoneToSupabase,
  syncNotificationToSupabase,
  syncPreviewToSupabase,
  syncProjectToSupabase,
} from "@/services/mvpPersistenceService";
import {
  getSupabaseClient,
  isSupabaseConfigured,
  supabaseGetActiveSession,
  supabaseGetFastCachedSession,
  supabaseSignOut,
} from "@/services/supabaseClient";
import {
  ActivityEvent,
  AnnotationShape,
  AnnotationStatus,
  AppNotification,
  AuthSession,
  ChatContact,
  ChatMessage,
  ClientProfile,
  Conversation,
  FreelancerCandidate,
  FreelancerProfile,
  FreelancerProgressUpdate,
  Milestone,
  MilestoneStatus,
  ProgressHealth,
  Project,
  ProjectAttachment,
  ProjectReference,
  ReviewScreenshot,
  UserRole,
  VisualAnnotation,
} from "@/types";

export interface NewProjectDraftInput {
  title: string;
  category: string;
  originalBriefText: string;
  expectedDeliverables: string[];
  technicalConstraints: string[];
  targetStartDate: string;
  targetEndDate: string;
  cadence: string;
  references: ProjectReference[];
  attachments: ProjectAttachment[];
}

export interface AttachPreviewInput {
  projectId: string;
  milestoneId: string;
  title: string;
  version: string;
  imageUrl: string;
  livePreviewUrl?: string;
  viewport?: string;
  kind?: "screenshot" | "image" | "preview-file";
}

export interface CreateMilestoneInput {
  phaseNumber: number;
  phaseTitle: string;
  title: string;
  description: string;
  assignedSpecialist: string;
  dueDate: string;
  deliverables: string[];
}

interface ClientStoreContextValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  isMockMode: boolean;
  supabaseConfigured: boolean;
  persistenceBackend: PersistenceBackend;
  authSession: AuthSession | null;
  profile: ClientProfile;
  freelancerProfile: FreelancerProfile;
  projects: Project[];
  freelancers: FreelancerCandidate[];
  screenshots: ReviewScreenshot[];
  annotations: VisualAnnotation[];
  conversations: Conversation[];
  chatContacts: ChatContact[];
  notifications: AppNotification[];
  activityFeed: ActivityEvent[];

  enterDemoSession: (role: UserRole) => AuthSession;
  switchDemoPersona: (role: UserRole) => AuthSession | null;
  setAuthenticatedSession: (session: AuthSession) => Promise<void>;
  signOutSession: () => Promise<void>;

  loginClient: (email: string, name?: string) => void;
  registerClient: (data: { name: string; email: string; company: string }) => void;
  logoutClient: () => void;
  updateProfile: (patch: Partial<ClientProfile>) => void;
  updateFreelancerProfile: (patch: Partial<FreelancerProfile>) => void;

  createProjectFromWizard: (input: NewProjectDraftInput) => Project;
  updateProjectBriefText: (projectId: string, newBriefText: string) => void;
  answerClarification: (projectId: string, clarificationId: string, answer: string) => void;

  toggleShortlistFreelancer: (projectId: string, freelancerId: string) => Promise<void>;
  appointFreelancerForProject: (
    projectId: string,
    freelancerId: string,
    appointmentNote?: string
  ) => Promise<void>;
  selectFreelancerForProject: (projectId: string, freelancerId: string) => void;
  respondToProjectAppointment: (
    projectId: string,
    decision: "approved" | "declined",
    responseNote?: string
  ) => Promise<void>;
  submitFreelancerProgress: (input: {
    projectId: string;
    progressPercent: number;
    hoursSpent?: number;
    milestoneId?: string;
    milestoneTitle?: string;
    summary: string;
    deliverableInputUrl?: string;
    deliverableInputNote?: string;
    clientInputNeeded?: string;
    health: ProgressHealth;
  }) => Promise<void>;
  refreshWorkspace: () => Promise<void>;

  createMilestone: (projectId: string, input: CreateMilestoneInput) => Milestone;
  toggleDeliverable: (projectId: string, milestoneId: string, deliverableId: string) => void;
  updateMilestoneStatus: (
    projectId: string,
    milestoneId: string,
    status: MilestoneStatus,
    changeNote?: string
  ) => void;
  attachPreviewToMilestone: (input: AttachPreviewInput) => ReviewScreenshot;

  respondToScopeChange: (
    projectId: string,
    requestId: string,
    decision: "accepted" | "rejected"
  ) => void;

  addAnnotation: (input: {
    screenshotId: string;
    projectId: string;
    milestoneId: string;
    shape: AnnotationShape;
    x: number;
    y: number;
    width?: number;
    height?: number;
    comment: string;
  }) => VisualAnnotation;
  updateAnnotationStatus: (annotationId: string, status: AnnotationStatus) => void;
  reviewAnnotationInterpretation: (
    annotationId: string,
    action: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => void;

  sendMessage: (
    conversationId: string,
    content: string,
    attachmentName?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  ensureProjectConversation: (
    projectId?: string,
    freelancerId?: string,
    clientId?: string
  ) => Promise<string | null>;
  refreshMessages: () => Promise<void>;
  voteChatPoll: (
    conversationId: string,
    messageId: string,
    optionId: string
  ) => Promise<boolean>;
  reactToChatMessage: (
    conversationId: string,
    messageId: string,
    emoji: string
  ) => Promise<boolean>;
  pinChatMessage: (
    conversationId: string,
    messageId: string
  ) => Promise<boolean>;
  markConversationRead: (conversationId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoWorkspace: () => void;
}

const LEGACY_STORAGE_KEYS = [
  "briefready_unified_workspace_v1",
  "briefready_demo_session_v1",
];
const USER_STORAGE_PREFIX = "briefready_workspace_v2_";
const BROADCAST_CHANNEL_NAME = "briefready_dynamic_sync_v2";

function getUserStorageKey(userId?: string): string | null {
  return userId ? `${USER_STORAGE_PREFIX}${userId}` : null;
}

const ClientStoreContext = createContext<ClientStoreContextValue | null>(null);

export function ClientStoreProvider({ children }: { children: React.ReactNode }) {
  const initial = loadInitialWorkspaceData();
  const supabaseConfigured = isSupabaseConfigured();

  const [hydrated, setHydrated] = useState(false);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [persistenceBackend, setPersistenceBackend] = useState<PersistenceBackend>(
    supabaseConfigured ? "supabase" : "local"
  );
  const [profile, setProfile] = useState<ClientProfile>(initial.profile);
  const [freelancerProfile, setFreelancerProfile] = useState<FreelancerProfile>(
    createEmptyFreelancerProfile()
  );
  const [projects, setProjects] = useState<Project[]>([]);
  const [freelancers, setFreelancers] = useState<FreelancerCandidate[]>([]);
  const [screenshots, setScreenshots] = useState<ReviewScreenshot[]>([]);
  const [annotations, setAnnotations] = useState<VisualAnnotation[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [chatContacts, setChatContacts] = useState<ChatContact[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>([]);

  const isApplyingExternalSyncRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const authSessionRef = useRef<AuthSession | null>(null);
  authSessionRef.current = authSession;

  const applySerializedWorkspace = useCallback((parsed: Record<string, unknown>) => {
    isApplyingExternalSyncRef.current = true;
    try {
      if (parsed.profile) setProfile(parsed.profile as ClientProfile);
      if (parsed.freelancerProfile) {
        setFreelancerProfile(parsed.freelancerProfile as FreelancerProfile);
      }
      if (Array.isArray(parsed.projects)) setProjects(parsed.projects as Project[]);
      if (Array.isArray(parsed.freelancers)) {
        setFreelancers(parsed.freelancers as FreelancerCandidate[]);
      }
      if (Array.isArray(parsed.screenshots)) {
        setScreenshots(parsed.screenshots as ReviewScreenshot[]);
      }
      if (Array.isArray(parsed.annotations)) {
        setAnnotations(parsed.annotations as VisualAnnotation[]);
      }
      if (Array.isArray(parsed.conversations)) {
        setConversations(parsed.conversations as Conversation[]);
      }
      if (Array.isArray(parsed.notifications)) {
        setNotifications(parsed.notifications as AppNotification[]);
      }
      if (Array.isArray(parsed.activityFeed)) {
        setActivityFeed(parsed.activityFeed as ActivityEvent[]);
      }
    } finally {
      setTimeout(() => {
        isApplyingExternalSyncRef.current = false;
      }, 0);
    }
  }, []);

  const applyLocalCacheForUser = useCallback(
    (session: AuthSession) => {
      isApplyingExternalSyncRef.current = true;
      const switchedUser = authSessionRef.current?.userId !== session.userId;
      if (switchedUser) {
        setProjects([]);
        setFreelancers([]);
        setScreenshots([]);
        setAnnotations([]);
        setConversations([]);
        setChatContacts([]);
        setNotifications([]);
        setActivityFeed([]);
      }
      if (session.role === "freelancer") {
        setFreelancerProfile((prev) =>
          prev.id === session.userId
            ? {
                ...prev,
                fullName: session.displayName || prev.fullName,
                contactEmail: session.email || prev.contactEmail,
              }
            : createEmptyFreelancerProfile({
                id: session.userId,
                fullName: session.displayName,
                contactEmail: session.email,
                emailVerified: true,
              })
        );
      } else {
        setProfile((prev) =>
          prev.id === session.userId
            ? {
                ...prev,
                name: session.displayName || prev.name,
                email: session.email || prev.email,
              }
            : createEmptyClientProfile({
                id: session.userId,
                name: session.displayName,
                email: session.email,
              })
        );
      }

      const userKey = getUserStorageKey(session.userId);
      if (userKey && typeof window !== "undefined") {
        try {
          const cached = window.localStorage.getItem(userKey);
          if (cached) {
            applySerializedWorkspace(JSON.parse(cached) as Record<string, unknown>);
            return;
          }
        } catch {
          // ignore
        }
      }

      setTimeout(() => {
        isApplyingExternalSyncRef.current = false;
      }, 0);
    },
    [applySerializedWorkspace]
  );

  const hydrateForSession = useCallback(
    async (session: AuthSession) => {
      applyLocalCacheForUser(session);

      if (supabaseConfigured && session.mode === "supabase") {
        const { slice, backend } = await fetchDynamicWorkspaceFromSupabase(
          session.userId,
          session.role,
          session.email,
          session.displayName
        );
        setPersistenceBackend(backend);
        if (backend === "supabase") {
          isApplyingExternalSyncRef.current = true;
          try {
            if (slice.profile) setProfile(slice.profile);
            if (slice.freelancerProfile) setFreelancerProfile(slice.freelancerProfile);
            setProjects(slice.projects);
            setFreelancers(slice.freelancers);
            setScreenshots(slice.screenshots);
            setAnnotations(slice.annotations);
            setNotifications(slice.notifications);
            setActivityFeed(slice.activityFeed);
            setConversations(slice.conversations);
            setChatContacts(slice.chatContacts);
          } finally {
            setTimeout(() => {
              isApplyingExternalSyncRef.current = false;
            }, 0);
          }
        }
      }
    },
    [applyLocalCacheForUser, supabaseConfigured]
  );

  // 1. Instant non-blocking bootstrap: read cached Supabase Auth session (~2ms) + localStorage,
  // mark hydrated immediately, then refresh authoritative records in background.
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        if (typeof window !== "undefined") {
          for (const legacyKey of LEGACY_STORAGE_KEYS) {
            window.localStorage.removeItem(legacyKey);
          }
        }

        const fastSession = await supabaseGetFastCachedSession();
        if (active && fastSession) {
          setAuthSession(fastSession);
          applyLocalCacheForUser(fastSession);
        }
      } catch {
        // ignore fast session read errors
      } finally {
        if (active) setHydrated(true);
      }

      // Background authoritative verification & live Supabase sync (never blocks render)
      try {
        const sbSession = await supabaseGetActiveSession();
        if (!active || !sbSession) return;
        setAuthSession(sbSession);
        await hydrateForSession(sbSession);
      } catch {
        // ignore background refresh error
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [applyLocalCacheForUser, hydrateForSession]);

  // 2. Cross-tab & Supabase Realtime sync strictly for the active user ID
  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    const currentUserId = authSession?.userId;

    try {
      const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channelRef.current = bc;
      bc.onmessage = (event) => {
        if (
          event.data &&
          typeof event.data === "object" &&
          (!currentUserId || event.data.userId === currentUserId)
        ) {
          applySerializedWorkspace(event.data as Record<string, unknown>);
        }
      };
    } catch {
      // BroadcastChannel unsupported
    }

    const handleStorage = (e: StorageEvent) => {
      const key = getUserStorageKey(currentUserId);
      if (key && e.key === key && e.newValue) {
        try {
          applySerializedWorkspace(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", handleStorage);

    const sbClient = getSupabaseClient();
    const realtimeChannel =
      sbClient && currentUserId
        ? sbClient
            .channel(`briefready-user-${currentUserId}`)
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "projects" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "milestones" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "review_previews" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "visual_annotations" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "workspace_notifications" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "workspace_activity" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "conversations" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "messages" },
              async () => {
                if (active && authSessionRef.current) {
                  await hydrateForSession(authSessionRef.current);
                }
              }
            )
            .subscribe()
        : null;

    const handleFocusRefresh = () => {
      if (active && authSessionRef.current) {
        void hydrateForSession(authSessionRef.current);
      }
    };
    window.addEventListener("focus", handleFocusRefresh);

    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocusRefresh);
      channelRef.current?.close();
      if (sbClient && realtimeChannel) {
        sbClient.removeChannel(realtimeChannel);
      }
    };
  }, [applySerializedWorkspace, authSession?.userId, hydrateForSession]);

  // Persist user-scoped workspace cache locally
  useEffect(() => {
    if (!hydrated || isApplyingExternalSyncRef.current || !authSession?.userId) return;
    const key = getUserStorageKey(authSession.userId);
    if (!key) return;

    const payload = {
      userId: authSession.userId,
      profile,
      freelancerProfile,
      projects,
      freelancers,
      screenshots,
      annotations,
      conversations,
      notifications,
      activityFeed,
    };

    try {
      window.localStorage.setItem(key, JSON.stringify(payload));
      channelRef.current?.postMessage(payload);
    } catch {
      // ignore quota errors
    }
  }, [
    hydrated,
    authSession?.userId,
    profile,
    freelancerProfile,
    projects,
    freelancers,
    screenshots,
    annotations,
    conversations,
    notifications,
    activityFeed,
  ]);

  const enterDemoSession = (role: UserRole): AuthSession => {
    // Demo mode removed — returns empty local session only if called programmatically
    const session: AuthSession = {
      mode: "supabase",
      role,
      userId: authSession?.userId || "",
      email: authSession?.email || "",
      displayName: authSession?.displayName || "",
      isDemo: false,
    };
    return session;
  };

  const switchDemoPersona = (): AuthSession | null => null;

  const setAuthenticatedSession = useCallback(
    async (session: AuthSession) => {
      setAuthSession(session);
      await hydrateForSession(session);
    },
    [hydrateForSession]
  );

  const signOutSession = async () => {
    await supabaseSignOut();
    setAuthSession(null);
    setProfile(createEmptyClientProfile());
    setFreelancerProfile(createEmptyFreelancerProfile());
    setProjects([]);
    setFreelancers([]);
    setScreenshots([]);
    setAnnotations([]);
    setConversations([]);
    setChatContacts([]);
    setNotifications([]);
    setActivityFeed([]);
  };

  const pushActivity = (event: Omit<ActivityEvent, "id" | "timestamp">) => {
    const fullEvent: ActivityEvent = {
      ...event,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setActivityFeed((prev) => [fullEvent, ...prev]);
    if (authSession?.userId) {
      void syncActivityToSupabase(authSession.userId, fullEvent);
    }
  };

  const pushNotification = (
    notif: Omit<AppNotification, "id" | "timestamp" | "read">
  ) => {
    const fullNotif: AppNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [fullNotif, ...prev]);
    if (authSession?.userId) {
      void syncNotificationToSupabase(authSession.userId, fullNotif);
    }
  };

  const loginClient = (email: string, name?: string) => {
    const displayName = name?.trim() || email.split("@")[0];
    setAuthenticatedSession({
      mode: "supabase",
      role: "client",
      userId: authSession?.userId || `client-${Date.now()}`,
      email,
      displayName,
      isDemo: false,
    });
  };

  const registerClient = (data: { name: string; email: string; company: string }) => {
    const userId = authSession?.userId || `client-${Date.now()}`;
    setProfile(
      createEmptyClientProfile({
        id: userId,
        name: data.name,
        email: data.email,
        company: data.company,
        onboarded: false,
      })
    );
    setAuthenticatedSession({
      mode: "supabase",
      role: "client",
      userId,
      email: data.email,
      displayName: data.name,
      isDemo: false,
    });
  };

  const logoutClient = () => {
    void signOutSession();
  };

  const updateProfile = (patch: Partial<ClientProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      if (patch.name && authSession) {
        setAuthSession((curr) =>
          curr ? { ...curr, displayName: patch.name || curr.displayName } : curr
        );
      }
      void syncClientProfileToSupabase(next);
      return next;
    });
  };

  const updateFreelancerProfile = (patch: Partial<FreelancerProfile>) => {
    setFreelancerProfile((prev) => ({ ...prev, ...patch }));
  };

  const createProjectFromWizard = (input: NewProjectDraftInput): Project => {
    const projectId = `proj-${Date.now().toString(36)}`;
    const analysis = runMockBriefAnalysis(
      projectId,
      input.originalBriefText,
      input.expectedDeliverables,
      input.technicalConstraints
    );

    const clientDisplayName =
      profile.name || authSession?.displayName || authSession?.email || "Client";

    const newProject: Project = {
      id: projectId,
      title: input.title,
      category: input.category,
      status: "brief_analysis",
      clientId: authSession?.userId,
      clientName: clientDisplayName,
      clientCompany: profile.company || "",
      briefVersion: "v1.0 (Draft)",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      targetStartDate: input.targetStartDate,
      targetEndDate: input.targetEndDate,
      cadence: input.cadence,
      originalBriefText: input.originalBriefText,
      summary:
        input.originalBriefText.length > 150
          ? `${input.originalBriefText.slice(0, 147)}...`
          : input.originalBriefText,
      expectedDeliverables: input.expectedDeliverables,
      technicalConstraints: input.technicalConstraints,
      references: input.references,
      attachments: input.attachments,
      clarityScore: analysis.clarityScore,
      isMockedAiAnalysis: false,
      requirements: analysis.requirements,
      clarifications: analysis.clarifications,
      deliverablesChecklist: analysis.deliverablesChecklist,
      shortlistedFreelancerIds: [],
      appointmentStatus: "none",
      freelancerProgress: 0,
      progressUpdates: [],
      teamRoster: [],
      milestones: [],
      scopeChangeRequests: [],
    };

    setProjects((prev) => [newProject, ...prev]);
    void syncProjectToSupabase(newProject, authSession?.userId);

    pushActivity({
      projectId,
      projectTitle: input.title,
      actor: clientDisplayName,
      actorRole: "Client",
      action: "Submitted new project brief",
      detail: `Extracted ${analysis.requirements.length} requirement items.`,
      category: "brief",
    });
    pushNotification({
      type: "freelancer_shortlisted",
      title: "Brief Analysis ready",
      description: `Review Confirmed, Unclear, and Missing requirements for '${input.title}'.`,
      projectId,
      projectTitle: input.title,
      actionHref: `/projects/${projectId}/brief`,
    });

    return newProject;
  };

  const updateProjectBriefText = (projectId: string, newBriefText: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const patch = reanalyzeEditedProjectBrief(proj, newBriefText);
        const updated: Project = {
          ...proj,
          ...patch,
        };
        void syncProjectToSupabase(updated, authSession?.userId);
        return updated;
      })
    );
  };

  const answerClarification = (
    projectId: string,
    clarificationId: string,
    answer: string
  ) => {
    let projectTitle = "";
    const actorName = profile.name || authSession?.displayName || "Client";

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        projectTitle = proj.title;
        const patch = applyClarificationAnswerToProject(proj, clarificationId, answer);
        const updated: Project = {
          ...proj,
          ...patch,
        };
        void syncProjectToSupabase(updated, authSession?.userId);
        return updated;
      })
    );

    if (projectTitle) {
      pushActivity({
        projectId,
        projectTitle,
        actor: actorName,
        actorRole: "Client",
        action: "Answered clarification question",
        detail: "Updated project brief clarification log.",
        category: "brief",
      });
      pushNotification({
        type: "clarification_answered",
        title: "Clarification answer recorded",
        description: `Updated brief details saved for ${projectTitle}.`,
        projectId,
        projectTitle,
        actionHref: `/projects/${projectId}/clarifications`,
      });
    }
  };

  const refreshWorkspace = useCallback(async () => {
    if (authSessionRef.current) {
      await hydrateForSession(authSessionRef.current);
    }
  }, [hydrateForSession]);

  const toggleShortlistFreelancer = async (
    projectId: string,
    freelancerId: string
  ) => {
    let nextIncluded = true;
    let projectSnapshot: Project | undefined;
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const exists = proj.shortlistedFreelancerIds.includes(freelancerId);
        nextIncluded = !exists;
        const nextIds = nextIncluded
          ? Array.from(new Set([...proj.shortlistedFreelancerIds, freelancerId]))
          : proj.shortlistedFreelancerIds.filter((id) => id !== freelancerId);
        const updated = {
          ...proj,
          shortlistedFreelancerIds: nextIds,
          updatedAt: new Date().toISOString(),
        };
        projectSnapshot = updated;
        if (!supabaseConfigured || authSession?.mode !== "supabase") {
          void syncProjectToSupabase(updated, authSession?.userId);
        }
        return updated;
      })
    );

    if (supabaseConfigured && authSession?.mode === "supabase") {
      await apiToggleShortlist(projectId, freelancerId, nextIncluded, projectSnapshot);
    }
  };

  const appointFreelancerForProject = async (
    projectId: string,
    freelancerId: string,
    appointmentNote?: string
  ) => {
    const selected = freelancers.find((f) => f.id === freelancerId);
    if (!selected) return;
    const actorName = profile.name || authSession?.displayName || "Client";
    const nowIso = new Date().toISOString();

    setFreelancers((prev) =>
      prev.map((f) =>
        f.id === freelancerId ? { ...f, invitationStatus: "appointed" } : f
      )
    );

    const existingProject = projects.find((p) => p.id === projectId);
    let selectedProjTitle = existingProject?.title || "";
    let projectSnapshot: Project | undefined = existingProject;

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        selectedProjTitle = proj.title;
        const nextShortlist = Array.from(
          new Set([...proj.shortlistedFreelancerIds, freelancerId])
        );

        const updated: Project = {
          ...proj,
          status:
            proj.status === "completed" || proj.status === "awaiting_approval"
              ? proj.status
              : "matching",
          selectedFreelancerId: freelancerId,
          shortlistedFreelancerIds: nextShortlist,
          appointmentStatus: "pending_freelancer_approval",
          appointedAt: nowIso,
          appointmentNote: appointmentNote?.trim() || undefined,
          freelancerRespondedAt: undefined,
          freelancerResponseNote: undefined,
          updatedAt: nowIso,
          teamRoster: [
            {
              id: `tm-${freelancerId}`,
              name: selected.name,
              role: selected.title,
              specialty: selected.skills.slice(0, 3).join(", "),
              avatarColor: selected.avatarColor,
              isLead: true,
              timezone: selected.timezone,
              availabilityStatus: "Online",
            },
          ],
        };
        projectSnapshot = updated;
        return updated;
      })
    );

    if (selectedProjTitle) {
      const convId = `conv-${projectId}-${freelancerId}`;
      const existing = conversations.find((c) => c.id === convId);
      if (!existing) {
        const newConv: Conversation = {
          id: convId,
          projectId,
          projectTitle: selectedProjTitle,
          clientId: authSession?.userId,
          freelancerId,
          participantName: selected.name,
          participantTitle: selected.title,
          participantAvatarColor: selected.avatarColor,
          participantOnline: true,
          unreadCount: 0,
          lastMessageAt: nowIso,
          messages: [],
        };
        setConversations((prev) => [newConv, ...prev]);
      }

      if (supabaseConfigured && authSession?.mode === "supabase") {
        const res = await apiAppointFreelancer(
          projectId,
          freelancerId,
          appointmentNote,
          projectSnapshot
        );
        if (!res.ok) {
          throw new Error(res.error || "Failed to appoint freelancer in database");
        }
        await refreshWorkspace();
      } else {
        pushActivity({
          projectId,
          projectTitle: selectedProjTitle,
          actor: actorName,
          actorRole: "Client",
          action: `Appointed ${selected.name} for project`,
          detail: appointmentNote?.trim() || "Awaiting freelancer review and approval.",
          category: "matching",
        });
      }
    }
  };

  const selectFreelancerForProject = (projectId: string, freelancerId: string) => {
    void appointFreelancerForProject(projectId, freelancerId);
  };

  const respondToProjectAppointment = async (
    projectId: string,
    decision: "approved" | "declined",
    responseNote?: string
  ) => {
    const actorName =
      freelancerProfile.fullName || authSession?.displayName || "Specialist";
    const nowIso = new Date().toISOString();
    let targetTitle = "";

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        targetTitle = proj.title;

        const hasMilestones = proj.milestones.length > 0;
        const initialMilestones: Milestone[] =
          decision === "approved" && !hasMilestones
            ? [
                {
                  id: `ms-${projectId}-1`,
                  projectId,
                  phaseNumber: 1,
                  phaseTitle: "Phase 1 · Architecture & Foundation",
                  title: "Architecture & Confirmed Brief Foundation",
                  description:
                    "Initial architecture, UI shell, and confirmed requirement alignment.",
                  assignedSpecialist: actorName,
                  dueDate: proj.targetStartDate || nowIso.slice(0, 10),
                  status: "In Progress",
                  progress: 0,
                  deliverables: [
                    { id: `d-${Date.now()}-1`, label: "Architecture & setup", completed: false },
                    {
                      id: `d-${Date.now()}-2`,
                      label: "Core layout & navigation flow",
                      completed: false,
                    },
                  ],
                },
                {
                  id: `ms-${projectId}-2`,
                  projectId,
                  phaseNumber: 2,
                  phaseTitle: "Phase 2 · Final Delivery & QA",
                  title: "Complete Deliverable & Visual Review",
                  description: "Locked until Phase 1 receives client approval.",
                  assignedSpecialist: actorName,
                  dueDate: proj.targetEndDate || nowIso.slice(0, 10),
                  status: "Not Started",
                  progress: 0,
                  deliverables: [
                    { id: `d-${Date.now()}-3`, label: "Full feature parity", completed: false },
                    {
                      id: `d-${Date.now()}-4`,
                      label: "Responsive & accessibility QA",
                      completed: false,
                    },
                  ],
                },
              ]
            : proj.milestones;

        return {
          ...proj,
          status: decision === "approved" ? "in_progress" : "matching",
          appointmentStatus: decision,
          freelancerRespondedAt: nowIso,
          freelancerResponseNote: responseNote?.trim() || undefined,
          freelancerProgress:
            decision === "approved" ? (proj.freelancerProgress ?? 0) : proj.freelancerProgress,
          milestones: initialMilestones,
          updatedAt: nowIso,
        };
      })
    );

    if (supabaseConfigured && authSession?.mode === "supabase") {
      const res = await apiRespondToAppointment(projectId, decision, responseNote);
      if (res.ok) {
        await refreshWorkspace();
      }
    } else if (targetTitle) {
      pushActivity({
        projectId,
        projectTitle: targetTitle,
        actor: actorName,
        actorRole: "Specialist",
        action:
          decision === "approved"
            ? "Approved & accepted project appointment"
            : "Declined project appointment",
        detail: responseNote?.trim() || "Updated project appointment status.",
        category: "matching",
      });
    }
  };

  const submitFreelancerProgress = async (input: {
    projectId: string;
    progressPercent: number;
    hoursSpent?: number;
    milestoneId?: string;
    milestoneTitle?: string;
    summary: string;
    deliverableInputUrl?: string;
    deliverableInputNote?: string;
    clientInputNeeded?: string;
    health: ProgressHealth;
  }) => {
    const actorName =
      freelancerProfile.fullName || authSession?.displayName || "Specialist";
    const nowIso = new Date().toISOString();
    const clampedPct = Math.max(0, Math.min(100, Math.round(input.progressPercent)));

    const optimisticEntry: FreelancerProgressUpdate = {
      id: `prog-${Date.now().toString(36)}`,
      projectId: input.projectId,
      freelancerId: authSession?.userId || freelancerProfile.id,
      freelancerName: actorName,
      milestoneId: input.milestoneId,
      milestoneTitle: input.milestoneTitle,
      progressPercent: clampedPct,
      hoursSpent: input.hoursSpent,
      summary: input.summary.trim(),
      deliverableInputUrl: input.deliverableInputUrl?.trim() || undefined,
      deliverableInputNote: input.deliverableInputNote?.trim() || undefined,
      clientInputNeeded: input.clientInputNeeded?.trim() || undefined,
      health: input.health,
      createdAt: nowIso,
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== input.projectId) return proj;
        return {
          ...proj,
          freelancerProgress: clampedPct,
          progressUpdates: [optimisticEntry, ...(proj.progressUpdates || [])],
          milestones: input.milestoneId
            ? proj.milestones.map((ms) =>
                ms.id === input.milestoneId ? { ...ms, progress: clampedPct } : ms
              )
            : proj.milestones,
          updatedAt: nowIso,
        };
      })
    );

    if (supabaseConfigured && authSession?.mode === "supabase") {
      const res = await apiLogFreelancerProgress({
        ...input,
        progressPercent: clampedPct,
      });
      if (res.ok) {
        await refreshWorkspace();
      }
    }
  };

  const createMilestone = (projectId: string, input: CreateMilestoneInput): Milestone => {
    const newMs: Milestone = {
      id: `ms-${Date.now().toString(36)}`,
      projectId,
      phaseNumber: input.phaseNumber,
      phaseTitle: input.phaseTitle,
      title: input.title,
      description: input.description,
      assignedSpecialist: input.assignedSpecialist,
      dueDate: input.dueDate,
      status: "Not Started",
      progress: 0,
      deliverables: input.deliverables.map((label, idx) => ({
        id: `del-${Date.now()}-${idx}`,
        label,
        completed: false,
      })),
    };

    let projStatus = "in_progress";
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        projStatus = proj.status;
        return {
          ...proj,
          updatedAt: new Date().toISOString(),
          milestones: [...proj.milestones, newMs],
        };
      })
    );

    void syncMilestoneToSupabase(projectId, projStatus, newMs);
    return newMs;
  };

  const toggleDeliverable = (
    projectId: string,
    milestoneId: string,
    deliverableId: string
  ) => {
    let updatedMilestone: Milestone | null = null;
    let projStatus = "in_progress";

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        projStatus = proj.status;
        return {
          ...proj,
          updatedAt: new Date().toISOString(),
          milestones: proj.milestones.map((ms) => {
            if (ms.id !== milestoneId) return ms;
            const deliverables = ms.deliverables.map((d) =>
              d.id === deliverableId ? { ...d, completed: !d.completed } : d
            );
            const done = deliverables.filter((d) => d.completed).length;
            const progress = deliverables.length
              ? Math.round((done / deliverables.length) * 100)
              : ms.progress;
            updatedMilestone = { ...ms, deliverables, progress };
            return updatedMilestone;
          }),
        };
      })
    );

    if (updatedMilestone) {
      void syncMilestoneToSupabase(projectId, projStatus, updatedMilestone);
    }
  };

  const updateMilestoneStatus = (
    projectId: string,
    milestoneId: string,
    status: MilestoneStatus,
    changeNote?: string
  ) => {
    let targetTitle = "";
    let msTitle = "";
    const milestonesToSync: Milestone[] = [];
    let nextProjectStatus: Project["status"] = "in_progress";

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        targetTitle = proj.title;

        let approvedPhaseNumber = 0;
        const updatedMilestones = proj.milestones.map((ms) => {
          if (ms.id !== milestoneId) return ms;
          msTitle = ms.title;
          if (status === "Approved") {
            approvedPhaseNumber = ms.phaseNumber;
          }
          const updated: Milestone = {
            ...ms,
            status,
            progress:
              status === "Approved"
                ? 100
                : status === "In Progress"
                  ? Math.min(85, ms.progress)
                  : ms.progress,
            submittedAt: status === "In Review" ? new Date().toISOString() : ms.submittedAt,
            approvedAt: status === "Approved" ? new Date().toISOString() : ms.approvedAt,
            changeRequestNote:
              status === "In Progress" && changeNote
                ? changeNote
                : status === "Approved"
                  ? undefined
                  : ms.changeRequestNote,
          };
          milestonesToSync.push(updated);
          return updated;
        });

        const unlockedMilestones = updatedMilestones.map((ms) => {
          if (
            approvedPhaseNumber > 0 &&
            ms.phaseNumber === approvedPhaseNumber + 1 &&
            ms.status === "Not Started"
          ) {
            const unlocked: Milestone = {
              ...ms,
              status: "In Progress",
              progress: 15,
            };
            milestonesToSync.push(unlocked);
            return unlocked;
          }
          return ms;
        });

        const allApproved =
          unlockedMilestones.length > 0 &&
          unlockedMilestones.every((m) => m.status === "Approved");
        const hasReview = unlockedMilestones.some((m) => m.status === "In Review");
        nextProjectStatus = allApproved
          ? "completed"
          : hasReview
            ? "awaiting_approval"
            : "in_progress";

        return {
          ...proj,
          status: nextProjectStatus,
          updatedAt: new Date().toISOString(),
          milestones: unlockedMilestones,
        };
      })
    );

    for (const ms of milestonesToSync) {
      void syncMilestoneToSupabase(projectId, nextProjectStatus, ms);
    }

    if (targetTitle) {
      const actorName =
        authSession?.role === "freelancer"
          ? freelancerProfile.fullName || authSession.displayName
          : profile.name || authSession?.displayName || "Client";
      const actorRole = authSession?.role === "freelancer" ? "Specialist" : "Client";

      if (status === "Approved") {
        pushActivity({
          projectId,
          projectTitle: targetTitle,
          actor: actorName,
          actorRole,
          action: `Approved milestone: ${msTitle}`,
          detail: "Next project phase unlocked for execution.",
          category: "milestone",
        });
        pushNotification({
          type: "milestone_approved",
          title: "Milestone approved",
          description: `'${msTitle}' on ${targetTitle} was approved and the next phase unlocked.`,
          projectId,
          projectTitle: targetTitle,
          actionHref: `/client/projects/${projectId}`,
        });
      } else if (status === "In Review") {
        pushActivity({
          projectId,
          projectTitle: targetTitle,
          actor: actorName,
          actorRole,
          action: `Submitted milestone for review: ${msTitle}`,
          detail: "Deliverable marked ready for Client visual signoff.",
          category: "milestone",
        });
        pushNotification({
          type: "milestone_ready",
          title: "Milestone ready for review",
          description: `'${msTitle}' on ${targetTitle} is now In Review.`,
          projectId,
          projectTitle: targetTitle,
          actionHref: `/client/projects/${projectId}/review`,
        });
      } else if (changeNote) {
        pushActivity({
          projectId,
          projectTitle: targetTitle,
          actor: actorName,
          actorRole,
          action: `Requested changes on ${msTitle}`,
          detail: changeNote,
          category: "milestone",
        });
        pushNotification({
          type: "change_requested",
          title: "Change requested on milestone",
          description: `Requested revisions on '${msTitle}': ${changeNote}`,
          projectId,
          projectTitle: targetTitle,
          actionHref: `/freelancer/milestones`,
        });
      }
    }
  };

  const attachPreviewToMilestone = (input: AttachPreviewInput): ReviewScreenshot => {
    const uploaderName =
      freelancerProfile.fullName || authSession?.displayName || "Specialist";

    const newPreview: ReviewScreenshot = {
      id: `scr-${Date.now().toString(36)}`,
      projectId: input.projectId,
      milestoneId: input.milestoneId,
      title: input.title,
      version: input.version,
      imageUrl: input.imageUrl,
      livePreviewUrl: input.livePreviewUrl,
      kind: input.kind || "screenshot",
      viewport: input.viewport || "1440 × 900 Desktop",
      uploadedBy: uploaderName,
      uploadedAt: new Date().toISOString(),
    };

    setScreenshots((prev) => [newPreview, ...prev]);

    let updatedMs: Milestone | null = null;
    let projectTitle = "";

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== input.projectId) return proj;
        projectTitle = proj.title;
        return {
          ...proj,
          status: "awaiting_approval",
          updatedAt: new Date().toISOString(),
          milestones: proj.milestones.map((ms) => {
            if (ms.id !== input.milestoneId) return ms;
            updatedMs = {
              ...ms,
              reviewScreenshotId: newPreview.id,
              status: "In Review",
              submittedAt: new Date().toISOString(),
            };
            return updatedMs;
          }),
        };
      })
    );

    void syncPreviewToSupabase(newPreview);
    if (updatedMs) {
      void syncMilestoneToSupabase(input.projectId, "awaiting_approval", updatedMs);
    }

    if (projectTitle) {
      pushActivity({
        projectId: input.projectId,
        projectTitle,
        actor: uploaderName,
        actorRole: "Specialist",
        action: `Uploaded preview ${newPreview.version}`,
        detail: `${newPreview.title} submitted for Client visual review.`,
        category: "milestone",
      });
      pushNotification({
        type: "milestone_ready",
        title: `New preview ${newPreview.version} ready for review`,
        description: `${uploaderName} uploaded '${newPreview.title}' on ${projectTitle}.`,
        projectId: input.projectId,
        projectTitle,
        actionHref: `/client/projects/${input.projectId}/review`,
      });
    }

    return newPreview;
  };

  const respondToScopeChange = (
    projectId: string,
    requestId: string,
    decision: "accepted" | "rejected"
  ) => {
    let projectTitle = "";
    const actorName = profile.name || authSession?.displayName || "Client";

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        projectTitle = proj.title;
        const updated: Project = {
          ...proj,
          scopeChangeRequests: proj.scopeChangeRequests.map((req) =>
            req.id === requestId ? { ...req, status: decision } : req
          ),
        };
        void syncProjectToSupabase(updated, authSession?.userId);
        return updated;
      })
    );

    if (projectTitle) {
      pushActivity({
        projectId,
        projectTitle,
        actor: actorName,
        actorRole: "Client",
        action:
          decision === "accepted"
            ? "Approved scope-change request"
            : "Declined scope-change request",
        detail:
          decision === "accepted"
            ? "Logged as an explicit addendum — original confirmed brief preserved."
            : "Original confirmed scope retained with no timeline expansion.",
        category: "scope",
      });
    }
  };

  const addAnnotation = (input: {
    screenshotId: string;
    projectId: string;
    milestoneId: string;
    shape: AnnotationShape;
    x: number;
    y: number;
    width?: number;
    height?: number;
    comment: string;
  }): VisualAnnotation => {
    const existingForScreen = annotations.filter(
      (a) => a.screenshotId === input.screenshotId
    );
    const interpretation = generateMockAnnotationInterpretation(input.comment);
    const authorName = profile.name || authSession?.displayName || "Client";

    const newAnn: VisualAnnotation = {
      id: `ann-${Date.now().toString(36)}`,
      screenshotId: input.screenshotId,
      projectId: input.projectId,
      milestoneId: input.milestoneId,
      indexNumber: existingForScreen.length + 1,
      shape: input.shape,
      x: Number(input.x.toFixed(1)),
      y: Number(input.y.toFixed(1)),
      width: input.width ? Number(input.width.toFixed(1)) : undefined,
      height: input.height ? Number(input.height.toFixed(1)) : undefined,
      authorName,
      authorRole: "Client",
      comment: input.comment,
      createdAt: new Date().toISOString(),
      status: "Interpreted",
      aiInterpretation: interpretation,
    };

    setAnnotations((prev) => [...prev, newAnn]);
    void syncAnnotationToSupabase(newAnn);

    const proj = projects.find((p) => p.id === input.projectId);
    if (proj) {
      pushActivity({
        projectId: proj.id,
        projectTitle: proj.title,
        actor: authorName,
        actorRole: "Client",
        action: `Added visual ${input.shape} annotation #${newAnn.indexNumber}`,
        detail: input.comment,
        category: "annotation",
      });
      pushNotification({
        type: "annotation_interpreted",
        title: "Annotation interpreted (AI suggestion)",
        description: `Suggestion drafted for annotation #${newAnn.indexNumber}. Specialist review required before implementation.`,
        projectId: proj.id,
        projectTitle: proj.title,
        actionHref: `/freelancer/reviews`,
      });
    }

    return newAnn;
  };

  const updateAnnotationStatus = (annotationId: string, status: AnnotationStatus) => {
    let updatedAnn: VisualAnnotation | null = null;
    setAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== annotationId) return a;
        updatedAnn = { ...a, status };
        return updatedAnn;
      })
    );

    if (updatedAnn) {
      const synced = updatedAnn as VisualAnnotation;
      void syncAnnotationToSupabase(synced);
      const proj = projects.find((p) => p.id === synced.projectId);
      if (proj && status === "Resolved") {
        pushActivity({
          projectId: proj.id,
          projectTitle: proj.title,
          actor:
            authSession?.role === "freelancer"
              ? freelancerProfile.fullName || authSession.displayName
              : profile.name || authSession?.displayName || "Client",
          actorRole: authSession?.role === "freelancer" ? "Specialist" : "Client",
          action: `Resolved annotation #${synced.indexNumber}`,
          detail: synced.comment,
          category: "annotation",
        });
      }
    }
  };

  const reviewAnnotationInterpretation = (
    annotationId: string,
    action: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => {
    let updatedAnn: VisualAnnotation | null = null;
    setAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== annotationId || !a.aiInterpretation) return a;
        updatedAnn = {
          ...a,
          status:
            action === "accepted" || action === "edited" ? "Accepted" : "Open",
          aiInterpretation: {
            ...a.aiInterpretation,
            specialistReviewState: action,
            summary: editedSummary || a.aiInterpretation.summary,
            specialistEditedNote: editedSummary,
          },
        };
        return updatedAnn;
      })
    );

    if (updatedAnn) {
      void syncAnnotationToSupabase(updatedAnn);
    }
  };

  const refreshMessages = useCallback(async () => {
    if (!supabaseConfigured || authSessionRef.current?.mode !== "supabase") {
      return;
    }
    const res = await apiFetchMessagesAndContacts();
    if (res.conversations) {
      setConversations(res.conversations);
    }
    if (res.contacts) {
      setChatContacts(res.contacts);
    }
  }, [supabaseConfigured]);

  const ensureProjectConversation = async (
    projectId?: string,
    freelancerId?: string,
    clientId?: string
  ): Promise<string | null> => {
    const existing = conversations.find((c) => {
      if (projectId) {
        return (
          c.projectId === projectId &&
          (!freelancerId || c.freelancerId === freelancerId)
        );
      }
      return (
        !c.projectId &&
        (!freelancerId || c.freelancerId === freelancerId) &&
        (!clientId || c.clientId === clientId)
      );
    });
    if (existing) return existing.id;

    if (supabaseConfigured && authSession?.mode === "supabase") {
      const res = await apiEnsureConversation(projectId, freelancerId, clientId);
      if (res.conversations) {
        setConversations(res.conversations);
      }
      if (res.contacts) {
        setChatContacts(res.contacts);
      }
      if (res.conversationId) {
        return res.conversationId;
      }
    }
    return null;
  };

  const replaceMessageInConversation = (
    conversationId: string,
    targetMessageId: string,
    nextMessage: ChatMessage
  ) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              messages: conv.messages.map((m) =>
                m.id === targetMessageId ? nextMessage : m
              ),
            }
          : conv
      )
    );
  };

  const sendMessage = async (
    conversationId: string,
    content: string,
    attachmentName?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const isFreelancer = authSession?.role === "freelancer";
    const senderName = isFreelancer
      ? freelancerProfile.fullName || authSession?.displayName || "Specialist"
      : profile.name || authSession?.displayName || "Client";
    const tempId = `msg-temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const newMsg: ChatMessage = {
      id: tempId,
      senderId: authSession?.userId || (isFreelancer ? freelancerProfile.id : profile.id),
      senderName,
      senderRole: (isFreelancer ? "specialist" : "client") as "client" | "specialist",
      content,
      timestamp: new Date().toISOString(),
      attachmentName,
    };

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              lastMessageAt: newMsg.timestamp,
              messages: [...conv.messages, newMsg],
            }
          : conv
      )
    );

    if (supabaseConfigured && authSession?.mode === "supabase") {
      const res = await apiSendMessage(conversationId, content, attachmentName);
      if (res.ok && res.message) {
        replaceMessageInConversation(conversationId, tempId, res.message);
        return { ok: true };
      }
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                messages: conv.messages.filter((m) => m.id !== tempId),
              }
            : conv
        )
      );
      return { ok: false, error: res.error || "Failed to send message" };
    }

    await syncMessageToSupabase(conversationId, newMsg);
    return { ok: true };
  };

  const voteChatPoll = async (
    conversationId: string,
    messageId: string,
    optionId: string
  ): Promise<boolean> => {
    if (!supabaseConfigured || authSession?.mode !== "supabase") return false;
    const res = await apiMessageAction("vote_poll", {
      conversationId,
      messageId,
      optionId,
    });
    if (res.ok && res.message) {
      replaceMessageInConversation(conversationId, messageId, res.message);
      return true;
    }
    return false;
  };

  const reactToChatMessage = async (
    conversationId: string,
    messageId: string,
    emoji: string
  ): Promise<boolean> => {
    if (!supabaseConfigured || authSession?.mode !== "supabase") return false;
    const res = await apiMessageAction("react_message", {
      conversationId,
      messageId,
      emoji,
    });
    if (res.ok && res.message) {
      replaceMessageInConversation(conversationId, messageId, res.message);
      return true;
    }
    return false;
  };

  const pinChatMessage = async (
    conversationId: string,
    messageId: string
  ): Promise<boolean> => {
    if (!supabaseConfigured || authSession?.mode !== "supabase") return false;
    const res = await apiMessageAction("pin_message", {
      conversationId,
      messageId,
    });
    if (res.ok && res.message) {
      replaceMessageInConversation(conversationId, messageId, res.message);
      return true;
    }
    return false;
  };

  const markConversationRead = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
      )
    );
    if (supabaseConfigured && authSession?.mode === "supabase") {
      void apiMarkConversationRead(conversationId);
    }
  };

  const markNotificationRead = (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
    if (authSession?.userId) {
      void syncMarkNotificationReadInSupabase(authSession.userId, notificationId);
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (authSession?.userId) {
      void syncMarkNotificationReadInSupabase(authSession.userId);
    }
  };

  const resetDemoWorkspace = () => {
    const key = getUserStorageKey(authSession?.userId);
    if (key && typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
    }
    setProjects([]);
    setScreenshots([]);
    setAnnotations([]);
    setConversations([]);
    setChatContacts([]);
    setNotifications([]);
    setActivityFeed([]);
  };

  return (
    <ClientStoreContext.Provider
      value={{
        hydrated,
        isAuthenticated: Boolean(authSession),
        isMockMode: !supabaseConfigured,
        supabaseConfigured,
        persistenceBackend,
        authSession,
        profile,
        freelancerProfile,
        projects,
        freelancers,
        screenshots,
        annotations,
        conversations,
        chatContacts,
        notifications,
        activityFeed,
        enterDemoSession,
        switchDemoPersona,
        setAuthenticatedSession,
        signOutSession,
        loginClient,
        registerClient,
        logoutClient,
        updateProfile,
        updateFreelancerProfile,
        createProjectFromWizard,
        updateProjectBriefText,
        answerClarification,
        toggleShortlistFreelancer,
        appointFreelancerForProject,
        selectFreelancerForProject,
        respondToProjectAppointment,
        submitFreelancerProgress,
        refreshWorkspace,
        createMilestone,
        toggleDeliverable,
        updateMilestoneStatus,
        attachPreviewToMilestone,
        respondToScopeChange,
        addAnnotation,
        updateAnnotationStatus,
        reviewAnnotationInterpretation,
        sendMessage,
        ensureProjectConversation,
        refreshMessages,
        voteChatPoll,
        reactToChatMessage,
        pinChatMessage,
        markConversationRead,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoWorkspace,
      }}
    >
      {children}
    </ClientStoreContext.Provider>
  );
}

export function useClientStore(): ClientStoreContextValue {
  const ctx = useContext(ClientStoreContext);
  if (!ctx) {
    throw new Error("useClientStore must be used inside ClientStoreProvider");
  }
  return ctx;
}

export const useUnifiedWorkspace = useClientStore;
