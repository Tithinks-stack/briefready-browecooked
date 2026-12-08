import { deriveDeliverablesChecklist } from "@/services/briefAnalysisService";
import {
  createEmptyClientProfile,
  createEmptyFreelancerProfile,
} from "@/services/clientWorkspaceService";
import { getSupabaseClient, supabaseGetAccessToken } from "@/services/supabaseClient";
import {
  ActivityEvent,
  AnnotationAIInterpretation,
  AppointmentStatus,
  AppNotification,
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
  ReviewScreenshot,
  UserRole,
  VisualAnnotation,
} from "@/types";

export interface DynamicWorkspaceSlice {
  profile: ClientProfile | null;
  freelancerProfile: FreelancerProfile | null;
  projects: Project[];
  freelancers: FreelancerCandidate[];
  screenshots: ReviewScreenshot[];
  annotations: VisualAnnotation[];
  notifications: AppNotification[];
  activityFeed: ActivityEvent[];
  conversations: Conversation[];
  chatContacts: ChatContact[];
}

export type PersistenceBackend = "supabase" | "local";

const VALID_MILESTONE_STATUSES: MilestoneStatus[] = [
  "Not Started",
  "In Progress",
  "In Review",
  "Approved",
];

function normalizeMilestoneStatus(raw: string): MilestoneStatus {
  const found = VALID_MILESTONE_STATUSES.find(
    (s) => s.toLowerCase() === raw.toLowerCase()
  );
  return found || "In Progress";
}

function isMissingTableError(message?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes("does not exist") ||
    lower.includes("could not find the table") ||
    lower.includes("schema cache")
  );
}

/**
 * Fetches the live dynamic workspace for an authenticated user from Supabase.
 * Never returns static or demo fallback data.
 */
