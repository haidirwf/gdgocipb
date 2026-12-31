import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Database,
  FileSearch,
  Lock,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LandingPageProps {
  onEnterDemo: () => void;
  onOpenAuth: () => void;
}

type PreviewTab = "tools" | "compare" | "hitl";

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Instruksi & Deteksi Proaktif",
    desc: "Ketik target operasional dalam bahasa natural atau jalankan misi dari deteksi stok kritis otomatis.",
  },
  {
    num: "02",
    title: "Rencana & Tool Calling",
    desc: "Gemini 3.5 Flash-Lite menyusun langkah kerja dan mengeksekusi tool backend PostgreSQL secara terukur.",
  },
  {
    num: "03",
    title: "Forecast & Komparasi Supplier",
    desc: "Engine deterministik menghitung proyeksi demand, lalu membandingkan harga dan lead time supplier.",
  },
  {
    num: "04",
    title: "Otorisasi HITL & Sinkron Stok",
    desc: "Owner meninjau draft PO dengan hash integritas. Begitu barang diterima, stok diperbarui secara atomik.",
  },
];

const CORE_MODULES = [
  {
    icon: Bot,
    title: "AI Agent & Tool Calling",
    desc: "Menjalankan 15 tool backend tervalidasi mulai dari cek stok, forecast demand, hingga penyusunan draft PO.",
  },
  {
    icon: ShieldCheck,
    title: "Gerbang HITL & Anti-Tamper",
    desc: "Setiap PO, pembayaran, dan koreksi besar dikunci hash integritas payload dan wajib disetujui Owner.",
  },
  {
    icon: Package,
    title: "Stok, Penjualan & Impor CSV",
    desc: "Catat penjualan manual atau impor CSV/Excel dengan pemotongan stok otomatis dan buku mutasi lengkap.",
  },
  {
    icon: Truck,
    title: "Pengadaan & Komparasi Supplier",
    desc: "Bandingkan harga, MOQ, dan estimasi kirim antar supplier sebelum mengirim Purchase Order resmi.",
  },
  {
    icon: BarChart3,
    title: "Laba Rugi & Forecast Deterministik",
    desc: "Pisahkan pendapatan, HPP (COGS), laba kotor, laba bersih, arus kas, dan prediksi hari habis stok.",
  },
  {
    icon: FileSearch,
    title: "Jejak Audit & RBAC",
    desc: "Setiap pemanggilan tool, payload JSON, latensi, dan hak akses Owner vs Staff terekam permanen.",
  },
];

const AUTO_ACTIONS = [
  "Membaca posisi stok aktual & batas minimum SKU",
  "Mengambil histori penjualan & menghitung proyeksi demand",
  "Mendeteksi risiko stockout, overstock, dan mendekati kedaluwarsa",
  "Mencari & membandingkan penawaran harga serta lead time supplier",
  "Menyusun draft Purchase Order & laporan laba rugi (P&L)",
];

const HITL_ACTIONS = [
  "Mengirim Purchase Order final ke supplier terpilih",
  "Konfirmasi pembayaran pembelian & pengeluaran besar",
  "Penyesuaian jumlah stok sensitif di luar transaksi normal",
  "Mengubah kuantitas atau mengganti supplier sebelum eksekusi",
  "Setiap otorisasi terikat SHA Payload Hash & Idempotency Key",
];

