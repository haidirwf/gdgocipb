# Keloola — AI Business Operations Assistant

**Keloola** adalah platform **Agentic AI** untuk operasional bisnis UMKM berbasis persediaan (*inventory-based SMEs*) yang dikembangkan untuk **Tech League 2026 — GDG on Campus IPB University** (Cabang *Software Development*, tema *"Agentic Era: Human-AI Collaboration in the Digital Economy"*).

Alih-alih memaksa pemilik UMKM memantau stok secara manual, menghitung proyeksi di spreadsheet, dan menghubungi pemasok satu per satu, **Keloola** menempatkan AI Agent yang proaktif di pusat kendali bisnis: merencanakan langkah, memanggil 15 tools backend tervalidasi, memulihkan gangguan jaringan secara otomatis, dan berhenti di **Gerbang Persetujuan Manusia (*Human-in-the-Loop*)** sebelum mengeksekusi tindakan finansial atau komitmen eksternal.

---

## 1. Fitur Utama (Key Features)

### Empat Pilar Agentic AI & Kolaborasi Manusia
1. **Beyond Text Generation (Komputasi Deterministik Nyata):** Seluruh peramalan permintaan (*weighted moving average* 60% tren 7 hari + 40% tren 30 hari), skor komparasi supplier (50% harga, 25% kecepatan, 25% reliabilitas), pemotongan stok atomik, serta laporan Laba Rugi & Arus Kas dihitung oleh *deterministic engine*—bukan tebakan LLM.
2. **Tool Calling & Action Execution (15 Backend Tools):** Agen memanggil tools terstruktur (`get_inventory`, `get_sales_history`, `calculate_demand`, `search_suppliers`, `send_supplier_message`, `get_quotations`, `compare_quotations`, `create_purchase_order`, `submit_purchase_order`, `get_order_status`, `update_inventory`, `receive_inventory`, `record_payment`, `generate_financial_report`, `get_suppliers`) dengan inspeksi JSON input/output lengkap dan pencatatan latensi.
3. **Reasoning, Task Decomposition & Auto-Retry:** Tujuan tingkat tinggi dipecah menjadi subtugas berurutan secara transparan, lengkap dengan proteksi idempotensi (mencegah PO duplikat) dan pemulihan otomatis (*retry/fallback*) saat kanal eksternal mengalami timeout.
4. **Interactive Human-in-the-Loop (HITL) Gate:**
   - **Aksi Otomatis (Risiko Rendah):** Pembacaan inventaris, analisis penjualan, forecasting, pencarian & perbandingan penawaran, penyusunan draft PO.
   - **Aksi Wajib Otorisasi Owner (Risiko Tinggi):** Pengiriman PO ke supplier, konfirmasi pembayaran, dan penyesuaian stok sensitif (≥10 unit oleh Staff).
   - **Kolaborasi Aktif + Anti-Tamper Hash:** Pemilik bisnis dapat meninjau bukti komparasi supplier, merevisi kuantitas atau mengganti supplier langsung di kartu persetujuan (*Payload Integrity Hash* otomatis dihitung ulang), lalu menyetujui atau menolak dengan perlindungan RBAC (`Owner` vs `Staff`).

### Modul Operasional Terintegrasi
- **AI Agent (Mission-Based Autopilot Workspace):** Panel deteksi proaktif + canvas eksekusi live 4 fase + gerbang HITL interaktif.
- **Ringkasan Eksekutif:** KPI finansial/stok real-time, grafik pendapatan vs laba kotor 14 hari, dan insight deterministik 1-klik delegasi ke agen.
- **Stok & Penjualan:** Katalog SKU, batas minimum & tanggal kedaluwarsa, pencatatan penjualan dengan pengurangan stok atomik, impor batch **CSV/Excel (`.csv`, `.xlsx`)** tervalidasi, retur, dan kartu stok (*immutable ledger*).
- **Pengadaan & Supplier:** Siklus hidup Purchase Order, direktori & katalog supplier, perbandingan skor penawaran, riwayat komunikasi, serta penerimaan barang penuh maupun parsial (*Goods Receipt*).
- **Keuangan & Analitik:** Pemisahan tegas antara *Revenue*, *COGS*, *Gross Profit*, *Operating Expenses*, *Net Profit*, *Net Cash Flow*, dan *Accounts Payable*, ditambah ekspor CSV dan forecasting multi-horizon (7/10/14/30 hari).
- **Jejak Audit AI & Multi-Tenant RBAC:** Log eksekusi tool dengan inspektor JSON, audit trail persetujuan, simulasi peran `Owner`/`Staff`, serta isolasi data penuh antar-bisnis.

