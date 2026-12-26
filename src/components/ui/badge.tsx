import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--primary-container)] text-[var(--on-primary-container)]",
        success:
          "border-[#0D9488]/20 bg-[#CCFBF1] text-[#003732]",
        warning:
          "border-[#F59E0B]/30 bg-[var(--warning-container)] text-[var(--on-warning-container)]",
        destructive:
          "border-[#BA1A1A]/20 bg-[var(--error-container)] text-[var(--on-error-container)]",
        neutral:
          "border-[var(--outline-variant)] bg-[var(--surface-container)] text-[var(--on-surface-variant)]",
        outline:
          "border-[var(--outline-variant)] bg-[var(--surface-card)] text-[var(--on-surface)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
