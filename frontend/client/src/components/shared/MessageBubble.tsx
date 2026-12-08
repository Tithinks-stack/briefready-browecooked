"use client";

import React, { useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Paperclip,
  Pin,
  Reply,
  SmilePlus,
} from "lucide-react";
import { ChatMessage } from "@/types";
import {
  ChatReplyReference,
  decodeChatPayload,
  getMessagePreviewText,
  QUICK_REACTION_EMOJIS,
} from "@/lib/chatMessageCodec";
import { cn, formatDateTime } from "@/lib/utils";

function safeExternalHref(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function MessageBubble({
  message,
  currentUserId,
  viewerRole,
  onReply,
  onReact,
  onPin,
  onVotePoll,
}: {
  message: ChatMessage;
  currentUserId?: string;
  viewerRole?: "client" | "freelancer" | "admin";
  onReply?: (ref: ChatReplyReference) => void;
  onReact?: (messageId: string, emoji: string) => void;
  onPin?: (messageId: string) => void;
  onVotePoll?: (messageId: string, optionId: string) => void;
}) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const isOwn = currentUserId
    ? message.senderId === currentUserId
    : viewerRole === "freelancer"
      ? message.senderRole === "specialist"
      : message.senderRole === "client";

  const payload = decodeChatPayload(message.content);
  const safeLink = safeExternalHref(payload.linkUrl);
  const reactionEntries = Object.entries(payload.reactions || {}).filter(
    ([, users]) => Array.isArray(users) && users.length > 0
  );

  const totalPollVotes =
    payload.kind === "poll" && payload.poll
      ? payload.poll.options.reduce((sum, opt) => sum + opt.votes.length, 0)
      : 0;

  return (
    <div
      className={cn(
        "group flex flex-col gap-1",
        isOwn ? "items-end" : "items-start"
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#929DB3] px-1">
        <span className="font-medium text-[#F4F6FC]/85">
          {message.senderName}
        </span>
        <span>·</span>
        <span className="text-[10px] uppercase tracking-wider text-[#A78BFA]">
          {message.senderRole === "specialist" ? "Freelancer" : "Client"}
        </span>
        {payload.category && (
          <>
            <span>·</span>
            <span className="rounded-md bg-[#8B9CFF]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#B4C0FF]">
              {payload.category}
            </span>
          </>
        )}
        {payload.pinned && (
          <>
            <span>·</span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#FBBF24]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#FBBF24]">
              <Pin className="h-2.5 w-2.5" />
              Pinned
            </span>
          </>
        )}
        <span>·</span>
        <span>{formatDateTime(message.timestamp)}</span>
      </div>

      <div
        className={cn(
          "relative max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed transition-colors",
          isOwn
            ? "bg-gradient-to-br from-[#8B9CFF]/25 to-[#A78BFA]/20 border border-[#8B9CFF]/35 text-[#F4F6FC]"
            : "bg-white/[0.06] border border-white/[0.10] text-[#F4F6FC]",
          payload.pinned && "ring-1 ring-[#FBBF24]/40"
        )}
      >
        {payload.replyTo && (
          <div className="mb-2.5 rounded-xl border-l-2 border-[#8B9CFF] bg-[#080D1A]/50 px-3 py-1.5 text-xs">
            <p className="font-semibold text-[#B4C0FF]">
              Replying to {payload.replyTo.senderName}
            </p>
            <p className="truncate text-[#929DB3]">{payload.replyTo.excerpt}</p>
          </div>
        )}

        {payload.kind === "poll" && payload.poll ? (
          <div className="space-y-3 min-w-[240px] sm:min-w-[290px]">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#B4C0FF]">
                  <BarChart3 className="h-3.5 w-3.5 text-[#8B9CFF]" />
                  <span>Chat Poll</span>
                  <span className="text-[#929DB3] font-normal">
                    · {payload.poll.allowMultiple ? "Multi-select" : "Single choice"}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#F4F6FC]">
                  {payload.poll.question}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {payload.poll.options.map((opt) => {
                const count = opt.votes.length;
                const pct =
                  totalPollVotes > 0
                    ? Math.round((count / totalPollVotes) * 100)
                    : 0;
                const userVoted = Boolean(
                  currentUserId && opt.votes.includes(currentUserId)
                );

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!onVotePoll}
                    onClick={() => onVotePoll?.(message.id, opt.id)}
                    className={cn(
                      "relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition-all",
                      userVoted
                        ? "border-[#8B9CFF] bg-[#8B9CFF]/15"
                        : "border-white/[0.12] bg-[#080D1A]/45 hover:border-white/25 hover:bg-[#080D1A]/65",
                      !onVotePoll && "cursor-default"
                    )}
                  >
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#8B9CFF]/20 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                    <div className="relative flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-medium text-[#F4F6FC]">
                        {userVoted && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                        )}
                        <span>{opt.label}</span>
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold text-[#B4C0FF]">
                        {pct}% ({count})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[#929DB3]">
              {totalPollVotes} {totalPollVotes === 1 ? "vote" : "votes"} · Click an option to{" "}
              {payload.poll.allowMultiple ? "toggle vote" : "vote"}
            </p>
          </div>
        ) : (
          <p className="whitespace-pre-wrap break-words">{payload.text}</p>
        )}

        {safeLink && (
          <a
            href={safeLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#8B9CFF]/30 bg-[#080D1A]/60 px-2.5 py-1 text-xs text-[#B4C0FF] hover:bg-[#8B9CFF]/15 transition-colors"
          >
            <ExternalLink className="h-3 w-3" />
            <span>{payload.linkLabel || safeLink}</span>
          </a>
        )}

        {message.attachmentName && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#080D1A]/60 px-2.5 py-1 text-xs text-[#B4C0FF]">
            <Paperclip className="h-3 w-3" />
            <span>{message.attachmentName}</span>
          </div>
        )}
      </div>

      {/* Reactions + Action Bar */}
      <div
        className={cn(
          "flex flex-wrap items-center gap-1.5 px-1",
          isOwn ? "justify-end" : "justify-start"
        )}
      >
        {reactionEntries.map(([emoji, users]) => {
          const reacted = Boolean(currentUserId && users.includes(currentUserId));
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => onReact?.(message.id, emoji)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                reacted
                  ? "border-[#8B9CFF]/60 bg-[#8B9CFF]/20 text-[#F4F6FC]"
                  : "border-white/[0.10] bg-white/[0.04] text-[#929DB3] hover:bg-white/[0.08]"
              )}
            >
              <span>{emoji}</span>
              <span className="font-medium">{users.length}</span>
            </button>
          );
        })}

        {(onReply || onReact || onPin) && (
          <div className="relative flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
            {onReply && (
              <button
                type="button"
                onClick={() =>
                  onReply({
                    messageId: message.id,
                    senderName: message.senderName,
                    excerpt: getMessagePreviewText(message.content).slice(0, 90),
                  })
                }
                title="Reply to message"
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-[#929DB3] hover:bg-white/[0.08] hover:text-[#F4F6FC]"
              >
                <Reply className="h-3 w-3" />
                <span>Reply</span>
              </button>
            )}

            {onReact && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  title="React"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-[#929DB3] hover:bg-white/[0.08] hover:text-[#F4F6FC]"
                >
                  <SmilePlus className="h-3 w-3" />
                </button>
                {showEmojiPicker && (
                  <div
                    className={cn(
                      "absolute bottom-6 z-20 flex items-center gap-1 rounded-xl border border-white/[0.12] bg-[#0D1425] p-1 shadow-xl",
                      isOwn ? "right-0" : "left-0"
                    )}
                  >
                    {QUICK_REACTION_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onReact(message.id, emoji);
                          setShowEmojiPicker(false);
                        }}
                        className="rounded-lg px-1.5 py-1 text-sm hover:bg-white/[0.1]"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {onPin && (
              <button
                type="button"
                onClick={() => onPin(message.id)}
                title={payload.pinned ? "Unpin message" : "Pin message"}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] transition-colors",
                  payload.pinned
                    ? "text-[#FBBF24] hover:bg-[#FBBF24]/15"
                    : "text-[#929DB3] hover:bg-white/[0.08] hover:text-[#F4F6FC]"
                )}
              >
                <Pin className="h-3 w-3" />
                <span>{payload.pinned ? "Unpin" : "Pin"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
