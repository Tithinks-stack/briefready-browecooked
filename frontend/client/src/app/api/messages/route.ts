import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import { ChatMessage, Conversation } from "@/types";

async function loadConversationsForUser(
  db: NonNullable<Awaited<ReturnType<typeof requireAuthenticatedUser>> extends infer R
    ? R extends { ok: true; userClient: infer C }
      ? C
      : never
    : never>,
  userId: string
): Promise<Conversation[]> {
  // 1. Ensure conversations exist for any projects with an appointed freelancer
  const { data: projRows } = await db
    .from("projects")
    .select("id, title, client_id, lead_freelancer_id, extended_data")
    .eq("is_demo", false)
    .or(
      `client_id.eq.${userId},lead_freelancer_id.eq.${userId},extended_data->>selectedFreelancerId.eq.${userId}`
    );

  const projectsList = (projRows as Record<string, unknown>[]) || [];
  const participantIds = new Set<string>();

  for (const p of projectsList) {
    const cid = p.client_id ? String(p.client_id) : "";
    const ext = (p.extended_data as Record<string, unknown> | undefined) || {};
    const fid =
      (p.lead_freelancer_id ? String(p.lead_freelancer_id) : "") ||
      (ext.selectedFreelancerId ? String(ext.selectedFreelancerId) : "");
    if (cid) participantIds.add(cid);
    if (fid) participantIds.add(fid);
  }

  const { data: existingConvs } = await db
    .from("workspace_conversations")
    .select("*")
    .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });

  const convRows = (existingConvs as Record<string, unknown>[]) || [];
  for (const c of convRows) {
    if (c.client_id) participantIds.add(String(c.client_id));
    if (c.freelancer_id) participantIds.add(String(c.freelancer_id));
  }

  const allUserIds = Array.from(participantIds);
  const [profRes, fpRes] =
    allUserIds.length > 0
      ? await Promise.all([
          db
            .from("profiles")
            .select("id, email, full_name, company, professional_title, avatar_color")
            .in("id", allUserIds),
          db
            .from("freelancer_profiles")
            .select("user_id, full_name, professional_headline")
            .in("user_id", allUserIds),
        ])
      : [{ data: [] }, { data: [] }];

  const profMap = new Map<string, Record<string, unknown>>();
  for (const r of (profRes.data as Record<string, unknown>[]) || []) {
    profMap.set(String(r.id), r);
  }
  const fpMap = new Map<string, Record<string, unknown>>();
  for (const r of (fpRes.data as Record<string, unknown>[]) || []) {
    fpMap.set(String(r.user_id), r);
  }

  const existingByProjectPair = new Set(
    convRows.map((c) => `${c.project_id || ""}:${c.client_id || ""}:${c.freelancer_id || ""}`)
  );

  // Auto-create missing project conversation threads
  const missingUpserts: Record<string, unknown>[] = [];
  const nowIso = new Date().toISOString();
  for (const p of projectsList) {
    const cid = p.client_id ? String(p.client_id) : "";
    const ext = (p.extended_data as Record<string, unknown> | undefined) || {};
    const fid =
      (p.lead_freelancer_id ? String(p.lead_freelancer_id) : "") ||
      (ext.selectedFreelancerId ? String(ext.selectedFreelancerId) : "");
    if (!cid || !fid) continue;
    const key = `${String(p.id)}:${cid}:${fid}`;
    if (existingByProjectPair.has(key)) continue;

    const fProf = profMap.get(fid);
    const fFp = fpMap.get(fid);
    const fName = String(
      fFp?.full_name || fProf?.full_name || fProf?.email || "Freelancer"
    );
    const fTitle = String(
      fFp?.professional_headline || fProf?.professional_title || "Specialist"
    );
    const fColor = String(fProf?.avatar_color || "from-indigo-400 to-violet-500");

    missingUpserts.push({
      id: `conv-${String(p.id)}-${fid}`,
      project_id: String(p.id),
      project_title: String(p.title || "Project"),
      client_id: cid,
      freelancer_id: fid,
      participant_name: fName,
      participant_title: fTitle,
      participant_avatar_color: fColor,
      unread_count: 0,
      last_message_at: nowIso,
    });
  }

  if (missingUpserts.length > 0) {
    await db.from("workspace_conversations").upsert(missingUpserts);
  }

  const { data: finalConvData } = await db
    .from("workspace_conversations")
    .select("*")
    .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });

  const finalConvs = (finalConvData as Record<string, unknown>[]) || [];
  if (finalConvs.length === 0) return [];

  const convIds = finalConvs.map((c) => String(c.id));
  const { data: msgRows } = await db
    .from("workspace_messages")
    .select("*")
    .in("conversation_id", convIds)
    .order("created_at", { ascending: true });

  const msgsByConv = new Map<string, ChatMessage[]>();
  for (const m of (msgRows as Record<string, unknown>[]) || []) {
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

  return finalConvs.map((row) => {
    const cid = row.client_id ? String(row.client_id) : "";
    const fid = row.freelancer_id ? String(row.freelancer_id) : "";
    const isClientViewer = cid === userId;
    const otherId = isClientViewer ? fid : cid;
    const otherProf = otherId ? profMap.get(otherId) : undefined;
    const otherFp = otherId ? fpMap.get(otherId) : undefined;

    const participantName = isClientViewer
      ? String(
          otherFp?.full_name ||
            otherProf?.full_name ||
            row.participant_name ||
            "Freelancer"
        )
      : String(otherProf?.full_name || otherProf?.email || "Client");

    const participantTitle = isClientViewer
      ? String(
          otherFp?.professional_headline ||
            otherProf?.professional_title ||
            row.participant_title ||
            "Specialist"
        )
      : [
          otherProf?.professional_title ? String(otherProf.professional_title) : "Client",
          otherProf?.company ? String(otherProf.company) : "",
        ]
          .filter(Boolean)
          .join(" · ");

    const participantAvatarColor = String(
      otherProf?.avatar_color ||
        row.participant_avatar_color ||
        "from-indigo-400 to-violet-500"
    );

    return {
      id: String(row.id),
      projectId: String(row.project_id || ""),
      projectTitle: String(row.project_title || "Project Chat"),
      clientId: cid || undefined,
      freelancerId: fid || undefined,
      participantName,
      participantTitle,
      participantAvatarColor,
      participantOnline: true,
      unreadCount: Number(row.unread_count || 0),
      lastMessageAt: String(row.last_message_at || row.created_at || nowIso),
      messages: msgsByConv.get(String(row.id)) || [],
    };
  });
}

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  const db = adminClient || userClient;

  const conversations = await loadConversationsForUser(db, user.id);
  return NextResponse.json({ conversations });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  const db = adminClient || userClient;

  let body: {
    action?: "send_message" | "ensure_conversation";
    conversationId?: string;
    projectId?: string;
    freelancerId?: string;
    content?: string;
    attachmentName?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const nowIso = new Date().toISOString();

  if (body.action === "ensure_conversation") {
    const projectId = String(body.projectId || "");
    if (!projectId) {
      return NextResponse.json({ error: "projectId is required" }, { status: 400 });
    }

    const { data: projRow, error: projErr } = await db
      .from("projects")
      .select("id, title, client_id, lead_freelancer_id, extended_data")
      .eq("id", projectId)
      .maybeSingle();

    if (projErr || !projRow) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const ext = (projRow.extended_data as Record<string, unknown> | undefined) || {};
    const clientId = String(projRow.client_id || "");
    const freelancerId =
      String(body.freelancerId || "") ||
      String(projRow.lead_freelancer_id || "") ||
      String(ext.selectedFreelancerId || "");

    if (!clientId || !freelancerId) {
      return NextResponse.json(
        { error: "Both client and freelancer must be linked to open project chat" },
        { status: 400 }
      );
    }

    if (user.id !== clientId && user.id !== freelancerId && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const convId = `conv-${projectId}-${freelancerId}`;
    const { data: fProf } = await db
      .from("profiles")
      .select("full_name, professional_title, avatar_color")
      .eq("id", freelancerId)
      .maybeSingle();

    await db.from("workspace_conversations").upsert({
      id: convId,
      project_id: projectId,
      project_title: String(projRow.title || "Project"),
      client_id: clientId,
      freelancer_id: freelancerId,
      participant_name: String(fProf?.full_name || "Freelancer"),
      participant_title: String(fProf?.professional_title || "Specialist"),
      participant_avatar_color: String(
        fProf?.avatar_color || "from-indigo-400 to-violet-500"
      ),
      unread_count: 0,
      last_message_at: nowIso,
    });

    const conversations = await loadConversationsForUser(db, user.id);
    return NextResponse.json({
      conversationId: convId,
      conversations,
    });
  }

  // Default: send_message
  const conversationId = String(body.conversationId || "");
  const content = String(body.content || "").trim();
  const attachmentName = body.attachmentName?.trim() || undefined;

  if (!conversationId || (!content && !attachmentName)) {
    return NextResponse.json(
      { error: "conversationId and message content are required" },
      { status: 400 }
    );
  }

  const { data: convRow, error: convErr } = await db
    .from("workspace_conversations")
    .select("*")
    .eq("id", conversationId)
    .maybeSingle();

  if (convErr || !convRow) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const clientId = convRow.client_id ? String(convRow.client_id) : "";
  const freelancerId = convRow.freelancer_id ? String(convRow.freelancer_id) : "";

  if (user.id !== clientId && user.id !== freelancerId && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const senderRole: "client" | "specialist" =
    user.role === "freelancer" ? "specialist" : "client";

  const msgId = `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const msgContent = content || `Shared attachment: ${attachmentName}`;

  const { error: msgErr } = await db.from("workspace_messages").insert({
    id: msgId,
    conversation_id: conversationId,
    sender_id: user.id,
    sender_name: user.fullName,
    sender_role: senderRole,
    content: msgContent,
    attachment_name: attachmentName || null,
    created_at: nowIso,
  });

  if (msgErr) {
    return NextResponse.json({ error: msgErr.message }, { status: 500 });
  }

  await db
    .from("workspace_conversations")
    .update({ last_message_at: nowIso })
    .eq("id", conversationId);

  const recipientId = user.id === clientId ? freelancerId : clientId;
  if (recipientId) {
    const projectTitle = String(convRow.project_title || "Project");
    const projectId = String(convRow.project_id || "");
    await db.from("workspace_notifications").insert({
      id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: recipientId,
      type: "freelancer_response",
      title: `New message from ${user.fullName} (${projectTitle})`,
      description: msgContent.slice(0, 120),
      project_id: projectId || null,
      project_title: projectTitle,
      action_href: user.id === clientId ? "/freelancer/messages" : "/messages",
      read: false,
      created_at: nowIso,
    });
  }

  const message: ChatMessage = {
    id: msgId,
    senderId: user.id,
    senderName: user.fullName,
    senderRole,
    content: msgContent,
    timestamp: nowIso,
    attachmentName,
  };

  return NextResponse.json({ ok: true, message });
}
