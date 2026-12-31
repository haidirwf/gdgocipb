import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  FileSearch,
  Lock,
  MessageSquareText,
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

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Instruksi & Deteksi Otomatis",
    desc: "Ketik kebutuhan operasional dengan bahasa sehari-hari atau jalankan saran otomatis saat stok menipis.",
  },
  {
    num: "02",
    title: "Analisis & Penyusunan Rencana",
    desc: "Asisten AI membaca posisi stok gudang, riwayat penjualan, dan daftar supplier bisnis Anda secara langsung.",
  },
  {
    num: "03",
    title: "Hitung Kebutuhan & Pilih Supplier",
    desc: "Sistem menghitung proyeksi kebutuhan stok, lalu membandingkan harga dan lama pengiriman tiap supplier.",
  },
  {
    num: "04",
    title: "Persetujuan Pemilik & Stok Sinkron",
    desc: "Anda meninjau draft pesanan dan menyetujuinya. Begitu barang diterima, stok gudang otomatis bertambah.",
  },
];

const CORE_MODULES = [
  {
    icon: Bot,
    title: "Asisten AI Operasional",
    desc: "Jalankan pekerjaan rutin lewat instruksi singkat—mulai dari cek stok, hitung belanja, hingga menyiapkan draft PO.",
  },
  {
    icon: ShieldCheck,
    title: "Persetujuan Pemilik yang Aman",
    desc: "Pengiriman pesanan ke supplier, pembayaran, dan koreksi stok besar selalu menunggu persetujuan Anda.",
  },
  {
    icon: Package,
    title: "Stok, Penjualan & Impor Excel",
    desc: "Catat penjualan harian atau impor file CSV/Excel dengan pemotongan stok otomatis dan riwayat keluar-masuk.",
  },
  {
    icon: Truck,
    title: "Pengadaan & Perbandingan Supplier",
    desc: "Bandingkan harga, minimal order, dan estimasi pengiriman antar supplier sebelum mengirim pesanan resmi.",
  },
  {
    icon: BarChart3,
    title: "Laporan Laba Rugi & Prediksi Stok",
    desc: "Pantau omzet, HPP, laba kotor, laba bersih, arus kas, serta peringatan produk yang hampir habis.",
  },
  {
    icon: FileSearch,
    title: "Riwayat Aktivitas & Hak Akses",
    desc: "Setiap tindakan asisten dan perubahan data tercatat rapi dengan pembagian peran Pemilik dan Staf.",
  },
];

const AUTO_ACTIONS = [
  "Memeriksa posisi stok aktual dan batas minimum tiap produk",
  "Membaca riwayat penjualan dan menghitung kebutuhan restok",
  "Mendeteksi produk hampir habis, kelebihan stok, atau mendekati kedaluwarsa",
  "Mencari dan membandingkan harga serta estimasi kirim antar supplier",
  "Menyiapkan draft Purchase Order dan ringkasan laporan laba rugi",
];

const APPROVAL_ACTIONS = [
  "Mengirim Purchase Order resmi ke supplier terpilih",
  "Mengonfirmasi pembayaran pembelian dan pengeluaran besar",
  "Melakukan penyesuaian stok manual di luar transaksi penjualan",
  "Mengubah jumlah pesanan atau mengganti supplier sebelum dikirim",
  "Rincian pesanan terkunci; bila angka berubah, wajib disetujui ulang",
];

