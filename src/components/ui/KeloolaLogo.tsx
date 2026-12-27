import { cn } from "@/lib/utils";

interface KeloolaMarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Geometric double-loop mark inspired by the "oo" in Keloola and the
 * continuous autonomous operations loop (inventory -> sales -> restock).
 */
export function KeloolaMark({ className, size = "md" }: KeloolaMarkProps) {
  const sizeClass =
    size === "sm"
      ? "size-7 rounded-[8px]"
      : size === "lg"
        ? "size-10 rounded-[12px]"
        : "size-8 rounded-[10px]";

  return (
    <div
      className={cn(
        "flex items-center justify-center bg-[var(--primary)] text-white shrink-0 shadow-xs",
        sizeClass,
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 24"
        fill="none"
        className={size === "lg" ? "w-6 h-4" : "w-5 h-3.5"}
      >
        <path
          d="M9.5 18C6.18629 18 3.5 15.3137 3.5 12C3.5 8.68629 6.18629 6 9.5 6C13.6 6 16 12 18 12C20 12 22.4 6 26.5 6C29.8137 6 32.5 8.68629 32.5 12C32.5 15.3137 29.8137 18 26.5 18C22.4 18 20 12 18 12C16 12 13.6 18 9.5 18Z"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="26.5" cy="12" r="1.75" fill="#5EEAD4" />
      </svg>
    </div>
  );
}