---

## 2. Tech Stack & Arsitektur Sistem

| Lapisan | Teknologi | Peran |
|---|---|---|
| **Frontend** | React 19, Vite 6, TypeScript 5.8, Tailwind CSS v4, Radix UI / shadcn/ui | Antarmuka web responsif, aksesibel, dan modular |
| **Visualisasi & Data** | Recharts, SheetJS (`xlsx`), Lucide React, Sonner | Grafik penjualan/keuangan, parsing impor CSV/Excel |
| **Backend & Database** | Supabase PostgreSQL (21 entitas + RLS), Supabase Auth, Supabase Edge Functions (Deno) | Isolasi multi-tenant, transaksi atomik RPC, orkestrasi server-side |
| **AI & Function Calling** | Google Gemini API (`gemini-2.5-flash` configurable) + Deterministic Business Engine | Dekomposisi tugas, pemanggilan tool terstruktur, verifikasi deterministik |
| **Deployment** | Vercel (Frontend SPA) & Supabase Cloud (Backend) | Hosting cepat dengan akses pratinjau langsung tanpa hambatan login |

### Struktur Direktori Utama
```text
├── src/
│   ├── components/
│   │   ├── agent/HitlApprovalCard.tsx   # Gerbang HITL interaktif + komparasi + re-hash
│   │   ├── layout/AppShell.tsx          # Navigasi 7 modul, multi-tenant & RBAC switcher
│   │   ├── ErrorBoundary.tsx            # Pemulihan error runtime
│   │   └── ui/                          # Primitif UI & KeloolaLogo
│   ├── context/OpsMateContext.tsx       # State manajemen, streaming step agen & HITL
│   ├── lib/
│   │   ├── engine.ts                    # Forecasting, scoring supplier & P&L deterministik
│   │   ├── agentRuntime.ts              # Orkestrasi multi-step tool calling & auto-retry
│   │   └── supabase.ts                  # Klien Supabase opsional (Live vs Sandbox)
│   ├── pages/                           # AIWorkspace, Overview, Operations, SupplyChain, FinanceAnalytics, AuditLogs, Settings
│   └── data/seed.ts                     # Dataset sintetis 2 UMKM terisolasi (tanpa data pribadi nyata)
└── supabase/
    ├── migrations/                      # Skema 21 tabel PostgreSQL + RLS + atomic RPC
    └── functions/                       # Edge Functions: opsmate-agent, execute-approval, supplier-webhook
```

---

## 3. Prasyarat Sistem (System Prerequisites)

- **Node.js** versi `>= 18.18.0` (disarankan Node.js `20 LTS` atau `22 LTS`)
- **npm** versi `>= 9.0.0`
- *(Opsional untuk mode backend live)* **Supabase CLI** dan **Google Gemini API Key**

---

## 4. Variabel Lingkungan (Environment Variables)

Aplikasi dapat berjalan langsung dalam **Mode Sandbox Interaktif** tanpa konfigurasi variabel apa pun. Untuk menghubungkan backend Supabase & Google Gemini secara live, salin `.env.example` menjadi `.env`:

| Variabel | Lokasi | Wajib? | Deskripsi |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Frontend `.env` | Opsional | URL proyek Supabase Anda |
| `VITE_SUPABASE_ANON_KEY` | Frontend `.env` | Opsional | Publishable / Anon key Supabase |
| `GEMINI_API_KEY` | Supabase Secret | Opsional | API Key Google Gemini (hanya di server/Edge Function) |
| `GEMINI_MODEL` | Supabase Secret | Opsional | Model Gemini aktif (default: `gemini-2.5-flash`) |
| `RESEND_API_KEY` | Supabase Secret | Opsional | Integrasi pengiriman email PO eksternal ke supplier |

---

## 5. Panduan Memulai (Getting Started)

```bash
# 1. Clone repositori
git clone https://github.com/haidirwf/gdgocipb.git
cd gdgocipb

# 2. Instal seluruh dependensi
npm install

# 3. Jalankan server pengembangan lokal
npm run dev
```

Buka `http://localhost:5173` di browser. Untuk membangun versi produksi:

