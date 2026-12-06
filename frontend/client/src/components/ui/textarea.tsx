import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      "flex min-h-[96px] w-full rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)] px-3.5 py-2.5 text-sm text-[var(--br-text)] placeholder:text-[var(--br-muted)]/70 backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:border-[var(--br-accent)] focus-visible:ring-2 focus-visible:ring-[var(--br-accent)]/25 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
