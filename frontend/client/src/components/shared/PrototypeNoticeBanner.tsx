import React from "react";
import { Sparkles } from "lucide-react";

interface PrototypeNoticeBannerProps {
  title?: string;
  message: string;
}

export function PrototypeNoticeBanner({
  title = "Prototype Simulation Mode",
  message,
}: PrototypeNoticeBannerProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#A78BFA]/25 bg-[#A78BFA]/[0.08] px-4 py-3 text-xs text-[#E2E8F0] backdrop-blur-xl">
      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" strokeWidth={1.8} />
      <div className="leading-relaxed">
        <span className="font-semibold text-[#C4B5FD]">{title}: </span>
        <span className="text-[#929DB3]">{message}</span>
      </div>
    </div>
  );
}
