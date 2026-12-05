import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[var(--br-accent)]/35 bg-[var(--br-accent-soft)] text-[var(--br-text)]",
        secondary:
          "border-[var(--br-border)] bg-[var(--br-card-bg)] text-[var(--br-muted)]",
        violet:
          "border-[var(--br-accent-2)]/35 bg-[var(--br-accent-2)]/15 text-[var(--br-text)]",
        success:
          "border-[#34D399]/35 bg-[#34D399]/14 text-[#10B981]",
        warning:
          "border-[#FBBF24]/35 bg-[#FBBF24]/14 text-[#D97706] dark:text-[#FBBF24]",
        destructive:
          "border-[#FB7185]/35 bg-[#FB7185]/14 text-[#E11D48] dark:text-[#FB7185]",
        outline:
          "border-[var(--br-border)] bg-transparent text-[var(--br-text)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
