import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import { deriveDeliverablesChecklist } from "@/services/briefAnalysisService";
import {
  AnnotationAIInterpretation,
  AppointmentStatus,
  ClientSummary,
  FreelancerProgressUpdate,
  Milestone,
  MilestoneStatus,
  Project,
  ReviewScreenshot,
  VisualAnnotation,
} from "@/types";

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

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  if (user.role !== "freelancer" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Only freelancer accounts can fetch assigned project appointments" },
      { status: 403 }
    );
  }

  const db = adminClient || userClient;

  // Query all non-demo projects where this freelancer is lead_freelancer_id or selectedFreelancerId
  const { data: rawProjRows, error: projErr } = await db
    .from("projects")
    .select("*")
    .eq("is_demo", false)
    .or(
      `lead_freelancer_id.eq.${user.id},extended_data->>selectedFreelancerId.eq.${user.id}`
    )
    .order("updated_at", { ascending: false });

  if (projErr) {
    return NextResponse.json({ error: projErr.message }, { status: 500 });
  }

  const projectRows = (rawProjRows as Record<string, unknown>[]) || [];
  if (projectRows.length === 0) {
    return NextResponse.json({
      projects: [],
      screenshots: [],
      annotations: [],
    });
  }

  const projectIds = projectRows.map((p) => String(p.id));
  const clientIds = Array.from(
    new Set(
      projectRows
        .map((p) => (p.client_id ? String(p.client_id) : ""))
        .filter(Boolean)
    )
  );

  const [msRes, prevRes, annRes, clientProfRes] = await Promise.all([
    db
      .from("milestones")
      .select("*")
      .in("project_id", projectIds)
      .order("phase_number", { ascending: true }),
    db
      .from("review_previews")
      .select("*")
      .in("project_id", projectIds)
      .order("uploaded_at", { ascending: false }),
    db
      .from("visual_annotations")
      .select("*")
      .in("project_id", projectIds)
      .order("index_number", { ascending: true }),
    clientIds.length > 0
      ? db.from("profiles").select("*").in("id", clientIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const clientsById = new Map<string, ClientSummary>();
  for (const row of (clientProfRes.data as Record<string, unknown>[]) || []) {
    const meta = (row.metadata as Record<string, unknown> | undefined) || {};
    const cid = String(row.id);
    clientsById.set(cid, {
      id: cid,
      name: String(row.full_name || row.email || "Client"),
      email: String(row.email || ""),
      company: row.company ? String(row.company) : undefined,
      role: row.professional_title ? String(row.professional_title) : "Client",
      industry: meta.industry ? String(meta.industry) : undefined,
      teamSize: meta.teamSize ? String(meta.teamSize) : undefined,
      timezone: row.timezone ? String(row.timezone) : "UTC",
      bio: row.bio ? String(row.bio) : undefined,
      avatarColor: row.avatar_color
        ? String(row.avatar_color)
        : "from-indigo-400 to-violet-500",
    });
  }

  const milestonesByProject = new Map<string, Milestone[]>();
  for (const row of (msRes.data as Record<string, unknown>[]) || []) {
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

  const projects: Project[] = projectRows.map((row) => {
    const ext = (row.extended_data as Record<string, unknown> | undefined) || {};
    const pid = String(row.id);
    const cid = row.client_id ? String(row.client_id) : undefined;
    const clientSummary = cid ? clientsById.get(cid) : undefined;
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
      status: (row.status as Project["status"]) || "matching",
      clientId: cid,
      clientName: String(row.client_name || clientSummary?.name || "Client"),
      clientCompany: String(row.client_company || clientSummary?.company || ""),
      clientProfile: clientSummary,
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

  const screenshots: ReviewScreenshot[] = (
    (prevRes.data as Record<string, unknown>[]) || []
  ).map((row) => ({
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

  const annotations: VisualAnnotation[] = (
    (annRes.data as Record<string, unknown>[]) || []
  ).map((row) => ({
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

  return NextResponse.json({ projects, screenshots, annotations });
}
