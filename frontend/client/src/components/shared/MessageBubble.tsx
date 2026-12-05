import React from "react";
import { Paperclip } from "lucide-react";
import { ChatMessage } from "@/types";
import { cn, formatRelativeDate } from "@/lib/utils";

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isClient = message.senderRole === "client";

  return (
    <div className={cn("flex flex-col gap-1", isClient ? "items-end" : "items-start")}>
      <div className="flex items-center gap-2 text-[11px] text-[#929DB3] px-1">
        <span className="font-medium text-[#F4F6FC]/80">{message.senderName}</span>
        <span>·</span>
        <span>{formatRelativeDate(message.timestamp)}</span>
      </div>
      <div
        className={cn(
          "max-w-[85%] sm:max-w-[72%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isClient
            ? "bg-gradient-to-br from-[#8B9CFF]/25 to-[#A78BFA]/20 border border-[#8B9CFF]/35 text-[#F4F6FC]"
            : "bg-white/[0.06] border border-white/[0.10] text-[#F4F6FC]"
        )}
      >
        <p>{message.content}</p>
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
