import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-2xl border p-4 backdrop-blur-xl [&>svg~*]:pl-7 [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:h-4 [&>svg]:w-4",
  {
    variants: {
      variant: {
        default:
          "border-white/[0.12] bg-white/[0.05] text-[#F4F6FC] [&>svg]:text-[#8B9CFF]",
        info:
          "border-[#8B9CFF]/30 bg-[#8B9CFF]/10 text-[#F4F6FC] [&>svg]:text-[#8B9CFF]",
        success:
          "border-[#34D399]/30 bg-[#34D399]/10 text-[#F4F6FC] [&>svg]:text-[#34D399]",
        warning:
          "border-[#FBBF24]/30 bg-[#FBBF24]/10 text-[#F4F6FC] [&>svg]:text-[#FBBF24]",
        destructive:
          "border-[#FB7185]/35 bg-[#FB7185]/10 text-[#F4F6FC] [&>svg]:text-[#FB7185]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div
    ref={ref}
    role="alert"
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
));
Alert.displayName = "Alert";

const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h5
    ref={ref}
    className={cn("mb-1 font-semibold leading-none tracking-tight text-[#F4F6FC]", className)}
    {...props}
  />
));
AlertTitle.displayName = "AlertTitle";

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm text-[#929DB3] leading-relaxed", className)}
    {...props}
  />
));
AlertDescription.displayName = "AlertDescription";

export { Alert, AlertTitle, AlertDescription };
