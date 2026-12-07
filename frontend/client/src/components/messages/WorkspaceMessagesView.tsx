"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  UserRound,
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
import { cn, formatDateTime, getInitials } from "@/lib/utils";

export function WorkspaceMessagesView({
  forceRole,
}: {
  forceRole?: "client" | "freelancer";
}) {
  const searchParams = useSearchParams();
  const requestedProjectId = searchParams.get("project");

  const {
    authSession,
    projects,
    conversations,
    freelancers,
    sendMessage,
    ensureProjectConversation,
    markConversationRead,
    refreshWorkspace,
  } = useUnifiedWorkspace();

  const isFreelancer =
    forceRole === "freelancer" || authSession?.role === "freelancer";

  const [selectedId, setSelectedId] = useState(conversations[0]?.id || "");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [pendingAttachment, setPendingAttachment] = useState<string | null>(null);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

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
        targetProj.selectedFreelancerId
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

  const filteredConversations = conversations.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.participantName.toLowerCase().includes(q) ||
      c.projectTitle.toLowerCase().includes(q)
    );
  });

  const activeConversation =
    conversations.find((c) => c.id === selectedId) || conversations[0];

  const matchedFreelancer = freelancers.find(
    (f) => f.name === activeConversation?.participantName
  );

  // Projects that have a linked freelancer & client but no conversation in state yet
  const startableProjects = projects.filter(
    (p) =>
      Boolean(p.selectedFreelancerId) &&
      !conversations.some((c) => c.projectId === p.id)
  );

  const handleSelectConversation = (id: string) => {
    setSelectedId(id);
    markConversationRead(id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || (!draft.trim() && !pendingAttachment)) return;
    sendMessage(
      activeConversation.id,
      draft.trim() || `Shared attachment: ${pendingAttachment}`,
      pendingAttachment || undefined
    );
    setDraft("");
    setPendingAttachment(null);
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
                  void ensureProjectConversation(p.id, p.selectedFreelancerId).then(
                    (cid) => {
                      if (cid) setSelectedId(cid);
                    }
                  )
                }
              >
                + {p.title}
              </Button>
            ))}
          </span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[330px_1fr] min-h-[620px]">
        {/* Conversation List */}
        <Card className="flex flex-col overflow-hidden p-4 space-y-3">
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
              onClick={() => void refreshWorkspace()}
              title="Refresh messages"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#929DB3]">
                {conversations.length === 0
                  ? isFreelancer
                    ? "No project conversations yet. Once a client appoints you to a project, your persistent chat appears here."
                    : "No conversations yet. Messages unlock automatically once you appoint a freelancer for a project."
                  : "No conversations match your search."}
              </p>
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
                        <span className="truncate">{lastMsg.content}</span>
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
            title="Select a project conversation"
            description="Choose a thread from the left to view your saved chat history with timestamps."
          />
        ) : (
          <Card className="flex flex-col overflow-hidden">
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-[#080D1A]",
                    activeConversation.participantAvatarColor
                  )}
                >
                  {getInitials(activeConversation.participantName)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#F4F6FC]">
                      {activeConversation.participantName}
                    </h2>
                    <Badge variant="violet">{activeConversation.projectTitle}</Badge>
                    <Badge variant="success">Saved History</Badge>
                  </div>
                  <p className="text-xs text-[#929DB3]">
                    {activeConversation.participantTitle}
                    {matchedFreelancer ? ` · ${matchedFreelancer.timezone}` : ""}
                  </p>
                </div>
              </div>

              <Button asChild variant="glass" size="sm">
                <Link
                  href={
                    isFreelancer
                      ? `/freelancer/projects/${activeConversation.projectId}`
                      : `/projects/${activeConversation.projectId}`
                  }
                >
                  <UserRound className="h-3.5 w-3.5 text-[#8B9CFF]" />
                  <span>Open Project Workspace</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[450px]">
              {activeConversation.messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center text-xs text-[#929DB3]">
                  <MessageSquare className="h-6 w-6 text-[#8B9CFF] mb-2" />
                  <p className="font-medium text-[#F4F6FC]">
                    Start discussing &ldquo;{activeConversation.projectTitle}&rdquo;
                  </p>
                  <p className="mt-1 max-w-sm">
                    Every message sent here includes date &amp; time and is permanently saved to your account across logins.
                  </p>
                </div>
              ) : (
                activeConversation.messages.map((msg) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    currentUserId={authSession?.userId}
                    viewerRole={authSession?.role}
                  />
                ))
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="border-t border-white/[0.08] bg-[#0D1425]/70 p-4 space-y-2.5"
            >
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

              <div className="flex items-center gap-2.5">
                <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.06] text-[#929DB3] transition-colors hover:bg-white/[0.10] hover:text-[#F4F6FC]">
                  <Paperclip className="h-4 w-4" />
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleAttachmentPick}
                  />
                </label>
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activeConversation.participantName} about ${activeConversation.projectTitle}...`}
                />
                <Button type="submit" disabled={!draft.trim() && !pendingAttachment}>
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  );

  if (isFreelancer) {
    return (
      <FreelancerAppShell
        title="Project Chat & Messages"
        subtitle="Persistent conversations with clients regarding your appointed products & milestones"
      >
        {content}
      </FreelancerAppShell>
    );
  }

  return (
    <ClientAppShell
      title="Messages"
      subtitle="Persistent conversations with your appointed freelancers regarding your projects"
    >
      {content}
    </ClientAppShell>
  );
}