export async function fetchDynamicWorkspaceFromSupabase(
  userId: string,
  role: UserRole,
  fallbackEmail: string,
  fallbackName: string
): Promise<{
  slice: DynamicWorkspaceSlice;
  backend: PersistenceBackend;
  error?: string;
}> {
  const emptySlice: DynamicWorkspaceSlice = {
    profile: null,
    freelancerProfile: null,
    projects: [],
    freelancers: [],
    screenshots: [],
    annotations: [],
    notifications: [],
    activityFeed: [],
    conversations: [],
    chatContacts: [],
  };

  const client = getSupabaseClient();
  if (!client || !userId) {
    return { slice: emptySlice, backend: "local" };
  }

  try {
    // 1. Fetch user's own profile record & real projects (strictly excluding is_demo = true)
    const [profileRes, projRes, approvedFreelancersRes] = await Promise.all([
      client.from("profiles").select("*").eq("id", userId).maybeSingle(),
      client
        .from("projects")
        .select("*")
        .eq("is_demo", false)
        .or(`client_id.eq.${userId},lead_freelancer_id.eq.${userId}`)
        .order("created_at", { ascending: false }),
      client
        .from("freelancer_profiles")
        .select("*")
        .eq("status", "approved")
        .order("updated_at", { ascending: false }),
    ]);

    let resolvedClientProfile: ClientProfile | null = null;
    let resolvedFreelancerProfile: FreelancerProfile | null = null;

    const pRow = profileRes.data as Record<string, unknown> | null;
    const meta = (pRow?.metadata as Record<string, unknown> | undefined) || {};
    const resolvedFullName =
      (pRow?.full_name as string | undefined) || fallbackName || fallbackEmail.split("@")[0];
    const resolvedEmail = (pRow?.email as string | undefined) || fallbackEmail;

    if (role === "client" || role === "admin") {
      resolvedClientProfile = createEmptyClientProfile({
        id: userId,
        name: resolvedFullName,
        email: resolvedEmail,
        role: (pRow?.professional_title as string | undefined) || "Client",
        company: (pRow?.company as string | undefined) || "",
        industry: (meta.industry as string | undefined) || "",
        teamSize: (meta.teamSize as string | undefined) || "",
        timezone: (pRow?.timezone as string | undefined) || "UTC",
        preferredCadence:
          (meta.preferredCadence as string | undefined) || "Weekly milestone review",
        bio: (pRow?.bio as string | undefined) || "",
        onboarded: typeof pRow?.onboarded === "boolean" ? pRow.onboarded : true,
        notificationPreferences:
          (meta.notificationPreferences as ClientProfile["notificationPreferences"]) ||
          createEmptyClientProfile().notificationPreferences,
        privacySettings:
          (meta.privacySettings as ClientProfile["privacySettings"]) ||
          createEmptyClientProfile().privacySettings,
      });
    }

    if (role === "freelancer") {
      const { data: fpRow } = await client
        .from("freelancer_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      const fp = fpRow as Record<string, unknown> | null;
      const otherLinks = Array.isArray(fp?.other_links)
        ? (fp?.other_links as { label?: string; url?: string }[]).map((l, idx) => ({
            id: `link-${idx}`,
            title: l.label || "Portfolio Link",
            url: l.url || "",
            category: "Portfolio",
          }))
        : [];
      if (typeof fp?.github_url === "string" && fp.github_url) {
        otherLinks.unshift({
          id: "github",
          title: "GitHub Profile",
          url: fp.github_url,
          category: "Code",
        });
      }
      if (typeof fp?.portfolio_url === "string" && fp.portfolio_url) {
        otherLinks.unshift({
          id: "portfolio",
          title: "Personal Portfolio",
          url: fp.portfolio_url,
          category: "Website",
        });
      }

      resolvedFreelancerProfile = createEmptyFreelancerProfile({
        id: userId,
        fullName: (fp?.full_name as string | undefined) || resolvedFullName,
        title:
          (fp?.professional_headline as string | undefined) ||
          (pRow?.professional_title as string | undefined) ||
          "",
        avatarColor:
          (pRow?.avatar_color as string | undefined) || "from-indigo-400 to-violet-500",
        bio: (fp?.short_bio as string | undefined) || (pRow?.bio as string | undefined) || "",
        skills: Array.isArray(fp?.skills) ? (fp.skills as string[]) : [],
        specializations: Array.isArray(fp?.skill_categories)
          ? (fp.skill_categories as string[])
          : [],
        portfolioLinks: otherLinks,
        contactEmail: (fp?.contact_email as string | undefined) || resolvedEmail,
        emailVerified: true,
        timezone: (pRow?.timezone as string | undefined) || "UTC",
        onboarded: fp?.status === "approved",
      });
    }

    // 2. Map ALL registered freelancers for Client matching/shortlist via server API (with fallback)
    let freelancers: FreelancerCandidate[] = [];
    if (role === "client" || role === "admin") {
      try {
        const token = await supabaseGetAccessToken();
        if (token && typeof window !== "undefined") {
          const resp = await fetch("/api/client/freelancers", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          if (resp.ok) {
            const payload = (await resp.json()) as {
              freelancers?: FreelancerCandidate[];
            };
            if (Array.isArray(payload.freelancers)) {
              freelancers = payload.freelancers;
            }
          }
        }
      } catch {
        // fall back to direct query below
      }
    }

    if (freelancers.length === 0 && Array.isArray(approvedFreelancersRes.data)) {
      freelancers = approvedFreelancersRes.data.map((row: Record<string, unknown>, idx: number) => {
        const skills = Array.isArray(row.skills) ? (row.skills as string[]) : [];
        const categories = Array.isArray(row.skill_categories)
          ? (row.skill_categories as string[])
          : [];
        const years = Number(row.years_of_experience || 0);
        return {
          id: String(row.user_id),
          name: String(row.full_name || "Freelancer"),
          email: row.contact_email ? String(row.contact_email) : undefined,
          title: String(row.professional_headline || row.current_role_title || "Specialist"),
          avatarColor:
            idx % 2 === 0
              ? "from-indigo-400 to-violet-500"
              : "from-violet-400 to-emerald-400",
          location: "Remote",
          timezone: "UTC",
          skills,
          skillCategories: categories,
          rating: 5.0,
          ratingCount: 0,
          completionRatio: 100,
          projectsCompleted: 0,
          shortIntro: String(row.short_bio || ""),
          availability: "Available",
          responseTime: "Verified Specialist",
          matchScore: Math.min(99, 82 + Math.min(years, 10) + Math.min(skills.length, 6)),
          matchExplanation:
            categories.length > 0
              ? `Approved specialist in ${categories.slice(0, 3).join(", ")}.`
              : "Admin-approved BriefReady specialist.",
          profileStatus: "approved",
          yearsOfExperience: years,
          pricingType: row.pricing_type === "Fixed Project" ? "Fixed Project" : "Hourly",
          startingRate:
            row.starting_rate !== null && row.starting_rate !== undefined
              ? Number(row.starting_rate)
              : null,
          currency: String(row.currency || "USD"),
          tailoredProposal: {
            summary:
              (row.short_bio as string) ||
              "Ready to align on confirmed requirements and milestone previews.",
            proposedApproach:
              categories.length > 0
                ? categories.slice(0, 3)
                : ["Requirement alignment", "Milestone preview delivery", "Visual QA"],
            estimatedTimeline:
              row.starting_rate && row.currency
                ? `${row.pricing_type || "Hourly"} from ${row.currency} ${row.starting_rate}`
                : "Flexible sprint cadence",
            firstMilestoneFocus: "Architecture & confirmed brief foundation",
          },
          invitationStatus: "pending",
        };
      });
    }

    // 3. Map projects + milestones + previews + annotations
    // For freelancers, also load via /api/freelancer/appointments so client profiles &
    // appointments are guaranteed to resolve even across RLS/extended_data edge cases.
    type ApiFreelancerSlice = {
      projects: Project[];
      screenshots: ReviewScreenshot[];
      annotations: VisualAnnotation[];
    };
    let apiFreelancerSlice: ApiFreelancerSlice | null = null;
    let apiConversations: Conversation[] | null = null;
    let apiChatContacts: ChatContact[] = [];

    if (typeof window !== "undefined") {
      try {
        const token = await supabaseGetAccessToken();
        if (token) {
          const [freelancerData, messagesData] = await Promise.all([
            role === "freelancer"
              ? fetch("/api/freelancer/appointments", {
                  headers: { Authorization: `Bearer ${token}` },
                  cache: "no-store",
                })
                  .then(async (r) =>
                    r.ok ? ((await r.json()) as ApiFreelancerSlice) : null
                  )
                  .catch(() => null)
              : Promise.resolve(null),
            fetch("/api/messages", {
              headers: { Authorization: `Bearer ${token}` },
              cache: "no-store",
            })
              .then(async (r) => {
                if (!r.ok) return null;
                const payload = (await r.json()) as {
                  conversations?: Conversation[];
                  contacts?: ChatContact[];
                };
                return {
                  conversations: Array.isArray(payload.conversations)
                    ? payload.conversations
                    : null,
                  contacts: Array.isArray(payload.contacts)
                    ? payload.contacts
                    : [],
                };
              })
              .catch(() => null),
          ]);
          apiFreelancerSlice = freelancerData;
          apiConversations = messagesData?.conversations ?? null;
          apiChatContacts = messagesData?.contacts ?? [];
        }
      } catch {
        // fall back to direct client queries
      }
    }

    const projectRows = Array.isArray(projRes.data) ? projRes.data : [];
    const projectIds = projectRows.map((p) => String(p.id));

    let msRows: Record<string, unknown>[] = [];
    let prevRows: Record<string, unknown>[] = [];
    let annRows: Record<string, unknown>[] = [];

    if (projectIds.length > 0) {
      const [msRes, prevRes, annRes] = await Promise.all([
        client
          .from("milestones")
          .select("*")
          .in("project_id", projectIds)
          .order("phase_number", { ascending: true }),
        client
          .from("review_previews")
          .select("*")
          .in("project_id", projectIds)
          .order("uploaded_at", { ascending: false }),
        client
          .from("visual_annotations")
          .select("*")
          .in("project_id", projectIds)
          .order("index_number", { ascending: true }),
      ]);
      msRows = (msRes.data as Record<string, unknown>[]) || [];
      prevRows = (prevRes.data as Record<string, unknown>[]) || [];
      annRows = (annRes.data as Record<string, unknown>[]) || [];
    }

    const milestonesByProject = new Map<string, Milestone[]>();
    for (const row of msRows) {
      const ms: Milestone = {
        id: String(row.id),
        projectId: String(row.project_id),
        phaseNumber: Number(row.phase_number || 1),
        phaseTitle: String(row.phase_title || "Phase 1"),
        title: String(row.title || "Milestone"),
        description: String(row.description || ""),
        assignedSpecialist: String(row.assigned_specialist || ""),
        dueDate: String(row.due_date || ""),
        status: normalizeMilestoneStatus(String(row.status || "In Progress")),
        progress: Number(row.progress ?? 0),
        deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
        reviewScreenshotId: (row.review_screenshot_id as string | null) || undefined,
        submittedAt: (row.submitted_at as string | null) || undefined,
        approvedAt: (row.approved_at as string | null) || undefined,
        changeRequestNote: (row.change_request_note as string | null) || undefined,
      };
      const list = milestonesByProject.get(ms.projectId) || [];
      list.push(ms);
      milestonesByProject.set(ms.projectId, list);
    }

    const projects: Project[] = projectRows.map((row: Record<string, unknown>) => {
      const ext = (row.extended_data as Record<string, unknown> | undefined) || {};
      const pid = String(row.id);
      const originalBriefText = String(row.original_brief_text || "");
      const expectedDeliverables = Array.isArray(ext.expectedDeliverables)
        ? (ext.expectedDeliverables as string[])
        : [];
      const requirements = Array.isArray(ext.requirements)
        ? (ext.requirements as Project["requirements"])
        : [];
      const clarifications = Array.isArray(ext.clarifications)
        ? (ext.clarifications as Project["clarifications"])
        : [];
      const deliverablesChecklist = Array.isArray(ext.deliverablesChecklist)
        ? (ext.deliverablesChecklist as Project["deliverablesChecklist"])
        : deriveDeliverablesChecklist({
            projectId: pid,
            originalBrief: originalBriefText,
            requirements,
            clarifications,
            expectedDeliverables,
          });

      const selectedFreelancerId =
        (row.lead_freelancer_id as string | null) ||
        (ext.selectedFreelancerId as string | undefined);
      const rawApptStatus = ext.appointmentStatus as AppointmentStatus | undefined;
      const derivedApptStatus: AppointmentStatus = rawApptStatus
        ? rawApptStatus
        : selectedFreelancerId
          ? row.status === "in_progress" ||
            row.status === "awaiting_approval" ||
            row.status === "completed"
            ? "approved"
            : "pending_freelancer_approval"
          : "none";

      return {
        id: pid,
        title: String(row.title || "Untitled Project"),
        category: String(row.category || "Web Application"),
        status: (row.status as Project["status"]) || "brief_analysis",
        clientId: row.client_id ? String(row.client_id) : undefined,
        clientName: String(row.client_name || resolvedFullName),
        clientCompany: String(row.client_company || resolvedClientProfile?.company || ""),
        briefVersion: String(row.brief_version || "v1.0"),
        currentPhase: (row.current_phase as string | undefined) || undefined,
        createdAt: String(row.created_at || new Date().toISOString()),
        updatedAt: String(row.updated_at || new Date().toISOString()),
        targetStartDate: String(row.target_start_date || ""),
        targetEndDate: String(row.target_end_date || ""),
        cadence: String(row.cadence || "Weekly milestone review"),
        originalBriefText,
        summary: String(row.summary || ""),
        expectedDeliverables,
        technicalConstraints: Array.isArray(ext.technicalConstraints)
          ? (ext.technicalConstraints as string[])
          : [],
        references: Array.isArray(ext.references)
          ? (ext.references as Project["references"])
          : [],
        attachments: Array.isArray(ext.attachments)
          ? (ext.attachments as Project["attachments"])
          : [],
        clarityScore: Number(row.clarity_score ?? 85),
        isMockedAiAnalysis:
          typeof ext.isMockedAiAnalysis === "boolean" ? ext.isMockedAiAnalysis : false,
        requirements,
        clarifications,
        deliverablesChecklist,
        shortlistedFreelancerIds: Array.isArray(ext.shortlistedFreelancerIds)
          ? (ext.shortlistedFreelancerIds as string[])
          : [],
        selectedFreelancerId,
        appointmentStatus: derivedApptStatus,
        appointedAt: (ext.appointedAt as string | undefined) || undefined,
        appointmentNote: (ext.appointmentNote as string | undefined) || undefined,
        freelancerRespondedAt:
          (ext.freelancerRespondedAt as string | undefined) || undefined,
        freelancerResponseNote:
          (ext.freelancerResponseNote as string | undefined) || undefined,
        freelancerProgress:
          ext.freelancerProgress !== undefined
            ? Number(ext.freelancerProgress)
            : undefined,
        progressUpdates: Array.isArray(ext.progressUpdates)
          ? (ext.progressUpdates as FreelancerProgressUpdate[])
          : [],
        teamRoster: Array.isArray(ext.teamRoster)
          ? (ext.teamRoster as Project["teamRoster"])
          : [],
        milestones: milestonesByProject.get(pid) || [],
        scopeChangeRequests: Array.isArray(ext.scopeChangeRequests)
          ? (ext.scopeChangeRequests as Project["scopeChangeRequests"])
          : [],
      };
    });

    const screenshots: ReviewScreenshot[] = prevRows.map((row) => ({
      id: String(row.id),
      projectId: String(row.project_id),
      milestoneId: String(row.milestone_id),
      title: String(row.title),
      version: String(row.version),
      imageUrl: String(row.image_url),
      livePreviewUrl: (row.live_preview_url as string | null) || undefined,
      viewport: String(row.viewport || "1440 × 900 Desktop"),
      kind: (row.kind as ReviewScreenshot["kind"]) || "screenshot",
      uploadedBy: String(row.uploaded_by || ""),
      uploadedAt: String(row.uploaded_at || new Date().toISOString()),
    }));

    const annotations: VisualAnnotation[] = annRows.map((row) => ({
      id: String(row.id),
      screenshotId: String(row.screenshot_id),
      projectId: String(row.project_id),
      milestoneId: String(row.milestone_id),
      indexNumber: Number(row.index_number || 1),
      shape: (row.shape as VisualAnnotation["shape"]) || "pin",
      x: Number(row.x || 0),
      y: Number(row.y || 0),
      width: row.width != null ? Number(row.width) : undefined,
      height: row.height != null ? Number(row.height) : undefined,
      authorName: String(row.author_name || ""),
      authorRole: (row.author_role as VisualAnnotation["authorRole"]) || "Client",
      comment: String(row.comment || ""),
      createdAt: String(row.created_at || new Date().toISOString()),
      status: (row.status as VisualAnnotation["status"]) || "Open",
      aiInterpretation:
        (row.ai_interpretation as AnnotationAIInterpretation | null) || undefined,
    }));

    // 4. Optional dynamic tables (notifications, activity, conversations)
    let notifications: AppNotification[] = [];
    let activityFeed: ActivityEvent[] = [];
    let conversations: Conversation[] = [];

    const activityQuery =
      projectIds.length > 0
        ? client
            .from("workspace_activity")
            .select("*")
            .or(`user_id.eq.${userId},project_id.in.(${projectIds.join(",")})`)
            .order("created_at", { ascending: false })
            .limit(50)
        : client
            .from("workspace_activity")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(50);

    const [notifRes, actRes, convRes] = await Promise.all([
      client
        .from("workspace_notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      activityQuery,
      client
        .from("conversations")
        .select("*")
        .eq("is_demo", false)
        .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
        .order("last_message_at", { ascending: false }),
    ]);

    if (!notifRes.error && Array.isArray(notifRes.data)) {
      notifications = notifRes.data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        type: String(row.type || "milestone_ready") as AppNotification["type"],
        title: String(row.title || ""),
        description: String(row.description || ""),
        timestamp: String(row.created_at || new Date().toISOString()),
        read: Boolean(row.read),
        projectId: (row.project_id as string | null) || undefined,
        projectTitle: (row.project_title as string | null) || undefined,
        actionHref: String(row.action_href || "/dashboard"),
      }));
    }

    if (!actRes.error && Array.isArray(actRes.data)) {
      activityFeed = actRes.data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        projectId: String(row.project_id || ""),
        projectTitle: String(row.project_title || ""),
        actor: String(row.actor || ""),
        actorRole: String(row.actor_role || "Client") as ActivityEvent["actorRole"],
        action: String(row.action || ""),
        detail: String(row.detail || ""),
        timestamp: String(row.created_at || new Date().toISOString()),
        category: String(row.category || "brief") as ActivityEvent["category"],
      }));
    }

    if (!convRes.error && Array.isArray(convRes.data) && convRes.data.length > 0) {
      const convIds = convRes.data.map((c: Record<string, unknown>) => String(c.id));
      const { data: msgData } = await client
        .from("messages")
        .select("*")
        .in("conversation_id", convIds)
        .order("created_at", { ascending: true });

      const msgsByConv = new Map<string, Conversation["messages"]>();
      for (const m of (msgData as Record<string, unknown>[]) || []) {
        const cid = String(m.conversation_id);
        const list = msgsByConv.get(cid) || [];
        list.push({
          id: String(m.id),
          senderId: String(m.sender_id),
          senderName: String(m.sender_name),
          senderRole: (m.sender_role as "client" | "specialist") || "client",
          content: String(m.content),
          timestamp: String(m.created_at || new Date().toISOString()),
          attachmentName: (m.attachment_name as string | null) || undefined,
        });
        msgsByConv.set(cid, list);
      }

      conversations = convRes.data.map((row: Record<string, unknown>) => {
        const isClientViewer = String(row.client_id || "") === userId;
        return {
          id: String(row.id),
          projectId: String(row.project_id || ""),
          projectTitle: String(row.project_title || "Direct Collaboration"),
          clientId: row.client_id ? String(row.client_id) : undefined,
          freelancerId: row.freelancer_id ? String(row.freelancer_id) : undefined,
          participantName: isClientViewer
            ? String(row.freelancer_name || "Freelancer")
            : String(row.client_name || "Client"),
          participantTitle: isClientViewer
            ? String(row.freelancer_title || "Specialist")
            : "Client",
          participantAvatarColor: String(
            row.avatar_color || "from-indigo-400 to-violet-500"
          ),
          participantOnline: true,
          unreadCount: isClientViewer
            ? Number(row.client_unread_count || 0)
            : Number(row.freelancer_unread_count || 0),
          lastMessageAt: String(row.last_message_at || new Date().toISOString()),
          messages: msgsByConv.get(String(row.id)) || [],
        };
      });
    }

    const firstError =
      (projRes.error && !isMissingTableError(projRes.error.message)
        ? projRes.error.message
        : undefined) || undefined;

    const finalProjects =
      apiFreelancerSlice?.projects && apiFreelancerSlice.projects.length > 0
        ? apiFreelancerSlice.projects
        : projects;
    const finalScreenshots =
      apiFreelancerSlice?.screenshots && apiFreelancerSlice.screenshots.length > 0
        ? apiFreelancerSlice.screenshots
        : screenshots;
    const finalAnnotations =
      apiFreelancerSlice?.annotations && apiFreelancerSlice.annotations.length > 0
        ? apiFreelancerSlice.annotations
        : annotations;
    const finalConversations =
      apiConversations !== null ? apiConversations : conversations;

    return {
      slice: {
        profile: resolvedClientProfile,
        freelancerProfile: resolvedFreelancerProfile,
        projects: finalProjects,
        freelancers,
        screenshots: finalScreenshots,
        annotations: finalAnnotations,
        notifications,
        activityFeed,
        conversations: finalConversations,
        chatContacts: apiChatContacts,
      },
      backend: "supabase",
      error: firstError,
    };
  } catch (err) {
    return {
      slice: emptySlice,
      backend: "local",
      error: err instanceof Error ? err.message : "Failed to load Supabase workspace",
    };
  }
}

