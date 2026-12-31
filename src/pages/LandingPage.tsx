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
  onEnterDemo: () => void;
  onOpenAuth: () => void;
}

const CAPABILITIES = [
  {
    icon: Package,
    title: "Stok & Prediksi Kebutuhan",
    desc: "Pantau batas aman setiap produk dan hitung kebutuhan restok langsung dari histori penjualan harian.",
  },
  {
    icon: Truck,
    title: "Komparasi Supplier & Draft PO",
    desc: "Bandingkan harga serta estimasi kirim antar supplier, lalu siapkan draft Purchase Order secara otomatis.",
  },
  {
    icon: BarChart3,
    title: "Laba Rugi & Arus Kas",
    desc: "Lihat omzet, HPP, dan laba bersih yang otomatis terbarui setiap transaksi dan penerimaan barang.",
  },
];

const FLOW_STEPS = [
  {
    num: "01",
    title: "Berikan instruksi bisnis",
    desc: "Tulis kebutuhan operasional dalam bahasa sehari-hari, misalnya amankan stok untuk 10 hari ke depan.",
  },
  {
    num: "02",
    title: "Cek stok & bandingkan supplier",
    desc: "Keloola memeriksa stok gudang, menghitung kekurangan, dan memilih supplier paling efisien.",
  },
  {
    num: "03",
    title: "Tinjau & setujui pesanan",
    desc: "Tidak ada PO yang dikirim tanpa izin Anda. Sesuaikan jumlah atau ganti supplier sebelum disetujui.",
  },
  {
    num: "04",
    title: "Stok & laporan otomatis sinkron",
    desc: "Begitu barang diterima di gudang, posisi stok dan catatan pengeluaran langsung terbarui.",
  },
];

