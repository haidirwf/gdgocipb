import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-3 py-1.5 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--outline)] motion-state focus-visible:outline-none focus-visible:border-[var(--primary)] focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20 disabled:cursor-not-allowed disabled:bg-[var(--surface-container)] disabled:opacity-60",
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = "Input";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      "flex min-h-[80px] w-full rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-3 py-2 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--outline)] motion-state focus-visible:outline-none focus-visible:border-[var(--primary)] focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20 disabled:cursor-not-allowed disabled:bg-[var(--surface-container)] disabled:opacity-60",
      className
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = "Textarea";

const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "text-[12px] font-semibold leading-4 text-[var(--on-surface)]",
      className
    )}
    {...props}
  />
));
Label.displayName = "Label";

const SelectNative = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-3 py-1.5 text-[14px] text-[var(--on-surface)] motion-state focus-visible:outline-none focus-visible:border-[var(--primary)] focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20 disabled:cursor-not-allowed disabled:bg-[var(--surface-container)] disabled:opacity-60",
      className
    )}
    {...props}
  />
));
SelectNative.displayName = "SelectNative";

export { Input, Textarea, Label, SelectNative };