export async function syncClientProfileToSupabase(profile: ClientProfile): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !profile.id) return;
  await client
    .from("profiles")
    .update({
      full_name: profile.name,
      email: profile.email,
      company: profile.company || null,
      professional_title: profile.role || null,
      timezone: profile.timezone || "UTC",
      bio: profile.bio || "",
      onboarded: profile.onboarded,
      metadata: {
        industry: profile.industry,
        teamSize: profile.teamSize,
        preferredCadence: profile.preferredCadence,
        notificationPreferences: profile.notificationPreferences,
        privacySettings: profile.privacySettings,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", profile.id);
}

export async function syncProjectToSupabase(
  project: Project,
  clientId?: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !project.id) return;

  await client.from("projects").upsert({
    id: project.id,
    title: project.title,
    category: project.category,
    status: project.status,
    ...(clientId ? { client_id: clientId } : {}),
    client_name: project.clientName,
    client_company: project.clientCompany,
    lead_freelancer_id: project.selectedFreelancerId || null,
    brief_version: project.briefVersion,
    current_phase: project.currentPhase || null,
    summary: project.summary,
    original_brief_text: project.originalBriefText,
    target_start_date: project.targetStartDate,
    target_end_date: project.targetEndDate,
    cadence: project.cadence,
    clarity_score: project.clarityScore,
    is_demo: false,
    extended_data: {
      expectedDeliverables: project.expectedDeliverables,
      technicalConstraints: project.technicalConstraints,
      references: project.references,
      attachments: project.attachments,
      requirements: project.requirements,
      clarifications: project.clarifications,
      deliverablesChecklist: project.deliverablesChecklist || [],
      shortlistedFreelancerIds: project.shortlistedFreelancerIds,
      selectedFreelancerId: project.selectedFreelancerId,
      appointmentStatus: project.appointmentStatus || "none",
      appointedAt: project.appointedAt,
      appointmentNote: project.appointmentNote,
      freelancerRespondedAt: project.freelancerRespondedAt,
      freelancerResponseNote: project.freelancerResponseNote,
      freelancerProgress: project.freelancerProgress,
      progressUpdates: project.progressUpdates || [],
      teamRoster: project.teamRoster,
      scopeChangeRequests: project.scopeChangeRequests,
      isMockedAiAnalysis: project.isMockedAiAnalysis,
    },
    created_at: project.createdAt,
    updated_at: new Date().toISOString(),
  });
}

export async function syncMilestoneToSupabase(
  projectId: string,
  projectStatus: string,
  milestone: Milestone
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await Promise.all([
    client
      .from("projects")
      .update({ status: projectStatus, updated_at: new Date().toISOString() })
      .eq("id", projectId),
    client.from("milestones").upsert({
      id: milestone.id,
      project_id: milestone.projectId,
      phase_number: milestone.phaseNumber,
      phase_title: milestone.phaseTitle,
      title: milestone.title,
      description: milestone.description,
      assigned_specialist: milestone.assignedSpecialist,
      due_date: milestone.dueDate,
      status: milestone.status,
      progress: milestone.progress,
      deliverables: milestone.deliverables,
      review_screenshot_id: milestone.reviewScreenshotId || null,
      submitted_at: milestone.submittedAt || null,
      approved_at: milestone.approvedAt || null,
      change_request_note: milestone.changeRequestNote || null,
      updated_at: new Date().toISOString(),
    }),
  ]);
}

export async function syncPreviewToSupabase(preview: ReviewScreenshot): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from("review_previews").upsert({
    id: preview.id,
    project_id: preview.projectId,
    milestone_id: preview.milestoneId,
    title: preview.title,
    version: preview.version,
    image_url: preview.imageUrl,
    live_preview_url: preview.livePreviewUrl || null,
    viewport: preview.viewport,
    kind: preview.kind || "screenshot",
    uploaded_by: preview.uploadedBy,
    uploaded_at: preview.uploadedAt,
  });
}

