import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Lock,
  MessageSquareText,
  Scale,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ScrollStoryShowcaseProps {
  onOpenAuth: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const STORY_STEPS = [
  {
    num: "01",
    label: "Instruksi",
    title: "Chat seperti ke asisten",
    desc: "Tulis kebutuhan stok dalam satu kalimat.",
  },
  {
    num: "02",
    label: "Analisis",
    title: "Cek stok & hitung kebutuhan",
    desc: "AI memindai gudang dan pola penjualan.",
  },
  {
    num: "03",
    label: "Supplier",
    title: "Bandingkan & pilih terbaik",
    desc: "Urutkan harga termurah dan kirim tercepat.",
  },
  {
    num: "04",
    label: "Persetujuan",
    title: "Draft PO menunggu izin Anda",
    desc: "Pesanan terkunci sampai Anda setujui.",
  },
];

const SUPPLIER_OPTIONS = [
  {
    name: "CV Sumber Dairy Nusantara",
    meta: "Rp 17.800/L · Kirim 1 hari",
    total: "Rp 1.032.400",
    winner: true,
  },
  {
    name: "PT Distribusi Pangan Segar",
    meta: "Rp 19.100/L · Kirim 2 hari",
    total: "Rp 1.107.800",
    winner: false,
  },
  {
    name: "UD Mitra Barista Jakarta",
    meta: "Rp 18.600/L · Kirim 3 hari",
    total: "Rp 1.078.800",
    winner: false,
  },
];

export function ScrollStoryShowcase({ onOpenAuth }: ScrollStoryShowcaseProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeStep, setActiveStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const progressScaleY = useTransform(scrollYProgress, [0, 1], [0.08, 1]);
  const progressScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const next =
      latest < 0.24 ? 0 : latest < 0.5 ? 1 : latest < 0.76 ? 2 : 3;
    setActiveStep((prev) => (prev === next ? prev : next));
  });

  const jumpToStep = (idx: number) => {
    setActiveStep(idx);
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const ratios = [0.05, 0.34, 0.62, 0.92];
    window.scrollTo({
      top: top + scrollable * ratios[idx],
      behavior: "smooth",
    });
  };

  return (
    <section
      id="cara-kerja"
      ref={sectionRef}
      className="relative border-b border-[var(--outline-variant)] bg-[var(--surface)] h-[260vh]"
    >
      <div className="sticky top-14 flex min-h-[calc(100dvh-3.5rem)] items-center py-3 sm:top-16 sm:min-h-[calc(100dvh-4rem)] sm:py-12">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Header Row */}
          <div className="mb-2.5 sm:mb-8">
            <p className="font-code text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--primary)]">
              Cara Kerja
            </p>
            <h2 className="font-display mt-1.5 text-[21px] sm:text-[30px] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--on-surface)]">
              Dari pesan singkat ke pesanan siap kirim.
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-10">
            {/* Desktop Left Step Rail with Live Scroll Progress */}
            <div className="hidden lg:flex lg:col-span-5 relative pl-6 flex-col gap-3">
              {/* Vertical track */}
              <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-[var(--surface-container-high)] rounded-full overflow-hidden">
                <motion.div
                  style={{ scaleY: progressScaleY }}
                  className="h-full w-full origin-top bg-[var(--primary)]"
                />
              </div>

              {STORY_STEPS.map((step, idx) => {
                const isActive = activeStep === idx;
                const isDone = activeStep > idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => jumpToStep(idx)}
                    className={cn(
                      "w-full text-left rounded-[12px] border p-4 motion-state cursor-pointer",
                      isActive
                        ? "border-[var(--primary)]/50 bg-[var(--surface-card)]"
                        : "border-transparent hover:bg-[var(--surface-card)]/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "font-code text-[11.5px] font-semibold",
                          isActive
                            ? "text-[var(--primary)]"
                            : isDone
                              ? "text-[var(--secondary)]"
                              : "text-[var(--outline)]"
                        )}
                      >
                        LANGKAH {step.num}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                      )}
                    </div>
                    <h3
                      className={cn(
                        "font-display mt-1 text-[15.5px] font-bold leading-snug",
                        isActive
                          ? "text-[var(--on-surface)]"
                          : "text-[var(--on-surface-variant)]"
                      )}
                    >
                      {step.title}
                    </h3>
                    <p className="mt-0.5 text-[13px] text-[var(--on-surface-variant)]">
                      {step.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right Interactive App Window Stage */}
            <div className="min-w-0 lg:col-span-7">
              {/* Mobile Stage Caption (Animated, no step buttons) */}
              <div className="mb-2 flex items-center justify-between gap-2 lg:hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={STORY_STEPS[activeStep].num}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="font-display text-[13.5px] font-semibold text-[var(--on-surface)] truncate"
                  >
                    {STORY_STEPS[activeStep].title}
                  </motion.span>
                </AnimatePresence>
                <span className="font-code text-[11px] font-semibold text-[var(--primary)] shrink-0">
                  {STORY_STEPS[activeStep].num}
                </span>
              </div>

              <div className="rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface-card)] overflow-hidden">
                {/* Mock App Header */}
                <div className="relative flex items-center justify-between gap-2 border-b border-[var(--outline-variant)] px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[var(--surface)]/70">
                  <div className="flex items-center gap-2 min-w-0">
                    <Bot className="size-4 text-[var(--primary)] shrink-0" />
                    <span className="font-display text-[12.5px] sm:text-[13px] font-bold text-[var(--on-surface)] truncate">
                      Keloola AI Agent
                      <span className="hidden sm:inline"> · Kopi &amp; Roastery Nusantara</span>
                    </span>
                  </div>
                  <span className="font-code text-[11px] font-semibold text-[var(--primary)] shrink-0">
                    {STORY_STEPS[activeStep].num} / 04
                  </span>

                  {/* Continuous Scroll Progress Hairline */}
                  <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[var(--surface-container)]">
                    <motion.div
                      style={{ scaleX: progressScaleX }}
                      className="h-full w-full origin-left bg-[var(--primary)]"
                    />
                  </div>
                </div>

                {/* Mock App Canvas */}
                <div className="p-2.5 sm:p-6 flex flex-col justify-between gap-2.5 sm:gap-4 bg-[var(--surface)]/35">
                  {/* Persistent User Chat Bubble */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className="flex justify-end"
                  >
                    <div className="max-w-[92%] sm:max-w-[88%] rounded-[12px] bg-[var(--primary)] px-3 py-2 sm:px-4 sm:py-2.5 text-[12.5px] sm:text-[13.5px] leading-snug text-white flex items-start gap-2">
                      <MessageSquareText className="size-4 shrink-0 mt-0.5 opacity-85" />
                      <span>
                        “Urus stok operasional 10 hari ke depan dan carikan supplier terbaik.”
                      </span>
                    </div>
                  </motion.div>

                  {/* Dynamic Stage Content (Fixed-height, top-anchored cross-dissolve) */}
                  <div className="relative h-[284px] sm:h-[288px] overflow-hidden flex flex-col justify-start">
                    <AnimatePresence initial={false}>
                      {activeStep === 0 && (
                        <motion.div
                          key="stage-0"
                          initial={{ opacity: 0, y: 12, scale: 0.985 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.985 }}
                          transition={{ duration: 0.36, ease: EASE }}
                          className="absolute inset-x-0 top-0 rounded-[12px] border border-[var(--outline-variant)] bg-white p-3.5 sm:p-5 flex flex-col gap-2.5"
                        >
                          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--primary)]">
                            <Bot className="size-4" />
                            Instruksi diterima
                          </div>
                          <p className="text-[12.5px] sm:text-[13.5px] text-[var(--on-surface-variant)] leading-relaxed">
                            Perintah dipecah menjadi 3 tahap sebelum meminta izin Anda:
                          </p>
                          <div className="divide-y divide-[var(--outline-variant)] rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)]/60">
                            {[
                              { step: "1", label: "Pindai stok kritis & histori jual" },
                              { step: "2", label: "Bandingkan harga & kirim supplier" },
                              { step: "3", label: "Susun draft PO menunggu izin" },
                            ].map((row) => (
                              <div
                                key={row.step}
                                className="flex items-center gap-2.5 px-3 py-2 text-[12px] sm:text-[12.5px] text-[var(--on-surface)]"
                              >
                                <span className="font-code inline-flex size-5 shrink-0 items-center justify-center rounded-[6px] bg-[var(--primary-container)] text-[10.5px] font-bold text-[var(--primary)]">
                                  {row.step}
                                </span>
                                <span className="font-medium">{row.label}</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {activeStep === 1 && (
                        <motion.div
                          key="stage-1"
                          initial={{ opacity: 0, y: 12, scale: 0.985 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.985 }}
                          transition={{ duration: 0.36, ease: EASE }}
                          className="absolute inset-x-0 top-0 rounded-[12px] border border-[var(--outline-variant)] bg-white p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-semibold text-[var(--primary)]">
                              <Loader2 className="size-4 animate-spin shrink-0" />
                              Memeriksa stok &amp; pola jual 10 hari...
                            </span>
                            <span className="text-[11px] sm:text-[11.5px] font-semibold text-[var(--error)]">
                              3 produk kritis
                            </span>
                          </div>

                          <div className="divide-y divide-[var(--outline-variant)] rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)]/60">
                            {[
                              { name: "Susu UHT Full Cream 1L", stock: "Sisa 28 L", need: "Butuh 58 L" },
                              { name: "Biji Kopi Arabika Gayo", stock: "Sisa 12 kg", need: "Butuh 22 kg" },
                              { name: "Sirup Gula Aren Organik", stock: "Sisa 9 btl", need: "Butuh 17 btl" },
                            ].map((item, i) => (
                              <motion.div
                                key={item.name}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.28, delay: i * 0.08, ease: EASE }}
                                className="px-3 py-2 sm:px-3.5 sm:py-2.5 flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2 text-[12px] sm:text-[12.5px]"
                              >
                                <span className="font-semibold text-[var(--on-surface)] truncate">
                                  {item.name}
                                </span>
                                <span className="font-mono-data text-[11.5px] sm:text-[12px] shrink-0">
                                  <span className="text-[var(--on-surface-variant)]">{item.stock} · </span>
                                  <strong className="text-[var(--primary)]">{item.need}</strong>
                                </span>
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {activeStep === 2 && (
                        <motion.div
                          key="stage-2"
                          initial={{ opacity: 0, y: 12, scale: 0.985 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.985 }}
                          transition={{ duration: 0.36, ease: EASE }}
                          className="absolute inset-x-0 top-0 rounded-[12px] border border-[var(--outline-variant)] bg-white p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-bold text-[var(--on-surface)]">
                              <Scale className="size-4 text-[var(--primary)] shrink-0" />
                              Pilih Supplier · Susu UHT (58 L)
                            </span>
                            <span className="rounded-[6px] border border-[#0D9488]/25 bg-[#F0FDFA] px-2 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[#003732]">
                              Hemat Rp 75.400
                            </span>
                          </div>

                          <div className="flex flex-col gap-1.5 sm:gap-2">
                            {SUPPLIER_OPTIONS.map((sup, i) => (
                              <motion.div
                                key={sup.name}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.26, delay: i * 0.08, ease: EASE }}
                                className={cn(
                                  "rounded-[10px] border px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 flex items-center justify-between gap-2",
                                  sup.winner
                                    ? "border-[var(--primary)] bg-[var(--primary-container)]/40"
                                    : "border-[var(--outline-variant)] bg-[var(--surface)]/50"
                                )}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-[11.5px] sm:text-[12.5px] font-semibold text-[var(--on-surface)] truncate">
                                      {sup.name}
                                    </span>
                                    {sup.winner && (
                                      <span className="rounded-[5px] bg-[var(--primary)] px-1.5 py-0.5 text-[9.5px] sm:text-[10px] font-bold text-white shrink-0">
                                        Terbaik
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-[10.5px] sm:text-[11.5px] text-[var(--on-surface-variant)] font-mono-data truncate">
                                    {sup.meta}
                                  </p>
                                </div>
                                <span className="font-mono-data text-[11.5px] sm:text-[13px] font-bold text-[var(--on-surface)] shrink-0 whitespace-nowrap">
                                  {sup.total}
                                </span>
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {activeStep === 3 && (
                        <motion.div
                          key="stage-3"
                          initial={{ opacity: 0, y: 12, scale: 0.985 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.985 }}
                          transition={{ duration: 0.36, ease: EASE }}
                          className="absolute inset-x-0 top-0 rounded-[12px] border border-[#F59E0B]/50 bg-white p-3.5 sm:p-5 flex flex-col gap-2.5 sm:gap-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--warning-container)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-warning-container)]">
                                <ClipboardCheck className="size-3.5" />
                                Menunggu Izin Pemilik
                              </span>
                              <p className="font-display text-[14px] sm:text-[15px] font-bold text-[var(--on-surface)] mt-1.5">
                                Draft PO · CV Sumber Dairy Nusantara
                              </p>
                            </div>
                            <span className="font-code text-[11px] text-[var(--outline)] shrink-0">
                              PO-1EY3
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5 text-[11.5px] sm:text-[12px]">
                            <div className="min-w-0">
                              <p className="text-[11px] text-[var(--on-surface-variant)]">Produk</p>
                              <p className="font-semibold truncate">Susu UHT 1L</p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] text-[var(--on-surface-variant)]">Jumlah</p>
                              <p className="font-mono-data font-bold truncate">58 Liter</p>
                            </div>
                            <div className="min-w-0 text-right">
                              <p className="text-[11px] text-[var(--on-surface-variant)]">Total</p>
                              <p className="font-mono-data font-bold text-[var(--primary)] whitespace-nowrap">
                                Rp 1.032.400
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2.5 pt-0.5 sm:flex-row sm:items-center sm:justify-between sm:pt-1">
                            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--on-surface-variant)]">
                              <Lock className="size-3.5 text-[var(--secondary)] shrink-0" />
                              Rincian pesanan terkunci aman
                            </span>
                            <Button size="sm" onClick={onOpenAuth} className="w-full sm:w-auto">
                              Masuk &amp; Coba
                              <ArrowRight className="size-3.5" />
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Mock Bottom Input Bar */}
                  <div className="rounded-[10px] border border-[var(--outline-variant)] bg-white px-3 py-2 sm:px-3.5 flex items-center justify-between text-[11.5px] sm:text-[12px] text-[var(--outline)]">
                    <span className="truncate">
                      Ketik instruksi operasional berikutnya...
                    </span>
                    <span className="font-semibold text-[var(--primary)] shrink-0 ml-2">
                      Jalankan
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
