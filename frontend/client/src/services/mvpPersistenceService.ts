import { getSupabaseClient } from "@/services/supabaseClient";
import {
  AnnotationAIInterpretation,
  Milestone,
  MilestoneStatus,
  Project,
  ReviewScreenshot,
  VisualAnnotation,
} from "@/types";

export interface MvpWorkspaceSlice {
  projects: Project[];
  screenshots: ReviewScreenshot[];
  annotations: VisualAnnotation[];
}

export type PersistenceBackend = "supabase" | "demo-local-fallback";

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

/**
 * Loads the 5-entity MVP workspace slice from Supabase when configured.
 * Merges live Supabase milestones, review_previews, and visual_annotations
 * onto the canonical project structure so all existing component fields remain intact.
 */
export async function fetchMvpSliceFromSupabase(
  fallback: MvpWorkspaceSlice
): Promise<{ slice: MvpWorkspaceSlice; backend: PersistenceBackend; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { slice: fallback, backend: "demo-local-fallback" };
  }

  try {
    const [projRes, msRes, prevRes, annRes] = await Promise.all([
      client.from("projects").select("*").order("created_at", { ascending: false }),
      client.from("milestones").select("*").order("phase_number", { ascending: true }),
      client.from("review_previews").select("*").order("uploaded_at", { ascending: false }),
      client.from("visual_annotations").select("*").order("index_number", { ascending: true }),
    ]);

    if (projRes.error || msRes.error || prevRes.error || annRes.error) {
      return {
        slice: fallback,
        backend: "demo-local-fallback",
        error:
          projRes.error?.message ||
          msRes.error?.message ||
          prevRes.error?.message ||
          annRes.error?.message,
      };
    }

    if (!projRes.data || projRes.data.length === 0) {
      return { slice: fallback, backend: "supabase" };
    }

    const milestonesByProject = new Map<string, Milestone[]>();
    for (const row of msRes.data || []) {
      const ms: Milestone = {
        id: row.id,
        projectId: row.project_id,
        phaseNumber: row.phase_number,
        phaseTitle: row.phase_title,
        title: row.title,
        description: row.description || "",
        assignedSpecialist: row.assigned_specialist,
        dueDate: row.due_date,
        status: normalizeMilestoneStatus(row.status),
        progress: row.progress ?? 0,
        deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
        reviewScreenshotId: row.review_screenshot_id || undefined,
        submittedAt: row.submitted_at || undefined,
        approvedAt: row.approved_at || undefined,
        changeRequestNote: row.change_request_note || undefined,
      };
      const list = milestonesByProject.get(ms.projectId) || [];
      list.push(ms);
      milestonesByProject.set(ms.projectId, list);
    }

    const fallbackProjectMap = new Map(fallback.projects.map((p) => [p.id, p]));
    const projects: Project[] = projRes.data.map((row) => {
      const base = fallbackProjectMap.get(row.id);
      const dbMilestones = milestonesByProject.get(row.id);
      return {
        id: row.id,
        title: row.title,
        category: row.category,
        status: row.status,
        clientName: row.client_name || base?.clientName || "Elena Vance",
        clientCompany: row.client_company || base?.clientCompany || "Meridian Labs",
        briefVersion: row.brief_version || base?.briefVersion || "v1.0 (Confirmed)",
        currentPhase: row.current_phase || base?.currentPhase || "Phase 2",
        createdAt: row.created_at || base?.createdAt || new Date().toISOString(),
        updatedAt: row.updated_at || base?.updatedAt || new Date().toISOString(),
        targetStartDate: row.target_start_date || base?.targetStartDate || "2026-11-24",
        targetEndDate: row.target_end_date || base?.targetEndDate || "2026-12-28",
        cadence: row.cadence || base?.cadence || "Weekly gated milestone review",
        originalBriefText: row.original_brief_text || base?.originalBriefText || "",
        summary: row.summary || base?.summary || "",
        expectedDeliverables: base?.expectedDeliverables || [],
        technicalConstraints: base?.technicalConstraints || [],
        references: base?.references || [],
        attachments: base?.attachments || [],
        clarityScore: row.clarity_score ?? base?.clarityScore ?? 85,
        isMockedAiAnalysis: base?.isMockedAiAnalysis ?? true,
        requirements: base?.requirements || [],
        clarifications: base?.clarifications || [],
        shortlistedFreelancerIds: base?.shortlistedFreelancerIds || [],
        selectedFreelancerId: base?.selectedFreelancerId,
        teamRoster: base?.teamRoster || [],
        milestones: dbMilestones && dbMilestones.length > 0 ? dbMilestones : base?.milestones || [],
        scopeChangeRequests: base?.scopeChangeRequests || [],
      };
    });

    // Preserve any non-DB fallback projects that don't collide by ID
    const dbProjIds = new Set(projects.map((p) => p.id));
    for (const fbProj of fallback.projects) {
      if (!dbProjIds.has(fbProj.id)) projects.push(fbProj);
    }

    const screenshots: ReviewScreenshot[] =
      prevRes.data && prevRes.data.length > 0
        ? prevRes.data.map((row) => ({
            id: row.id,
            projectId: row.project_id,
            milestoneId: row.milestone_id,
            title: row.title,
            version: row.version,
            imageUrl: row.image_url,
            livePreviewUrl: row.live_preview_url || undefined,
            viewport: row.viewport || "1440 × 900 Desktop",
            kind: row.kind || "screenshot",
            uploadedBy: row.uploaded_by,
            uploadedAt: row.uploaded_at || new Date().toISOString(),
          }))
        : fallback.screenshots;

    const annotations: VisualAnnotation[] =
      annRes.data && annRes.data.length > 0
        ? annRes.data.map((row) => ({
            id: row.id,
            screenshotId: row.screenshot_id,
            projectId: row.project_id,
            milestoneId: row.milestone_id,
            indexNumber: row.index_number,
            shape: row.shape,
            x: row.x,
            y: row.y,
            width: row.width ?? undefined,
            height: row.height ?? undefined,
            authorName: row.author_name,
            authorRole: row.author_role,
            comment: row.comment,
            createdAt: row.created_at || new Date().toISOString(),
            status: row.status,
            aiInterpretation: (row.ai_interpretation as AnnotationAIInterpretation) || undefined,
          }))
        : fallback.annotations;

    return {
      slice: { projects, screenshots, annotations },
      backend: "supabase",
    };
  } catch (err) {
    return {
      slice: fallback,
      backend: "demo-local-fallback",
      error: err instanceof Error ? err.message : "Failed to load Supabase workspace",
    };
  }
}

export async function syncMilestoneToSupabase(
  projectId: string,
  projectStatus: string,
  milestone: Milestone
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await Promise.all([
    client.from("projects").update({ status: projectStatus, updated_at: new Date().toISOString() }).eq("id", projectId),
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