export async function syncAnnotationToSupabase(annotation: VisualAnnotation): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from("visual_annotations").upsert({
    id: annotation.id,
    screenshot_id: annotation.screenshotId,
    project_id: annotation.projectId,
    milestone_id: annotation.milestoneId,
    index_number: annotation.indexNumber,
    shape: annotation.shape,
    x: annotation.x,
    y: annotation.y,
    width: annotation.width ?? null,
    height: annotation.height ?? null,
    author_name: annotation.authorName,
    author_role: annotation.authorRole,
    comment: annotation.comment,
    status: annotation.status,
    ai_interpretation: annotation.aiInterpretation || null,
    created_at: annotation.createdAt,
    updated_at: new Date().toISOString(),
  });
}

export async function syncNotificationToSupabase(
  userId: string,
  notification: AppNotification
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !userId) return;
  await client.from("workspace_notifications").upsert({
    id: notification.id,
    user_id: userId,
    type: notification.type,
    title: notification.title,
    description: notification.description,
    project_id: notification.projectId || null,
    project_title: notification.projectTitle || null,
    action_href: notification.actionHref,
    read: notification.read,
    created_at: notification.timestamp,
  });
}

export async function syncMarkNotificationReadInSupabase(
  userId: string,
  notificationId?: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !userId) return;
  const query = client
    .from("workspace_notifications")
    .update({ read: true })
    .eq("user_id", userId);
  await (notificationId ? query.eq("id", notificationId) : query);
}