```bash
npm run build
npm run preview
```

*(Opsional)* Menerapkan skema database & Edge Functions ke Supabase:

```bash
supabase db push
supabase functions deploy opsmate-agent
supabase functions deploy execute-approval
supabase functions deploy supplier-webhook
```

---

## 6. Contoh Penggunaan End-to-End (Usage Example)

Skenario lengkap **Otomasi Pengadaan 10 Hari + Human-in-the-Loop**:

1. **Buka Aplikasi:** Masuk langsung ke layar utama **AI Agent** pada workspace *Kopi & Roastery Nusantara*.
2. **Tinjau Deteksi Proaktif:** Pada panel kiri terlihat peringatan `3 SKU Kritis Belum Dipesan` (Biji Kopi Arabika Gayo, Sirup Gula Aren, Oat Milk) serta 1 draft PO awal (`PO-20261226-002`) yang menunggu otorisasi.
3. **Jalankan Misi Otonom:** Klik **`Jalankan Restock 10 Hari`** (atau ketik *"Pastikan stok cukup untuk operasional 10 hari ke depan"*).
   - Agen memecah rencana menjadi 6 subtugas dan memanggil `get_inventory()`, `get_sales_history()`, `calculate_demand()`, `search_suppliers()`, `send_supplier_message()` (termasuk pemulihan **Auto-Retry** otomatis jika kanal gateway timeout), `compare_quotations()`, dan `create_purchase_order()`.
   - Klik tombol **`JSON`** pada setiap langkah untuk memeriksa parameter input & respons output terstruktur.
4. **Kolaborasi Human-in-the-Loop:** Di **Gerbang Persetujuan (HITL)**, tinjau tabel perbandingan skor supplier, uji revisi kuantitas (`-`/`+`) atau ganti supplier untuk melihat **Payload Integrity Hash** diperbarui secara real-time, lalu klik **`Setujui & Eksekusi`**.
5. **Tutup Siklus Fisik & Audit:**
   - Klik **`Buka PO & Terima Barang`** pada kartu hasil verifikasi → klik **`Konfirmasi Terima`** (mendukung penerimaan penuh atau parsial) → stok produk bertambah atomik di **Stok & Penjualan → Kartu Stok**.
   - Buka **Jejak Audit AI** untuk memverifikasi seluruh log tool, hash integritas, dan jejak keputusan.
   - Uji **RBAC Guard** dengan beralih peran ke **`Staff`** di sidebar kiri: aksi otorisasi PO terkunci, dan koreksi stok ≥10 unit otomatis dialihkan ke antrean persetujuan Owner.

---

## 7. Kredensial Demo & Akses Langsung (Demo Credentials)

Untuk memudahkan *smoke test* juri tanpa hambatan registrasi, aplikasi **langsung masuk otomatis** ke sesi demo interaktif saat tautan dibuka. Jika keluar dari sesi, tersedia tombol **Masuk Demo Langsung (1-Klik)** atau kredensial berikut:

| Workspace Multi-Tenant | Nama Pengguna | Email Demo | Peran Tersedia |
|---|---|---|---|
| **Kopi & Roastery Nusantara** *(F&B — Default)* | Raka Pratama | `raka@kopinusantara.id` | `Owner` / `Staff` (dapat diganti 1-klik di sidebar) |
| **Toko Bahan Kue & Sembako Maju** *(Retail)* | Raka Pratama | `raka@kopinusantara.id` | `Owner` / `Staff` (isolasi data penuh antar-tenant) |

Gunakan tombol **Reset Data Demo** di menu **Pengaturan** kapan saja untuk mengembalikan seluruh data ke kondisi awal.

---

## 8. Lisensi & Pengakuan (License & Acknowledgments)

- **Lisensi:** Dirilis di bawah lisensi **MIT License**.
- **Data Sintetis:** Seluruh data produk, transaksi penjualan, pemasok, dan profil pengguna di aplikasi ini adalah data sintetis/dummy untuk keperluan demonstrasi tanpa memuat data pribadi nyata.
- **Pengakuan Pustaka & AI:** Dibangun menggunakan pustaka open-source React, Vite, Tailwind CSS, Radix UI, Lucide Icons, Recharts, SheetJS (`xlsx`), Sonner, dan Supabase SDK, serta mengintegrasikan kapabilitas *Function Calling* **Google Gemini API** untuk orkestrasi agen server-side.
