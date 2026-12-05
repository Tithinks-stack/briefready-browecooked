"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  generateMockAnnotationInterpretation,
  runMockBriefAnalysis,
} from "@/services/briefAnalysisService";
import { loadInitialWorkspaceData } from "@/services/clientWorkspaceService";
import {
  fetchMvpSliceFromSupabase,
  PersistenceBackend,
  syncAnnotationToSupabase,
  syncMilestoneToSupabase,
  syncPreviewToSupabase,
} from "@/services/mvpPersistenceService";
import {
  getSupabaseClient,
  isSupabaseConfigured,
  supabaseGetActiveSession,
  supabaseSignOut,
} from "@/services/supabaseClient";
import { initialFreelancerProfile } from "@/data/initialFreelancerProfile";
import {
  ActivityEvent,
  AnnotationShape,
  AnnotationStatus,
  AppNotification,
  AuthSession,
  ClientProfile,
  Conversation,
  FreelancerCandidate,
  FreelancerProfile,
  Milestone,
  MilestoneStatus,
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
  notifications: AppNotification[];
  activityFeed: ActivityEvent[];

  // Unified Auth & Restricted Judging Demo Sessions
  enterDemoSession: (role: UserRole) => AuthSession;
  switchDemoPersona: (role: UserRole) => AuthSession | null;
  setAuthenticatedSession: (session: AuthSession) => void;
  signOutSession: () => Promise<void>;

  // Legacy Client Auth methods kept compatible for existing screens
  loginClient: (email: string, name?: string) => void;
  registerClient: (data: { name: string; email: string; company: string }) => void;
  logoutClient: () => void;
  updateProfile: (patch: Partial<ClientProfile>) => void;
  updateFreelancerProfile: (patch: Partial<FreelancerProfile>) => void;

  // Projects & Brief
  createProjectFromWizard: (input: NewProjectDraftInput) => Project;
  updateProjectBriefText: (projectId: string, newBriefText: string) => void;
  answerClarification: (projectId: string, clarificationId: string, answer: string) => void;

  // Freelancer Matching
  selectFreelancerForProject: (projectId: string, freelancerId: string) => void;

  // Shared Milestones, Deliverables & Previews (Client + Freelancer)
  createMilestone: (projectId: string, input: CreateMilestoneInput) => Milestone;
  toggleDeliverable: (projectId: string, milestoneId: string, deliverableId: string) => void;
  updateMilestoneStatus: (
    projectId: string,
    milestoneId: string,
    status: MilestoneStatus,
    changeNote?: string
  ) => void;
  attachPreviewToMilestone: (input: AttachPreviewInput) => ReviewScreenshot;

  // Scope Protection
  respondToScopeChange: (
    projectId: string,
    requestId: string,
    decision: "accepted" | "rejected"
  ) => void;

  // Shared Visual Review & Annotations (Client + Freelancer)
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

  // Messaging & Notifications
  sendMessage: (conversationId: string, content: string, attachmentName?: string) => void;
  markConversationRead: (conversationId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoWorkspace: () => void;
}

const UNIFIED_STORAGE_KEY = "briefready_unified_workspace_v1";
const SESSION_STORAGE_KEY = "briefready_demo_session_v1";
const BROADCAST_CHANNEL_NAME = "briefready_unified_sync_v1";

function buildDemoSession(role: UserRole): AuthSession {
  if (role === "freelancer") {
    return {
      mode: "demo",
      role: "freelancer",
      userId: "demo-freelancer-marcus",
      email: "marcus.lindqvist@studio-nord.dev",
      displayName: "Marcus Lindqvist",
      isDemo: true,
    };
  }
  return {
    mode: "demo",
    role: "client",
    userId: "demo-client-elena",
    email: "elena.vance@meridianlabs.io",
    displayName: "Elena Vance",
    isDemo: true,
  };
}

const ClientStoreContext = createContext<ClientStoreContextValue | null>(null);

export function ClientStoreProvider({ children }: { children: React.ReactNode }) {
  const initial = loadInitialWorkspaceData();
  const supabaseConfigured = isSupabaseConfigured();

  const [hydrated, setHydrated] = useState(false);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [persistenceBackend, setPersistenceBackend] = useState<PersistenceBackend>(
    supabaseConfigured ? "supabase" : "demo-local-fallback"
  );
  const [profile, setProfile] = useState<ClientProfile>(initial.profile);
  const [freelancerProfile, setFreelancerProfile] = useState<FreelancerProfile>(
    initialFreelancerProfile
  );
  const [projects, setProjects] = useState<Project[]>(initial.projects);
  const [freelancers, setFreelancers] = useState<FreelancerCandidate[]>(initial.freelancers);
  const [screenshots, setScreenshots] = useState<ReviewScreenshot[]>(initial.screenshots);
  const [annotations, setAnnotations] = useState<VisualAnnotation[]>(initial.annotations);
  const [conversations, setConversations] = useState<Conversation[]>(initial.conversations);
  const [notifications, setNotifications] = useState<AppNotification[]>(initial.notifications);
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>(initial.activityFeed);

  const isApplyingExternalSyncRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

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

  // Initial hydration: Supabase Auth + Supabase MVP tables when configured,
  // otherwise clearly labelled Dev/Demo-Only browser storage fallback.
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        // 1. Restore active session (Supabase Auth takes priority over demo session)
        const sbSession = await supabaseGetActiveSession();
        if (active && sbSession) {
          setAuthSession(sbSession);
        } else if (active) {
          const savedDemo = window.localStorage.getItem(SESSION_STORAGE_KEY);
          if (savedDemo) {
            const parsedSession = JSON.parse(savedDemo) as AuthSession;
            if (parsedSession?.isDemo && (parsedSession.role === "client" || parsedSession.role === "freelancer")) {
              setAuthSession(parsedSession);
            }
          }
        }

        // 2. Load local demo snapshot first if present (fast hydration)
        let localSlice = {
          projects: initial.projects,
          screenshots: initial.screenshots,
          annotations: initial.annotations,
        };
        const savedWorkspace = window.localStorage.getItem(UNIFIED_STORAGE_KEY);
        if (savedWorkspace && active) {
          const parsed = JSON.parse(savedWorkspace);
          applySerializedWorkspace(parsed);
          localSlice = {
            projects: Array.isArray(parsed.projects) ? parsed.projects : initial.projects,
            screenshots: Array.isArray(parsed.screenshots) ? parsed.screenshots : initial.screenshots,
            annotations: Array.isArray(parsed.annotations) ? parsed.annotations : initial.annotations,
          };
        }

        // 3. When Supabase is configured, fetch canonical MVP slice from Supabase PostgreSQL
        if (supabaseConfigured) {
          const { slice, backend } = await fetchMvpSliceFromSupabase(localSlice);
          if (active) {
            setPersistenceBackend(backend);
            if (backend === "supabase") {
              isApplyingExternalSyncRef.current = true;
              setProjects(slice.projects);
              setScreenshots(slice.screenshots);
              setAnnotations(slice.annotations);
              setTimeout(() => {
                isApplyingExternalSyncRef.current = false;
              }, 0);
            }
          }
        }
      } catch {
        // Ignore storage read errors
      } finally {
        if (active) setHydrated(true);
      }
    }

    bootstrap();

    // Cross-tab BroadcastChannel + storage listener for instant same-browser Demo sync
    if (typeof window !== "undefined") {
      try {
        const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channelRef.current = bc;
        bc.onmessage = (event) => {
          if (event.data && typeof event.data === "object") {
            applySerializedWorkspace(event.data as Record<string, unknown>);
          }
        };
      } catch {
        // BroadcastChannel unsupported
      }

      const handleStorage = (e: StorageEvent) => {
        if (e.key === UNIFIED_STORAGE_KEY && e.newValue) {
          try {
            applySerializedWorkspace(JSON.parse(e.newValue));
          } catch {
            // ignore
          }
        }
      };
      window.addEventListener("storage", handleStorage);

      // Supabase Realtime subscription when Supabase is configured
      const sbClient = getSupabaseClient();
      const realtimeChannel = sbClient
        ? sbClient
            .channel("briefready-mvp-realtime")
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "milestones" },
              async () => {
                const { slice, backend } = await fetchMvpSliceFromSupabase({
                  projects: initial.projects,
                  screenshots: initial.screenshots,
                  annotations: initial.annotations,
                });
                if (active && backend === "supabase") {
                  setProjects(slice.projects);
                  setScreenshots(slice.screenshots);
                  setAnnotations(slice.annotations);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "review_previews" },
              async () => {
                const { slice, backend } = await fetchMvpSliceFromSupabase({
                  projects: initial.projects,
                  screenshots: initial.screenshots,
                  annotations: initial.annotations,
                });
                if (active && backend === "supabase") {
                  setProjects(slice.projects);
                  setScreenshots(slice.screenshots);
                  setAnnotations(slice.annotations);
                }
              }
            )
            .on(
              "postgres_changes",
              { event: "*", schema: "public", table: "visual_annotations" },
              async () => {
                const { slice, backend } = await fetchMvpSliceFromSupabase({
                  projects: initial.projects,
                  screenshots: initial.screenshots,
                  annotations: initial.annotations,
                });
                if (active && backend === "supabase") {
                  setProjects(slice.projects);
                  setScreenshots(slice.screenshots);
                  setAnnotations(slice.annotations);
                }
              }
            )
            .subscribe()
        : null;

      return () => {
        active = false;
        window.removeEventListener("storage", handleStorage);
        channelRef.current?.close();
        if (sbClient && realtimeChannel) {
          sbClient.removeChannel(realtimeChannel);
        }
      };
    }

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applySerializedWorkspace, supabaseConfigured]);

  // Persist unified workspace state locally (and broadcast to sibling tabs)
  useEffect(() => {
    if (!hydrated || isApplyingExternalSyncRef.current) return;
    const payload = {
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
      window.localStorage.setItem(UNIFIED_STORAGE_KEY, JSON.stringify(payload));
      channelRef.current?.postMessage(payload);
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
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

  const persistDemoSession = (session: AuthSession | null) => {
    try {
      if (session?.isDemo) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  };

  const enterDemoSession = (role: UserRole): AuthSession => {
    const session = buildDemoSession(role);
    setAuthSession(session);
    persistDemoSession(session);
    return session;
  };

  const switchDemoPersona = (role: UserRole): AuthSession | null => {
    // Strictly restricted to active judging demo sessions
    if (!authSession?.isDemo) return null;
    const next = buildDemoSession(role);
    setAuthSession(next);
    persistDemoSession(next);
    return next;
  };

  const setAuthenticatedSession = (session: AuthSession) => {
    setAuthSession(session);
    persistDemoSession(session.isDemo ? session : null);
    if (session.role === "client") {
      setProfile((prev) => ({
        ...prev,
        id: session.userId,
        email: session.email,
        name: session.displayName || prev.name,
      }));
    } else {
      setFreelancerProfile((prev) => ({
        ...prev,
        id: session.userId,
        contactEmail: session.email,
        fullName: session.displayName || prev.fullName,
      }));
    }
  };

  const signOutSession = async () => {
    if (authSession?.mode === "supabase") {
      await supabaseSignOut();
    }
    setAuthSession(null);
    persistDemoSession(null);
  };

  const pushActivity = (event: Omit<ActivityEvent, "id" | "timestamp">) => {
    setActivityFeed((prev) => [
      {
        ...event,
        id: `act-${Date.now()}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const pushNotification = (notif: Omit<AppNotification, "id" | "timestamp" | "read">) => {
    setNotifications((prev) => [
      {
        ...notif,
        id: `notif-${Date.now()}`,
        timestamp: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);
  };

  // Backward-compatible legacy helpers
  const loginClient = (email: string, name?: string) => {
    const session = buildDemoSession("client");
    setAuthenticatedSession({
      ...session,
      email,
      displayName: name || session.displayName,
    });
  };

  const registerClient = (data: { name: string; email: string; company: string }) => {
    const session = buildDemoSession("client");
    setAuthenticatedSession({
      ...session,
      email: data.email,
      displayName: data.name,
    });
    setProfile((prev) => ({
      ...prev,
      name: data.name,
      email: data.email,
      company: data.company,
      onboarded: false,
    }));
  };

  const logoutClient = () => {
    void signOutSession();
  };

  const updateProfile = (patch: Partial<ClientProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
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

    const newProject: Project = {
      id: projectId,
      title: input.title,
      category: input.category,
      status: "brief_analysis",
      clientName: profile.name,
      clientCompany: profile.company,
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
      isMockedAiAnalysis: true,
      requirements: analysis.requirements,
      clarifications: analysis.clarifications,
      shortlistedFreelancerIds: ["fl-01", "fl-02", "fl-03", "fl-04", "fl-05"],
      teamRoster: [],
      milestones: [],
      scopeChangeRequests: [],
    };

    setProjects((prev) => [newProject, ...prev]);
    pushActivity({
      projectId,
      projectTitle: input.title,
      actor: profile.name,
      actorRole: "Client",
      action: "Submitted new project brief",
      detail: `Mock AI Brief Analysis extracted ${analysis.requirements.length} requirement items.`,
      category: "brief",
    });
    pushNotification({
      type: "freelancer_shortlisted",
      title: "AI Brief Analysis ready",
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
        const analysis = runMockBriefAnalysis(
          projectId,
          newBriefText,
          proj.expectedDeliverables,
          proj.technicalConstraints
        );
        return {
          ...proj,
          originalBriefText: newBriefText,
          updatedAt: new Date().toISOString(),
          requirements: analysis.requirements,
          clarityScore: analysis.clarityScore,
        };
      })
    );
  };

  const answerClarification = (
    projectId: string,
    clarificationId: string,
    answer: string
  ) => {
    let projectTitle = "";
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        projectTitle = proj.title;
        const updatedClarifications = proj.clarifications.map((c) =>
          c.id === clarificationId
            ? { ...c, answer, answeredAt: new Date().toISOString() }
            : c
        );
        const answeredCount = updatedClarifications.filter((c) => Boolean(c.answer)).length;
        const clarityBoost = Math.min(96, proj.clarityScore + 6);
        return {
          ...proj,
          clarifications: updatedClarifications,
          clarityScore: answeredCount > 0 ? clarityBoost : proj.clarityScore,
          updatedAt: new Date().toISOString(),
        };
      })
    );

    if (projectTitle) {
      pushActivity({
        projectId,
        projectTitle,
        actor: profile.name,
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

  const selectFreelancerForProject = (projectId: string, freelancerId: string) => {
    const selected = freelancers.find((f) => f.id === freelancerId);
    if (!selected) return;

    setFreelancers((prev) =>
      prev.map((f) =>
        f.id === freelancerId ? { ...f, invitationStatus: "selected" } : f
      )
    );

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const hasMilestones = proj.milestones.length > 0;
        return {
          ...proj,
          status: "in_progress",
          selectedFreelancerId: freelancerId,
          updatedAt: new Date().toISOString(),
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
          milestones: hasMilestones
            ? proj.milestones
            : [
                {
                  id: `ms-${projectId}-1`,
                  projectId,
                  phaseNumber: 1,
                  phaseTitle: "Phase 1 · Architecture & Foundation",
                  title: selected.tailoredProposal.firstMilestoneFocus,
                  description: "Initial architecture, UI shell, and confirmed requirement alignment.",
                  assignedSpecialist: selected.name,
                  dueDate: proj.targetStartDate || "2026-12-20",
                  status: "In Progress",
                  progress: 35,
                  reviewScreenshotId: "scr-03",
                  deliverables: [
                    { id: "d1", label: "Architecture & token setup", completed: true },
                    { id: "d2", label: "Core layout & navigation flow", completed: false },
                  ],
                },
                {
                  id: `ms-${projectId}-2`,
                  projectId,
                  phaseNumber: 2,
                  phaseTitle: "Phase 2 · Final Delivery & QA",
                  title: "Complete Deliverable & Visual Review",
                  description: "Locked until Phase 1 receives client approval.",
                  assignedSpecialist: selected.name,
                  dueDate: proj.targetEndDate || "2027-01-12",
                  status: "Not Started",
                  progress: 0,
                  deliverables: [
                    { id: "d3", label: "Full feature parity", completed: false },
                    { id: "d4", label: "Responsive & accessibility QA", completed: false },
                  ],
                },
              ],
        };
      })
    );

    const targetProject = projects.find((p) => p.id === projectId);
    if (targetProject) {
      pushActivity({
        projectId,
        projectTitle: targetProject.title,
        actor: profile.name,
        actorRole: "Client",
        action: `Selected ${selected.name} as lead specialist`,
        detail: "Project workspace initialized with Phase 1 active and Phase 2 gated.",
        category: "matching",
      });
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

        // Unlock next sequential phase when current phase is approved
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
        authSession?.role === "freelancer" ? freelancerProfile.fullName : profile.name;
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
      uploadedBy: freelancerProfile.fullName,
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
        actor: freelancerProfile.fullName,
        actorRole: "Specialist",
        action: `Uploaded preview ${newPreview.version}`,
        detail: `${newPreview.title} submitted for Client visual review.`,
        category: "milestone",
      });
      pushNotification({
        type: "milestone_ready",
        title: `New preview ${newPreview.version} ready for review`,
        description: `${freelancerProfile.fullName} uploaded '${newPreview.title}' on ${projectTitle}.`,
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
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        projectTitle = proj.title;
        return {
          ...proj,
          scopeChangeRequests: proj.scopeChangeRequests.map((req) =>
            req.id === requestId ? { ...req, status: decision } : req
          ),
        };
      })
    );

    if (projectTitle) {
      pushActivity({
        projectId,
        projectTitle,
        actor: profile.name,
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
      authorName: profile.name,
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
        actor: profile.name,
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
              ? freelancerProfile.fullName
              : profile.name,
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

  const sendMessage = (
    conversationId: string,
    content: string,
    attachmentName?: string
  ) => {
    const isFreelancer = authSession?.role === "freelancer";
    const newMsg = {
      id: `msg-${Date.now()}`,
      senderId: isFreelancer ? freelancerProfile.id : profile.id,
      senderName: isFreelancer ? freelancerProfile.fullName : profile.name,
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
  };

  const markConversationRead = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
      )
    );
  };

  const markNotificationRead = (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const resetDemoWorkspace = () => {
    const fresh = loadInitialWorkspaceData();
    setProfile(fresh.profile);
    setFreelancerProfile(initialFreelancerProfile);
    setProjects(fresh.projects);
    setFreelancers(fresh.freelancers);
    setScreenshots(fresh.screenshots);
    setAnnotations(fresh.annotations);
    setConversations(fresh.conversations);
    setNotifications(fresh.notifications);
    setActivityFeed(fresh.activityFeed);
    try {
      window.localStorage.removeItem(UNIFIED_STORAGE_KEY);
    } catch {
      // ignore
    }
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
        selectFreelancerForProject,
        createMilestone,
        toggleDeliverable,
        updateMilestoneStatus,
        attachPreviewToMilestone,
        respondToScopeChange,
        addAnnotation,
        updateAnnotationStatus,
        reviewAnnotationInterpretation,
        sendMessage,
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
