import { type MouseEvent, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Menu,
  Package,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import { ScrollStoryShowcase } from "@/components/landing/ScrollStoryShowcase";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LandingPageProps {
  onOpenAuth: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const CAPABILITIES = [
  {
    icon: Package,
    title: "Stok & Prediksi",
    desc: "Peringatan restok otomatis dari data jual.",
  },
  {
    icon: Truck,
    title: "Supplier & PO",
    desc: "Bandingkan harga, susun draft PO instan.",
  },
  {
    icon: BarChart3,
    title: "Laba & Arus Kas",
    desc: "Omzet, HPP, dan laba bersih real-time.",
  },
];

const NAV_LINKS = [
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#fitur", label: "Fitur" },
  { href: "#kendali", label: "Kontrol Pemilik" },
];

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const next = y > 12;
    setScrolled((prev) => (prev === next ? prev : next));
  });

  const handleMobileNavClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    e.preventDefault();
    setMobileNavOpen(false);
    window.setTimeout(() => {
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      window.history.replaceState(null, "", href);
    }, 120);
  };

  return (
    <div className="min-h-screen bg-[var(--surface-card)] text-[var(--on-surface)] overflow-x-clip">
      {/* Navbar */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        className={cn(
          "sticky top-0 z-30 border-b border-[var(--outline-variant)] transition-[background-color,box-shadow,backdrop-filter] duration-200",
          scrolled || mobileNavOpen
            ? "bg-[var(--surface-card)]/90 backdrop-blur-md shadow-[0_1px_12px_rgba(11,28,48,0.06)]"
            : "bg-[var(--surface-card)]"
        )}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={() => setMobileNavOpen(false)}
            className="group flex items-center gap-2.5 shrink-0"
          >
            <KeloolaMark
              size="md"
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)]">
              Keloola
            </span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-8 text-[13.5px] font-medium text-[var(--on-surface-variant)] md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="motion-state hover:text-[var(--on-surface)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                setMobileNavOpen(false);
                onOpenAuth();
              }}
              className="active:scale-[0.98] transition-transform"
            >
              Masuk
              <ArrowRight className="size-3.5" />
            </Button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={mobileNavOpen}
              className="inline-flex size-9 items-center justify-center rounded-[9px] border border-[var(--outline-variant)] bg-[var(--surface-card)] text-[var(--on-surface)] hover:bg-[var(--surface-container)] active:scale-[0.96] transition-[background-color,transform] duration-150 md:hidden cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {mobileNavOpen ? (
                  <motion.span
                    key="close"
                    initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="inline-flex"
                  >
                    <X className="size-4" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu"
                    initial={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="inline-flex"
                  >
                    <Menu className="size-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {mobileNavOpen && (
            <motion.nav
              aria-label="Navigasi mobile"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="overflow-hidden border-t border-[var(--outline-variant)] bg-[var(--surface-card)] md:hidden"
            >
              <div className="mx-auto max-w-6xl px-4 py-3 flex flex-col gap-1">
                {NAV_LINKS.map((link, idx) => (
                  <motion.a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleMobileNavClick(e, link.href)}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.22, delay: idx * 0.04, ease: EASE }}
                    className="flex min-h-[44px] items-center justify-between rounded-[10px] px-3 text-[14.5px] font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container)] active:bg-[var(--surface-container-high)] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="size-4 text-[var(--outline)]" />
                  </motion.a>
                ))}
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: 0.12, ease: EASE }}
                  className="pt-2 mt-1 border-t border-[var(--outline-variant)]"
                >
                  <Button
                    onClick={() => {
                      setMobileNavOpen(false);
                      onOpenAuth();
                    }}
                    className="min-h-[44px] w-full text-[14.5px] active:scale-[0.98] transition-transform"
                  >
                    Masuk / Daftar Akun
                    <ArrowRight className="size-4" />
                  </Button>
                </motion.div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </motion.header>

      <main id="top">
        {/* Clean Editorial Hero (White) */}
        <section className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)] bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.055),transparent_65%)]">
          <div className="mx-auto max-w-4xl px-4 pt-12 pb-14 text-center sm:px-6 sm:py-28 lg:px-8">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="font-code text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--primary)]"
            >
              Asisten AI Operasional UMKM
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.06, ease: EASE }}
              className="font-display mx-auto mt-4 max-w-3xl text-balance text-[30px] font-extrabold leading-[1.14] tracking-[-0.025em] text-[var(--on-surface)] sm:text-[52px] sm:leading-[1.12]"
            >
              Urus stok, supplier, dan PO{" "}
              <span className="text-[var(--primary)]">dalam satu kendali.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.12, ease: EASE }}
              className="mx-auto mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-[var(--on-surface-variant)] sm:mt-5 sm:text-[17px]"
            >
              AI cek stok, pilih supplier, dan siapkan draft pesanan—tetap dengan{" "}
              <strong className="font-semibold text-[var(--on-surface)]">
                persetujuan akhir di tangan Anda
              </strong>
              .
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.18, ease: EASE }}
              className="mx-auto mt-7 flex max-w-[320px] flex-col gap-2.5 sm:mt-8 sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-3"
            >
              <Button
                onClick={onOpenAuth}
                className="min-h-[46px] w-full px-6 text-[14.5px] active:scale-[0.98] transition-transform sm:w-auto"
              >
                Masuk / Daftar Akun
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                asChild
                className="min-h-[46px] w-full px-5 text-[14.5px] active:scale-[0.98] transition-transform sm:w-auto"
              >
                <a href="#cara-kerja">Lihat Cara Kerja</a>
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] text-[var(--on-surface-variant)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                Stok &amp; PO terhubung
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                100% kendali pemilik
              </span>
            </motion.div>
          </div>
        </section>

        {/* Interactive Scroll-Driven Story Showcase (Gray) */}
        <ScrollStoryShowcase onOpenAuth={onOpenAuth} />

        {/* Capabilities (White) */}
        <section
          id="fitur"
          className="scroll-mt-14 border-b border-[var(--outline-variant)] bg-[var(--surface-card)] sm:scroll-mt-16"
        >
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="font-display max-w-md text-[22px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]"
            >
              Semua modul operasional dalam satu layar.
            </motion.h2>

            <div className="mt-7 grid gap-3 sm:mt-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--outline-variant)]">
              {CAPABILITIES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.38,
                      delay: idx * 0.08,
                      ease: EASE,
                    }}
                    className={
                      idx === 0
                        ? "flex items-start gap-3.5 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface)]/75 p-4 md:block md:rounded-none md:border-0 md:bg-transparent md:p-0 md:pr-8"
                        : idx === 1
                          ? "flex items-start gap-3.5 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface)]/75 p-4 md:block md:rounded-none md:border-0 md:bg-transparent md:p-0 md:px-8"
                          : "flex items-start gap-3.5 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface)]/75 p-4 md:block md:rounded-none md:border-0 md:bg-transparent md:p-0 md:pl-8"
                    }
                  >
                    <div className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--primary-container)] text-[var(--primary)] md:size-10">
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-[15px] font-bold text-[var(--on-surface)] md:mt-4 md:text-[16px]">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--on-surface-variant)] md:mt-1.5 md:text-[13.5px]">
                        {item.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing CTA (Gray) */}
        <section id="kendali" className="scroll-mt-14 bg-[var(--surface)] sm:scroll-mt-16">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.42, ease: EASE }}
              className="flex flex-col items-start justify-between gap-6 rounded-[20px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-6 sm:p-10 lg:flex-row lg:items-end"
            >
              <div className="max-w-lg">
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)]">
                  <ShieldCheck className="size-4" />
                  Kendali Penuh Pemilik
                </div>
                <h2 className="font-display mt-2 text-[22px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]">
                  AI bekerja cepat, keputusan tetap milik Anda.
                </h2>
              </div>

              <Button
                onClick={onOpenAuth}
                className="min-h-[46px] w-full shrink-0 px-6 text-[14.5px] active:scale-[0.98] transition-transform sm:w-auto"
              >
                Masuk / Daftar Akun
                <ArrowRight className="size-4" />
              </Button>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer (White) */}
      <footer className="border-t border-[var(--outline-variant)] bg-[var(--surface-card)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-5 text-[12.5px] text-[var(--on-surface-variant)] sm:px-6 sm:py-6 lg:px-8">
          <div className="flex items-center gap-2">
            <KeloolaMark size="sm" />
            <span className="font-display font-bold text-[var(--on-surface)]">Keloola</span>
            <span className="hidden sm:inline">· Asisten AI Operasional UMKM</span>
          </div>
          <span>© 2026 Keloola</span>
        </div>
      </footer>
    </div>
  );
}
