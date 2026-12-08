import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import { Project } from "@/types";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  const db = adminClient || userClient;

  let body: {
    action?: "shortlist" | "appoint" | "respond";
    projectId?: string;
    freelancerId?: string;
    shortlisted?: boolean;
    appointmentNote?: string;
    decision?: "approved" | "declined";
    responseNote?: string;
    projectSnapshot?: Project;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const { action, projectId } = body;
  if (!action || !projectId) {
    return NextResponse.json(
      { error: "action and projectId are required" },
      { status: 400 }
    );
  }

  const { data: initialProjectRow, error: projErr } = await db
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle();

  let projectRow = initialProjectRow;

  if (projErr) {
    return NextResponse.json({ error: projErr.message }, { status: 500 });
  }

  // If client just created the project in state and background sync hasn't landed yet,
  // persist the snapshot cleanly so appointment/shortlist never fails with 404.
  if (
    !projectRow &&
    body.projectSnapshot &&
    (action === "appoint" || action === "shortlist") &&
    (user.role === "client" || user.role === "admin")
  ) {
    const snap = body.projectSnapshot;
    const now = new Date().toISOString();
    const { data: inserted, error: insErr } = await db
      .from("projects")
      .upsert({
        id: snap.id || projectId,
        title: snap.title || "Untitled Project",
        category: snap.category || "Web Application",
        status: snap.status || "matching",
        client_id: user.id,
        client_name: snap.clientName || user.fullName,
        client_company: snap.clientCompany || "",
        lead_freelancer_id: snap.selectedFreelancerId || null,
        brief_version: snap.briefVersion || "v1.0",
        current_phase: snap.currentPhase || null,
        summary: snap.summary || "",
        original_brief_text: snap.originalBriefText || "",
        target_start_date: snap.targetStartDate || "",
        target_end_date: snap.targetEndDate || "",
        cadence: snap.cadence || "Weekly milestone review",
        clarity_score: snap.clarityScore ?? 85,
        is_demo: false,
        extended_data: {
          expectedDeliverables: snap.expectedDeliverables || [],
          technicalConstraints: snap.technicalConstraints || [],
          references: snap.references || [],
          attachments: snap.attachments || [],
          requirements: snap.requirements || [],
          clarifications: snap.clarifications || [],
          deliverablesChecklist: snap.deliverablesChecklist || [],
          shortlistedFreelancerIds: snap.shortlistedFreelancerIds || [],
          selectedFreelancerId: snap.selectedFreelancerId,
          teamRoster: snap.teamRoster || [],
          scopeChangeRequests: snap.scopeChangeRequests || [],
          isMockedAiAnalysis: Boolean(snap.isMockedAiAnalysis),
        },
        created_at: snap.createdAt || now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }
    projectRow = inserted;
  }

  if (!projectRow) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const ext = (projectRow.extended_data as Record<string, unknown> | undefined) || {};
  const nowIso = new Date().toISOString();

  if (action === "shortlist") {
    if (projectRow.client_id !== user.id && user.role !== "admin") {
      return NextResponse.json(
        { error: "Only the project owner can update the shortlist" },
        { status: 403 }
      );
    }

    const freelancerId = String(body.freelancerId || "");
    if (!freelancerId) {
      return NextResponse.json({ error: "freelancerId is required" }, { status: 400 });
    }

    const currentIds = Array.isArray(ext.shortlistedFreelancerIds)
      ? ext.shortlistedFreelancerIds.map(String)
      : [];
    const shouldInclude =
      typeof body.shortlisted === "boolean"
        ? body.shortlisted
        : !currentIds.includes(freelancerId);

    const nextIds = shouldInclude
      ? Array.from(new Set([...currentIds, freelancerId]))
      : currentIds.filter((id) => id !== freelancerId);

    const nextExt = {
      ...ext,
      shortlistedFreelancerIds: nextIds,
    };

    const { error: updErr } = await db
      .from("projects")
      .update({
        extended_data: nextExt,
        updated_at: nowIso,
      })
      .eq("id", projectId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({
      shortlistedFreelancerIds: nextIds,
      shortlisted: shouldInclude,
    });
  }

  if (action === "appoint") {
    if (projectRow.client_id !== user.id && user.role !== "admin") {
      return NextResponse.json(
        { error: "Only the project owner can appoint a freelancer" },
        { status: 403 }
      );
    }

    const freelancerId = String(body.freelancerId || "");
    if (!freelancerId) {
      return NextResponse.json({ error: "freelancerId is required" }, { status: 400 });
    }

    const [{ data: freelancerProf }, { data: freelancerOnb }] = await Promise.all([
      db
        .from("profiles")
        .select("id, email, full_name, professional_title, avatar_color, timezone")
        .eq("id", freelancerId)
        .maybeSingle(),
      db
        .from("freelancer_profiles")
        .select("full_name, professional_headline, skills, short_bio")
        .eq("user_id", freelancerId)
        .maybeSingle(),
    ]);

    if (!freelancerProf) {
      return NextResponse.json(
        { error: "Selected freelancer account not found" },
        { status: 404 }
      );
    }

    const freelancerName = String(
      freelancerOnb?.full_name || freelancerProf.full_name || "Freelancer"
    );
    const freelancerTitle = String(
      freelancerOnb?.professional_headline ||
        freelancerProf.professional_title ||
        "Specialist"
    );
    const skills = Array.isArray(freelancerOnb?.skills)
      ? freelancerOnb.skills.map(String)
      : [];
    const avatarColor = String(
      freelancerProf.avatar_color || "from-indigo-400 to-violet-500"
    );

    const currentShortlist = Array.isArray(ext.shortlistedFreelancerIds)
      ? ext.shortlistedFreelancerIds.map(String)
      : [];
    const nextShortlist = Array.from(new Set([...currentShortlist, freelancerId]));

    const teamRoster = [
      {
        id: `tm-${freelancerId}`,
        name: freelancerName,
        role: freelancerTitle,
        specialty: skills.slice(0, 3).join(", ") || "Full-Stack Delivery",
        avatarColor,
        isLead: true,
        timezone: String(freelancerProf.timezone || "UTC"),
        availabilityStatus: "Online",
      },
    ];

    const appointmentNote = (body.appointmentNote || "").trim();
    const nextExt = {
      ...ext,
      shortlistedFreelancerIds: nextShortlist,
      selectedFreelancerId: freelancerId,
      appointmentStatus: "pending_freelancer_approval",
      appointedAt: nowIso,
      appointmentNote: appointmentNote || undefined,
      freelancerRespondedAt: undefined,
      freelancerResponseNote: undefined,
      teamRoster,
    };

    const nextStatus =
      projectRow.status === "completed" || projectRow.status === "awaiting_approval"
        ? projectRow.status
        : "matching";

    const { error: updErr } = await db
      .from("projects")
      .update({
        lead_freelancer_id: freelancerId,
        status: nextStatus,
        extended_data: nextExt,
        updated_at: nowIso,
      })
      .eq("id", projectId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    // Ensure conversation thread exists in public.conversations
    const convId = `conv-${projectId}-${freelancerId}`;
    const clientDisplayName = String(projectRow.client_name || user.fullName || "Client");
    await db.from("conversations").upsert({
      id: convId,
      project_id: projectId,
      project_title: String(projectRow.title),
      client_id: String(projectRow.client_id || user.id),
      freelancer_id: freelancerId,
      client_name: clientDisplayName,
      freelancer_name: freelancerName,
      freelancer_title: freelancerTitle,
      avatar_color: avatarColor,
      client_unread_count: 0,
      freelancer_unread_count: 0,
      last_message_at: nowIso,
      is_demo: false,
    });

    const projectTitle = String(projectRow.title || "Project");

    // Notify both the freelancer (needs approval) and log client activity
    await Promise.all([
      db.from("workspace_notifications").insert({
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        user_id: freelancerId,
        type: "project_appointed",
        title: `New Project Appointment: ${projectTitle}`,
        description: `${clientDisplayName} appointed you for "${projectTitle}". Review the brief and approve or decline.`,
        project_id: projectId,
        project_title: projectTitle,
        action_href: `/freelancer/projects/${projectId}`,
        read: false,
        created_at: nowIso,
      }),
      db.from("workspace_activity").insert([
        {
          id: `act-${Date.now()}-c`,
          user_id: String(projectRow.client_id || user.id),
          project_id: projectId,
          project_title: projectTitle,
          actor: clientDisplayName,
          actor_role: "Client",
          action: `Appointed ${freelancerName} for project`,
          detail:
            appointmentNote || "Awaiting freelancer review and approval.",
          category: "matching",
          created_at: nowIso,
        },
        {
          id: `act-${Date.now()}-f`,
          user_id: freelancerId,
          project_id: projectId,
          project_title: projectTitle,
          actor: clientDisplayName,
          actor_role: "Client",
          action: `Appointed you to ${projectTitle}`,
          detail:
            appointmentNote || "Review project requirements and respond.",
          category: "matching",
          created_at: nowIso,
        },
      ]),
    ]);

    return NextResponse.json({
      ok: true,
      appointmentStatus: "pending_freelancer_approval",
      appointedAt: nowIso,
      leadFreelancerId: freelancerId,
    });
  }

  if (action === "respond") {
    const assignedFreelancerId =
      (projectRow.lead_freelancer_id as string | null) ||
      (ext.selectedFreelancerId as string | undefined);

    if (assignedFreelancerId !== user.id && user.role !== "admin") {
      return NextResponse.json(
        { error: "Only the appointed freelancer can respond to this project request" },
        { status: 403 }
      );
    }

    const decision = body.decision === "declined" ? "declined" : "approved";
    const responseNote = (body.responseNote || "").trim();
    const projectTitle = String(projectRow.title || "Project");
    const clientId = projectRow.client_id ? String(projectRow.client_id) : "";

    const nextExt: Record<string, unknown> = {
      ...ext,
      appointmentStatus: decision,
      freelancerRespondedAt: nowIso,
      freelancerResponseNote: responseNote || undefined,
      freelancerProgress:
        decision === "approved" ? Number(ext.freelancerProgress ?? 0) : ext.freelancerProgress,
    };

    const nextProjectStatus = decision === "approved" ? "in_progress" : "matching";

    const { error: updErr } = await db
      .from("projects")
      .update({
        status: nextProjectStatus,
        extended_data: nextExt,
        updated_at: nowIso,
      })
      .eq("id", projectId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    // Initialize gated milestones if approved and none exist yet
    if (decision === "approved") {
      const { data: existingMs } = await db
        .from("milestones")
        .select("id")
        .eq("project_id", projectId);

      if (!existingMs || existingMs.length === 0) {
        const startStr =
          (projectRow.target_start_date as string | null) || nowIso.slice(0, 10);
        const endStr =
          (projectRow.target_end_date as string | null) || nowIso.slice(0, 10);
        const seedMilestones = [
          {
            id: `ms-${projectId}-1`,
            project_id: projectId,
            phase_number: 1,
            phase_title: "Phase 1 · Architecture & Foundation",
            title: "Architecture & Confirmed Brief Foundation",
            description:
              "Initial architecture, UI shell, and confirmed requirement alignment.",
            assigned_specialist: user.fullName,
            due_date: startStr,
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
            updated_at: nowIso,
          },
          {
            id: `ms-${projectId}-2`,
            project_id: projectId,
            phase_number: 2,
            phase_title: "Phase 2 · Final Delivery & QA",
            title: "Complete Deliverable & Visual Review",
            description: "Locked until Phase 1 receives client approval.",
            assigned_specialist: user.fullName,
            due_date: endStr,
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
            updated_at: nowIso,
          },
        ];

        await db.from("milestones").upsert(seedMilestones);
      }
    }

    const notifTasks: PromiseLike<unknown>[] = [];
    if (clientId) {
      notifTasks.push(
        db.from("workspace_notifications").insert({
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          user_id: clientId,
          type: decision === "approved" ? "appointment_approved" : "appointment_declined",
          title:
            decision === "approved"
              ? `${user.fullName} approved ${projectTitle}`
              : `${user.fullName} declined ${projectTitle}`,
          description:
            decision === "approved"
              ? responseNote ||
                `${user.fullName} accepted your project appointment and unlocked Phase 1 delivery.`
              : responseNote ||
                `${user.fullName} declined the appointment. You can appoint another specialist from Shortlist.`,
          project_id: projectId,
          project_title: projectTitle,
          action_href:
            decision === "approved"
              ? `/client/projects/${projectId}`
              : `/projects/${projectId}/matching`,
          read: false,
          created_at: nowIso,
        })
      );
      notifTasks.push(
        db.from("workspace_activity").insert({
          id: `act-${Date.now()}-cl`,
          user_id: clientId,
          project_id: projectId,
          project_title: projectTitle,
          actor: user.fullName,
          actor_role: "Specialist",
          action:
            decision === "approved"
              ? "Approved & accepted project appointment"
              : "Declined project appointment",
          detail:
            responseNote ||
            (decision === "approved"
              ? "Project moved to In Progress."
              : "Returned project to Specialist Shortlist."),
          category: "matching",
          created_at: nowIso,
        })
      );
    }

    notifTasks.push(
      db.from("workspace_activity").insert({
        id: `act-${Date.now()}-fr`,
        user_id: user.id,
        project_id: projectId,
        project_title: projectTitle,
        actor: user.fullName,
        actor_role: "Specialist",
        action:
          decision === "approved"
            ? "Approved & accepted project appointment"
            : "Declined project appointment",
        detail:
          responseNote ||
          (decision === "approved"
            ? "Phase 1 milestones initialized."
            : "Appointment declined."),
        category: "matching",
        created_at: nowIso,
      })
    );

    await Promise.all(notifTasks);

    return NextResponse.json({
      ok: true,
      appointmentStatus: decision,
      status: nextProjectStatus,
      freelancerRespondedAt: nowIso,
    });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
