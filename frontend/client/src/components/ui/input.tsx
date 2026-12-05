import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-xl border border-[var(--br-border)] bg-[var(--br-surface)] px-3.5 py-2 text-sm text-[var(--br-text)] placeholder:text-[var(--br-muted)]/70 backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:border-[var(--br-accent)] focus-visible:ring-2 focus-visible:ring-[var(--br-accent)]/25 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
