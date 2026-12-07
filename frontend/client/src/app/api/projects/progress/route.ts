import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import { FreelancerProgressUpdate, ProgressHealth } from "@/types";

const VALID_HEALTH: ProgressHealth[] = [
  "On Track",
  "Ahead of Schedule",
  "Needs Client Input",
  "At Risk",
];

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  const db = adminClient || userClient;

  let body: {
    projectId?: string;
    progressPercent?: number;
    hoursSpent?: number;
    milestoneId?: string;
    milestoneTitle?: string;
    summary?: string;
    deliverableInputUrl?: string;
    deliverableInputNote?: string;
    clientInputNeeded?: string;
    health?: ProgressHealth;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const projectId = String(body.projectId || "");
  const summary = String(body.summary || "").trim();
  const rawProgress = Number(body.progressPercent ?? 0);
  const progressPercent = Math.max(0, Math.min(100, Math.round(rawProgress)));

  if (!projectId || !summary) {
    return NextResponse.json(
      { error: "projectId and summary are required" },
      { status: 400 }
    );
  }

  const { data: projectRow, error: projErr } = await db
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle();

  if (projErr) {
    return NextResponse.json({ error: projErr.message }, { status: 500 });
  }
  if (!projectRow) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const ext = (projectRow.extended_data as Record<string, unknown> | undefined) || {};
  const assignedFreelancerId =
    (projectRow.lead_freelancer_id as string | null) ||
    (ext.selectedFreelancerId as string | undefined);

  if (assignedFreelancerId !== user.id && user.role !== "admin") {
    return NextResponse.json(
      { error: "Only the assigned freelancer can log progress on this project" },
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();
  const health: ProgressHealth = VALID_HEALTH.includes(body.health as ProgressHealth)
    ? (body.health as ProgressHealth)
    : "On Track";

  const entry: FreelancerProgressUpdate = {
    id: `prog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    projectId,
    freelancerId: user.id,
    freelancerName: user.fullName,
    milestoneId: body.milestoneId ? String(body.milestoneId) : undefined,
    milestoneTitle: body.milestoneTitle ? String(body.milestoneTitle) : undefined,
    progressPercent,
    hoursSpent:
      body.hoursSpent !== undefined && Number.isFinite(Number(body.hoursSpent))
        ? Math.max(0, Number(body.hoursSpent))
        : undefined,
    summary,
    deliverableInputUrl: body.deliverableInputUrl?.trim() || undefined,
    deliverableInputNote: body.deliverableInputNote?.trim() || undefined,
    clientInputNeeded: body.clientInputNeeded?.trim() || undefined,
    health,
    createdAt: nowIso,
  };

  const existingUpdates = Array.isArray(ext.progressUpdates)
    ? (ext.progressUpdates as FreelancerProgressUpdate[])
    : [];

  const nextUpdates = [entry, ...existingUpdates];
  const nextExt = {
    ...ext,
    appointmentStatus: ext.appointmentStatus || "approved",
    freelancerProgress: progressPercent,
    progressUpdates: nextUpdates,
  };

  const nextStatus =
    progressPercent === 100 && projectRow.status === "in_progress"
      ? "awaiting_approval"
      : String(projectRow.status || "in_progress");

  const { error: updErr } = await db
    .from("projects")
    .update({
      status: nextStatus,
      extended_data: nextExt,
      updated_at: nowIso,
    })
    .eq("id", projectId);

  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 500 });
  }

  if (entry.milestoneId) {
    await db
      .from("milestones")
      .update({
        progress: progressPercent,
        updated_at: nowIso,
      })
      .eq("id", entry.milestoneId)
      .eq("project_id", projectId);
  }

  const projectTitle = String(projectRow.title || "Project");
  const clientId = projectRow.client_id ? String(projectRow.client_id) : "";

  const tasks: PromiseLike<unknown>[] = [];
  if (clientId) {
    tasks.push(
      db.from("workspace_notifications").insert({
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        user_id: clientId,
        type: "progress_logged",
        title: `${user.fullName} logged ${progressPercent}% progress on ${projectTitle}`,
        description: entry.clientInputNeeded
          ? `${summary} · Needs client input: ${entry.clientInputNeeded}`
          : summary,
        project_id: projectId,
        project_title: projectTitle,
        action_href: `/client/projects/${projectId}`,
        read: false,
        created_at: nowIso,
      })
    );
    tasks.push(
      db.from("workspace_activity").insert({
        id: `act-${Date.now()}-cl`,
        user_id: clientId,
        project_id: projectId,
        project_title: projectTitle,
        actor: user.fullName,
        actor_role: "Specialist",
        action: `Logged progress update (${progressPercent}%)`,
        detail: summary,
        category: "milestone",
        created_at: nowIso,
      })
    );
  }

  tasks.push(
    db.from("workspace_activity").insert({
      id: `act-${Date.now()}-fr`,
      user_id: user.id,
      project_id: projectId,
      project_title: projectTitle,
      actor: user.fullName,
      actor_role: "Specialist",
      action: `Logged progress update (${progressPercent}%)`,
      detail: summary,
      category: "milestone",
      created_at: nowIso,
    })
  );

  await Promise.all(tasks);

  return NextResponse.json({
    ok: true,
    update: entry,
    freelancerProgress: progressPercent,
  });
}
