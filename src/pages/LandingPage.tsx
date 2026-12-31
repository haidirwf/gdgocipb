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

const FEATURES = [
  {
    icon: Package,
    title: "Pantau Stok & Prediksi Habis",
    desc: "Baca posisi stok dan riwayat penjualan harian untuk menghitung kebutuhan restok sebelum produk kehabisan.",
  },
  {
    icon: Truck,
    title: "Bandingkan Supplier & Draft PO",
    desc: "Temukan harga dan estimasi kirim terbaik antar supplier, lalu siapkan draft Purchase Order secara otomatis.",
  },
  {
    icon: BarChart3,
    title: "Laba Rugi & Arus Kas Real-Time",
    desc: "Pantau omzet, HPP, laba bersih, dan mutasi stok yang langsung terbarui setiap transaksi dan penerimaan barang.",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Tulis instruksi singkat",
    desc: "Ketik kebutuhan operasional dalam bahasa sehari-hari seperti berbicara ke asisten bisnis Anda.",
  },
  {
    num: "02",
    title: "Asisten cek data & susun draf",
    desc: "Keloola memeriksa stok, menghitung kebutuhan, membandingkan supplier, dan menyiapkan draft PO.",
  },
  {
    num: "03",
    title: "Berhenti di Persetujuan Pemilik",
    desc: "Tidak ada pesanan atau pembayaran yang dikirim tanpa izin Anda. Ubah jumlah atau supplier sebelum setujui.",
  },
  {
    num: "04",
    title: "Pesanan terkirim & stok sinkron",
    desc: "Begitu disetujui dan barang diterima, stok gudang dan laporan keuangan otomatis diperbarui.",
  },
];

