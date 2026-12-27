# OpsMate — Your AI Business Operations Assistant

Platform Agentic AI untuk membantu UMKM mengelola, mengotomatisasi, dan mengoptimalkan operasional bisnis (inventory, penjualan, pengadaan supplier, keuangan, analitik, dan kontrol persetujuan Human-in-the-Loop).

## Menjalankan Lokal

```bash
npm install
npm run dev
```

Aplikasi berjalan langsung dalam mode sandbox lokal (lengkap dengan 2 workspace multi-tenant demo). Untuk menghubungkan ke Supabase & Google Gemini API live, salin `.env.example` menjadi `.env` dan isi kredensial Anda.

## Deploy ke Vercel

1. Impor repositori GitHub (`haidirwf/gdgocipb`) di dashboard **Vercel** dan pilih branch `dev` (atau branch produksi pilihan Anda).
2. Konfigurasi build otomatis terbaca dari `vercel.json`:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. *(Opsional untuk mode live)* Tambahkan Environment Variables di Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Klik **Deploy**.

## Deploy Backend Supabase (Opsional Live Mode)

```bash
supabase db push
supabase secrets set GEMINI_API_KEY=... GEMINI_MODEL=gemini-2.5-flash
supabase functions deploy opsmate-agent
supabase functions deploy execute-approval
supabase functions deploy supplier-webhook
```
