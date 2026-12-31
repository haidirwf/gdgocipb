<div align="center">
  <img src="public/favicon.svg" alt="Keloola Logo" width="84" height="84" />

  # Keloola
  ### Asisten AI Operasional Bisnis untuk UMKM Berbasis Persediaan

  [![Version](https://img.shields.io/badge/version-1.0.0-2563EB.svg)](package.json)
  [![GDGoC IPB Tech League 2026](https://img.shields.io/badge/Tech_League-2026_GDGoC_IPB-2563EB.svg)](PRD.md)
  [![React 19](https://img.shields.io/badge/React-19.1-61DAFB?style=flat&logo=react)](https://react.dev/)
  [![Vite 6](https://img.shields.io/badge/Vite-6.3-646CFF?style=flat&logo=vite)](https://vitejs.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
  [![Framer Motion](https://img.shields.io/badge/Framer_Motion-Animated_UI-0055FF?style=flat&logo=framer)](https://www.framer.com/motion/)
  [![Google Gemini](https://img.shields.io/badge/Google_Gemini-3.5_Flash--Lite-4285F4?style=flat&logo=google)](https://ai.google.dev/)
  [![Supabase](https://img.shields.io/badge/Supabase-DB_%26_Edge_Functions-3ECF8E?style=flat&logo=supabase)](https://supabase.com/)

</div>

<br />

**Keloola** adalah platform **Agentic AI** yang membantu pemilik UMKM berbasis persediaan (*inventory-based SMEs*) mengelola stok, penjualan, pengadaan supplier, dan laporan keuangan dalam satu pusat kendali. Melalui instruksi bahasa natural, asisten AI memeriksa data nyata, menghitung proyeksi kebutuhan secara deterministik, membandingkan penawaran supplier, menyusun draft Purchase Order (PO), dan selalu berhenti di **Gerbang Persetujuan Pemilik (*Human-in-the-Loop*)** sebelum komitmen eksternal atau transaksi penting dijalankan.

Proyek ini dibuat untuk **Tech League 2026 — GDG on Campus IPB University** (Cabang *Software Development*, tema *"Agentic Era: Human-AI Collaboration in the Digital Economy"*).

---

## Daftar Isi

1. [Latar Belakang & Tujuan](#-latar-belakang--tujuan)
2. [Fitur Utama](#-fitur-utama)
3. [Arsitektur Agentic AI & Alur Data](#-arsitektur-agentic-ai--alur-data)
4. [Aturan Keamanan & Persetujuan Pemilik](#-aturan-keamanan--persetujuan-pemilik)
5. [Standar Desain UI/UX](#-standar-desain-uiux)
6. [Peta Rute & Navigasi Aplikasi](#-peta-rute--navigasi-aplikasi)
7. [Teknologi & Dependensi](#-teknologi--dependensi)
8. [Panduan Instalasi & Menjalankan Lokal](#-panduan-instalasi--menjalankan-lokal)
9. [Konfigurasi Environment & Database Supabase](#-konfigurasi-environment--database-supabase)
10. [Struktur Direktori Proyek](#-struktur-direktori-proyek)
11. [Akses Demo & Dokumentasi Terkait](#-akses-demo--dokumentasi-terkait)

---

## 📖 Latar Belakang & Tujuan

Pelaku UMKM berbasis persediaan (kedai kopi, F&B, ritel, hingga distributor skala kecil) umumnya masih mengelola operasional secara terpisah menggunakan spreadsheet, catatan manual, dan chat supplier satu per satu. Akibatnya, pemilik bisnis rentan kehabisan stok bahan utama, salah memilih harga supplier, dan sulit melihat kondisi laba bersih secara tepat waktu.

**Keloola** menjawab masalah tersebut lewat tiga pendekatan utama:
- **Otomasi Berbasis Data Nyata:** Asisten AI terhubung langsung ke posisi stok, riwayat transaksi, dan katalog supplier—bukan sekadar chatbot penjawab teks.
- **Perhitungan Deterministik:** Prediksi kebutuhan stok, pemeringkatan skor supplier, pemotongan stok atomik, dan laporan laba rugi dihitung oleh logika backend deterministik agar bebas halusinasi.
- **Kolaborasi Manusia & AI (*Human-in-the-Loop*):** Pekerjaan rutin dikerjakan otomatis oleh AI, sementara keputusan berisiko tinggi (pengiriman PO, pembayaran, koreksi stok besar) tetap menunggu persetujuan pemilik.

---

## ⚡ Fitur Utama

### 1. Landing Page Editorial (`/`)
- Memperkenalkan proposisi nilai Keloola dengan bahasa operasional UMKM yang ramah, alur kerja 4 langkah, serta tombol **Buka Dashboard Demo** 1-klik tanpa hambatan registrasi.

### 2. AI Agent Workspace & Konteks Percakapan (`/app` → *AI Agent*)
- Deteksi proaktif otomatis untuk SKU di bawah batas minimum, antrean draft PO, dan pengiriman yang siap diterima.
- 4 blueprint misi siap klik (*Otomasi Restock 10 Hari*, *Audit Kesehatan Stok*, *Laporan Laba Rugi & Kas*, *Lacak Pengiriman & PO Aktif*).
- Mendukung **balasan lanjutan berkonteks** (`conversation_history`): saat asisten menawarkan tindak lanjut, balasan singkat seperti *"iya"*, *"oke"*, atau *"lanjut"* langsung mengeksekusi langkah berikutnya tanpa mengulang salam.
- Rincian langkah eksekusi yang dapat diperluas lengkap dengan inspeksi payload JSON input/output.

### 3. Gerbang Persetujuan Pemilik (*Interactive HITL Card*)
- Pemilik dapat meninjau perbandingan harga dan estimasi kirim antar supplier, merevisi kuantitas (`-`/`+`), atau mengganti supplier langsung sebelum menyetujui.
- Setiap perubahan menghitung ulang *Payload Integrity Hash* secara otomatis dan memeriksa peran (`Owner` vs `Staff`).
- Dilengkapi resi pelacakan setelah disetujui serta tautan langsung ke penerimaan barang.

### 4. Onboarding Spotlight Tour Interaktif
- Panduan otomatis 5 langkah saat pertama kali masuk `/app` dengan overlay SVG cutout beranimasi halus, dapat diputar ulang kapan saja lewat tombol **Panduan** di header.

### 5. Ringkasan Eksekutif & Analitik Keuangan
- KPI real-time (Pendapatan, Estimasi Laba Bersih, Valuasi Persediaan, PO Aktif), grafik performa penjualan 14 hari, insight deterministik, dan pemisahan tegas antara *Revenue*, *COGS*, *Gross Profit*, *Operating Expenses*, *Net Profit*, *Net Cash Flow*, dan *Accounts Payable*.

### 6. Stok, Penjualan & Impor CSV/Excel
- Katalog SKU lengkap dengan batas minimum dan tanggal kedaluwarsa, pencatatan penjualan dengan pengurangan stok atomik, retur, buku mutasi (*stock movements*), serta impor batch `.csv` / `.xlsx` tervalidasi.

### 7. Pengadaan & Supplier (4 Tab Datar)
- Navigasi satu baris tanpa tab bertumpuk: **Purchase Order**, **Perbandingan Penawaran**, **Penerimaan Barang** (mendukung penerimaan penuh maupun parsial), dan **Direktori Supplier**.
- Tombol **Tinjau Persetujuan** dan notifikasi header terhubung langsung (*deep-link*) ke kartu persetujuan terkait.

### 8. Jejak Audit AI & Pengaturan
- Log pemanggilan tool, latensi, status, dan payload JSON lengkap.
- Pengaturan profil usaha, mode kecepatan asisten, masa berlaku persetujuan, dan manajemen hak akses tim (`Owner` / `Admin` / `Staff`).

---

## 🤖 Arsitektur Agentic AI & Alur Data

```text
[ Pemilik Bisnis (Bahasa Natural / Blueprint Misi) ]
                        │
                        ▼ (termasuk conversation_history dari misi aktif)
      [ Supabase Edge Function: opsmate-agent ]
                        │
                        ▼
    [ Google Gemini 3.5 Flash-Lite (Function Calling) ]
                        │
      ┌─────────────────┼────────────────────────────────┐
      ▼                 ▼                                ▼
[ get_inventory ]  [ calculate_demand ]       [ compare_quotations ]
[ get_sales_hist ] [ search_suppliers ]       [ generate_financial_report ]
                        │
                        ▼ (Aksi Risiko Tinggi)
         [ create_purchase_order (draft) ]
                        │
                        ▼ (Jeda Otomatis + SHA-256 Payload Hash)
      [ Gerbang Persetujuan Pemilik (HITL Card) ]
       ├── Owner dapat revisi qty / ganti supplier
       └── Klik "Setujui & Eksekusi"
                        │
                        ▼
   [ Edge Function: execute-approval (RBAC + Hash + Idempotency) ]
                        │
                        ▼
[ PO Terkirim & Resi Dibuat ] ──► [ Konfirmasi Terima Barang (Atomic RPC) ]
                                                 │
                                                 ▼
                           [ Stok & Laporan Keuangan Otomatis Sinkron ]
```

---

## 🛡️ Aturan Keamanan & Persetujuan Pemilik

| Kategori Risiko | Tindakan | Perilaku Sistem |
| :--- | :--- | :--- |
| **Risiko Rendah (Otomatis)** | Baca stok, tarik histori penjualan, hitung proyeksi kebutuhan, cari & bandingkan supplier, buat draft PO, susun laporan keuangan | Dieksekusi langsung oleh AI Agent melalui tools tervalidasi dan dicatat ke log audit |
| **Risiko Tinggi (Wajib Izin)** | Kirim PO ke supplier, konfirmasi pembayaran, penyesuaian stok sensitif (≥10 unit oleh Staff) | Dijeda di Gerbang Persetujuan, terkunci oleh *Payload Integrity Hash*, masa berlaku (*expiry*), *idempotency key*, dan otorisasi `Owner` |

- **Proteksi Race Condition:** Setiap revisi kuantitas/supplier di kartu persetujuan diselesaikan dan di-`await` ke database sebelum permintaan persetujuan dikirim ke server.
- **Isolasi Data (RLS):** Seluruh tabel PostgreSQL dilindungi *Row Level Security* berdasarkan keanggotaan bisnis.

---

## 🎨 Standar Desain UI/UX

Keloola menggunakan sistem desain *flat light-mode* (**Corporate Modern**) yang bersih, lega, dan bebas *shadow* berat:

| Unsur Desain | Penerapan & Standar Nilai |
| :--- | :--- |
| **Primary / CTA** | Royal Blue (`#2563EB`, container `#EEF0FF`) |
| **Sukses / Normal** | Teal (`#0D9488`, container `#F0FDFA`) |
| **Menunggu Persetujuan** | Amber (`#F59E0B` / `#855300`, container `#FFEEDE`) |
| **Kritis / Stok Tipis** | Error Red (`#BA1A1A`, container `#FFDAD6`) |
| **Surface & Border** | Canvas `#F8FAFC`, Card `#FFFFFF`, Hairline Border `1px #E2E8F0` |
| **Tipografi** | **Plus Jakarta Sans** (judul), **Inter** (`tabular-nums` untuk angka & UI), **JetBrains Mono** (kode PO/SKU) |
| **Animasi** | **Framer Motion** (`[0.22, 1, 0.36, 1]`, `reducedMotion="user"`) |

---

## 🗺️ Peta Rute & Navigasi Aplikasi

| Rute URL | Akses | Deskripsi & Fungsi |
| :--- | :--- | :--- |
| `/` | Publik | **Landing Page** editorial dengan preview persetujuan PO & tombol *Coba Demo* |
| `/login` | Publik | **Halaman Masuk / Daftar Workspace** dengan akses cepat demo 1-klik |
| `/app` | Demo / Terotentikasi | **Workspace Utama Keloola** (7 menu: *AI Agent*, *Ringkasan*, *Stok & Penjualan*, *Pengadaan & Supplier*, *Keuangan & Analitik*, *Jejak Audit AI*, *Pengaturan*) |

---

## 🛠️ Teknologi & Dependensi

- **Core Framework:** [React 19](https://react.dev/) + [Vite 6](https://vitejs.dev/)
- **Bahasa:** [TypeScript 5.8](https://www.typescriptlang.org/)
- **Styling & UI:** [Tailwind CSS v4](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide React](https://lucide.dev/), [Sonner](https://sonner.emilkowal.ski/)
- **Animasi:** [Framer Motion](https://www.framer.com/motion/)
- **Visualisasi & Data:** [Recharts](https://recharts.org/), [SheetJS (`xlsx`)](https://sheetjs.com/)
- **Backend & Database:** [Supabase](https://supabase.com/) (PostgreSQL + RLS, Auth, Atomic RPC, Edge Functions Deno) dengan fallback **Mode Demo Lokal** (`localStorage`)
- **AI Engine:** [Google Gemini API](https://ai.google.dev/) (`gemini-3.5-flash-lite`, configurable via secret)

---

## 💻 Panduan Instalasi & Menjalankan Lokal

### 1. Clone Repository
```bash
git clone https://github.com/haidirwf/gdgocipb.git
cd gdgocipb
```

### 2. Instal Dependensi
```bash
npm install
```

### 3. Jalankan Development Server
```bash
npm run dev
```
Buka `http://localhost:5173` di browser.

### 4. Build & Preview Produksi
```bash
npm run lint     # Type-check TypeScript
npm run build    # Build produksi ke folder dist/
npm run preview  # Preview hasil build lokal
```

---

## 🗄️ Konfigurasi Environment & Database Supabase

Jika `.env` tidak diisi, aplikasi otomatis berjalan menggunakan **Mode Demo Lokal** (`localStorage`). Untuk mengaktifkan backend **Supabase + Gemini Live**:

### 1. Environment Variables Frontend (`.env` / Vercel)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 2. Secrets Supabase Edge Functions
```bash
supabase secrets set GEMINI_API_KEY=your-gemini-api-key
supabase secrets set GEMINI_MODEL=gemini-3.5-flash-lite
```

### 3. Migrasi Database & Seed Data
Jalankan file migrasi pada `supabase/migrations/` secara berurutan, lalu jalankan `supabase/seed_demo.sql` melalui **Supabase SQL Editor**.

### 4. Deploy Edge Functions
```bash
supabase functions deploy opsmate-agent --no-verify-jwt
supabase functions deploy execute-approval --no-verify-jwt
supabase functions deploy supplier-webhook --no-verify-jwt
```

---

## 📂 Struktur Direktori Proyek

```text
IPB/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── agent/
│   │   │   ├── HitlApprovalCard.tsx   # Kartu persetujuan interaktif + komparasi supplier
│   │   │   └── MarkdownText.tsx       # Renderer hierarki balasan AI Agent
│   │   ├── layout/
│   │   │   └── AppShell.tsx           # Sidebar, header, notifikasi interaktif, RBAC switcher
│   │   ├── onboarding/
│   │   │   └── OnboardingTour.tsx     # Spotlight Tour 5 langkah beranimasi
│   │   ├── ui/                        # Primitif UI & KeloolaLogo
│   │   └── ErrorBoundary.tsx
│   ├── context/
│   │   └── OpsMateContext.tsx         # State manajemen, deep-link approval, sinkronisasi live
│   ├── data/
│   │   └── seed.ts                    # Dataset sintetis Kopi & Roastery Nusantara
│   ├── lib/
│   │   ├── agentRuntime.ts            # Mesin fallback lokal + resolusi balasan lanjutan
│   │   ├── engine.ts                  # Kalkulasi demand, skor supplier & P&L deterministik
│   │   ├── supabase.ts                # Inisialisasi klien Supabase
│   │   └── supabaseDb.ts              # Hidrasi & mutasi PostgreSQL live
│   ├── pages/
│   │   ├── LandingPage.tsx            # Beranda editorial Keloola
│   │   ├── AuthPage.tsx               # Login & buat workspace
│   │   ├── AIWorkspacePage.tsx        # Ruang kerja misi AI Agent
│   │   ├── OverviewPage.tsx           # Ringkasan eksekutif & grafik 14 hari
│   │   ├── OperationsPage.tsx         # Tab Stok & Penjualan
│   │   ├── InventoryPage.tsx          # Katalog produk & kartu stok
│   │   ├── SalesPage.tsx              # Transaksi penjualan & impor CSV/Excel
│   │   ├── SupplyChainPage.tsx        # 4 tab datar Pengadaan & Supplier
│   │   ├── ProcurementPage.tsx        # PO, perbandingan penawaran & penerimaan barang
│   │   ├── SuppliersPage.tsx          # Direktori & komunikasi supplier
│   │   ├── FinanceAnalyticsPage.tsx   # Laporan Laba Rugi, arus kas & forecasting
│   │   ├── ActivityLogsPage.tsx       # Jejak audit pemanggilan tool AI
│   │   └── SettingsPage.tsx           # Profil bisnis, aturan asisten & anggota tim
│   ├── types/
│   │   └── opsmate.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── supabase/
│   ├── functions/
│   │   ├── opsmate-agent/
│   │   ├── execute-approval/
│   │   └── supplier-webhook/
│   ├── migrations/
│   └── seed_demo.sql
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

---

## 📚 Akses Demo & Dokumentasi Terkait

- **Akses Demo Langsung (Tanpa Daftar):** Klik tombol **Buka Dashboard Demo** pada `/` (Landing Page) untuk langsung masuk ke workspace *Kopi & Roastery Nusantara* (`raka@kopinusantara.id`) dalam mode sandbox lokal (lengkap dengan opsi ganti peran `Owner` / `Staff` dan toggle **Auto: ON/OFF** di panel *Perlu Perhatian*).
- **Mode Live (AI Server Asli):** Buka `/login` → tab **Masuk** menggunakan akun Supabase (`raka@kopinusantara.id`) untuk menguji pemanggilan fungsi **Google Gemini 3.5 Flash-Lite** langsung melalui Edge Function `opsmate-agent`.
- **Pengiriman PO Eksternal:** Edge Function `execute-approval` mendukung pengiriman **Webhook** (`suppliers.webhook_url`) dan **Email Resend** (`RESEND_API_KEY`). Jika secret belum diatur, pengiriman otomatis tercatat pada mode simulasi terverifikasi (`sandbox_logged`).
- **Panduan Interaktif:** Klik tombol **Panduan** di header kanan atas kapan saja untuk memutar ulang tur 5 langkah.
- **Data Sintetis:** Seluruh produk, transaksi, pemasok, dan profil pengguna di aplikasi merupakan data contoh untuk keperluan demonstrasi.
- **Spesifikasi Produk:** Baca selengkapnya pada [PRD.md](PRD.md).
- **Sistem Desain:** Lihat panduan visual pada [DESIGN.md](DESIGN.md).
- **Panduan Pengembangan:** Lihat catatan arsitektur pada [AGENTS.md](AGENTS.md).