export function LandingPage({ onEnterDemo, onOpenAuth }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[var(--surface-card)] text-[var(--on-surface)] overflow-x-clip">
      {/* Minimal Editorial Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <KeloolaMark size="md" />
            <span className="font-display text-[18px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)]">
              Keloola
            </span>
          </a>

          <nav
            aria-label="Navigasi beranda"
            className="hidden items-center gap-7 text-[13px] font-medium text-[var(--on-surface-variant)] md:flex"
          >
            <a href="#fitur" className="motion-state hover:text-[var(--on-surface)]">
              Fitur
            </a>
            <a href="#cara-kerja" className="motion-state hover:text-[var(--on-surface)]">
              Cara Kerja
            </a>
            <a href="#kontrol" className="motion-state hover:text-[var(--on-surface)]">
              Kontrol Pemilik
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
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
        {/* Centered Editorial Hero */}
        <section className="mx-auto max-w-[1120px] px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
          <div className="mx-auto max-w-[740px] text-center">
            <p className="font-code text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--primary)]">
              Asisten Operasional AI untuk UMKM Indonesia
            </p>

            <h1 className="font-display mt-4 text-[34px] font-extrabold leading-[1.13] tracking-[-0.025em] text-[var(--on-surface)] sm:text-[50px]">
              Urus stok, supplier, dan pengadaan{" "}
              <span className="text-[var(--primary)]">dalam satu kendali.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-[580px] text-[15.5px] leading-relaxed text-[var(--on-surface-variant)] sm:text-[17px]">
              Biarkan asisten AI membaca posisi stok, membandingkan harga supplier, dan menyiapkan
              Purchase Order—tetap dengan{" "}
              <strong className="font-semibold text-[var(--on-surface)]">
                persetujuan akhir di tangan Anda
              </strong>
              .
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button onClick={onEnterDemo} className="min-h-[46px] px-6 text-[14.5px]">
                Buka Dashboard Demo
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                onClick={onOpenAuth}
                className="min-h-[46px] px-6 text-[14.5px]"
              >
                Masuk / Daftar Akun
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-[var(--on-surface-variant)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                Demo 1-klik tanpa daftar
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                Stok, PO, &amp; Laba Rugi terhubung
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                100% kendali di tangan pemilik
              </span>
            </div>
          </div>

          {/* Static 2-Card Product Showcase */}
          <div className="mx-auto mt-12 max-w-[920px] rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface)] p-4 sm:p-6">
            <div className="grid gap-4 md:grid-cols-12">
              {/* Left Static Approval Preview */}
              <div className="min-w-0 rounded-[12px] border border-[#F59E0B]/40 bg-[var(--surface-card)] p-5 md:col-span-7 flex flex-col justify-between">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display text-[14px] font-bold text-[var(--on-surface)]">
                      Perlu persetujuan Anda
                    </div>
                    <div className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
                      Pesanan belum dikirim. Periksa jumlah dan nominal lalu setujui.
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--warning-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--on-warning-container)] shrink-0">
                    <ClipboardCheck className="size-3" />
                    Menunggu Izin
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 text-[12px]">
                  <div className="min-w-0">
                    <div className="text-[var(--on-surface-variant)]">Produk</div>
                    <div className="mt-0.5 font-semibold text-[var(--on-surface)] truncate">
                      Susu UHT 1L
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[var(--on-surface-variant)]">Jumlah</div>
                    <div className="mt-0.5 font-semibold text-[var(--on-surface)] font-mono-data">
                      58 Liter
                    </div>
                  </div>
                  <div className="min-w-0 text-right">
                    <div className="text-[var(--on-surface-variant)]">Total PO</div>
                    <div className="font-display mt-0.5 text-[13.5px] font-bold text-[var(--primary)] font-mono-data">
                      Rp 1.032.400
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--outline-variant)] pt-3 text-[11.5px] text-[var(--on-surface-variant)]">
                  <span className="truncate">CV Sumber Dairy Nusantara · Kirim 1 hari</span>
                  <span className="font-code font-medium shrink-0">PO-20261231-1EY3</span>
                </div>
              </div>

              {/* Right Static Step Summary */}
              <div className="min-w-0 rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-5 md:col-span-5">
                <div className="font-display text-[14px] font-bold text-[var(--on-surface)]">
                  Ringkasan Langkah Asisten
                </div>
                <ol className="mt-4 space-y-3 text-[12px]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--secondary)]" />
                    <div>
                      <div className="font-semibold text-[var(--on-surface)]">
                        Membaca stok &amp; histori penjualan
                      </div>
                      <div className="text-[var(--on-surface-variant)]">
                        3 produk di bawah batas aman ditemukan
                      </div>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--secondary)]" />
                    <div>
                      <div className="font-semibold text-[var(--on-surface)]">
                        Membandingkan harga supplier
                      </div>
                      <div className="text-[var(--on-surface-variant)]">
                        Hemat Rp 75.400 dengan pengiriman 1 hari
                      </div>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-[var(--warning)]" />
                    <div>
                      <div className="font-semibold text-[var(--warning)]">
                        Menunggu persetujuan pemilik
                      </div>
                      <div className="text-[var(--on-surface-variant)]">
                        Draft PO siap ditinjau sebelum dikirim
                      </div>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Column Features Section */}
        <section
          id="fitur"
          className="border-y border-[var(--outline-variant)] bg-[var(--surface)] py-16"
        >
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
            <div className="max-w-[540px]">
              <h2 className="font-display text-[24px] font-bold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]">
                Dirancang khusus untuk operasional UMKM berbasis stok.
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--on-surface-variant)]">
                Bukan sekadar obrolan teks—setiap instruksi terhubung langsung ke stok gudang,
                daftar supplier, dan laporan keuangan Anda.
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-6"
                  >
                    <div className="inline-flex size-10 items-center justify-center rounded-[10px] bg-[var(--primary-container)] text-[var(--primary)]">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="font-display mt-4 text-[16px] font-bold text-[var(--on-surface)]">
                      {f.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--on-surface-variant)]">
                      {f.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4-Step Workflow Section */}
        <section
          id="cara-kerja"
          className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6"
        >
          <div className="max-w-[560px]">
            <h2 className="font-display text-[24px] font-bold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[30px]">
              Dari stok menipis sampai barang diterima, dalam 4 langkah jelas.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-5"
              >
                <div className="font-code text-[12px] font-semibold text-[var(--primary)]">
                  LANGKAH {step.num}
                </div>
                <h3 className="font-display mt-2 text-[15.5px] font-bold leading-snug text-[var(--on-surface)]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--on-surface-variant)]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Owner Control Guarantee Banner */}
        <section
          id="kontrol"
          className="mx-auto max-w-[1120px] px-4 pb-20 sm:px-6"
        >
          <div className="flex flex-col items-start justify-between gap-6 rounded-[16px] border border-[#BFDBFE] bg-[var(--primary-container)]/65 p-7 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-[600px]">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--primary)]">
                <ShieldCheck className="size-4" />
                KENDALI PENUH PEMILIK
              </div>
              <h2 className="font-display mt-2 text-[22px] font-bold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)] sm:text-[26px]">
                Asisten yang bekerja cepat, keputusan akhir tetap milik Anda.
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--on-surface-variant)]">
                Coba langsung dengan data bisnis contoh Kopi &amp; Roastery Nusantara tanpa perlu
                registrasi atau formulir panjang.
              </p>
            </div>
            <Button
              onClick={onEnterDemo}
              className="min-h-[46px] shrink-0 px-6 text-[14.5px]"
            >
              Mulai Demo Sekarang
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[var(--outline-variant)] bg-[var(--surface)] py-6">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-2 px-4 text-[12px] text-[var(--on-surface-variant)] sm:px-6">
          <span>
            © 2026 <strong className="text-[var(--on-surface)]">Keloola</strong> · Asisten AI
            Operasional Bisnis UMKM
          </span>
          <span>Kopi &amp; Roastery Nusantara (Data Demo)</span>
        </div>
      </footer>
    </div>
  );
}