export async function syncActivityToSupabase(
  userId: string,
  event: ActivityEvent
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !userId) return;
  await client.from("workspace_activity").upsert({
    id: event.id,
    user_id: userId,
    project_id: event.projectId,
    project_title: event.projectTitle,
    actor: event.actor,
    actor_role: event.actorRole,
    action: event.action,
    detail: event.detail,
    category: event.category,
    created_at: event.timestamp,
  });
}

export async function syncConversationToSupabase(
  conv: Conversation,
  clientId?: string,
  freelancerId?: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !clientId || !freelancerId) return;
  await client.from("conversations").upsert({
    id: conv.id,
    project_id: conv.projectId || null,
    project_title: conv.projectTitle || "Direct Collaboration",
    client_id: clientId,
    freelancer_id: freelancerId,
    freelancer_name: conv.participantName,
    freelancer_title: conv.participantTitle,
    avatar_color: conv.participantAvatarColor,
    client_unread_count: conv.unreadCount,
    last_message_at: conv.lastMessageAt,
    is_demo: false,
  });
}

export async function syncMessageToSupabase(
  conversationId: string,
  msg: Conversation["messages"][number]
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.from("messages").upsert({
    id: msg.id,
    conversation_id: conversationId,
    sender_id: msg.senderId,
    sender_name: msg.senderName,
    sender_role: msg.senderRole,
    content: msg.content,
    attachment_name: msg.attachmentName || null,
    created_at: msg.timestamp,
  });
}

