import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface BriefReadyLogoProps {
  className?: string;
  alt?: string;
  priority?: boolean;
}

/**
 * Renders the BriefReady brand logo tightly framed around the wordmark bounds
 * (1848x464 within the 2048x2048 transparent PNG) without extra accompanying text.
 */
export function BriefReadyLogo({
  className,
  alt = "BriefReady",
  priority = false,
}: BriefReadyLogoProps) {
  return (
    <span
      style={{ aspectRatio: "1848 / 464" }}
      className={cn(
        "relative inline-flex h-8 items-center justify-center overflow-hidden select-none shrink-0",
        className
      )}
    >
      <Image
        src="/landing-page/brand-logo.png"
        alt={alt}
        width={2048}
        height={2048}
        priority={priority}
        draggable={false}
        style={{ transform: "translate(-50.98%, -50.2%)" }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-auto w-[109.5%] max-w-none"
      />
    </span>
  );
}
