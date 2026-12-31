import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

const EASE = [0.22, 1, 0.36, 1] as const;

const TOUR_STORAGE_KEY = "keloola_onboarding_tour_seen_v1";

export function hasSeenOnboardingTour(): boolean {
  try {
    return localStorage.getItem(TOUR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function markOnboardingTourSeen(): void {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, "true");
  } catch {
    // Ignore storage errors
  }
}

type Placement = "bottom" | "top" | "right" | "left";

interface TourStep {
  target: string;
  fallbackTarget?: string;
  title: string;
  description: string;
  preferredPlacement: Placement;
}

const TOUR_STEPS: TourStep[] = [
  {
    target: "sidebar-nav",
    fallbackTarget: "mobile-menu-btn",
    title: "Navigasi Operasional Terpadu",
    description:
      "Kelola seluruh bisnis dari satu sidebar: Asisten AI, Ringkasan, Stok & Penjualan, Pengadaan & Supplier, hingga Keuangan.",
    preferredPlacement: "right",
  },
  {
    target: "mission-rail",
    title: "Perlu Perhatian & Riwayat Misi",
    description:
      "Pantau peringatan stok kritis dan pengiriman aktif di sini, atau klik Misi Baru untuk menjalankan tugas baru.",
    preferredPlacement: "right",
  },
  {
    target: "agent-canvas",
    title: "Hasil Analisis & Persetujuan Pemilik",
    description:
      "Draft Purchase Order berhenti di sini sebelum dikirim. Anda bisa mengubah jumlah pesanan atau mengganti supplier lalu klik Setujui.",
    preferredPlacement: "left",
  },
  {
    target: "command-input",
    title: "Ketik Perintah Bahasa Sehari-hari",
    description:
      'Tulis instruksi seperti "Amankan stok 10 hari" atau "Analisis laba bersih", lalu klik Jalankan.',
    preferredPlacement: "top",
  },
  {
    target: "role-switcher",
    fallbackTarget: "header-guide",
    title: "Simulasi Peran Owner vs Staff",
    description:
      "Coba pindah peran antara Owner dan Staff untuk melihat kontrol persetujuan. Putar ulang panduan ini kapan saja lewat tombol Panduan di atas.",
    preferredPlacement: "right",
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const POPOVER_WIDTH = 332;
const POPOVER_FALLBACK_HEIGHT = 240;
const CUTOUT_PAD = 6;
const GAP = 14;
const VIEWPORT_MARGIN = 16;

function findVisibleTarget(step: TourStep): HTMLElement | null {
  const candidates = [step.target, step.fallbackTarget].filter(
    Boolean
  ) as string[];
  for (const attr of candidates) {
    const el = document.querySelector<HTMLElement>(`[data-tour="${attr}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

function computePopoverPosition(
  rect: RectBox,
  preferred: Placement,
  popoverHeight: number
): {
  top: number;
  left: number;
  placement: Placement;
  arrowOffset: number;
} {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pw = Math.min(POPOVER_WIDTH, vw - VIEWPORT_MARGIN * 2);
  const ph = Math.max(popoverHeight, 160);

  const spaceRight = vw - (rect.left + rect.width);
  const spaceLeft = rect.left;
  const spaceBottom = vh - (rect.top + rect.height);
  const spaceTop = rect.top;

  let placement: Placement = preferred;

  if (placement === "right" && spaceRight < pw + GAP + VIEWPORT_MARGIN) {
    placement =
      spaceLeft >= pw + GAP + VIEWPORT_MARGIN
        ? "left"
        : spaceBottom >= ph + GAP
          ? "bottom"
          : "top";
  } else if (placement === "left" && spaceLeft < pw + GAP + VIEWPORT_MARGIN) {
    placement =
      spaceRight >= pw + GAP + VIEWPORT_MARGIN
        ? "right"
        : spaceBottom >= ph + GAP
          ? "bottom"
          : "top";
  } else if (
    placement === "bottom" &&
    spaceBottom < ph + GAP + VIEWPORT_MARGIN &&
    spaceTop > spaceBottom
  ) {
    placement = "top";
  } else if (
    placement === "top" &&
    spaceTop < ph + GAP + VIEWPORT_MARGIN &&
    spaceBottom > spaceTop
  ) {
    placement = "bottom";
  }

  let top = 0;
  let left = 0;
  let arrowOffset = 24;

  if (placement === "bottom") {
    top = rect.top + rect.height + CUTOUT_PAD + GAP;
    left = rect.left + rect.width / 2 - pw / 2;
    left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vw - pw - VIEWPORT_MARGIN, left)
    );
    top = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vh - ph - VIEWPORT_MARGIN, top)
    );
    arrowOffset = Math.max(
      18,
      Math.min(pw - 24, rect.left + rect.width / 2 - left)
    );
  } else if (placement === "top") {
    top = rect.top - CUTOUT_PAD - GAP - ph;
    left = rect.left + rect.width / 2 - pw / 2;
    left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vw - pw - VIEWPORT_MARGIN, left)
    );
    top = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vh - ph - VIEWPORT_MARGIN, top)
    );
    arrowOffset = Math.max(
      18,
      Math.min(pw - 24, rect.left + rect.width / 2 - left)
    );
  } else if (placement === "right") {
    left = rect.left + rect.width + CUTOUT_PAD + GAP;
    const anchorY = rect.top + Math.min(rect.height / 2, 120);
    top = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vh - ph - VIEWPORT_MARGIN, anchorY - ph / 2)
    );
    arrowOffset = Math.max(20, Math.min(ph - 24, anchorY - top));
  } else {
    left = rect.left - CUTOUT_PAD - GAP - pw;
    const anchorY = rect.top + Math.min(rect.height / 2, 120);
    top = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vh - ph - VIEWPORT_MARGIN, anchorY - ph / 2)
    );
    arrowOffset = Math.max(20, Math.min(ph - 24, anchorY - top));
  }

  return { top, left, placement, arrowOffset };
}

interface OnboardingTourProps {
  open: boolean;
  onClose: () => void;
}

export function OnboardingTour({ open, onClose }: OnboardingTourProps) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<RectBox | null>(null);
  const [popoverHeight, setPopoverHeight] = useState(POPOVER_FALLBACK_HEIGHT);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const step = TOUR_STEPS[index];
  const isFirst = index === 0;
  const isLast = index === TOUR_STEPS.length - 1;

  const measureTarget = useCallback(() => {
    if (!open) return;
    if (popoverRef.current) {
      const measured = popoverRef.current.offsetHeight;
      if (measured > 0) setPopoverHeight(measured);
    }
    const el = findVisibleTarget(TOUR_STEPS[index]);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [open, index]);

  useEffect(() => {
    if (open) {
      setIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = findVisibleTarget(TOUR_STEPS[index]);
    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
    measureTarget();
    const t1 = window.setTimeout(measureTarget, 120);
    const t2 = window.setTimeout(measureTarget, 320);

    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [open, index, measureTarget]);

  const handleClose = useCallback(() => {
    markOnboardingTourSeen();
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      else if (e.key === "ArrowRight") {
        setIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  const cutout = rect
    ? {
        x: Math.max(4, rect.left - CUTOUT_PAD),
        y: Math.max(4, rect.top - CUTOUT_PAD),
        w: Math.min(vw - 8, rect.width + CUTOUT_PAD * 2),
        h: Math.min(vh - 8, rect.height + CUTOUT_PAD * 2),
      }
    : null;

  const popoverPos = rect
    ? computePopoverPosition(rect, step.preferredPlacement, popoverHeight)
    : {
        top: Math.max(80, vh / 2 - popoverHeight / 2),
        left: Math.max(VIEWPORT_MARGIN, vw / 2 - POPOVER_WIDTH / 2),
        placement: "bottom" as Placement,
        arrowOffset: POPOVER_WIDTH / 2,
      };

  return (
    <AnimatePresence>
      {open && (
        <div
          key="keloola-onboarding-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="keloola-tour-title"
        className="fixed inset-0 z-50"
      >
        {/* Dimmed Overlay with Animated SVG Cutout Highlight */}
        <motion.svg
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          onClick={handleClose}
          className="fixed inset-0 h-full w-full cursor-pointer"
        >
          <defs>
            <mask id="keloola-spotlight-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {cutout && (
                <motion.rect
                  animate={{
                    x: cutout.x,
                    y: cutout.y,
                    width: cutout.w,
                    height: cutout.h,
                  }}
                  transition={{ duration: 0.62, ease: EASE }}
                  rx={12}
                  ry={12}
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(11, 28, 48, 0.52)"
            mask="url(#keloola-spotlight-mask)"
          />
        </motion.svg>

        {/* Crisp Animated Primary Highlight Frame */}
        {cutout && (
          <motion.div
            aria-hidden="true"
            animate={{
              top: cutout.y,
              left: cutout.x,
              width: cutout.w,
              height: cutout.h,
            }}
            transition={{ duration: 0.62, ease: EASE }}
            className="pointer-events-none fixed rounded-[12px] border-2 border-[var(--primary)]"
          />
        )}

        {/* Anchored Popover Card with Smooth Motion */}
        <motion.div
          key={step.target}
          ref={popoverRef}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{
            opacity: 1,
            scale: 1,
            top: popoverPos.top,
            left: popoverPos.left,
          }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.48, ease: EASE }}
          style={{
            width: Math.min(POPOVER_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2),
          }}
          className="fixed z-10 rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-4"
        >
        {/* Directional Arrow */}
        {cutout && popoverPos.placement === "bottom" && (
          <span
            aria-hidden="true"
            style={{ left: popoverPos.arrowOffset - 6 }}
            className="absolute -top-[6px] size-3 rotate-45 border-l border-t border-[var(--outline-variant)] bg-[var(--surface-card)]"
          />
        )}
        {cutout && popoverPos.placement === "top" && (
          <span
            aria-hidden="true"
            style={{ left: popoverPos.arrowOffset - 6 }}
            className="absolute -bottom-[6px] size-3 rotate-45 border-b border-r border-[var(--outline-variant)] bg-[var(--surface-card)]"
          />
        )}
        {cutout && popoverPos.placement === "right" && (
          <span
            aria-hidden="true"
            style={{ top: popoverPos.arrowOffset - 6 }}
            className="absolute -left-[6px] size-3 rotate-45 border-b border-l border-[var(--outline-variant)] bg-[var(--surface-card)]"
          />
        )}
        {cutout && popoverPos.placement === "left" && (
          <span
            aria-hidden="true"
            style={{ top: popoverPos.arrowOffset - 6 }}
            className="absolute -right-[6px] size-3 rotate-45 border-r border-t border-[var(--outline-variant)] bg-[var(--surface-card)]"
          />
        )}

        {/* Step Counter & Close */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-code text-[11.5px] font-semibold text-[var(--primary)]">
            Panduan {index + 1} / {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup panduan"
            className="inline-flex size-6 items-center justify-center rounded-[6px] text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)] motion-state cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {/* Title & Description */}
        <h2
          id="keloola-tour-title"
          className="font-display mt-1.5 text-[15px] font-bold leading-snug text-[var(--on-surface)]"
        >
          {step.title}
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--on-surface-variant)]">
          {step.description}
        </p>

        {/* Footer Controls */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--outline-variant)] pt-3">
          <button
            type="button"
            onClick={handleClose}
            className="text-[12px] font-medium text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] motion-state cursor-pointer"
          >
            Lewati
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                Kembali
              </Button>
            )}

            {!isLast ? (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                }
              >
                Lanjut
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={handleClose}>
                Mulai Gunakan
              </Button>
            )}
          </div>
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
}
