"use client";

import React, { useState } from "react";
import { CheckCheck, Paperclip, Search, Send } from "lucide-react";
import { DeveloperAppShell } from "@/components/layout/DeveloperAppShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeveloperStore } from "@/hooks/useDeveloperStore";
import { cn, formatRelativeDate, getInitials } from "@/lib/utils";

export default function DeveloperMessagesPage() {
  const { threads, sendThreadMessage, markThreadRead } = useDeveloperStore();

  const [filterType, setFilterType] = useState<
    "all" | "client-direct" | "specialist-internal"
  >("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(threads[0]?.id || "");
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);

  const visibleThreads = threads.filter((t) => {
    const matchesType = filterType === "all" || t.threadType === filterType;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.participantName.toLowerCase().includes(q) ||
      t.projectTitle.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const activeThread = threads.find((t) => t.id === selectedId) || visibleThreads[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || (!draft.trim() && !attachment)) return;
    sendThreadMessage(
      activeThread.id,
      draft.trim() || `Shared attachment: ${attachment}`,
      attachment || undefined
    );
    setDraft("");
    setAttachment(null);
  };

  return (
    <DeveloperAppShell
      title="Messages"
      subtitle="Direct client communication and Lead visibility across all specialist team threads"
    >
      <div className="space-y-4">
        <Tabs
          value={filterType}
          onValueChange={(v) => setFilterType(v as typeof filterType)}
        >
          <TabsList>
            <TabsTrigger value="all">All Threads ({threads.length})</TabsTrigger>
            <TabsTrigger value="client-direct">Client Direct</TabsTrigger>
            <TabsTrigger value="specialist-internal">
              Specialist Team Threads (Lead View)
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="grid gap-5 lg:grid-cols-[330px_1fr] min-h-[580px]">
          <Card className="flex flex-col p-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#929DB3]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search threads..."
                className="h-9 pl-9 text-xs"
              />
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto">
              {visibleThreads.map((thr) => (
                <button
                  key={thr.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(thr.id);
                    markThreadRead(thr.id);
                  }}
                  className={cn(
                    "w-full rounded-xl border p-3 text-left transition-all",
                    activeThread?.id === thr.id
                      ? "border-[#8B9CFF]/45 bg-[#8B9CFF]/15"
                      : "border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.06]"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${thr.participantAvatarColor} text-xs font-bold text-[#080D1A]`}
                      >
                        {getInitials(thr.participantName)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F4F6FC]">
                          {thr.participantName}
                        </p>
                        <p className="truncate text-[11px] text-[#8B9CFF]">
                          {thr.projectTitle}
                        </p>
                      </div>
                    </div>
                    {thr.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#8B9CFF] px-1.5 text-[10px] font-bold text-[#080D1A]">
                        {thr.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate text-[11px] text-[#929DB3]">
                    {thr.messages[thr.messages.length - 1]?.content}
                  </p>
                </button>
              ))}
            </div>
          </Card>

          {activeThread && (
            <Card className="flex flex-col overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#F4F6FC]">
                      {activeThread.participantName}
                    </h2>
                    <Badge
                      variant={
                        activeThread.threadType === "client-direct"
                          ? "default"
                          : "violet"
                      }
                    >
                      {activeThread.threadType === "client-direct"
                        ? "Client Thread"
                        : "Specialist Thread"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#929DB3]">
                    {activeThread.participantRole} · {activeThread.projectTitle}
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[420px]">
                {activeThread.messages.map((msg) => {
                  const isMine = msg.senderRole === "lead";
                  return (
                    <div
                      key={msg.id}
                      className={cn("flex flex-col gap-1", isMine ? "items-end" : "items-start")}
                    >
                      <div className="flex items-center gap-2 text-[11px] text-[#929DB3]">
                        <span>{msg.senderName}</span>
                        <span>·</span>
                        <span>{formatRelativeDate(msg.timestamp)}</span>
                        {isMine && (
                          <CheckCheck
                            className={cn(
                              "h-3.5 w-3.5",
                              msg.readByRecipient ? "text-[#34D399]" : "text-[#929DB3]"
                            )}
                          />
                        )}
                      </div>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                          isMine
                            ? "border border-[#8B9CFF]/35 bg-gradient-to-br from-[#8B9CFF]/25 to-[#A78BFA]/20 text-[#F4F6FC]"
                            : "border border-white/[0.10] bg-white/[0.06] text-[#F4F6FC]"
                        )}
                      >
                        <p>{msg.content}</p>
                        {msg.attachmentName && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#080D1A]/60 px-2.5 py-1 text-xs text-[#B4C0FF]">
                            <Paperclip className="h-3 w-3" />
                            <span>{msg.attachmentName}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSend}
                className="border-t border-white/[0.08] bg-[#0D1425]/70 p-4 space-y-2"
              >
                {attachment && (
                  <div className="flex items-center justify-between rounded-lg border border-[#8B9CFF]/30 bg-[#8B9CFF]/10 px-3 py-1.5 text-xs">
                    <span>Attached: {attachment}</span>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="text-[#FB7185]"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.06] text-[#929DB3] hover:text-[#F4F6FC]">
                    <Paperclip className="h-4 w-4" />
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setAttachment(f.name);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activeThread.participantName}...`}
                  />
                  <Button type="submit" disabled={!draft.trim() && !attachment}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      </div>
    </DeveloperAppShell>
  );
}
