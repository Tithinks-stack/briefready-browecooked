import { NextRequest, NextResponse } from "next/server";
import { SupabaseClient } from "@supabase/supabase-js";
import { requireAuthenticatedUser } from "@/lib/supabaseServer";
import {
  decodeChatPayload,
  encodeChatPayload,
  getMessagePreviewText,
} from "@/lib/chatMessageCodec";
import {
  ChatContact,
  ChatContactProjectLink,
  ChatMessage,
  Conversation,
  UserRole,
} from "@/types";

function mapDbMessageRow(m: Record<string, unknown>): ChatMessage {
  return {
    id: String(m.id),
    senderId: String(m.sender_id),
    senderName: String(m.sender_name || "User"),
    senderRole: m.sender_role === "specialist" ? "specialist" : "client",
    content: String(m.content || ""),
    timestamp: String(m.created_at || new Date().toISOString()),
    attachmentName: (m.attachment_name as string | null) || undefined,
  };
}

async function loadConversationsAndContactsForUser(
  db: SupabaseClient,
  userId: string,
  viewerRole: UserRole
): Promise<{ conversations: Conversation[]; contacts: ChatContact[] }> {
  const nowIso = new Date().toISOString();

  // 1. Load projects relevant to the viewer (real non-demo projects)
  const { data: allRealProjects } = await db
    .from("projects")
    .select("id, title, client_id, lead_freelancer_id, extended_data")
    .eq("is_demo", false);

  const projectsList = (allRealProjects as Record<string, unknown>[]) || [];

  const relevantProjects = projectsList.filter((p) => {
    const cid = p.client_id ? String(p.client_id) : "";
    const ext = (p.extended_data as Record<string, unknown> | undefined) || {};
    const leadFid = p.lead_freelancer_id ? String(p.lead_freelancer_id) : "";
    const selFid = ext.selectedFreelancerId ? String(ext.selectedFreelancerId) : "";
    const shortlisted = Array.isArray(ext.shortlistedFreelancerIds)
      ? ext.shortlistedFreelancerIds.map(String)
      : [];

    if (viewerRole === "admin") return true;
    if (viewerRole === "client") return cid === userId;
    return (
      leadFid === userId ||
      selFid === userId ||
      shortlisted.includes(userId)
    );
  });

  // 2. Load all real non-demo profiles + freelancer profiles so contact pickers work cleanly
  const [{ data: allProfiles }, { data: allFreelancerProfiles }, { data: existingConvs }] =
    await Promise.all([
      db
        .from("profiles")
        .select("id, email, full_name, role, company, professional_title, avatar_color, is_demo")
        .eq("is_demo", false),
      db
        .from("freelancer_profiles")
        .select("user_id, full_name, professional_headline, skills, status"),
      db
        .from("conversations")
        .select("*")
        .eq("is_demo", false)
        .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
        .order("last_message_at", { ascending: false }),
    ]);

  const profMap = new Map<string, Record<string, unknown>>();
  for (const r of (allProfiles as Record<string, unknown>[]) || []) {
    profMap.set(String(r.id), r);
  }
  const fpMap = new Map<string, Record<string, unknown>>();
  for (const r of (allFreelancerProfiles as Record<string, unknown>[]) || []) {
    fpMap.set(String(r.user_id), r);
  }

  const convRows = (existingConvs as Record<string, unknown>[]) || [];
  const existingByProjectPair = new Set(
    convRows.map(
      (c) => `${c.project_id || ""}:${c.client_id || ""}:${c.freelancer_id || ""}`
    )
  );

  // 3. Auto-create missing project-bound conversations for appointed freelancers
  const missingConvs: Record<string, unknown>[] = [];
  for (const p of relevantProjects) {
    const cid = p.client_id ? String(p.client_id) : "";
    const ext = (p.extended_data as Record<string, unknown> | undefined) || {};
    const fid =
      (p.lead_freelancer_id ? String(p.lead_freelancer_id) : "") ||
      (ext.selectedFreelancerId ? String(ext.selectedFreelancerId) : "");
    if (!cid || !fid || (cid !== userId && fid !== userId && viewerRole !== "admin")) {
      continue;
    }

    const pairKey = `${String(p.id)}:${cid}:${fid}`;
    if (existingByProjectPair.has(pairKey)) continue;

    const cProf = profMap.get(cid);
    const fProf = profMap.get(fid);
    const fFp = fpMap.get(fid);
    if (!cProf || !fProf) continue;

    missingConvs.push({
      id: `conv-${String(p.id)}-${fid}`,
      project_id: String(p.id),
      project_title: String(p.title || "Project"),
      client_id: cid,
      freelancer_id: fid,
      client_name: String(cProf.full_name || cProf.email || "Client"),
      freelancer_name: String(
        fFp?.full_name || fProf.full_name || fProf.email || "Freelancer"
      ),
      freelancer_title: String(
        fFp?.professional_headline || fProf.professional_title || "Specialist"
      ),
      avatar_color: String(fProf.avatar_color || "from-indigo-400 to-violet-500"),
      client_unread_count: 0,
      freelancer_unread_count: 0,
      last_message_at: nowIso,
      is_demo: false,
    });
    existingByProjectPair.add(pairKey);
  }

  if (missingConvs.length > 0) {
    await db.from("conversations").upsert(missingConvs);
  }

  // 4. Reload final conversations & messages
  const { data: finalConvData } = await db
    .from("conversations")
    .select("*")
    .eq("is_demo", false)
    .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });

  const finalConvs = (finalConvData as Record<string, unknown>[]) || [];
  const convIds = finalConvs.map((c) => String(c.id));

  const msgsByConv = new Map<string, ChatMessage[]>();
  if (convIds.length > 0) {
    const { data: msgRows } = await db
      .from("messages")
      .select("*")
      .in("conversation_id", convIds)
      .order("created_at", { ascending: true });

    for (const m of (msgRows as Record<string, unknown>[]) || []) {
      const cid = String(m.conversation_id);
      const list = msgsByConv.get(cid) || [];
      list.push(mapDbMessageRow(m));
      msgsByConv.set(cid, list);
    }
  }

  const conversations: Conversation[] = finalConvs.map((row) => {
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
            row.freelancer_name ||
            "Freelancer"
        )
      : String(
          otherProf?.full_name || row.client_name || otherProf?.email || "Client"
        );

    const participantTitle = isClientViewer
      ? String(
          otherFp?.professional_headline ||
            otherProf?.professional_title ||
            row.freelancer_title ||
            "Specialist"
        )
      : [
          otherProf?.professional_title
            ? String(otherProf.professional_title)
            : "Client",
          otherProf?.company ? String(otherProf.company) : "",
        ]
          .filter(Boolean)
          .join(" · ");

    const participantAvatarColor = String(
      otherProf?.avatar_color || row.avatar_color || "from-indigo-400 to-violet-500"
    );

    const unreadCount = isClientViewer
      ? Number(row.client_unread_count || 0)
      : Number(row.freelancer_unread_count || 0);

    return {
      id: String(row.id),
      projectId: String(row.project_id || ""),
      projectTitle: String(row.project_title || "Direct Collaboration"),
      clientId: cid || undefined,
      freelancerId: fid || undefined,
      participantName,
      participantTitle,
      participantAvatarColor,
      participantOnline: true,
      unreadCount,
      lastMessageAt: String(row.last_message_at || row.created_at || nowIso),
      messages: msgsByConv.get(String(row.id)) || [],
    };
  });

  // 5. Build available chat contacts (project-bound first, then all others)
  const boundProjectsByTarget = new Map<string, ChatContactProjectLink[]>();
  const addBoundProject = (targetUserId: string, link: ChatContactProjectLink) => {
    const existing = boundProjectsByTarget.get(targetUserId) || [];
    if (!existing.some((x) => x.projectId === link.projectId)) {
      existing.push(link);
      boundProjectsByTarget.set(targetUserId, existing);
    }
  };

  if (viewerRole === "client" || viewerRole === "admin") {
    for (const p of relevantProjects) {
      const pid = String(p.id);
      const ptitle = String(p.title || "Project");
      const ext = (p.extended_data as Record<string, unknown> | undefined) || {};
      const appointedId =
        (p.lead_freelancer_id ? String(p.lead_freelancer_id) : "") ||
        (ext.selectedFreelancerId ? String(ext.selectedFreelancerId) : "");
      if (appointedId) {
        addBoundProject(appointedId, {
          projectId: pid,
          projectTitle: ptitle,
          relation: "appointed",
        });
      }
      const shortlisted = Array.isArray(ext.shortlistedFreelancerIds)
        ? ext.shortlistedFreelancerIds.map(String)
        : [];
      for (const sid of shortlisted) {
        addBoundProject(sid, {
          projectId: pid,
          projectTitle: ptitle,
          relation: "shortlisted",
        });
      }
      const roster = Array.isArray(ext.teamRoster)
        ? (ext.teamRoster as Record<string, unknown>[])
        : [];
      for (const tm of roster) {
        const rawId = tm.id ? String(tm.id) : "";
        const normalizedId = rawId.startsWith("tm-") ? rawId.slice(3) : rawId;
        if (normalizedId && profMap.has(normalizedId)) {
          addBoundProject(normalizedId, {
            projectId: pid,
            projectTitle: ptitle,
            relation: "roster",
          });
        }
      }
    }
  } else {
    for (const p of relevantProjects) {
      const cid = p.client_id ? String(p.client_id) : "";
      if (!cid) continue;
      const pid = String(p.id);
      const ptitle = String(p.title || "Project");
      const ext = (p.extended_data as Record<string, unknown> | undefined) || {};
      const appointedId =
        (p.lead_freelancer_id ? String(p.lead_freelancer_id) : "") ||
        (ext.selectedFreelancerId ? String(ext.selectedFreelancerId) : "");
      addBoundProject(cid, {
        projectId: pid,
        projectTitle: ptitle,
        relation: appointedId === userId ? "appointed" : "shortlisted",
      });
    }
  }

  const contacts: ChatContact[] = [];
  for (const prof of profMap.values()) {
    const pid = String(prof.id);
    if (pid === userId) continue;
    const pRole = String(prof.role || "");

    if (viewerRole === "client" || viewerRole === "admin") {
      if (pRole !== "freelancer") continue;
      const fp = fpMap.get(pid);
      const fpStatus = fp?.status ? String(fp.status) : "approved";
      if (fpStatus === "rejected" || fpStatus === "suspended") continue;

      contacts.push({
        id: pid,
        name: String(fp?.full_name || prof.full_name || prof.email || "Freelancer"),
        email: prof.email ? String(prof.email) : undefined,
        role: "freelancer",
        title: String(
          fp?.professional_headline || prof.professional_title || "Specialist"
        ),
        company: prof.company ? String(prof.company) : undefined,
        avatarColor: String(prof.avatar_color || "from-indigo-400 to-violet-500"),
        skills: Array.isArray(fp?.skills) ? fp.skills.map(String) : [],
        boundProjects: boundProjectsByTarget.get(pid) || [],
      });
    } else {
      if (pRole !== "client") continue;
      contacts.push({
        id: pid,
        name: String(prof.full_name || prof.email || "Client"),
        email: prof.email ? String(prof.email) : undefined,
        role: "client",
        title: String(prof.professional_title || "Client"),
        company: prof.company ? String(prof.company) : undefined,
        avatarColor: String(prof.avatar_color || "from-indigo-400 to-violet-500"),
        boundProjects: boundProjectsByTarget.get(pid) || [],
      });
    }
  }

  contacts.sort((a, b) => {
    const boundDiff = b.boundProjects.length - a.boundProjects.length;
    if (boundDiff !== 0) return boundDiff;
    return a.name.localeCompare(b.name);
  });

  return { conversations, contacts };
}

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  const db = adminClient || userClient;

  const { conversations, contacts } = await loadConversationsAndContactsForUser(
    db,
    user.id,
    user.role
  );
  return NextResponse.json({ conversations, contacts });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { user, userClient, adminClient } = auth;
  const db = adminClient || userClient;

  let body: {
    action?:
      | "send_message"
      | "ensure_conversation"
      | "mark_read"
      | "vote_poll"
      | "react_message"
      | "pin_message";
    conversationId?: string;
    projectId?: string;
    freelancerId?: string;
    clientId?: string;
    content?: string;
    attachmentName?: string;
    messageId?: string;
    optionId?: string;
    emoji?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const nowIso = new Date().toISOString();

  // 1. Ensure or open a project-bound OR direct conversation
  if (body.action === "ensure_conversation") {
    const requestedProjectId = String(body.projectId || "").trim();
    let clientId = String(body.clientId || "").trim();
    let freelancerId = String(body.freelancerId || "").trim();
    let projectTitle = "Direct Collaboration";
    let resolvedProjectId: string | null = null;

    if (requestedProjectId) {
      const { data: projRow, error: projErr } = await db
        .from("projects")
        .select("id, title, client_id, lead_freelancer_id, extended_data")
        .eq("id", requestedProjectId)
        .maybeSingle();

      if (projErr || !projRow) {
        return NextResponse.json({ error: "Project not found" }, { status: 404 });
      }

      const ext = (projRow.extended_data as Record<string, unknown> | undefined) || {};
      clientId = clientId || String(projRow.client_id || "");
      freelancerId =
        freelancerId ||
        String(projRow.lead_freelancer_id || "") ||
        String(ext.selectedFreelancerId || "");
      projectTitle = String(projRow.title || "Project");
      resolvedProjectId = String(projRow.id);
    } else {
      if (user.role === "client") {
        clientId = clientId || user.id;
      } else if (user.role === "freelancer") {
        freelancerId = freelancerId || user.id;
      }
    }

    if (!clientId || !freelancerId) {
      return NextResponse.json(
        { error: "Both clientId and freelancerId are required to start a chat" },
        { status: 400 }
      );
    }

    if (user.id !== clientId && user.id !== freelancerId && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const convId = resolvedProjectId
      ? `conv-${resolvedProjectId}-${freelancerId}`
      : `conv-direct-${clientId}-${freelancerId}`;

    const { data: existingConv } = await db
      .from("conversations")
      .select("id")
      .eq("id", convId)
      .maybeSingle();

    if (!existingConv) {
      const [{ data: cProf }, { data: fProf }, { data: fFp }] = await Promise.all([
        db
          .from("profiles")
          .select("full_name, email")
          .eq("id", clientId)
          .maybeSingle(),
        db
          .from("profiles")
          .select("full_name, email, professional_title, avatar_color")
          .eq("id", freelancerId)
          .maybeSingle(),
        db
          .from("freelancer_profiles")
          .select("full_name, professional_headline")
          .eq("user_id", freelancerId)
          .maybeSingle(),
      ]);

      const { error: upsertErr } = await db.from("conversations").upsert({
        id: convId,
        project_id: resolvedProjectId,
        project_title: projectTitle,
        client_id: clientId,
        freelancer_id: freelancerId,
        client_name: String(cProf?.full_name || cProf?.email || "Client"),
        freelancer_name: String(
          fFp?.full_name || fProf?.full_name || fProf?.email || "Freelancer"
        ),
        freelancer_title: String(
          fFp?.professional_headline || fProf?.professional_title || "Specialist"
        ),
        avatar_color: String(
          fProf?.avatar_color || "from-indigo-400 to-violet-500"
        ),
        client_unread_count: 0,
        freelancer_unread_count: 0,
        last_message_at: nowIso,
        is_demo: false,
      });

      if (upsertErr) {
        return NextResponse.json({ error: upsertErr.message }, { status: 500 });
      }
    }

    const { conversations, contacts } = await loadConversationsAndContactsForUser(
      db,
      user.id,
      user.role
    );
    return NextResponse.json({
      conversationId: convId,
      conversations,
      contacts,
    });
  }

  // 2. Mark conversation as read
  if (body.action === "mark_read") {
    const conversationId = String(body.conversationId || "");
    if (!conversationId) {
      return NextResponse.json(
        { error: "conversationId is required" },
        { status: 400 }
      );
    }

    const { data: convRow } = await db
      .from("conversations")
      .select("id, client_id, freelancer_id")
      .eq("id", conversationId)
      .maybeSingle();

    if (!convRow) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const isClientParticipant = String(convRow.client_id || "") === user.id;
    const isFreelancerParticipant = String(convRow.freelancer_id || "") === user.id;
    if (!isClientParticipant && !isFreelancerParticipant && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const patch = isClientParticipant
      ? { client_unread_count: 0 }
      : { freelancer_unread_count: 0 };
    await db.from("conversations").update(patch).eq("id", conversationId);

    return NextResponse.json({ ok: true });
  }

  // 3. Poll vote / Reaction / Pin on an existing message
  if (
    body.action === "vote_poll" ||
    body.action === "react_message" ||
    body.action === "pin_message"
  ) {
    const conversationId = String(body.conversationId || "");
    const messageId = String(body.messageId || "");
    if (!conversationId || !messageId) {
      return NextResponse.json(
        { error: "conversationId and messageId are required" },
        { status: 400 }
      );
    }

    const { data: convRow } = await db
      .from("conversations")
      .select("id, client_id, freelancer_id")
      .eq("id", conversationId)
      .maybeSingle();

    if (!convRow) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (
      user.id !== String(convRow.client_id || "") &&
      user.id !== String(convRow.freelancer_id || "") &&
      user.role !== "admin"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: msgRow, error: msgErr } = await db
      .from("messages")
      .select("*")
      .eq("id", messageId)
      .eq("conversation_id", conversationId)
      .maybeSingle();

    if (msgErr || !msgRow) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    const payload = decodeChatPayload(String(msgRow.content || ""));

    if (body.action === "vote_poll") {
      const optionId = String(body.optionId || "");
      if (payload.kind !== "poll" || !payload.poll) {
        return NextResponse.json(
          { error: "Message is not a poll" },
          { status: 400 }
        );
      }
      const allowMultiple = Boolean(payload.poll.allowMultiple);
      payload.poll = {
        ...payload.poll,
        options: payload.poll.options.map((opt) => {
          const hasVoted = opt.votes.includes(user.id);
          if (opt.id === optionId) {
            return {
              ...opt,
              votes: hasVoted
                ? opt.votes.filter((uid) => uid !== user.id)
                : [...opt.votes, user.id],
            };
          }
          if (!allowMultiple) {
            return {
              ...opt,
              votes: opt.votes.filter((uid) => uid !== user.id),
            };
          }
          return opt;
        }),
      };
    } else if (body.action === "react_message") {
      const emoji = String(body.emoji || "").trim();
      if (!emoji) {
        return NextResponse.json({ error: "emoji is required" }, { status: 400 });
      }
      const current = { ...(payload.reactions || {}) };
      const users = Array.isArray(current[emoji]) ? [...current[emoji]] : [];
      if (users.includes(user.id)) {
        const filtered = users.filter((uid) => uid !== user.id);
        if (filtered.length === 0) {
          delete current[emoji];
        } else {
          current[emoji] = filtered;
        }
      } else {
        current[emoji] = [...users, user.id];
      }
      payload.reactions = current;
    } else if (body.action === "pin_message") {
      const nextPinned = !payload.pinned;
      payload.pinned = nextPinned;
      payload.pinnedBy = nextPinned ? user.fullName : undefined;
    }

    const encoded = encodeChatPayload(payload);
    const { error: updErr } = await db
      .from("messages")
      .update({ content: encoded })
      .eq("id", messageId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    const updatedMessage = mapDbMessageRow({
      ...msgRow,
      content: encoded,
    });
    return NextResponse.json({ ok: true, message: updatedMessage });
  }

  // 4. Default: send_message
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
    .from("conversations")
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
    user.id === freelancerId || user.role === "freelancer" ? "specialist" : "client";

  const msgId = `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const msgContent = content || `Shared attachment: ${attachmentName}`;

  const { error: msgErr } = await db.from("messages").insert({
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

  const nextUnreadPatch =
    user.id === clientId
      ? {
          last_message_at: nowIso,
          freelancer_unread_count: Number(convRow.freelancer_unread_count || 0) + 1,
        }
      : {
          last_message_at: nowIso,
          client_unread_count: Number(convRow.client_unread_count || 0) + 1,
        };

  await db.from("conversations").update(nextUnreadPatch).eq("id", conversationId);

  // Best-effort notification insert (ignored if optional table isn't provisioned)
  const recipientId = user.id === clientId ? freelancerId : clientId;
  if (recipientId) {
    const projectTitle = String(convRow.project_title || "Direct Collaboration");
    const projectId = convRow.project_id ? String(convRow.project_id) : "";
    try {
      await db.from("workspace_notifications").insert({
        id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        user_id: recipientId,
        type: "freelancer_response",
        title: `New message from ${user.fullName} (${projectTitle})`,
        description: getMessagePreviewText(msgContent).slice(0, 120),
        project_id: projectId || null,
        project_title: projectTitle,
        action_href: user.id === clientId ? "/freelancer/messages" : "/messages",
        read: false,
        created_at: nowIso,
      });
    } catch {
      // optional table
    }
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