export function LandingPage({ onEnterDemo, onOpenAuth }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[var(--surface-card)] text-[var(--on-surface)] overflow-x-clip">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <KeloolaMark size="md" />
            <span className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)]">
              Keloola
            </span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-8 text-[13.5px] font-medium text-[var(--on-surface-variant)] md:flex"
          >
            <a href="#kemampuan" className="motion-state hover:text-[var(--on-surface)]">
              Fitur
            </a>
            <a href="#alur" className="motion-state hover:text-[var(--on-surface)]">
              Cara Kerja
            </a>
            <a href="#kendali" className="motion-state hover:text-[var(--on-surface)]">
              Kontrol Pemilik
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button size="sm" variant="ghost" onClick={onOpenAuth}>
              Masuk
            </Button>
            <Button size="sm" onClick={onEnterDemo}>
              Coba Demo
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero — Clean Left-Aligned Split */}
        <section className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-7">
                <p className="font-code text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--primary)]">
                  Operasional UMKM Terpadu
                </p>

                <h1 className="font-display mt-4 text-[34px] font-extrabold leading-[1.13] tracking-[-0.03em] text-[var(--on-surface)] sm:text-[46px]">
                  Jangan hanya mengelola bisnis. Biarkan AI membantu menjalankannya.
                </h1>

                <p className="mt-5 max-w-xl text-[16px] leading-[1.65] text-[var(--on-surface-variant)]">
                  Keloola menghubungkan stok, penjualan, pengadaan supplier, dan keuangan dalam
                  satu asisten operasional—dengan persetujuan akhir selalu di tangan pemilik.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button onClick={onEnterDemo} className="h-11 px-6 text-[14px]">
                    Coba Live Demo
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={onOpenAuth}
                    className="h-11 px-5 text-[14px]"
                  >
                    Masuk Akun
                  </Button>
                </div>
              </div>

              {/* Clean Minimal Vertical Summary Rail */}
              <div className="min-w-0 lg:col-span-5">
                <div className="rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface)] p-6">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--outline-variant)]">
                    <span className="font-display text-[13.5px] font-bold text-[var(--on-surface)]">
                      Kopi &amp; Roastery Nusantara
                    </span>
                    <span className="text-[11.5px] text-[var(--on-surface-variant)]">
                      Contoh Misi Harian
                    </span>
                  </div>

                  <div className="divide-y divide-[var(--outline-variant)]">
                    <div className="py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--on-surface-variant)]">
                        Stok Terdeteksi Menipis
                      </p>
                      <p className="mt-1 text-[14px] font-semibold text-[var(--on-surface)]">
                        Susu UHT Full Cream · Sisa 28 Liter
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-[var(--on-surface-variant)]">
                        Proyeksi kebutuhan 10 hari: 58 Liter
                      </p>
                    </div>

                    <div className="py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--on-surface-variant)]">
                        Supplier Terpilih
                      </p>
                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <p className="text-[14px] font-semibold text-[var(--on-surface)]">
                          CV Sumber Dairy Nusantara
                        </p>
                        <p className="font-mono-data text-[13.5px] font-bold text-[var(--primary)] shrink-0">
                          Rp 1.032.400
                        </p>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-[var(--on-surface-variant)]">
                        Harga terendah · Estimasi kirim 1 hari
                      </p>
                    </div>

                    <div className="pt-4 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--warning)]">
                        <ClipboardCheck className="size-4 shrink-0" />
                        Menunggu persetujuan pemilik
                      </span>
                      <span className="font-code text-[11px] text-[var(--outline)] shrink-0">
                        PO-1EY3
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities — Hairline 3-Column Editorial Band (Gray) */}
        <section
          id="kemampuan"
          className="border-b border-[var(--outline-variant)] bg-[var(--surface)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <h2 className="font-display max-w-lg text-[26px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[32px]">
              Satu tempat untuk menggerakkan operasional harian.
            </h2>

            <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--outline-variant)]">
              {CAPABILITIES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className={
                      idx === 0
                        ? "md:pr-8"
                        : idx === 1
                          ? "md:px-8"
                          : "md:pl-8"
                    }
                  >
                    <Icon className="size-5 text-[var(--primary)]" />
                    <h3 className="font-display mt-4 text-[16.5px] font-bold text-[var(--on-surface)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-[var(--on-surface-variant)]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow — Minimal 2x2 Hairline List (White) */}
        <section
          id="alur"
          className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="font-code text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--primary)]">
                  Cara Kerja
                </p>
                <h2 className="font-display mt-2.5 text-[26px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]">
                  Otomatis di belakang, tetap transparan di depan Anda.
                </h2>
              </div>

              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:col-span-8">
                {FLOW_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="border-t border-[var(--outline-variant)] pt-4"
                  >
                    <span className="font-code text-[12px] font-semibold text-[var(--primary)]">
                      {step.num}
                    </span>
                    <h3 className="font-display mt-2 text-[16px] font-bold text-[var(--on-surface)]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--on-surface-variant)]">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Owner Control + Closing CTA (Gray) */}
        <section id="kendali" className="bg-[var(--surface)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[var(--primary)]">
                  <ShieldCheck className="size-4" />
                  Kontrol Penuh Pemilik
                </div>
                <h2 className="font-display mt-2.5 text-[26px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[32px]">
                  Siap mencoba asisten operasional untuk bisnis Anda?
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--on-surface-variant)]">
                  Setiap pengiriman pesanan dan pembayaran selalu menunggu persetujuan Anda.
                  Masuk langsung ke workspace contoh tanpa perlu mendaftar.
                </p>

                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-[var(--on-surface-variant)]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-[var(--secondary)]" />
                    Akses demo 1-klik
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-[var(--secondary)]" />
                    Bisa ubah jumlah sebelum setujui PO
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button onClick={onEnterDemo} className="h-11 px-6 text-[14px]">
                  Buka Live Demo
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={onOpenAuth}
                  className="h-11 px-5 text-[14px]"
                >
                  Masuk Akun
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer (White) */}
      <footer className="border-t border-[var(--outline-variant)] bg-[var(--surface-card)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-[12.5px] text-[var(--on-surface-variant)] sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <KeloolaMark size="sm" />
            <span className="font-display font-bold text-[var(--on-surface)]">Keloola</span>
            <span>· Asisten AI Operasional Bisnis UMKM</span>
          </div>
          <span>© 2026 Keloola</span>
        </div>
      </footer>
    </div>
  );
}
