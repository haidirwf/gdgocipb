import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import { Button } from "@/components/ui/button";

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

const FLOW_STEPS = [
  {
    num: "01",
    title: "Tulis instruksi",
    desc: "Pakai bahasa sehari-hari.",
  },
  {
    num: "02",
    title: "AI cek & hitung",
    desc: "Baca stok & pilih supplier.",
  },
  {
    num: "03",
    title: "Setujui PO",
    desc: "Atur jumlah sebelum kirim.",
  },
  {
    num: "04",
    title: "Stok sinkron",
    desc: "Stok & laporan otomatis update.",
  },
];

const HERO_TRACE_STEPS = [
  { title: "Cek stok", detail: "3 produk kritis", pending: false },
  { title: "Pilih supplier", detail: "Hemat Rp 75.400", pending: false },
  { title: "Draft PO", detail: "Menunggu izin Anda", pending: true },
];

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[var(--surface-card)] text-[var(--on-surface)] overflow-x-clip">
      {/* Navbar */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="sticky top-0 z-30 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#top" className="group flex items-center gap-2.5 shrink-0">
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
            <a href="#fitur" className="motion-state hover:text-[var(--on-surface)]">
              Fitur
            </a>
            <a href="#cara-kerja" className="motion-state hover:text-[var(--on-surface)]">
              Cara Kerja
            </a>
            <a href="#kendali" className="motion-state hover:text-[var(--on-surface)]">
              Kontrol Pemilik
            </a>
          </nav>

          <Button size="sm" onClick={onOpenAuth}>
            Masuk
            <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </motion.header>

      <main id="top">
        {/* Hero */}
        <section className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-7">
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
                  className="font-display mt-4 text-[34px] font-extrabold leading-[1.13] tracking-[-0.025em] text-[var(--on-surface)] sm:text-[48px]"
                >
                  Urus stok, supplier, dan PO{" "}
                  <span className="text-[var(--primary)]">dalam satu kendali.</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, delay: 0.12, ease: EASE }}
                  className="mt-4 max-w-lg text-[16px] leading-relaxed text-[var(--on-surface-variant)]"
                >
                  AI siapkan pesanan otomatis,{" "}
                  <strong className="font-semibold text-[var(--on-surface)]">
                    Anda pegang persetujuan akhir.
                  </strong>
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.18, ease: EASE }}
                  className="mt-8"
                >
                  <Button onClick={onOpenAuth} className="min-h-[46px] px-6 text-[14.5px]">
                    Masuk / Daftar Akun
                    <ArrowRight className="size-4" />
                  </Button>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.24 }}
                  className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[var(--on-surface-variant)]"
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

              {/* Stacked Product Preview (Crisp, Low-Text) */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.18, ease: EASE }}
                className="min-w-0 lg:col-span-5"
              >
                <div className="rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface)] p-4 flex flex-col gap-3">
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="rounded-[12px] border border-[#F59E0B]/40 bg-[var(--surface-card)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[13.5px] font-bold text-[var(--on-surface)]">
                        Perlu persetujuan
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--warning-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--on-warning-container)] shrink-0">
                        <ClipboardCheck className="size-3" />
                        Menunggu
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5 text-[11.5px]">
                      <div className="min-w-0">
                        <div className="text-[var(--on-surface-variant)]">Produk</div>
                        <div className="mt-0.5 font-semibold truncate">Susu UHT</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[var(--on-surface-variant)]">Jumlah</div>
                        <div className="mt-0.5 font-semibold font-mono-data">58 L</div>
                      </div>
                      <div className="min-w-0 text-right">
                        <div className="text-[var(--on-surface-variant)]">Total</div>
                        <div className="mt-0.5 font-bold font-mono-data text-[var(--primary)]">
                          Rp 1,03 jt
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-[var(--on-surface-variant)]">
                      <span className="truncate">CV Sumber Dairy · 1 hari</span>
                      <span className="font-code font-medium shrink-0">PO-1EY3</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-4"
                  >
                    <div className="font-display text-[13px] font-bold text-[var(--on-surface)]">
                      Langkah Asisten
                    </div>
                    <ol className="mt-2.5 space-y-2 text-[12px]">
                      {HERO_TRACE_STEPS.map((item, idx) => (
                        <motion.li
                          key={item.title}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: 0.3,
                            delay: 0.34 + idx * 0.1,
                            ease: EASE,
                          }}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            {item.pending ? (
                              <ClipboardCheck className="size-3.5 shrink-0 text-[var(--warning)]" />
                            ) : (
                              <CheckCircle2 className="size-3.5 shrink-0 text-[var(--secondary)]" />
                            )}
                            <span
                              className={
                                item.pending
                                  ? "font-semibold text-[var(--warning)] truncate"
                                  : "font-semibold text-[var(--on-surface)] truncate"
                              }
                            >
                              {item.title}
                            </span>
                          </span>
                          <span className="text-[11.5px] text-[var(--on-surface-variant)] shrink-0">
                            {item.detail}
                          </span>
                        </motion.li>
                      ))}
                    </ol>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Capabilities (Gray) */}
        <section
          id="fitur"
          className="border-b border-[var(--outline-variant)] bg-[var(--surface)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="font-display max-w-md text-[24px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]"
            >
              Semua modul operasional dalam satu layar.
            </motion.h2>

            <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--outline-variant)]">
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
                        ? "md:pr-8"
                        : idx === 1
                          ? "md:px-8"
                          : "md:pl-8"
                    }
                  >
                    <div className="inline-flex size-10 items-center justify-center rounded-[10px] bg-[var(--primary-container)] text-[var(--primary)]">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="font-display mt-4 text-[16px] font-bold text-[var(--on-surface)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--on-surface-variant)]">
                      {item.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works (White) */}
        <section
          id="cara-kerja"
          className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="lg:col-span-4"
              >
                <p className="font-code text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--primary)]">
                  Cara Kerja
                </p>
                <h2 className="font-display mt-2 text-[24px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]">
                  4 langkah dari stok tipis ke barang tiba.
                </h2>
              </motion.div>

              <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:col-span-8">
                {FLOW_STEPS.map((step, idx) => (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.36,
                      delay: idx * 0.06,
                      ease: EASE,
                    }}
                    className="border-t border-[var(--outline-variant)] pt-4"
                  >
                    <span className="font-code text-[12px] font-semibold text-[var(--primary)]">
                      LANGKAH {step.num}
                    </span>
                    <h3 className="font-display mt-1.5 text-[15.5px] font-bold text-[var(--on-surface)]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-[13.5px] text-[var(--on-surface-variant)]">
                      {step.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA (Gray) */}
        <section id="kendali" className="bg-[var(--surface)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.42, ease: EASE }}
              className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end"
            >
              <div className="max-w-lg">
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)]">
                  <ShieldCheck className="size-4" />
                  Kendali Penuh Pemilik
                </div>
                <h2 className="font-display mt-2 text-[24px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]">
                  AI bekerja cepat, keputusan tetap milik Anda.
                </h2>
              </div>

              <Button onClick={onOpenAuth} className="min-h-[46px] shrink-0 px-6 text-[14.5px]">
                Masuk / Daftar Akun
                <ArrowRight className="size-4" />
              </Button>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer (White) */}
      <footer className="border-t border-[var(--outline-variant)] bg-[var(--surface-card)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-6 text-[12.5px] text-[var(--on-surface-variant)] sm:px-6 lg:px-8">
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