export function LandingPage({ onEnterDemo, onOpenAuth }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--on-surface)] overflow-x-clip">
      {/* Sticky Minimal Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <KeloolaMark size="md" />
            <div className="leading-tight">
              <span className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)] block">
                Keloola
              </span>
              <span className="text-[11px] text-[var(--on-surface-variant)] hidden sm:block">
                Asisten AI Operasional Bisnis
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[var(--on-surface-variant)]">
            <a
              href="#cara-kerja"
              className="hover:text-[var(--on-surface)] motion-state"
            >
              Cara Kerja
            </a>
            <a
              href="#fitur"
              className="hover:text-[var(--on-surface)] motion-state"
            >
              Fitur Utama
            </a>
            <a
              href="#kontrol"
              className="hover:text-[var(--on-surface)] motion-state"
            >
              Kontrol Pemilik
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button variant="outline" size="sm" onClick={onOpenAuth}>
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
        {/* Hero Section */}
        <section className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
              {/* Left Copy */}
              <div className="min-w-0 w-full lg:col-span-6 flex flex-col gap-6">
                <p className="font-code text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)]">
                  Asisten Operasional untuk UMKM Indonesia
                </p>

                <h1 className="font-display text-[34px] font-extrabold leading-[1.14] tracking-[-0.03em] text-[var(--on-surface)] sm:text-[42px] lg:text-[46px]">
                  Jangan hanya mengelola bisnis. Biarkan AI membantu menjalankannya.
                </h1>

                <p className="text-[15.5px] leading-[1.65] text-[var(--on-surface-variant)] max-w-xl">
                  Keloola menyatukan pengelolaan stok, penjualan, pembelian ke supplier, dan
                  laporan keuangan dalam satu tempat. Asisten AI menganalisis kebutuhan dan
                  menyiapkan pesanan secara otomatis—sementara keputusan penting tetap di tangan
                  Anda.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button size="lg" onClick={onEnterDemo} className="h-11 px-6 text-[14px]">
                    Coba Live Demo (Tanpa Daftar)
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={onOpenAuth}
                    className="h-11 px-5 text-[14px]"
                  >
                    Masuk Akun
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-[12.5px] text-[var(--on-surface-variant)]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                    <span>Akses demo 1-klik</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                    <span>Stok & PO otomatis</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                    <span>Wajib izin pemilik</span>
                  </div>
                </div>
              </div>

              {/* Right Static Product Snapshot */}
              <div className="min-w-0 w-full lg:col-span-6">
                <div className="w-full min-w-0 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface)] p-5 sm:p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--outline-variant)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <Bot className="size-4 text-[var(--primary)] shrink-0" />
                      <span className="font-display text-[13.5px] font-bold text-[var(--on-surface)] truncate">
                        Alur Kerja Asisten Keloola
                      </span>
                    </div>
                    <span className="text-[11.5px] text-[var(--on-surface-variant)] shrink-0">
                      Kopi & Roastery Nusantara
                    </span>
                  </div>

                  {/* Step 1: Instruction */}
                  <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3.5 flex items-start gap-3">
                    <div className="size-8 rounded-[8px] bg-[var(--primary-container)] text-[var(--primary)] flex items-center justify-center shrink-0">
                      <MessageSquareText className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
                        Instruksi Pemilik
                      </p>
                      <p className="text-[13.5px] font-medium text-[var(--on-surface)] mt-0.5 leading-snug">
                        “Pastikan stok operasional aman untuk 10 hari ke depan dan carikan supplier
                        terbaik.”
                      </p>
                    </div>
                  </div>

                  {/* Step 2: Analysis */}
                  <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3.5 flex items-start gap-3">
                    <div className="size-8 rounded-[8px] bg-[#F0FDFA] text-[var(--secondary)] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
                        Analisis & Pilihan Supplier
                      </p>
                      <p className="text-[13px] text-[var(--on-surface)] mt-0.5 leading-snug">
                        3 produk terdeteksi di bawah batas aman. CV Sumber Dairy Nusantara dipilih
                        dengan harga terendah dan pengiriman 1 hari.
                      </p>
                    </div>
                  </div>

                  {/* Step 3: Owner Approval */}
                  <div className="rounded-[10px] border border-[#F59E0B]/45 bg-[var(--surface-card)] p-3.5 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--warning-container)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-warning-container)]">
                        <ClipboardCheck className="size-3.5 shrink-0" />
                        Menunggu Persetujuan Pemilik
                      </span>
                      <span className="font-code text-[11px] text-[var(--outline)]">
                        PO-20261231-1EY3
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[13.5px] font-bold text-[var(--on-surface)]">
                        Susu UHT Full Cream · 58 Liter
                      </p>
                      <p className="font-mono-data text-[14px] font-extrabold text-[var(--primary)]">
                        Rp 1.032.400
                      </p>
                    </div>
                    <p className="text-[12px] text-[var(--on-surface-variant)] flex items-center gap-1.5">
                      <Lock className="size-3.5 text-[var(--secondary)] shrink-0" />
                      Pesanan baru dikirim ke supplier setelah disetujui pemilik.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Key Proof Strip */}
        <section className="border-b border-[var(--outline-variant)] bg-[var(--surface)]">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {[
                {
                  metric: "Terpadu",
                  label: "Satu Pusat Kendali",
                  sub: "Stok, penjualan, PO, & keuangan",
                },
                {
                  metric: "Akurat",
                  label: "Berbasis Data Nyata",
                  sub: "Prediksi stok dari histori jual",
                },
                {
                  metric: "Aman",
                  label: "Kendali Penuh Pemilik",
                  sub: "Pesanan & bayar wajib izin Anda",
                },
                {
                  metric: "1-Klik",
                  label: "Langsung Coba Demo",
                  sub: "Tanpa perlu daftar akun dulu",
                },
              ].map((item) => (
                <div key={item.label} className="flex flex-col gap-0.5">
                  <p className="font-display text-[22px] sm:text-[24px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)]">
                    {item.metric}
                  </p>
                  <p className="text-[13.5px] font-semibold text-[var(--on-surface)]">
                    {item.label}
                  </p>
                  <p className="text-[12px] text-[var(--on-surface-variant)]">{item.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="cara-kerja" className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="font-code text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)] mb-2">
                Cara Kerja
              </p>
              <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)]">
                Dari instruksi singkat ke eksekusi operasional yang aman
              </h2>
              <p className="text-[15px] text-[var(--on-surface-variant)] mt-2.5 leading-relaxed">
                Bukan sekadar obrolan biasa. Keloola menerjemahkan kebutuhan bisnis Anda menjadi
                langkah kerja nyata dan selalu meminta izin sebelum pesanan dikirim.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] p-5 flex flex-col gap-3"
                >
                  <span className="font-code text-[12px] font-bold text-[var(--primary)] bg-[var(--primary-container)] w-fit px-2 py-0.5 rounded-[6px]">
                    {step.num}
                  </span>
                  <h3 className="font-display text-[16px] font-bold text-[var(--on-surface)] leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-[var(--on-surface-variant)]">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Modules Grid */}
        <section id="fitur" className="border-b border-[var(--outline-variant)] bg-[var(--surface)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="font-code text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)] mb-2">
                Fitur Utama
              </p>
              <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)]">
                Seluruh modul operasional UMKM dalam satu sistem terhubung
              </h2>
              <p className="text-[15px] text-[var(--on-surface-variant)] mt-2.5 leading-relaxed">
                Dirancang khusus untuk bisnis berbasis persediaan—kedai kopi, F&B, ritel, hingga
                distributor skala kecil dan menengah.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.title}
                    className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-5 flex flex-col gap-3"
                  >
                    <div className="size-9 rounded-[9px] bg-[var(--primary-container)] text-[var(--primary)] flex items-center justify-center">
                      <Icon className="size-4.5" />
                    </div>
                    <h3 className="font-display text-[16px] font-bold text-[var(--on-surface)]">
                      {mod.title}
                    </h3>
                    <p className="text-[13.5px] leading-relaxed text-[var(--on-surface-variant)]">
                      {mod.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Owner Control Section */}
        <section id="kontrol" className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="font-code text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)] mb-2">
                Kontrol Pemilik
              </p>
              <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)]">
                Bekerja otomatis, tetap dalam kendali penuh Anda
              </h2>
              <p className="text-[15px] text-[var(--on-surface-variant)] mt-2.5 leading-relaxed">
                Keloola memisahkan tugas rutin dan keputusan penting, sehingga bisnis berjalan
                cepat tanpa pernah mengeluarkan biaya di luar izin pemilik.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Automatic Tier */}
              <div className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--outline-variant)]">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="size-5 text-[var(--secondary)]" />
                    <h3 className="font-display text-[17px] font-bold text-[var(--on-surface)]">
                      Dijalankan Otomatis oleh AI
                    </h3>
                  </div>
                  <span className="rounded-[6px] bg-[#F0FDFA] border border-[#0D9488]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#003732]">
                    Tugas Rutin
                  </span>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {AUTO_ACTIONS.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[13.5px] text-[var(--on-surface)]"
                    >
                      <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Owner Approval Tier */}
              <div className="rounded-[12px] border border-[#F59E0B]/45 bg-[var(--surface)] p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--outline-variant)]">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="size-5 text-[var(--warning)]" />
                    <h3 className="font-display text-[17px] font-bold text-[var(--on-surface)]">
                      Wajib Persetujuan Pemilik
                    </h3>
                  </div>
                  <span className="rounded-[6px] bg-[var(--warning-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--on-warning-container)]">
                    Keputusan Penting
                  </span>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {APPROVAL_ACTIONS.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[13.5px] text-[var(--on-surface)]"
                    >
                      <Lock className="size-4 text-[var(--warning)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="bg-[var(--surface)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="rounded-[16px] border border-[var(--outline-variant)] bg-[#0B1C30] px-6 py-12 sm:px-12 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-xl flex flex-col gap-3">
                <h2 className="font-display text-[24px] sm:text-[32px] font-extrabold leading-[1.22] tracking-[-0.02em] text-white">
                  Coba langsung asisten operasional Keloola sekarang
                </h2>
                <p className="text-[14.5px] leading-relaxed text-[#CBD5E1]">
                  Masuk ke workspace demo Kopi & Roastery Nusantara tanpa perlu registrasi,
                  jalankan rencana pengadaan 10 hari, dan lihat proses persetujuan pesanan secara
                  langsung.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button
                  size="lg"
                  onClick={onEnterDemo}
                  className="h-11 px-6 bg-[var(--primary)] hover:bg-[#1D4ED8] text-white"
                >
                  Coba Live Demo
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={onOpenAuth}
                  className="h-11 px-5 border-white/25 bg-transparent text-white hover:bg-white/10"
                >
                  Masuk Akun
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[var(--outline-variant)] bg-[var(--surface-card)]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-[var(--on-surface-variant)]">
          <div className="flex items-center gap-2.5">
            <KeloolaMark size="sm" />
            <span className="font-display font-bold text-[var(--on-surface)]">Keloola</span>
            <span>· Asisten AI Operasional Bisnis UMKM</span>
          </div>
          <p>© 2026 Keloola. Semua hak dilindungi.</p>
        </div>
      </footer>
    </div>
  );
}