export async function fetchWorkspaceNotesFromSupabase(
  userId: string
): Promise<Record<string, unknown>[] | null> {
  const client = getSupabaseClient();
  if (!client || !userId) return null;
  const { data, error } = await client
    .from("workspace_notes")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !Array.isArray(data)) return null;
  return data as Record<string, unknown>[];
}

export async function syncWorkspaceNotesToSupabase(
  userId: string,
  notes: {
    id: string;
    text: string;
    color: string;
    style: string;
    pinned: boolean;
    reminderDate?: string;
    rotation: number;
  }[]
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !userId) return;
  const { error: delError } = await client
    .from("workspace_notes")
    .delete()
    .eq("user_id", userId);
  if (delError || notes.length === 0) return;
  await client.from("workspace_notes").insert(
    notes.map((n) => ({
      id: n.id,
      user_id: userId,
      text: n.text,
      color: n.color,
      style: n.style,
      pinned: n.pinned,
      reminder_date: n.reminderDate || null,
      rotation: n.rotation,
      updated_at: new Date().toISOString(),
    }))
  );
}

export async function apiFetchRegisteredFreelancers(): Promise<FreelancerCandidate[] | null> {
  const token = await supabaseGetAccessToken();
  if (!token || typeof window === "undefined") return null;
  try {
    const res = await fetch("/api/client/freelancers", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { freelancers?: FreelancerCandidate[] };
    return Array.isArray(data.freelancers) ? data.freelancers : null;
  } catch {
    return null;
  }
}

export async function apiToggleShortlist(
  projectId: string,
  freelancerId: string,
  shortlisted: boolean,
  projectSnapshot?: Project
): Promise<boolean> {
  const token = await supabaseGetAccessToken();
  if (!token) return false;
  const res = await fetch("/api/projects/appointment", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "shortlist",
      projectId,
      freelancerId,
      shortlisted,
      projectSnapshot,
    }),
  });
  return res.ok;
}