export function LandingPage({ onEnterDemo, onOpenAuth }: LandingPageProps) {
  const [previewTab, setPreviewTab] = useState<PreviewTab>("hitl");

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
                AI Business Operations Assistant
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
              href="#keamanan"
              className="hover:text-[var(--on-surface)] motion-state"
            >
              Keamanan HITL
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
                  Agentic Operations untuk UMKM Indonesia
                </p>

                <h1 className="font-display text-[34px] font-extrabold leading-[1.14] tracking-[-0.03em] text-[var(--on-surface)] sm:text-[42px] lg:text-[46px]">
                  Jangan hanya mengelola bisnis. Biarkan AI Agent membantu menjalankannya.
                </h1>

                <p className="text-[15.5px] leading-[1.65] text-[var(--on-surface-variant)] max-w-xl">
                  Keloola menyatukan inventaris, penjualan, pengadaan supplier, dan analisis
                  keuangan dalam satu kendali AI Agent. Agent menganalisis kebutuhan dan
                  menyiapkan eksekusi secara otonom—sementara keputusan kritis tetap berada di
                  tangan Owner.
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
                    Masuk Akun Supabase
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-[12.5px] text-[var(--on-surface-variant)]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                    <span>Akses demo 1-klik</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                    <span>15 tool backend nyata</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                    <span>Otorisasi HITL wajib</span>
                  </div>
                </div>
              </div>

              {/* Right Interactive Product Preview */}
              <div className="min-w-0 w-full lg:col-span-6">
                <div className="w-full min-w-0 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface)] overflow-hidden">
                  {/* Mock Window Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--outline-variant)] bg-[var(--surface-card)] px-3.5 sm:px-4 py-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Bot className="size-4 text-[var(--primary)] shrink-0" />
                      <span className="font-display text-[12.5px] sm:text-[13px] font-bold text-[var(--on-surface)] truncate">
                        Misi: Amankan stok 10 hari ke depan
                      </span>
                    </div>
                    <span className="font-code text-[10.5px] sm:text-[11px] font-medium text-[var(--on-surface-variant)] shrink-0">
                      gemini-3.5-flash-lite
                    </span>
                  </div>

                  {/* Preview Step Switcher */}
                  <div className="grid grid-cols-3 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
                    {(
                      [
                        { id: "tools", label: "1. Tool Calling" },
                        { id: "compare", label: "2. Komparasi" },
                        { id: "hitl", label: "3. Gerbang HITL" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className={cn(
                          "min-w-0 px-1.5 sm:px-3 py-2.5 text-[11px] sm:text-[12px] font-semibold border-b-2 motion-state cursor-pointer text-center truncate",
                          previewTab === tab.id
                            ? "border-[var(--primary)] text-[var(--primary)] bg-[var(--primary-container)]/40"
                            : "border-transparent text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Preview Body */}
                  <div className="p-4 sm:p-5 min-h-[296px] flex flex-col justify-between gap-4">
                    {previewTab === "tools" && (
                      <div className="flex flex-col gap-2.5">
                        <p className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
                          Eksekusi Tool Backend Terverifikasi (4 langkah selesai)
                        </p>
                        {[
                          {
                            fn: "get_inventory()",
                            detail: "8 SKU aktif dibaca · 3 SKU di bawah safety stock",
                            ms: "42 ms",
                          },
                          {
                            fn: "calculate_demand(days=10)",
                            detail: "Susu UHT butuh 58 L · Arabika Gayo butuh 22 kg",
                            ms: "38 ms",
                          },
                          {
                            fn: "compare_quotations()",
                            detail: "CV Sumber Dairy Nusantara unggul harga & lead time 1 hari",
                            ms: "51 ms",
                          },
                          {
                            fn: "create_purchase_order()",
                            detail: "Draft PO-20261231-1EY3 dibuat · Menunggu Owner",
                            ms: "64 ms",
                          },
                        ].map((item) => (
                          <div
                            key={item.fn}
                            className="flex items-start justify-between gap-3 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="size-3.5 text-[var(--secondary)] shrink-0" />
                                <span className="font-code text-[12px] font-semibold text-[var(--primary)]">
                                  {item.fn}
                                </span>
                              </div>
                              <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5 pl-5.5">
                                {item.detail}
                              </p>
                            </div>
                            <span className="font-code text-[11px] text-[var(--outline)] shrink-0">
                              {item.ms}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {previewTab === "compare" && (
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12.5px] font-bold text-[var(--on-surface)]">
                            Komparasi Supplier · Susu UHT Full Cream (58 L)
                          </p>
                          <span className="rounded-[6px] bg-[#F0FDFA] border border-[#0D9488]/25 px-2 py-0.5 text-[11px] font-semibold text-[#003732]">
                            Hemat Rp 75.400
                          </span>
                        </div>
                        <div className="flex flex-col gap-2">
                          {[
                            {
                              name: "CV Sumber Dairy Nusantara",
                              price: "Rp 17.800 / L",
                              lead: "1 hari",
                              total: "Rp 1.032.400",
                              recommended: true,
                            },
                            {
                              name: "PT Distribusi Pangan Segar",
                              price: "Rp 19.100 / L",
                              lead: "2 hari",
                              total: "Rp 1.107.800",
                              recommended: false,
                            },
                            {
                              name: "UD Mitra Barista Jakarta",
                              price: "Rp 18.600 / L",
                              lead: "3 hari",
                              total: "Rp 1.078.800",
                              recommended: false,
                            },
                          ].map((sup) => (
                            <div
                              key={sup.name}
                              className={cn(
                                "rounded-[10px] border px-3.5 py-2.5 flex items-center justify-between gap-3",
                                sup.recommended
                                  ? "border-[var(--primary)] bg-[var(--primary-container)]/40"
                                  : "border-[var(--outline-variant)] bg-[var(--surface-card)]"
                              )}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-[13px] font-semibold text-[var(--on-surface)] truncate">
                                    {sup.name}
                                  </p>
                                  {sup.recommended && (
                                    <span className="rounded-[5px] bg-[var(--primary)] px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                                      Terbaik
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11.5px] text-[var(--on-surface-variant)] font-mono-data mt-0.5">
                                  {sup.price} · Lead time {sup.lead}
                                </p>
                              </div>
                              <p className="font-mono-data text-[13px] font-bold text-[var(--on-surface)] shrink-0">
                                {sup.total}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {previewTab === "hitl" && (
                      <div className="rounded-[10px] border border-[#F59E0B]/45 bg-[var(--surface-card)] p-3.5 sm:p-4 flex flex-col gap-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--warning-container)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-warning-container)]">
                              <ClipboardCheck className="size-3.5 shrink-0" />
                              Menunggu Persetujuan Owner
                            </span>
                            <p className="font-display text-[14.5px] sm:text-[15px] font-bold leading-snug text-[var(--on-surface)] mt-2">
                              Kirim Purchase Order · CV Sumber Dairy Nusantara
                            </p>
                          </div>
                          <span className="font-code text-[11px] text-[var(--outline)] shrink-0">
                            PO-20261231-1EY3
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5 text-[11.5px] sm:text-[12px]">
                          <div className="min-w-0">
                            <p className="text-[10.5px] sm:text-[11px] text-[var(--on-surface-variant)]">Item</p>
                            <p className="font-semibold text-[var(--on-surface)] truncate">
                              Susu UHT 1L
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10.5px] sm:text-[11px] text-[var(--on-surface-variant)]">Kuantitas</p>
                            <p className="font-mono-data font-bold text-[var(--on-surface)] truncate">
                              58 Liter
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10.5px] sm:text-[11px] text-[var(--on-surface-variant)]">Total PO</p>
                            <p className="font-mono-data font-bold text-[var(--primary)] truncate">
                              Rp 1.032.400
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--on-surface-variant)]">
                          <span className="flex items-center gap-1.5 font-code">
                            <Lock className="size-3 text-[var(--secondary)] shrink-0" />
                            SHA-9F4C2A1E · Terkunci
                          </span>
                          <span>Role: Owner</span>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <Button size="sm" className="flex-1" onClick={onEnterDemo}>
                            <Check className="size-3.5" />
                            Coba Setujui di Demo Live
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--on-surface-variant)] border-t border-[var(--outline-variant)] pt-3">
                      <span className="truncate">Workspace demo: Kopi & Roastery Nusantara</span>
                      <button
                        type="button"
                        onClick={onEnterDemo}
                        className="font-semibold text-[var(--primary)] hover:underline cursor-pointer shrink-0"
                      >
                        Buka workspace penuh →
                      </button>
                    </div>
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
                  metric: "15 Tool",
                  label: "Backend Tervalidasi",
                  sub: "Aksi nyata ke PostgreSQL",
                },
                {
                  metric: "100%",
                  label: "Kalkulasi Deterministik",
                  sub: "Forecast & P&L bebas halusinasi",
                },
                {
                  metric: "4 Lapis",
                  label: "Proteksi HITL",
                  sub: "RBAC, Hash, Expiry, Idempotency",
                },
                {
                  metric: "1-Klik",
                  label: "Tanpa Hambatan Login",
                  sub: "Langsung uji alur penuh",
                },
              ].map((item) => (
                <div key={item.label} className="flex flex-col gap-0.5">
                  <p className="font-display text-[24px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)] font-mono-data">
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

        {/* How It Works — 4 Pillars */}
        <section id="cara-kerja" className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="font-code text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)] mb-2">
                Cara Kerja
              </p>
              <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)]">
                Dari instruksi bahasa natural ke eksekusi operasional yang aman
              </h2>
              <p className="text-[15px] text-[var(--on-surface-variant)] mt-2.5 leading-relaxed">
                Bukan sekadar chatbot penjawab teks. Keloola menguraikan tujuan bisnis menjadi
                rangkaian tool backend dan meminta otorisasi sebelum komitmen eksternal dikirim.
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

        {/* Human-in-the-Loop Governance Section */}
        <section id="keamanan" className="border-b border-[var(--outline-variant)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="font-code text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--primary)] mb-2">
                Tata Kelola & Human-in-the-Loop
              </p>
              <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[var(--on-surface)]">
                Otonomi cerdas dengan batas kendali yang tegas
              </h2>
              <p className="text-[15px] text-[var(--on-surface-variant)] mt-2.5 leading-relaxed">
                Keloola memisahkan tindakan berdasarkan tingkat risiko sehingga AI bekerja cepat
                tanpa pernah mengeluarkan uang atau komitmen tanpa izin pemilik usaha.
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
                    Risiko Rendah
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

              {/* HITL Tier */}
              <div className="rounded-[12px] border border-[#F59E0B]/45 bg-[var(--surface)] p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--outline-variant)]">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="size-5 text-[var(--warning)]" />
                    <h3 className="font-display text-[17px] font-bold text-[var(--on-surface)]">
                      Wajib Persetujuan Owner
                    </h3>
                  </div>
                  <span className="rounded-[6px] bg-[var(--warning-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--on-warning-container)]">
                    Risiko Tinggi
                  </span>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {HITL_ACTIONS.map((item) => (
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

            {/* Tech Stack Strip */}
            <div className="mt-8 rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-[12.5px] text-[var(--on-surface-variant)]">
              <div className="flex items-center gap-2 font-semibold text-[var(--on-surface)]">
                <Database className="size-4 text-[var(--primary)]" />
                <span>Arsitektur Produksi:</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-code text-[12px]">
                <span>Google Gemini 3.5 Flash-Lite</span>
                <span>Supabase PostgreSQL + RLS</span>
                <span>Edge Functions Orchestrator</span>
                <span>React + TypeScript</span>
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
                  Uji langsung AI Agent operasional Keloola sekarang
                </h2>
                <p className="text-[14.5px] leading-relaxed text-[#CBD5E1]">
                  Masuk ke workspace demo Kopi & Roastery Nusantara tanpa perlu registrasi,
                  jalankan misi pengadaan 10 hari, dan lihat cara kerja Human-in-the-Loop secara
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
            <span>· Your AI Business Operations Assistant</span>
          </div>
          <p>GDGoC IPB Tech League 2026 · Agentic Era: Human-AI Collaboration</p>
        </div>
      </footer>
    </div>
  );
}
