"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  FolderKanban,
  Link2,
  Loader2,
  MessageSquare,
  Paperclip,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import { ClientAppShell } from "@/components/layout/ClientAppShell";
import { FreelancerAppShell } from "@/components/freelancer/FreelancerAppShell";
import { MessageBubble } from "@/components/shared/MessageBubble";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useUnifiedWorkspace } from "@/hooks/useClientStore";
import { useMidnightToast } from "@/components/ui/toast";
import {
  ChatReplyReference,
  CLIENT_CHAT_TEMPLATES,
  decodeChatPayload,
  encodeChatPayload,
  FREELANCER_CHAT_TEMPLATES,
  getMessagePreviewText,
  PROFESSIONAL_POLL_PRESETS,
} from "@/lib/chatMessageCodec";
import { cn, formatDateTime, getInitials } from "@/lib/utils";
import { ChatContact } from "@/types";

export function WorkspaceMessagesView({
  forceRole,
}: {
  forceRole?: "client" | "freelancer";
}) {
  const searchParams = useSearchParams();
  const requestedProjectId = searchParams.get("project");
  const { notify } = useMidnightToast();

  const {
    authSession,
    projects,
    conversations,
    chatContacts,
    freelancers,
    sendMessage,
    ensureProjectConversation,
    refreshMessages,
    voteChatPoll,
    reactToChatMessage,
    pinChatMessage,
    markConversationRead,
    refreshWorkspace,
  } = useUnifiedWorkspace();

  const isFreelancer =
    forceRole === "freelancer" || authSession?.role === "freelancer";

  const templates = isFreelancer
    ? FREELANCER_CHAT_TEMPLATES
    : CLIENT_CHAT_TEMPLATES;

  const [selectedId, setSelectedId] = useState(conversations[0]?.id || "");
  const [search, setSearch] = useState("");
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadSearch, setThreadSearch] = useState("");
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  const [draft, setDraft] = useState("");
  const [draftCategory, setDraftCategory] = useState<string | undefined>(undefined);
  const [pendingAttachment, setPendingAttachment] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ChatReplyReference | null>(null);
  const [sending, setSending] = useState(false);

  // Composer tools
  const [showTemplates, setShowTemplates] = useState(false);
  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");

  // Poll builder state
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [pollAllowMultiple, setPollAllowMultiple] = useState(false);

  // New chat / contact picker state
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const [selectedNewChatProjectId, setSelectedNewChatProjectId] = useState<string>("");
  const [openingContactId, setOpeningContactId] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef<number>(0);

  useEffect(() => {
    void refreshWorkspace();
    void refreshMessages();
  }, [refreshWorkspace, refreshMessages]);

  // Automatic background polling every 4s so both client & freelancer see new messages and poll votes live
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshMessages();
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [refreshMessages]);

  // If ?project=<id> is in URL, auto-ensure & select its conversation
  useEffect(() => {
    if (!requestedProjectId) return;
    const match = conversations.find((c) => c.projectId === requestedProjectId);
    if (match) {
      setSelectedId(match.id);
      return;
    }
    const targetProj = projects.find((p) => p.id === requestedProjectId);
    if (targetProj?.selectedFreelancerId) {
      void ensureProjectConversation(
        targetProj.id,
        targetProj.selectedFreelancerId,
        targetProj.clientId
      ).then((cid) => {
        if (cid) setSelectedId(cid);
      });
    }
  }, [requestedProjectId, conversations, projects, ensureProjectConversation]);

  useEffect(() => {
    if (conversations.length === 0) {
      setSelectedId("");
    } else if (!conversations.some((c) => c.id === selectedId)) {
      setSelectedId(conversations[0].id);
    }
  }, [conversations, selectedId]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter(
      (c) =>
        !q ||
        c.participantName.toLowerCase().includes(q) ||
        c.projectTitle.toLowerCase().includes(q) ||
        c.messages.some((m) =>
          getMessagePreviewText(m.content).toLowerCase().includes(q)
        )
    );
  }, [conversations, search]);

  const activeConversation =
    conversations.find((c) => c.id === selectedId) || conversations[0];

  const matchedFreelancer = freelancers.find(
    (f) =>
      f.id === activeConversation?.freelancerId ||
      f.name === activeConversation?.participantName
  );

  // Scroll to bottom when active conversation changes or new messages arrive
  useEffect(() => {
    const count = activeConversation?.messages.length || 0;
    if (count > prevMsgCountRef.current || count > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevMsgCountRef.current = count;
  }, [activeConversation?.id, activeConversation?.messages.length]);

  // Build fallback contacts from loaded freelancers if API contacts haven't arrived yet
  const resolvedContacts: ChatContact[] = useMemo(() => {
    if (chatContacts.length > 0) return chatContacts;
    if (!isFreelancer) {
      return freelancers.map((f) => ({
        id: f.id,
        name: f.name,
        email: f.email,
        role: "freelancer" as const,
        title: f.title,
        avatarColor: f.avatarColor,
        skills: f.skills,
        boundProjects: projects
          .filter(
            (p) =>
              p.selectedFreelancerId === f.id ||
              p.shortlistedFreelancerIds.includes(f.id)
          )
          .map((p) => ({
            projectId: p.id,
            projectTitle: p.title,
            relation:
              p.selectedFreelancerId === f.id
                ? ("appointed" as const)
                : ("shortlisted" as const),
          })),
      }));
    }
    return [];
  }, [chatContacts, freelancers, isFreelancer, projects]);

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    return resolvedContacts.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.company || "").toLowerCase().includes(q) ||
        (c.skills || []).some((s) => s.toLowerCase().includes(q)) ||
        c.boundProjects.some((bp) => bp.projectTitle.toLowerCase().includes(q))
    );
  }, [resolvedContacts, contactSearch]);

  const boundContacts = filteredContacts.filter((c) => c.boundProjects.length > 0);
  const otherContacts = filteredContacts.filter((c) => c.boundProjects.length === 0);

  // Projects that have a linked freelancer & client but no conversation in state yet
  const startableProjects = projects.filter(
    (p) =>
      Boolean(p.selectedFreelancerId) &&
      !conversations.some((c) => c.projectId === p.id)
  );

  const pinnedMessages = useMemo(() => {
    if (!activeConversation) return [];
    return activeConversation.messages.filter(
      (m) => decodeChatPayload(m.content).pinned
    );
  }, [activeConversation]);

  const visibleMessages = useMemo(() => {
    if (!activeConversation) return [];
    let list = activeConversation.messages;
    if (showPinnedOnly) {
      list = list.filter((m) => decodeChatPayload(m.content).pinned);
    }
    const q = threadSearch.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          getMessagePreviewText(m.content).toLowerCase().includes(q) ||
          m.senderName.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeConversation, showPinnedOnly, threadSearch]);

  const handleSelectConversation = (id: string) => {
    setSelectedId(id);
    setShowPinnedOnly(false);
    setThreadSearch("");
    markConversationRead(id);
  };

  const handleOpenContactChat = async (
    contact: ChatContact,
    explicitProjectId?: string
  ) => {
    setOpeningContactId(contact.id);
    try {
      const projectIdToUse =
        explicitProjectId !== undefined
          ? explicitProjectId
          : selectedNewChatProjectId || contact.boundProjects[0]?.projectId || undefined;

      const freelancerId =
        contact.role === "freelancer" ? contact.id : authSession?.userId;
      const clientId =
        contact.role === "client" ? contact.id : authSession?.userId;

      const cid = await ensureProjectConversation(
        projectIdToUse || undefined,
        freelancerId,
        clientId
      );
      if (cid) {
        setSelectedId(cid);
        markConversationRead(cid);
        setShowNewChatPicker(false);
      } else {
        notify({
          title: "Unable to start conversation",
          description: "Please verify your connection and try again.",
          variant: "warning",
        });
      }
    } finally {
      setOpeningContactId(null);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeConversation || sending) return;
    const trimmed = draft.trim();
    const trimmedLink = linkUrl.trim();
    if (!trimmed && !pendingAttachment && !trimmedLink) return;

    setSending(true);
    try {
      const encodedContent = encodeChatPayload({
        kind: "text",
        text: trimmed || (trimmedLink ? `Shared link: ${linkLabel.trim() || trimmedLink}` : `Shared attachment: ${pendingAttachment}`),
        replyTo: replyTo || undefined,
        linkUrl: trimmedLink || undefined,
        linkLabel: linkLabel.trim() || undefined,
        category: draftCategory,
      });

      const res = await sendMessage(
        activeConversation.id,
        encodedContent,
        pendingAttachment || undefined
      );
      if (!res.ok) {
        notify({
          title: "Message failed to send",
          description: res.error || "Could not deliver message.",
          variant: "warning",
        });
        return;
      }

      setDraft("");
      setDraftCategory(undefined);
      setPendingAttachment(null);
      setReplyTo(null);
      setLinkUrl("");
      setLinkLabel("");
      setShowLinkInput(false);
      setShowTemplates(false);
    } finally {
      setSending(false);
    }
  };

  const handleSendPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || sending) return;
    const q = pollQuestion.trim();
    const validOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!q || validOpts.length < 2) {
      notify({
        title: "Incomplete poll",
        description: "Enter a poll question and at least 2 options.",
        variant: "warning",
      });
      return;
    }

    setSending(true);
    try {
      const encodedPoll = encodeChatPayload({
        kind: "poll",
        text: q,
        replyTo: replyTo || undefined,
        poll: {
          question: q,
          allowMultiple: pollAllowMultiple,
          options: validOpts.map((label, idx) => ({
            id: `opt-${idx + 1}-${Date.now().toString(36)}`,
            label,
            votes: [],
          })),
        },
      });

      const res = await sendMessage(activeConversation.id, encodedPoll);
      if (!res.ok) {
        notify({
          title: "Could not post poll",
          description: res.error || "Please try again.",
          variant: "warning",
        });
        return;
      }

      setPollQuestion("");
      setPollOptions(["", ""]);
      setPollAllowMultiple(false);
      setShowPollBuilder(false);
      setReplyTo(null);
    } finally {
      setSending(false);
    }
  };

  const handleAttachmentPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingAttachment(file.name);
    }
    e.target.value = "";
  };

  const content = (
    <div className="space-y-4">
      {startableProjects.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#8B9CFF]/25 bg-[#8B9CFF]/[0.07] px-4 py-3 text-xs">
          <span className="text-[#F4F6FC]">
            Open project chat for:{" "}
            {startableProjects.map((p) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant="glass"
                className="ml-2 h-7 text-xs"
                onClick={() =>
                  void ensureProjectConversation(
                    p.id,
                    p.selectedFreelancerId,
                    p.clientId
                  ).then((cid) => {
                    if (cid) setSelectedId(cid);
                  })
                }
              >
                + {p.title}
              </Button>
            ))}
          </span>
        </div>
      )}

      {/* New Chat Contact Picker Drawer */}
      {showNewChatPicker && (
        <Card className="p-4 sm:p-5 space-y-4 border-[#8B9CFF]/35">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#8B9CFF]/15 text-[#8B9CFF]">
                <UserPlus className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F4F6FC]">
                  {isFreelancer
                    ? "Start Chat with Any Client"
                    : "Select a Freelancer to Chat With"}
                </h3>
                <p className="text-xs text-[#929DB3]">
                  {isFreelancer
                    ? "Choose a client from your appointed projects or message any client directly."
                    : "Select a freelancer bound to your projects or any registered specialist."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowNewChatPicker(false)}
              aria-label="Close contact picker"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#929DB3]" />
              <Input
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder={
                  isFreelancer
                    ? "Search client by name, company, or project..."
                    : "Search freelancer by name, skill, or project..."
                }
                className="h-9 pl-9 text-xs"
              />
            </div>

            {projects.length > 0 && (
              <div className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 shrink-0 text-[#A78BFA]" />
                <select
                  value={selectedNewChatProjectId}
                  onChange={(e) => setSelectedNewChatProjectId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/[0.12] bg-[#0D1425] px-3 text-xs text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-[#8B9CFF]"
                >
                  <option value="">Auto-link bound project or Direct Chat</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      Project: {p.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="max-h-[280px] space-y-4 overflow-y-auto pr-1">
            {boundContacts.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B4C0FF]">
                  {isFreelancer
                    ? "Clients Bound to Your Projects"
                    : "Freelancers Bound to Your Projects"}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {boundContacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#8B9CFF]/30 bg-[#8B9CFF]/[0.06] p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
                            contact.avatarColor
                          )}
                        >
                          {getInitials(contact.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#F4F6FC]">
                            {contact.name}
                          </p>
                          <p className="truncate text-[11px] text-[#929DB3]">
                            {contact.title}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {contact.boundProjects.map((bp) => (
                              <Badge key={bp.projectId} variant="violet" className="text-[10px]">
                                {bp.projectTitle} ({bp.relation})
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        disabled={openingContactId === contact.id}
                        onClick={() => void handleOpenContactChat(contact)}
                        className="h-8 w-full text-xs"
                      >
                        {openingContactId === contact.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5" />
                        )}
                        <span>Open Project Chat</span>
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {otherContacts.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#929DB3]">
                  {isFreelancer
                    ? "All Clients (Direct Chat)"
                    : "All Registered Freelancers"}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {otherContacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
                            contact.avatarColor
                          )}
                        >
                          {getInitials(contact.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#F4F6FC]">
                            {contact.name}
                          </p>
                          <p className="truncate text-[11px] text-[#929DB3]">
                            {contact.title}
                            {contact.company ? ` · ${contact.company}` : ""}
                          </p>
                          {contact.skills && contact.skills.length > 0 && (
                            <p className="mt-1 truncate text-[10px] text-[#B4C0FF]">
                              {contact.skills.slice(0, 3).join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="glass"
                        disabled={openingContactId === contact.id}
                        onClick={() => void handleOpenContactChat(contact)}
                        className="h-8 w-full text-xs"
                      >
                        {openingContactId === contact.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : contact.role === "client" ? (
                          <Building2 className="h-3.5 w-3.5 text-[#8B9CFF]" />
                        ) : (
                          <Briefcase className="h-3.5 w-3.5 text-[#A78BFA]" />
                        )}
                        <span>Start Chat</span>
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {filteredContacts.length === 0 && (
              <p className="py-6 text-center text-xs text-[#929DB3]">
                No matching {isFreelancer ? "clients" : "freelancers"} found.
              </p>
            )}
          </div>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[330px_1fr] min-h-[640px]">
        {/* Conversation List */}
        <Card className="flex flex-col overflow-hidden p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#F4F6FC]">
                Conversations ({conversations.length})
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/15 px-2 py-0.5 text-[10px] font-medium text-[#34D399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] animate-pulse" />
                Live
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setShowNewChatPicker((v) => !v)}
              className="h-7.5 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Chat</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#929DB3]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project or person..."
                className="h-9 pl-9 text-xs"
              />
            </div>
            <Button
              type="button"
              variant="glass"
              size="icon"
              className="h-9 w-9 shrink-0"
              onClick={() => void refreshMessages()}
              title="Refresh messages"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-[#929DB3]">
                  {conversations.length === 0
                    ? isFreelancer
                      ? "No conversations yet. Click New Chat to message any client."
                      : "No conversations yet. Click New Chat to message a freelancer bound to your project."
                    : "No conversations match your search."}
                </p>
                {conversations.length === 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() => setShowNewChatPicker(true)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>
                      {isFreelancer ? "Chat with a Client" : "Select Freelancer"}
                    </span>
                  </Button>
                )}
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv.id === activeConversation?.id;
                const lastMsg = conv.messages[conv.messages.length - 1];
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelectConversation(conv.id)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left transition-all",
                      isSelected
                        ? "border-[#8B9CFF]/45 bg-[#8B9CFF]/15"
                        : "border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.06]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
                            conv.participantAvatarColor
                          )}
                        >
                          {getInitials(conv.participantName)}
                          {conv.participantOnline && (
                            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0D1425] bg-[#34D399]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#F4F6FC]">
                            {conv.participantName}
                          </p>
                          <p className="truncate text-[11px] text-[#8B9CFF]">
                            {conv.projectTitle}
                          </p>
                        </div>
                      </div>

                      {conv.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#8B9CFF] px-1.5 text-[10px] font-bold text-[#080D1A]">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>

                    {lastMsg ? (
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#929DB3]">
                        <span className="truncate">
                          {getMessagePreviewText(lastMsg.content)}
                        </span>
                        <span className="shrink-0 text-[10px]">
                          {formatDateTime(lastMsg.timestamp)}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-2 text-[10px] text-[#929DB3]">
                        Started {formatDateTime(conv.lastMessageAt)}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Active Chat Panel */}
        {!activeConversation ? (
          <EmptyState
            icon={MessageSquare}
            title="Select or start a conversation"
            description="Choose a thread from the left or click New Chat to message any project freelancer or client."
            action={
              <Button
                type="button"
                size="sm"
                onClick={() => setShowNewChatPicker(true)}
              >
                <UserPlus className="h-4 w-4" />
                <span>
                  {isFreelancer ? "Chat with a Client" : "Select a Freelancer"}
                </span>
              </Button>
            }
          />
        ) : (
          <Card className="flex flex-col overflow-hidden">
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
                    activeConversation.participantAvatarColor
                  )}
                >
                  {getInitials(activeConversation.participantName)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#F4F6FC]">
                      {activeConversation.participantName}
                    </h2>
                    <Badge variant="violet">{activeConversation.projectTitle}</Badge>
                    <Badge variant="success">Persisted</Badge>
                  </div>
                  <p className="truncate text-xs text-[#929DB3]">
                    {activeConversation.participantTitle}
                    {matchedFreelancer ? ` · ${matchedFreelancer.timezone}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pinnedMessages.length > 0 && (
                  <Button
                    type="button"
                    variant={showPinnedOnly ? "default" : "glass"}
                    size="sm"
                    onClick={() => setShowPinnedOnly((v) => !v)}
                  >
                    <Pin className="h-3.5 w-3.5" />
                    <span>Pinned ({pinnedMessages.length})</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant={threadSearchOpen ? "default" : "glass"}
                  size="icon"
                  className="h-8.5 w-8.5"
                  onClick={() => {
                    setThreadSearchOpen((v) => !v);
                    if (threadSearchOpen) setThreadSearch("");
                  }}
                  title="Search in this chat"
                >
                  <Search className="h-3.5 w-3.5" />
                </Button>

                {activeConversation.projectId && (
                  <Button asChild variant="glass" size="sm">
                    <Link
                      href={
                        isFreelancer
                          ? `/freelancer/projects/${activeConversation.projectId}`
                          : `/projects/${activeConversation.projectId}`
                      }
                    >
                      <UserRound className="h-3.5 w-3.5 text-[#8B9CFF]" />
                      <span>Project Workspace</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            {threadSearchOpen && (
              <div className="flex items-center gap-2 border-b border-white/[0.08] bg-white/[0.02] px-5 py-2.5">
                <Search className="h-3.5 w-3.5 text-[#929DB3]" />
                <Input
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder="Filter messages in this thread..."
                  className="h-8 text-xs"
                />
                {threadSearch && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setThreadSearch("")}
                    className="h-8 text-xs"
                  >
                    Clear
                  </Button>
                )}
              </div>
            )}

            {/* Pinned Summary Strip */}
            {pinnedMessages.length > 0 && !showPinnedOnly && (
              <button
                type="button"
                onClick={() => setShowPinnedOnly(true)}
                className="flex items-center justify-between gap-2 border-b border-[#FBBF24]/20 bg-[#FBBF24]/[0.06] px-5 py-2 text-left text-xs text-[#F4F6FC] hover:bg-[#FBBF24]/[0.10] transition-colors"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Pin className="h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                  <span className="font-medium text-[#FBBF24]">Pinned:</span>
                  <span className="truncate text-[#929DB3]">
                    {getMessagePreviewText(
                      pinnedMessages[pinnedMessages.length - 1].content
                    )}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-[#FBBF24]">
                  View all ({pinnedMessages.length})
                </span>
              </button>
            )}

            {/* Messages Thread */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[460px] min-h-[320px]">
              {visibleMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-6 text-center text-xs text-[#929DB3] space-y-4">
                  <div>
                    <MessageSquare className="mx-auto h-6 w-6 text-[#8B9CFF] mb-2" />
                    <p className="font-medium text-[#F4F6FC]">
                      {showPinnedOnly || threadSearch
                        ? "No messages match this filter"
                        : `Start discussing "${activeConversation.projectTitle}"`}
                    </p>
                    <p className="mt-1 max-w-md">
                      {showPinnedOnly || threadSearch
                        ? "Try clearing your filter to view the full conversation."
                        : "Use a professional template below, launch a live poll, or write a message."}
                    </p>
                  </div>

                  {!showPinnedOnly && !threadSearch && (
                    <div className="grid w-full max-w-xl gap-2 sm:grid-cols-2 text-left">
                      {templates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setDraft(tpl.text);
                            setDraftCategory(tpl.category);
                          }}
                          className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 transition-colors hover:border-[#8B9CFF]/45 hover:bg-[#8B9CFF]/10"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold text-[#F4F6FC]">
                              {tpl.label}
                            </span>
                            <Badge variant="violet" className="text-[10px]">
                              {tpl.category}
                            </Badge>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-[#929DB3]">
                            {tpl.text}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                visibleMessages.map((msg) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    currentUserId={authSession?.userId}
                    viewerRole={authSession?.role}
                    onReply={(ref) => setReplyTo(ref)}
                    onReact={(messageId, emoji) =>
                      void reactToChatMessage(
                        activeConversation.id,
                        messageId,
                        emoji
                      )
                    }
                    onPin={(messageId) =>
                      void pinChatMessage(activeConversation.id, messageId)
                    }
                    onVotePoll={(messageId, optionId) =>
                      void voteChatPoll(
                        activeConversation.id,
                        messageId,
                        optionId
                      )
                    }
                  />
                ))
              )}
              <div ref={threadEndRef} />
            </div>

            {/* Composer */}
            <div className="border-t border-white/[0.08] bg-[#0D1425]/70 p-4 space-y-3">
              {/* Poll Builder */}
              {showPollBuilder && (
                <form
                  onSubmit={handleSendPoll}
                  className="rounded-xl border border-[#8B9CFF]/35 bg-[#080D1A]/80 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F6FC]">
                      <BarChart3 className="h-4 w-4 text-[#8B9CFF]" />
                      Create Interactive Chat Poll
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPollBuilder(false)}
                      className="text-[#929DB3] hover:text-[#F4F6FC]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Quick Poll Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-[#929DB3]">
                      Presets:
                    </span>
                    {PROFESSIONAL_POLL_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setPollQuestion(preset.question);
                          setPollOptions(preset.options);
                          setPollAllowMultiple(Boolean(preset.allowMultiple));
                        }}
                        className="rounded-lg border border-white/[0.10] bg-white/[0.04] px-2 py-1 text-[11px] text-[#B4C0FF] hover:bg-[#8B9CFF]/15"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <Input
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder="Ask a question (e.g., Which milestone deliverable should we review first?)"
                    className="h-9 text-xs"
                  />

                  <div className="space-y-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          value={opt}
                          onChange={(e) =>
                            setPollOptions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? e.target.value : item
                              )
                            )
                          }
                          placeholder={`Option ${idx + 1}`}
                          className="h-8 text-xs"
                        />
                        {pollOptions.length > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 text-[#929DB3] hover:text-[#FB7185]"
                            onClick={() =>
                              setPollOptions((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3">
                      {pollOptions.length < 5 && (
                        <Button
                          type="button"
                          variant="glass"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setPollOptions((prev) => [...prev, ""])}
                        >
                          <Plus className="h-3 w-3" />
                          Add Option
                        </Button>
                      )}
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#929DB3]">
                        <input
                          type="checkbox"
                          checked={pollAllowMultiple}
                          onChange={(e) => setPollAllowMultiple(e.target.checked)}
                          className="rounded border-white/20"
                        />
                        <span>Allow multiple</span>
                      </label>
                    </div>

                    <Button type="submit" size="sm" disabled={sending}>
                      {sending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Post Poll</span>
                    </Button>
                  </div>
                </form>
              )}

              {/* Professional Templates Bar */}
              {showTemplates && (
                <div className="rounded-xl border border-white/[0.10] bg-[#080D1A]/75 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F6FC]">
                      <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                      Professional Chat Templates
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowTemplates(false)}
                      className="text-[#929DB3] hover:text-[#F4F6FC]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {templates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setDraft(tpl.text);
                          setDraftCategory(tpl.category);
                          setShowTemplates(false);
                        }}
                        className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-2.5 text-left hover:border-[#8B9CFF]/45 hover:bg-[#8B9CFF]/10"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-medium text-[#F4F6FC]">
                            {tpl.label}
                          </span>
                          <Badge variant="violet" className="text-[10px]">
                            {tpl.category}
                          </Badge>
                        </div>
                        <p className="mt-1 line-clamp-1 text-[11px] text-[#929DB3]">
                          {tpl.text}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Deliverable / Reference Link Input */}
              {showLinkInput && (
                <div className="grid gap-2 rounded-xl border border-white/[0.10] bg-[#080D1A]/75 p-2.5 sm:grid-cols-[1fr_180px_auto]">
                  <Input
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://figma.com/... or staging preview URL"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={linkLabel}
                    onChange={(e) => setLinkLabel(e.target.value)}
                    placeholder="Link label (optional)"
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => {
                      setShowLinkInput(false);
                      setLinkUrl("");
                      setLinkLabel("");
                    }}
                  >
                    Remove
                  </Button>
                </div>
              )}

              {/* Active Reply / Category / Attachment Badges */}
              {replyTo && (
                <div className="flex items-center justify-between rounded-lg border-l-2 border-[#8B9CFF] bg-[#8B9CFF]/10 px-3 py-1.5 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-[#B4C0FF]">
                      Replying to {replyTo.senderName}:{" "}
                    </span>
                    <span className="truncate text-[#929DB3]">
                      {replyTo.excerpt}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="ml-2 text-[#929DB3] hover:text-[#FB7185]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {pendingAttachment && (
                <div className="flex items-center justify-between rounded-lg border border-[#8B9CFF]/30 bg-[#8B9CFF]/10 px-3 py-1.5 text-xs text-[#F4F6FC]">
                  <span className="inline-flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-[#8B9CFF]" />
                    Attached: {pendingAttachment}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingAttachment(null)}
                    className="text-[#929DB3] hover:text-[#FB7185]"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Message Form */}
              <form onSubmit={handleSend} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant={showTemplates ? "default" : "glass"}
                      size="sm"
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => {
                        setShowTemplates((v) => !v);
                        setShowPollBuilder(false);
                      }}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Templates</span>
                    </Button>
                    <Button
                      type="button"
                      variant={showPollBuilder ? "default" : "glass"}
                      size="sm"
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => {
                        setShowPollBuilder((v) => !v);
                        setShowTemplates(false);
                      }}
                    >
                      <BarChart3 className="h-3 w-3" />
                      <span>Poll</span>
                    </Button>
                    <Button
                      type="button"
                      variant={showLinkInput ? "default" : "glass"}
                      size="sm"
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => setShowLinkInput((v) => !v)}
                    >
                      <Link2 className="h-3 w-3" />
                      <span>Add Link</span>
                    </Button>
                    {draftCategory && (
                      <Badge variant="violet" className="gap-1 text-[10px]">
                        {draftCategory}
                        <button
                          type="button"
                          onClick={() => setDraftCategory(undefined)}
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </Badge>
                    )}
                  </div>
                  <span className="hidden sm:inline text-[10px] text-[#929DB3]">
                    Enter to send · Shift+Enter for new line
                  </span>
                </div>

                <div className="flex items-end gap-2.5">
                  <label
                    title="Attach file"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.06] text-[#929DB3] transition-colors hover:bg-white/[0.10] hover:text-[#F4F6FC]"
                  >
                    <Paperclip className="h-4 w-4" />
                    <input
                      type="file"
                      className="hidden"
                      onChange={handleAttachmentPick}
                    />
                  </label>
                  <textarea
                    rows={1}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder={`Message ${activeConversation.participantName} about ${activeConversation.projectTitle}...`}
                    className="min-h-[40px] max-h-28 flex-1 resize-none rounded-xl border border-white/[0.12] bg-white/[0.06] px-3.5 py-2.5 text-sm text-[#F4F6FC] placeholder:text-[#929DB3] focus:outline-none focus:ring-2 focus:ring-[#8B9CFF]"
                  />
                  <Button
                    type="submit"
                    disabled={
                      sending ||
                      (!draft.trim() && !pendingAttachment && !linkUrl.trim())
                    }
                    className="h-10 shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">Send</span>
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        )}
      </div>
    </div>
  );

  if (isFreelancer) {
    return (
      <FreelancerAppShell
        title="Project Chat & Messages"
        subtitle="Persistent conversations, polls & updates with clients"
      >
        {content}
      </FreelancerAppShell>
    );
  }

  return (
    <ClientAppShell
      title="Messages"
      subtitle="Persistent conversations, polls & collaboration with project freelancers"
    >
      {content}
    </ClientAppShell>
  );
}