export async function apiAppointFreelancer(
  projectId: string,
  freelancerId: string,
  appointmentNote?: string,
  projectSnapshot?: Project
): Promise<{ ok: boolean; error?: string }> {
  const token = await supabaseGetAccessToken();
  if (!token) return { ok: false, error: "Not authenticated" };
  const res = await fetch("/api/projects/appointment", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "appoint",
      projectId,
      freelancerId,
      appointmentNote,
      projectSnapshot,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, error: err.error || "Failed to appoint freelancer" };
  }
  return { ok: true };
}

export async function apiFetchMessagesAndContacts(): Promise<{
  conversations?: Conversation[];
  contacts?: ChatContact[];
  error?: string;
}> {
  const token = await supabaseGetAccessToken();
  if (!token || typeof window === "undefined") {
    return { error: "Not authenticated" };
  }
  try {
    const res = await fetch("/api/messages", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data.error || "Unable to load messages" };
    }
    return {
      conversations: Array.isArray(data.conversations)
        ? (data.conversations as Conversation[])
        : [],
      contacts: Array.isArray(data.contacts)
        ? (data.contacts as ChatContact[])
        : [],
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Unable to load messages",
    };
  }
}

export async function apiEnsureConversation(
  projectId?: string,
  freelancerId?: string,
  clientId?: string
): Promise<{
  conversationId?: string;
  conversations?: Conversation[];
  contacts?: ChatContact[];
  error?: string;
}> {
  const token = await supabaseGetAccessToken();
  if (!token) return { error: "Not authenticated" };
  const res = await fetch("/api/messages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "ensure_conversation",
      projectId,
      freelancerId,
      clientId,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { error: data.error || "Unable to open conversation" };
  }
  return {
    conversationId: data.conversationId as string | undefined,
    conversations: Array.isArray(data.conversations)
      ? (data.conversations as Conversation[])
      : undefined,
    contacts: Array.isArray(data.contacts)
      ? (data.contacts as ChatContact[])
      : undefined,
  };
}

