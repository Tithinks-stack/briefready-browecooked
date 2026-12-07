import React from "react";
import { Paperclip } from "lucide-react";
import { ChatMessage } from "@/types";
import { cn, formatDateTime } from "@/lib/utils";

export function MessageBubble({
  message,
  currentUserId,
  viewerRole,
}: {
  message: ChatMessage;
  currentUserId?: string;
  viewerRole?: "client" | "freelancer" | "admin";
}) {
  const isOwn = currentUserId
    ? message.senderId === currentUserId
    : viewerRole === "freelancer"
      ? message.senderRole === "specialist"
      : message.senderRole === "client";

  return (
    <div className={cn("flex flex-col gap-1", isOwn ? "items-end" : "items-start")}>
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#929DB3] px-1">
        <span className="font-medium text-[#F4F6FC]/85">{message.senderName}</span>
        <span>·</span>
        <span className="text-[10px] uppercase tracking-wider text-[#A78BFA]">
          {message.senderRole === "specialist" ? "Freelancer" : "Client"}
        </span>
        <span>·</span>
        <span>{formatDateTime(message.timestamp)}</span>
      </div>
      <div
        className={cn(
          "max-w-[85%] sm:max-w-[72%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isOwn
            ? "bg-gradient-to-br from-[#8B9CFF]/25 to-[#A78BFA]/20 border border-[#8B9CFF]/35 text-[#F4F6FC]"
            : "bg-white/[0.06] border border-white/[0.10] text-[#F4F6FC]"
        )}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        {message.attachmentName && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#080D1A]/60 px-2.5 py-1 text-xs text-[#B4C0FF]">
            <Paperclip className="h-3 w-3" />
            <span>{message.attachmentName}</span>
          </div>
        )}
      </div>
    </div>
  );
}
