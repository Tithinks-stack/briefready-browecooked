"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  generateMockAnnotationInterpretation,
  runMockBriefAnalysis,
} from "@/services/briefAnalysisService";
import { loadInitialWorkspaceData } from "@/services/clientWorkspaceService";
import {
  ActivityEvent,
  AnnotationShape,
  AnnotationStatus,
  AppNotification,
  ClientProfile,
  Conversation,
  FreelancerCandidate,
  MilestoneStatus,
  Project,
  ProjectAttachment,
  ProjectReference,
  ReviewScreenshot,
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

interface ClientStoreContextValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  isMockMode: boolean;
  profile: ClientProfile;
  projects: Project[];
  freelancers: FreelancerCandidate[];
  screenshots: ReviewScreenshot[];
  annotations: VisualAnnotation[];
  conversations: Conversation[];
  notifications: AppNotification[];
  activityFeed: ActivityEvent[];

  // Auth & Profile
  loginClient: (email: string, name?: string) => void;
  registerClient: (data: { name: string; email: string; company: string }) => void;
  logoutClient: () => void;
  updateProfile: (patch: Partial<ClientProfile>) => void;

  // Projects & Brief
  createProjectFromWizard: (input: NewProjectDraftInput) => Project;
  updateProjectBriefText: (projectId: string, newBriefText: string) => void;
  answerClarification: (projectId: string, clarificationId: string, answer: string) => void;

  // Freelancer Matching
  selectFreelancerForProject: (projectId: string, freelancerId: string) => void;

  // Milestones & Deliverables
  toggleDeliverable: (projectId: string, milestoneId: string, deliverableId: string) => void;
  updateMilestoneStatus: (
    projectId: string,
    milestoneId: string,
    status: MilestoneStatus,
    changeNote?: string
  ) => void;

  // Scope Protection
  respondToScopeChange: (
    projectId: string,
    requestId: string,
    decision: "accepted" | "rejected"
  ) => void;

  // Visual Review & Annotations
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

const STORAGE_KEY = "briefready_client_prototype_v1";

const ClientStoreContext = createContext<ClientStoreContextValue | null>(null);

export function ClientStoreProvider({ children }: { children: React.ReactNode }) {
  const initial = loadInitialWorkspaceData();
  const [hydrated, setHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [profile, setProfile] = useState<ClientProfile>(initial.profile);
  const [projects, setProjects] = useState<Project[]>(initial.projects);
  const [freelancers, setFreelancers] = useState<FreelancerCandidate[]>(initial.freelancers);
  const [screenshots] = useState<ReviewScreenshot[]>(initial.screenshots);
  const [annotations, setAnnotations] = useState<VisualAnnotation[]>(initial.annotations);
  const [conversations, setConversations] = useState<Conversation[]>(initial.conversations);
  const [notifications, setNotifications] = useState<AppNotification[]>(initial.notifications);
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>(initial.activityFeed);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.isAuthenticated === "boolean") {
          setIsAuthenticated(parsed.isAuthenticated);
        }
        if (parsed.profile) setProfile(parsed.profile);
        if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
        if (Array.isArray(parsed.freelancers)) setFreelancers(parsed.freelancers);
        if (Array.isArray(parsed.annotations)) setAnnotations(parsed.annotations);
        if (Array.isArray(parsed.conversations)) setConversations(parsed.conversations);
        if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
        if (Array.isArray(parsed.activityFeed)) setActivityFeed(parsed.activityFeed);
      }
    } catch {
      // Ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          isAuthenticated,
          profile,
          projects,
          freelancers,
          annotations,
          conversations,
          notifications,
          activityFeed,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    isAuthenticated,
    profile,
    projects,
    freelancers,
    annotations,
    conversations,
    notifications,
    activityFeed,
  ]);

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

  const loginClient = (email: string, name?: string) => {
    setIsAuthenticated(true);
    setProfile((prev) => ({
      ...prev,
      email,
      name: name || prev.name,
    }));
  };

  const registerClient = (data: { name: string; email: string; company: string }) => {
    setIsAuthenticated(true);
    setProfile((prev) => ({
      ...prev,
      name: data.name,
      email: data.email,
      company: data.company,
      onboarded: false,
    }));
  };

  const logoutClient = () => {
    setIsAuthenticated(false);
  };

  const updateProfile = (patch: Partial<ClientProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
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

  const toggleDeliverable = (
    projectId: string,
    milestoneId: string,
    deliverableId: string
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        return {
          ...proj,
          milestones: proj.milestones.map((ms) => {
            if (ms.id !== milestoneId) return ms;
            const deliverables = ms.deliverables.map((d) =>
              d.id === deliverableId ? { ...d, completed: !d.completed } : d
            );
            const done = deliverables.filter((d) => d.completed).length;
            const progress = deliverables.length
              ? Math.round((done / deliverables.length) * 100)
              : ms.progress;
            return { ...ms, deliverables, progress };
          }),
        };
      })
    );
  };

  const updateMilestoneStatus = (
    projectId: string,
    milestoneId: string,
    status: MilestoneStatus,
    changeNote?: string
  ) => {
    let targetTitle = "";
    let msTitle = "";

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
          return {
            ...ms,
            status,
            progress: status === "Approved" ? 100 : status === "In Progress" ? Math.min(85, ms.progress) : ms.progress,
            approvedAt: status === "Approved" ? new Date().toISOString() : ms.approvedAt,
            changeRequestNote: status === "In Progress" ? changeNote : ms.changeRequestNote,
          };
        });

        // Unlock next phase when current phase is approved
        const unlockedMilestones = updatedMilestones.map((ms) => {
          if (
            approvedPhaseNumber > 0 &&
            ms.phaseNumber === approvedPhaseNumber + 1 &&
            ms.status === "Not Started"
          ) {
            return { ...ms, status: "In Progress" as MilestoneStatus, progress: 15 };
          }
          return ms;
        });

        const allApproved =
          unlockedMilestones.length > 0 &&
          unlockedMilestones.every((m) => m.status === "Approved");
        const hasReview = unlockedMilestones.some((m) => m.status === "In Review");

        return {
          ...proj,
          status: allApproved
            ? "completed"
            : hasReview
              ? "awaiting_approval"
              : "in_progress",
          updatedAt: new Date().toISOString(),
          milestones: unlockedMilestones,
        };
      })
    );

    if (targetTitle) {
      if (status === "Approved") {
        pushActivity({
          projectId,
          projectTitle: targetTitle,
          actor: profile.name,
          actorRole: "Client",
          action: `Approved milestone: ${msTitle}`,
          detail: "Next project phase unlocked for execution.",
          category: "milestone",
        });
        pushNotification({
          type: "milestone_approved",
          title: "Milestone approved",
          description: `You approved '${msTitle}' on ${targetTitle}.`,
          projectId,
          projectTitle: targetTitle,
          actionHref: `/projects/${projectId}`,
        });
      } else if (changeNote) {
        pushActivity({
          projectId,
          projectTitle: targetTitle,
          actor: profile.name,
          actorRole: "Client",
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
          actionHref: `/projects/${projectId}`,
        });
      }
    }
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
        actionHref: `/projects/${proj.id}/review`,
      });
    }

    return newAnn;
  };

  const updateAnnotationStatus = (annotationId: string, status: AnnotationStatus) => {
    setAnnotations((prev) =>
      prev.map((a) => (a.id === annotationId ? { ...a, status } : a))
    );
  };

  const reviewAnnotationInterpretation = (
    annotationId: string,
    action: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => {
    setAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== annotationId || !a.aiInterpretation) return a;
        return {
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
      })
    );
  };

  const sendMessage = (
    conversationId: string,
    content: string,
    attachmentName?: string
  ) => {
    const newMsg = {
      id: `msg-${Date.now()}`,
      senderId: profile.id,
      senderName: profile.name,
      senderRole: "client" as const,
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
    setProjects(fresh.projects);
    setFreelancers(fresh.freelancers);
    setAnnotations(fresh.annotations);
    setConversations(fresh.conversations);
    setNotifications(fresh.notifications);
    setActivityFeed(fresh.activityFeed);
    setIsAuthenticated(true);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <ClientStoreContext.Provider
      value={{
        hydrated,
        isAuthenticated,
        isMockMode: initial.isMockMode,
        profile,
        projects,
        freelancers,
        screenshots,
        annotations,
        conversations,
        notifications,
        activityFeed,
        loginClient,
        registerClient,
        logoutClient,
        updateProfile,
        createProjectFromWizard,
        updateProjectBriefText,
        answerClarification,
        selectFreelancerForProject,
        toggleDeliverable,
        updateMilestoneStatus,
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
