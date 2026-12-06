"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  classifyScopeRequestMock,
  generateGroundedProposalDraft,
  verifyProposalFidelity,
} from "@/services/aiAssistantService";
import {
  createEmptyDeveloperProfile,
  loadDeveloperWorkspaceSnapshot,
} from "@/services/developerWorkspaceService";
import {
  AccountRole,
  AnnotationStatus,
  ClientAnnotation,
  DeveloperMilestone,
  DeveloperNotification,
  DeveloperProposal,
  FreelancerProfile,
  MessageThread,
  MilestoneStatus,
  ProjectInvitation,
  ReviewPreviewAsset,
  ScopeClassification,
  ScopeWatchRecord,
  SpecialistProject,
  TeamMember,
  WorkspaceActivityItem,
} from "@/types";

interface DeveloperStoreValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  emailVerified: boolean;
  isMockMode: boolean;
  profile: FreelancerProfile;
  invitations: ProjectInvitation[];
  proposals: DeveloperProposal[];
  projects: SpecialistProject[];
  previews: ReviewPreviewAsset[];
  annotations: ClientAnnotation[];
  scopeWatch: ScopeWatchRecord[];
  threads: MessageThread[];
  notifications: DeveloperNotification[];
  activityLog: WorkspaceActivityItem[];
  directoryUsers: ReturnType<typeof loadDeveloperWorkspaceSnapshot>["directoryUsers"];

  // Auth & Profile
  loginFreelancer: (email: string, name?: string) => void;
  registerFreelancer: (data: { fullName: string; email: string; title: string }) => void;
  verifyEmailMock: () => void;
  switchRoleMode: (role: AccountRole) => void;
  logoutFreelancer: () => void;
  updateProfile: (patch: Partial<FreelancerProfile>) => void;

  // Proposals & Invitations
  createOrRegenerateProposalDraft: (invitationId: string) => DeveloperProposal | null;
  saveProposalEdit: (
    proposalId: string,
    updates: {
      summary: string;
      relevantExperience: string;
      approachSteps: string[];
      portfolioRefs: string[];
      estimatedTimeline: string;
    }
  ) => void;
  submitProposal: (proposalId: string) => void;
  withdrawProposal: (proposalId: string) => void;
  acceptSelectedProject: (proposalId: string) => SpecialistProject | null;
  declineSelectedProject: (proposalId: string) => void;

  // Team Management
  addTeamMember: (
    projectId: string,
    member: Omit<TeamMember, "id" | "progressPct" | "status">
  ) => void;
  removeTeamMember: (projectId: string, memberId: string) => void;
  updateTeamMemberAssignment: (
    projectId: string,
    memberId: string,
    patch: Partial<Pick<TeamMember, "specialty" | "role" | "assignedPhases" | "assignedTasks">>
  ) => void;

  // Milestones & Previews
  createMilestone: (
    projectId: string,
    input: {
      phaseNumber: number;
      phaseTitle: string;
      name: string;
      description: string;
      assignedOwner: string;
      dueDate: string;
      deliverables: string[];
    }
  ) => void;
  toggleMilestoneDeliverable: (
    projectId: string,
    milestoneId: string,
    deliverableId: string
  ) => void;
  updateMilestoneStatus: (
    projectId: string,
    milestoneId: string,
    status: MilestoneStatus
  ) => void;
  attachPreviewToMilestone: (input: {
    projectId: string;
    milestoneId: string;
    title: string;
    version: string;
    imageUrl: string;
    livePreviewUrl?: string;
    kind: ReviewPreviewAsset["kind"];
  }) => ReviewPreviewAsset;

  // Annotations & AI Interpretation
  decideAnnotationInterpretation: (
    annotationId: string,
    decision: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => void;
  resolveAnnotation: (annotationId: string) => void;

  // Scope Watch
  evaluateNewClientRequest: (projectId: string, requestText: string) => ScopeWatchRecord;
  overrideScopeClassification: (
    recordId: string,
    newClassification: ScopeClassification,
    reason: string
  ) => void;
  decideScopeChangeRequest: (
    recordId: string,
    decision: "accept" | "dismiss",
    dismissReason?: string
  ) => void;

  // Messaging & Notifications
  sendThreadMessage: (threadId: string, content: string, attachmentName?: string) => void;
  markThreadRead: (threadId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoWorkspace: () => void;
}

const LEGACY_DEV_STORAGE_KEY = "briefready_developer_prototype_v1";
const SESSION_KEY = "briefready_developer_session_v2";
const USER_DEV_STORAGE_PREFIX = "briefready_developer_v2_";

const DeveloperStoreContext = createContext<DeveloperStoreValue | null>(null);

export function DeveloperStoreProvider({ children }: { children: React.ReactNode }) {
  const initial = loadDeveloperWorkspaceSnapshot();

  const [hydrated, setHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profile, setProfile] = useState<FreelancerProfile>(initial.profile);
  const [invitations, setInvitations] = useState<ProjectInvitation[]>(initial.invitations);
  const [proposals, setProposals] = useState<DeveloperProposal[]>(initial.proposals);
  const [projects, setProjects] = useState<SpecialistProject[]>(initial.projects);
  const [previews, setPreviews] = useState<ReviewPreviewAsset[]>(initial.previews);
  const [annotations, setAnnotations] = useState<ClientAnnotation[]>(initial.annotations);
  const [scopeWatch, setScopeWatch] = useState<ScopeWatchRecord[]>(initial.scopeWatch);
  const [threads, setThreads] = useState<MessageThread[]>(initial.threads);
  const [notifications, setNotifications] = useState<DeveloperNotification[]>(
    initial.notifications
  );
  const [activityLog, setActivityLog] = useState<WorkspaceActivityItem[]>(
    initial.activityLog
  );

  const userKey = (profile.contactEmail || profile.id || "").toLowerCase().trim();
  const activeStorageKey = userKey ? `${USER_DEV_STORAGE_PREFIX}${userKey}` : null;

  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_DEV_STORAGE_KEY);
      const activeUserKey = window.localStorage.getItem(SESSION_KEY);
      if (activeUserKey) {
        const raw = window.localStorage.getItem(`${USER_DEV_STORAGE_PREFIX}${activeUserKey}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          setIsAuthenticated(Boolean(parsed.isAuthenticated));
          if (parsed.profile) setProfile(parsed.profile);
          if (Array.isArray(parsed.invitations)) setInvitations(parsed.invitations);
          if (Array.isArray(parsed.proposals)) setProposals(parsed.proposals);
          if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
          if (Array.isArray(parsed.previews)) setPreviews(parsed.previews);
          if (Array.isArray(parsed.annotations)) setAnnotations(parsed.annotations);
          if (Array.isArray(parsed.scopeWatch)) setScopeWatch(parsed.scopeWatch);
          if (Array.isArray(parsed.threads)) setThreads(parsed.threads);
          if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
          if (Array.isArray(parsed.activityLog)) setActivityLog(parsed.activityLog);
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || !activeStorageKey || !isAuthenticated) return;
    try {
      window.localStorage.setItem(SESSION_KEY, userKey);
      window.localStorage.setItem(
        activeStorageKey,
        JSON.stringify({
          isAuthenticated,
          profile,
          invitations,
          proposals,
          projects,
          previews,
          annotations,
          scopeWatch,
          threads,
          notifications,
          activityLog,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [
    hydrated,
    activeStorageKey,
    userKey,
    isAuthenticated,
    profile,
    invitations,
    proposals,
    projects,
    previews,
    annotations,
    scopeWatch,
    threads,
    notifications,
    activityLog,
  ]);

  const appendActivity = (item: Omit<WorkspaceActivityItem, "id" | "timestamp">) => {
    setActivityLog((prev) => [
      { ...item, id: `wa-${Date.now()}`, timestamp: new Date().toISOString() },
      ...prev,
    ]);
  };

  const appendNotification = (
    item: Omit<DeveloperNotification, "id" | "timestamp" | "read">
  ) => {
    setNotifications((prev) => [
      {
        ...item,
        id: `dn-${Date.now()}`,
        timestamp: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);
  };

  const loginFreelancer = (email: string, name?: string) => {
    const key = email.toLowerCase().trim();
    const savedRaw =
      typeof window !== "undefined"
        ? window.localStorage.getItem(`${USER_DEV_STORAGE_PREFIX}${key}`)
        : null;
    if (savedRaw) {
      try {
        const parsed = JSON.parse(savedRaw);
        setIsAuthenticated(true);
        if (parsed.profile) {
          setProfile({
            ...parsed.profile,
            contactEmail: email,
            fullName: name || parsed.profile.fullName || email.split("@")[0],
          });
        }
        if (Array.isArray(parsed.invitations)) setInvitations(parsed.invitations);
        if (Array.isArray(parsed.proposals)) setProposals(parsed.proposals);
        if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
        if (Array.isArray(parsed.previews)) setPreviews(parsed.previews);
        if (Array.isArray(parsed.annotations)) setAnnotations(parsed.annotations);
        if (Array.isArray(parsed.scopeWatch)) setScopeWatch(parsed.scopeWatch);
        if (Array.isArray(parsed.threads)) setThreads(parsed.threads);
        if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
        if (Array.isArray(parsed.activityLog)) setActivityLog(parsed.activityLog);
        return;
      } catch {
        // fallback to fresh state below
      }
    }

    setIsAuthenticated(true);
    setProfile(
      createEmptyDeveloperProfile({
        id: `dev-${Date.now()}`,
        contactEmail: email,
        fullName: name?.trim() || email.split("@")[0],
      })
    );
    setInvitations([]);
    setProposals([]);
    setProjects([]);
    setPreviews([]);
    setAnnotations([]);
    setScopeWatch([]);
    setThreads([]);
    setNotifications([]);
    setActivityLog([]);
  };

  const registerFreelancer = (data: {
    fullName: string;
    email: string;
    title: string;
  }) => {
    setIsAuthenticated(true);
    setProfile(
      createEmptyDeveloperProfile({
        id: `dev-${Date.now()}`,
        fullName: data.fullName,
        contactEmail: data.email,
        title: data.title,
        emailVerified: false,
        onboarded: false,
        activeRole: "freelancer",
      })
    );
    setInvitations([]);
    setProposals([]);
    setProjects([]);
    setPreviews([]);
    setAnnotations([]);
    setScopeWatch([]);
    setThreads([]);
    setNotifications([]);
    setActivityLog([]);
  };

  const verifyEmailMock = () => {
    setProfile((prev) => ({ ...prev, emailVerified: true }));
  };

  const switchRoleMode = (role: AccountRole) => {
    setProfile((prev) => ({ ...prev, activeRole: role }));
  };

  const logoutFreelancer = () => {
    setIsAuthenticated(false);
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const updateProfile = (patch: Partial<FreelancerProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const createOrRegenerateProposalDraft = (invitationId: string) => {
    const inv = invitations.find((i) => i.id === invitationId);
    if (!inv) return null;

    const existing = proposals.find((p) => p.invitationId === invitationId);
    const draftPayload = generateGroundedProposalDraft(inv, profile.bio);

    if (existing) {
      const updated: DeveloperProposal = {
        ...existing,
        ...draftPayload,
        status: existing.status === "Selected" ? "Selected" : "Draft",
      };
      setProposals((prev) => prev.map((p) => (p.id === existing.id ? updated : p)));
      return updated;
    }

    const created: DeveloperProposal = {
      id: `prop-${Date.now().toString(36)}`,
      status: "Draft",
      ...draftPayload,
    };
    setProposals((prev) => [created, ...prev]);
    return created;
  };

  const saveProposalEdit = (
    proposalId: string,
    updates: {
      summary: string;
      relevantExperience: string;
      approachSteps: string[];
      portfolioRefs: string[];
      estimatedTimeline: string;
    }
  ) => {
    setProposals((prev) =>
      prev.map((p) => {
        if (p.id !== proposalId) return p;
        const inv = invitations.find((i) => i.id === p.invitationId);
        const fidelity = inv
          ? verifyProposalFidelity(
              inv,
              updates.summary,
              updates.approachSteps,
              p.preservedConfirmedFacts,
              p.acknowledgedOpenQuestions
            )
          : p.fidelity;

        return {
          ...p,
          ...updates,
          fidelity,
        };
      })
    );
  };

  const submitProposal = (proposalId: string) => {
    const target = proposals.find((p) => p.id === proposalId);
    if (!target) return;

    setProposals((prev) =>
      prev.map((p) =>
        p.id === proposalId
          ? { ...p, status: "Submitted", submittedAt: new Date().toISOString() }
          : p
      )
    );
    appendActivity({
      projectId: target.projectId,
      projectTitle: target.projectTitle,
      actor: profile.fullName,
      action: "Submitted tailored proposal",
      detail: "Grounded in Confirmed brief quotes and open clarification items.",
      category: "proposal",
    });
    appendNotification({
      type: "proposal_status",
      title: "Proposal submitted",
      description: `Your proposal for '${target.projectTitle}' is now under client review.`,
      projectTitle: target.projectTitle,
      href: "/proposals",
    });
  };

  const withdrawProposal = (proposalId: string) => {
    setProposals((prev) =>
      prev.map((p) => (p.id === proposalId ? { ...p, status: "Withdrawn" } : p))
    );
  };

  const acceptSelectedProject = (proposalId: string): SpecialistProject | null => {
    const prop = proposals.find((p) => p.id === proposalId);
    const inv = invitations.find((i) => i.id === prop?.invitationId);
    if (!prop || !inv) return null;

    const existingProject = projects.find((p) => p.id === prop.projectId);
    if (existingProject) return existingProject;

    const newProject: SpecialistProject = {
      id: prop.projectId,
      title: inv.projectTitle,
      clientName: inv.clientName,
      clientCompany: inv.clientCompany,
      category: inv.category,
      currentPhase: "Phase 1 · Initial Architecture",
      briefVersion: "v1.0 (Confirmed)",
      progress: 15,
      nextMilestone: inv.deliverablesChecklist[0] || "Phase 1 Kickoff Deliverable",
      dueDate: "2026-12-22",
      status: "Active",
      originalClientRequest: inv.originalClientRequest,
      confirmedBrief: inv.confirmedRequirements,
      deliverablesChecklist: inv.deliverablesChecklist,
      teamMembers: [
        {
          id: `tm-${Date.now()}`,
          name: profile.fullName,
          email: profile.contactEmail,
          role: "Lead Developer",
          specialty: profile.specializations[0] || "Full-Stack Product Lead",
          avatarColor: profile.avatarColor,
          isLead: true,
          assignedPhases: [1, 2],
          assignedTasks: [inv.deliverablesChecklist[0] || "Phase 1 foundation"],
          progressPct: 15,
          status: "Online",
        },
      ],
      milestones: [
        {
          id: `ms-${Date.now()}-1`,
          projectId: prop.projectId,
          phaseNumber: 1,
          phaseTitle: "Phase 1 · Foundation & Core Flow",
          name: inv.deliverablesChecklist[0] || "Phase 1 Foundation",
          description: "Initial architecture and confirmed workflow implementation.",
          assignedOwner: profile.fullName,
          dueDate: "2026-12-22",
          status: "In progress",
          progress: 20,
          deliverables: inv.deliverablesChecklist.slice(0, 2).map((label, idx) => ({
            id: `del-${idx}`,
            label,
            completed: false,
          })),
        },
        {
          id: `ms-${Date.now()}-2`,
          projectId: prop.projectId,
          phaseNumber: 2,
          phaseTitle: "Phase 2 · Final Delivery & QA",
          name: inv.deliverablesChecklist[1] || "Final QA & Signoff",
          description: "Locked until Phase 1 receives client approval.",
          assignedOwner: profile.fullName,
          dueDate: "2027-01-12",
          status: "Not started",
          progress: 0,
          deliverables: [
            { id: "del-qa", label: "Final visual QA & handoff", completed: false },
          ],
        },
      ],
    };

    setProjects((prev) => [newProject, ...prev]);
    setInvitations((prev) =>
      prev.map((i) => (i.id === inv.id ? { ...i, projectStatus: "Selected" } : i))
    );
    setProfile((prev) => ({
      ...prev,
      projectsAccepted: prev.projectsAccepted + 1,
    }));

    appendActivity({
      projectId: newProject.id,
      projectTitle: newProject.title,
      actor: profile.fullName,
      action: "Accepted project as Lead Specialist",
      detail: "Workspace created with Phase 1 active and Phase 2 sequentially locked.",
      category: "phase",
    });

    return newProject;
  };

  const declineSelectedProject = (proposalId: string) => {
    const prop = proposals.find((p) => p.id === proposalId);
    setProposals((prev) =>
      prev.map((p) => (p.id === proposalId ? { ...p, status: "Declined" } : p))
    );
    if (prop) {
      setInvitations((prev) =>
        prev.map((i) =>
          i.id === prop.invitationId ? { ...i, projectStatus: "Declined" } : i
        )
      );
      appendNotification({
        type: "project_decision",
        title: "Project declined",
        description: `Declined '${prop.projectTitle}'. Client can proceed to the next shortlisted specialist.`,
        projectTitle: prop.projectTitle,
        href: "/proposals",
      });
    }
  };

  const addTeamMember = (
    projectId: string,
    member: Omit<TeamMember, "id" | "progressPct" | "status">
  ) => {
    const newMember: TeamMember = {
      ...member,
      id: `tm-${Date.now().toString(36)}`,
      progressPct: 0,
      status: "Online",
    };

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, teamMembers: [...p.teamMembers, newMember] }
          : p
      )
    );

    const proj = projects.find((p) => p.id === projectId);
    if (proj) {
      setThreads((prev) => [
        {
          id: `thr-spec-${Date.now().toString(36)}`,
          projectId,
          projectTitle: proj.title,
          threadType: "specialist-internal",
          participantName: member.name,
          participantRole: `${member.role} (Team Thread)`,
          participantAvatarColor: member.avatarColor,
          unreadCount: 0,
          lastMessageAt: new Date().toISOString(),
          messages: [
            {
              id: `msg-${Date.now()}`,
              senderName: profile.fullName,
              senderRole: "lead",
              content: `Welcome to ${proj.title}, ${member.name}! Assigned specialty: ${member.specialty}.`,
              timestamp: new Date().toISOString(),
              readByRecipient: true,
            },
          ],
        },
        ...prev,
      ]);
    }
  };

  const removeTeamMember = (projectId: string, memberId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              teamMembers: p.teamMembers.filter((m) => m.id !== memberId || m.isLead),
            }
          : p
      )
    );
  };

  const updateTeamMemberAssignment = (
    projectId: string,
    memberId: string,
    patch: Partial<Pick<TeamMember, "specialty" | "role" | "assignedPhases" | "assignedTasks">>
  ) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              teamMembers: p.teamMembers.map((m) =>
                m.id === memberId ? { ...m, ...patch } : m
              ),
            }
          : p
      )
    );
  };

  const createMilestone = (
    projectId: string,
    input: {
      phaseNumber: number;
      phaseTitle: string;
      name: string;
      description: string;
      assignedOwner: string;
      dueDate: string;
      deliverables: string[];
    }
  ) => {
    const newMs: DeveloperMilestone = {
      id: `ms-${Date.now().toString(36)}`,
      projectId,
      phaseNumber: input.phaseNumber,
      phaseTitle: input.phaseTitle,
      name: input.name,
      description: input.description,
      assignedOwner: input.assignedOwner,
      dueDate: input.dueDate,
      status: "Not started",
      progress: 0,
      deliverables: input.deliverables.map((label, idx) => ({
        id: `d-${Date.now()}-${idx}`,
        label,
        completed: false,
      })),
    };

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, milestones: [...p.milestones, newMs] } : p
      )
    );
  };

  const toggleMilestoneDeliverable = (
    projectId: string,
    milestoneId: string,
    deliverableId: string
  ) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          milestones: p.milestones.map((ms) => {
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
    status: MilestoneStatus
  ) => {
    let projTitle = "";
    let msName = "";

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        projTitle = p.title;
        let approvedPhase = 0;

        const nextMilestones = p.milestones.map((ms) => {
          if (ms.id !== milestoneId) return ms;
          msName = ms.name;
          if (status === "Approved") approvedPhase = ms.phaseNumber;
          return {
            ...ms,
            status,
            progress: status === "Approved" ? 100 : ms.progress,
            submittedAt: status === "In review" ? new Date().toISOString() : ms.submittedAt,
            approvedAt: status === "Approved" ? new Date().toISOString() : ms.approvedAt,
          };
        });

        const unlocked = nextMilestones.map((ms) =>
          approvedPhase > 0 &&
          ms.phaseNumber === approvedPhase + 1 &&
          ms.status === "Not started"
            ? { ...ms, status: "In progress" as MilestoneStatus, progress: 15 }
            : ms
        );

        return { ...p, milestones: unlocked };
      })
    );

    if (projTitle) {
      appendActivity({
        projectId,
        projectTitle: projTitle,
        actor: profile.fullName,
        action: `Milestone moved to ${status}`,
        detail: msName,
        category: status === "Approved" ? "approval" : "phase",
      });
    }
  };

  const attachPreviewToMilestone = (input: {
    projectId: string;
    milestoneId: string;
    title: string;
    version: string;
    imageUrl: string;
    livePreviewUrl?: string;
    kind: ReviewPreviewAsset["kind"];
  }): ReviewPreviewAsset => {
    const asset: ReviewPreviewAsset = {
      id: `prev-${Date.now().toString(36)}`,
      projectId: input.projectId,
      milestoneId: input.milestoneId,
      title: input.title,
      version: input.version,
      imageUrl: input.imageUrl,
      livePreviewUrl: input.livePreviewUrl,
      uploadedBy: profile.fullName,
      uploadedAt: new Date().toISOString(),
      kind: input.kind,
    };

    setPreviews((prev) => [asset, ...prev]);
    setProjects((prev) =>
      prev.map((p) =>
        p.id === input.projectId
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === input.milestoneId
                  ? { ...m, previewId: asset.id, status: "In review" }
                  : m
              ),
            }
          : p
      )
    );

    const proj = projects.find((p) => p.id === input.projectId);
    if (proj) {
      appendActivity({
        projectId: proj.id,
        projectTitle: proj.title,
        actor: profile.fullName,
        action: `Submitted preview ${asset.version}`,
        detail: `${asset.title} marked ready for client visual review.`,
        category: "phase",
      });
      appendNotification({
        type: "milestone_ready",
        title: "Preview submitted to client",
        description: `${asset.title} (${asset.version}) is now In review.`,
        projectTitle: proj.title,
        href: "/reviews",
      });
    }

    return asset;
  };

  const decideAnnotationInterpretation = (
    annotationId: string,
    decision: "accepted" | "edited" | "rejected",
    editedSummary?: string
  ) => {
    setAnnotations((prev) =>
      prev.map((ann) => {
        if (ann.id !== annotationId || !ann.aiInterpretation) return ann;
        const nextStatus: AnnotationStatus =
          decision === "accepted" || decision === "edited" ? "Accepted" : "Open";
        return {
          ...ann,
          status: nextStatus,
          aiInterpretation: {
            ...ann.aiInterpretation,
            specialistDecision: decision,
            summary: editedSummary || ann.aiInterpretation.summary,
            specialistNote: editedSummary,
          },
        };
      })
    );
  };

  const resolveAnnotation = (annotationId: string) => {
    const ann = annotations.find((a) => a.id === annotationId);
    setAnnotations((prev) =>
      prev.map((a) => (a.id === annotationId ? { ...a, status: "Resolved" } : a))
    );
    if (ann) {
      const proj = projects.find((p) => p.id === ann.projectId);
      if (proj) {
        appendActivity({
          projectId: proj.id,
          projectTitle: proj.title,
          actor: profile.fullName,
          action: `Resolved client annotation #${ann.indexNumber}`,
          detail: ann.comment,
          category: "annotation",
        });
      }
    }
  };

  const evaluateNewClientRequest = (
    projectId: string,
    requestText: string
  ): ScopeWatchRecord => {
    const proj = projects.find((p) => p.id === projectId);
    const quotes =
      proj?.confirmedBrief.map((c) => c.supportingQuote || c.title) || [];
    const result = classifyScopeRequestMock(requestText, quotes);

    const record: ScopeWatchRecord = {
      id: `sw-${Date.now().toString(36)}`,
      projectId,
      projectTitle: proj?.title || "Active Project",
      newClientRequest: requestText,
      matchingConfirmedQuote: result.matchingQuote,
      aiClassification: result.classification,
      reason: result.reason,
      date: new Date().toISOString(),
      changeRequestStatus:
        result.classification === "New / out of scope" ? "Pending Review" : "None",
    };

    setScopeWatch((prev) => [record, ...prev]);

    if (result.classification === "New / out of scope" && proj) {
      appendActivity({
        projectId: proj.id,
        projectTitle: proj.title,
        actor: "Scope Watch AI",
        action: "Raised change request for out-of-scope item",
        detail: requestText,
        category: "scope",
      });
      appendNotification({
        type: "change_request_raised",
        title: "Scope Watch flagged New / out of scope request",
        description: `Lead and client notified for '${proj.title}'.`,
        projectTitle: proj.title,
        href: "/scope-watch",
      });
    }

    return record;
  };

  const overrideScopeClassification = (
    recordId: string,
    newClassification: ScopeClassification,
    reason: string
  ) => {
    setScopeWatch((prev) =>
      prev.map((rec) => {
        if (rec.id !== recordId) return rec;
        return {
          ...rec,
          leadOverrideClassification: newClassification,
          overrideLog: `Overridden by ${profile.fullName} from "${rec.aiClassification}" to "${newClassification}" (${reason}) on ${new Date().toLocaleDateString()}`,
          changeRequestStatus:
            newClassification === "New / out of scope" ? "Pending Review" : "None",
        };
      })
    );
  };

  const decideScopeChangeRequest = (
    recordId: string,
    decision: "accept" | "dismiss",
    dismissReason?: string
  ) => {
    const target = scopeWatch.find((r) => r.id === recordId);
    if (!target) return;

    if (decision === "accept") {
      setScopeWatch((prev) =>
        prev.map((r) =>
          r.id === recordId
            ? {
                ...r,
                changeRequestStatus: "Accepted (New Brief v2)",
                briefVersionTag: "v2.0",
              }
            : r
        )
      );
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== target.projectId) return p;
          return {
            ...p,
            briefVersion: "v2.0 (Updated via Change Request)",
            confirmedBrief: [
              ...p.confirmedBrief,
              {
                id: `cb-cr-${Date.now()}`,
                title: "Approved Scope Addendum",
                description: "Added via accepted Change Request.",
                category: "confirmed",
                supportingQuote: target.newClientRequest,
                domainTag: "Addendum v2",
              },
            ],
          };
        })
      );
      appendActivity({
        projectId: target.projectId,
        projectTitle: target.projectTitle,
        actor: profile.fullName,
        action: "Accepted Change Request → Brief v2.0",
        detail: target.newClientRequest,
        category: "scope",
      });
    } else {
      setScopeWatch((prev) =>
        prev.map((r) =>
          r.id === recordId
            ? {
                ...r,
                changeRequestStatus: "Dismissed",
                dismissReason: dismissReason || "Excluded from current phase scope.",
              }
            : r
        )
      );
      appendActivity({
        projectId: target.projectId,
        projectTitle: target.projectTitle,
        actor: profile.fullName,
        action: "Dismissed Change Request",
        detail: dismissReason || "Retained original confirmed brief.",
        category: "scope",
      });
    }
  };

  const sendThreadMessage = (
    threadId: string,
    content: string,
    attachmentName?: string
  ) => {
    const msg = {
      id: `msg-${Date.now()}`,
      senderName: profile.fullName,
      senderRole: "lead" as const,
      content,
      timestamp: new Date().toISOString(),
      readByRecipient: false,
      attachmentName,
    };
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, lastMessageAt: msg.timestamp, messages: [...t.messages, msg] }
          : t
      )
    );
  };

  const markThreadRead = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t))
    );
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const resetDemoWorkspace = () => {
    const fresh = loadDeveloperWorkspaceSnapshot();
    setInvitations(fresh.invitations);
    setProposals(fresh.proposals);
    setProjects(fresh.projects);
    setPreviews(fresh.previews);
    setAnnotations(fresh.annotations);
    setScopeWatch(fresh.scopeWatch);
    setThreads(fresh.threads);
    setNotifications(fresh.notifications);
    setActivityLog(fresh.activityLog);
    try {
      if (activeStorageKey) {
        window.localStorage.removeItem(activeStorageKey);
      }
      window.localStorage.removeItem(LEGACY_DEV_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <DeveloperStoreContext.Provider
      value={{
        hydrated,
        isAuthenticated,
        emailVerified: profile.emailVerified,
        isMockMode: initial.isMockMode,
        profile,
        invitations,
        proposals,
        projects,
        previews,
        annotations,
        scopeWatch,
        threads,
        notifications,
        activityLog,
        directoryUsers: initial.directoryUsers,
        loginFreelancer,
        registerFreelancer,
        verifyEmailMock,
        switchRoleMode,
        logoutFreelancer,
        updateProfile,
        createOrRegenerateProposalDraft,
        saveProposalEdit,
        submitProposal,
        withdrawProposal,
        acceptSelectedProject,
        declineSelectedProject,
        addTeamMember,
        removeTeamMember,
        updateTeamMemberAssignment,
        createMilestone,
        toggleMilestoneDeliverable,
        updateMilestoneStatus,
        attachPreviewToMilestone,
        decideAnnotationInterpretation,
        resolveAnnotation,
        evaluateNewClientRequest,
        overrideScopeClassification,
        decideScopeChangeRequest,
        sendThreadMessage,
        markThreadRead,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoWorkspace,
      }}
    >
      {children}
    </DeveloperStoreContext.Provider>
  );
}

export function useDeveloperStore(): DeveloperStoreValue {
  const ctx = useContext(DeveloperStoreContext);
  if (!ctx) {
    throw new Error("useDeveloperStore must be used inside DeveloperStoreProvider");
  }
  return ctx;
}