export async function apiSendMessage(
  conversationId: string,
  content: string,
  attachmentName?: string
): Promise<{ ok: boolean; message?: ChatMessage; error?: string }> {
  const token = await supabaseGetAccessToken();
  if (!token) return { ok: false, error: "Not authenticated" };
  const res = await fetch("/api/messages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "send_message",
      conversationId,
      content,
      attachmentName,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error || "Failed to send message" };
  }
  return { ok: true, message: data.message as ChatMessage };
}

export async function apiMarkConversationRead(conversationId: string): Promise<void> {
  const token = await supabaseGetAccessToken();
  if (!token) return;
  await fetch("/api/messages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "mark_read",
      conversationId,
    }),
  }).catch(() => {});
}

export async function apiMessageAction(
  action: "vote_poll" | "react_message" | "pin_message",
  payload: {
    conversationId: string;
    messageId: string;
    optionId?: string;
    emoji?: string;
  }
): Promise<{ ok: boolean; message?: ChatMessage; error?: string }> {
  const token = await supabaseGetAccessToken();
  if (!token) return { ok: false, error: "Not authenticated" };
  const res = await fetch("/api/messages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action,
      ...payload,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error || "Failed to update message" };
  }
  return { ok: true, message: data.message as ChatMessage };
}

export async function apiRespondToAppointment(
  projectId: string,
  decision: "approved" | "declined",
  responseNote?: string
): Promise<{ ok: boolean; error?: string }> {
  const token = await supabaseGetAccessToken();
  if (!token) return { ok: false, error: "Not authenticated" };
  const res = await fetch("/api/projects/appointment", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "respond",
      projectId,
      decision,
      responseNote,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, error: err.error || "Failed to submit decision" };
  }
  return { ok: true };
}

export async function apiLogFreelancerProgress(input: {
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
}): Promise<{ ok: boolean; update?: FreelancerProgressUpdate; error?: string }> {
  const token = await supabaseGetAccessToken();
  if (!token) return { ok: false, error: "Not authenticated" };
  const res = await fetch("/api/projects/progress", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error || "Failed to log progress" };
  }
  return { ok: true, update: data.update as FreelancerProgressUpdate };
}
