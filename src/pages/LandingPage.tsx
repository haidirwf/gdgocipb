import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  ClipboardCheck,
  Package,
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
    title: "Pantau Stok & Prediksi",
    desc: "Hitung kebutuhan restok otomatis dari riwayat penjualan harian.",
  },
  {
    icon: Truck,
    title: "Supplier & Draft PO",
    desc: "Bandingkan harga dan estimasi kirim, lalu siapkan draft pesanan.",
  },
  {
    icon: BarChart3,
    title: "Laba Rugi & Arus Kas",
    desc: "Laporan omzet dan laba bersih terbarui setiap transaksi.",
  },
];

const FLOW_STEPS = [
  {
    num: "01",
    title: "Tulis instruksi",
    desc: "Sampaikan kebutuhan bisnis dalam bahasa sehari-hari.",
  },
  {
    num: "02",
    title: "Asisten siapkan draf",
    desc: "Stok diperiksa dan supplier terbaik dibandingkan otomatis.",
  },
  {
    num: "03",
    title: "Setujui pesanan",
    desc: "Pesanan hanya dikirim setelah Anda menyetujui rinciannya.",
  },
  {
    num: "04",
    title: "Stok tersinkron",
    desc: "Saat barang diterima, stok dan laporan langsung terbarui.",
  },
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
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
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
          <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-7">
                <motion.h1
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, ease: EASE }}
                  className="font-display text-[34px] font-extrabold leading-[1.14] tracking-[-0.025em] text-[var(--on-surface)] sm:text-[48px]"
                >
                  Urus stok, supplier, dan pengadaan{" "}
                  <span className="text-[var(--primary)]">dalam satu kendali.</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, delay: 0.08, ease: EASE }}
                  className="mt-5 max-w-lg text-[16px] leading-relaxed text-[var(--on-surface-variant)]"
                >
                  Asisten AI membaca stok, membandingkan supplier, dan menyiapkan pesanan—dengan{" "}
                  <strong className="font-semibold text-[var(--on-surface)]">
                    persetujuan akhir di tangan Anda
                  </strong>
                  .
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.16, ease: EASE }}
                  className="mt-8"
                >
                  <Button onClick={onOpenAuth} className="min-h-[46px] px-6 text-[14.5px]">
                    Masuk / Daftar Akun
                    <ArrowRight className="size-4" />
                  </Button>
                </motion.div>
              </div>

              {/* Single Calm Preview Card */}
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.18, ease: EASE }}
                className="min-w-0 lg:col-span-5"
              >
                <div className="rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface)] p-5">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--outline-variant)]">
                    <span className="font-display text-[13.5px] font-bold text-[var(--on-surface)]">
                      Perlu persetujuan Anda
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--warning-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--on-warning-container)] shrink-0">
                      <ClipboardCheck className="size-3" />
                      Menunggu
                    </span>
                  </div>

                  <div className="py-4 flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[var(--on-surface)] truncate">
                        Susu UHT Full Cream · 58 L
                      </p>
                      <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5 truncate">
                        CV Sumber Dairy · Kirim 1 hari
                      </p>
                    </div>
                    <p className="font-mono-data text-[15px] font-bold text-[var(--primary)] shrink-0">
                      Rp 1.032.400
                    </p>
                  </div>

                  <p className="pt-3 border-t border-[var(--outline-variant)] text-[12px] text-[var(--on-surface-variant)]">
                    Pesanan belum dikirim sampai Anda menyetujui.
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Features (Gray) */}
        <section
          id="fitur"
          className="border-b border-[var(--outline-variant)] bg-[var(--surface)]"
        >
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="font-display max-w-md text-[24px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[28px]"
            >
              Satu tempat untuk operasional harian UMKM.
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
                    <Icon className="size-5 text-[var(--primary)]" />
                    <h3 className="font-display mt-3.5 text-[15.5px] font-bold text-[var(--on-surface)]">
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
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="font-display max-w-md text-[24px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[28px]"
            >
              Empat langkah sederhana.
            </motion.h2>

            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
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
                    {step.num}
                  </span>
                  <h3 className="font-display mt-2 text-[15px] font-bold text-[var(--on-surface)]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--on-surface-variant)]">
                    {step.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA (Gray) */}
        <section className="bg-[var(--surface)]">
          <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 px-4 py-16 sm:flex-row sm:items-center sm:px-6">
            <h2 className="font-display text-[22px] font-bold leading-[1.24] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[26px]">
              Siap kelola operasional lebih tenang?
            </h2>
            <Button onClick={onOpenAuth} className="min-h-[44px] shrink-0 px-6 text-[14px]">
              Masuk / Daftar Akun
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>
      </main>

      {/* Footer (White) */}
      <footer className="border-t border-[var(--outline-variant)] bg-[var(--surface-card)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-5 text-[12px] text-[var(--on-surface-variant)] sm:px-6">
          <div className="flex items-center gap-2">
            <KeloolaMark size="sm" />
            <span className="font-display font-bold text-[var(--on-surface)]">Keloola</span>
          </div>
          <span>© 2026 Keloola</span>
        </div>
      </footer>
    </div>
  );
}
