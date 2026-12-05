import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--br-accent)] disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[var(--br-accent)] to-[var(--br-accent-2)] text-[#080D1A] font-semibold shadow-md hover:brightness-110 active:scale-[0.99]",
        glass:
          "bg-[var(--br-card-bg)] text-[var(--br-text)] border border-[var(--br-border)] backdrop-blur-xl hover:brightness-110",
        secondary:
          "bg-[var(--br-surface)] text-[var(--br-text)] border border-[var(--br-border)] hover:brightness-110",
        outline:
          "border border-[var(--br-border)] bg-transparent text-[var(--br-text)] hover:bg-[var(--br-accent-soft)]",
        ghost:
          "text-[var(--br-muted)] hover:text-[var(--br-text)] hover:bg-[var(--br-accent-soft)]",
        destructive:
          "bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30 hover:bg-[#FB7185]/25",
        success:
          "bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 hover:bg-[#34D399]/25",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-xl px-6 text-sm",
        icon: "h-9 w-9 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
