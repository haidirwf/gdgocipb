import React, { useState } from "react";
import { ArrowLeft, Building2, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useOpsMate } from "@/context/OpsMateContext";
import type { BusinessSegment } from "@/types/opsmate";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, SelectNative } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AuthPageProps {
  onBackToLanding?: () => void;
  onAuthenticated?: () => void;
}

export function AuthPage({ onBackToLanding, onAuthenticated }: AuthPageProps = {}) {
  const { loginDemo, loginWithSupabase, registerWorkspace } = useOpsMate();
  const [loginEmail, setLoginEmail] = useState("raka@kopinusantara.id");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginName, setLoginName] = useState("Raka Pratama");
  const [submitting, setSubmitting] = useState(false);

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [bizName, setBizName] = useState("");
  const [segment, setSegment] = useState<BusinessSegment>("fnb");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSupabaseConfigured && loginPassword.trim()) {
      setSubmitting(true);
      const ok = await loginWithSupabase(loginEmail, loginPassword);
      setSubmitting(false);
      if (ok) onAuthenticated?.();
      return;
    }
    loginDemo(loginEmail, loginName);
    onAuthenticated?.();
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !bizName.trim()) return;
    registerWorkspace({
      fullName: regName.trim(),
      email: regEmail.trim(),
      businessName: bizName.trim(),
      segment,
    });
    onAuthenticated?.();
  };

  return (
    <div className="min-h-screen bg-[var(--surface)] flex flex-col lg:flex-row">
      {/* Left Value Proposition Column */}
      <div className="flex-1 flex flex-col justify-between p-8 lg:p-14 border-b lg:border-b-0 lg:border-r border-[var(--outline-variant)] bg-[var(--surface-card)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <KeloolaMark size="lg" />
            <div>
              <p className="font-display text-[20px] font-extrabold tracking-[-0.02em]">
                Keloola
              </p>
              <p className="text-[12px] text-[var(--on-surface-variant)]">
                Your AI Business Operations Assistant
              </p>
            </div>
          </div>
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] motion-state cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              Beranda
            </button>
          )}
        </div>

        <div className="my-10 max-w-xl flex flex-col gap-5">
          <h1 className="font-display text-[32px] lg:text-[36px] font-bold leading-[40px] tracking-[-0.5px] text-[var(--on-surface)]">
            Jangan hanya mengelola bisnis. Biarkan AI Agent membantu menjalankannya.
          </h1>
          <p className="text-[15px] leading-6 text-[var(--on-surface-variant)]">
            Satu platform operasional terintegrasi untuk UMKM berbasis persediaan:
            kelola inventory, transaksi penjualan, pengadaan supplier otomatis,
            analisis keuangan deterministik, dan persetujuan Human-in-the-Loop.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 mt-2">
            {[
              {
                title: "Prediksi Stok Akurat",
                desc: "Proyeksi kebutuhan stok & restok berbasis histori penjualan nyata.",
              },
              {
                title: "Pengadaan Otomatis",
                desc: "Cari supplier, bandingkan penawaran, dan susun draft PO secara otomatis.",
              },
              {
                title: "Persetujuan Pemilik",
                desc: "Kirim PO, pembayaran, dan koreksi besar selalu menunggu izin pemilik.",
              },
              {
                title: "Riwayat Aktivitas Lengkap",
                desc: "Setiap tindakan asisten dan persetujuan tercatat rapi serta mudah ditelusuri.",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] p-4 flex flex-col gap-1"
              >
                <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--on-surface)]">
                  <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                  {feat.title}
                </div>
                <p className="text-[12px] text-[var(--on-surface-variant)]">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--on-surface-variant)]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-[var(--primary)]" />
            Data Bisnis Terisolasi Aman
          </span>
          <span className="flex items-center gap-1.5">
            <Lock className="size-4 text-[var(--secondary)]" />
            Persetujuan Pesanan Terkunci
          </span>
        </div>
      </div>

      {/* Right Auth Card Column */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Masuk ke Workspace Keloola</CardTitle>
            <CardDescription>
              Akses akun bisnis Anda atau buat workspace UMKM baru dalam hitungan detik.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="rounded-[10px] border border-[var(--primary)]/25 bg-[var(--primary-container)]/55 p-3.5 flex flex-col gap-2">
              <p className="text-[12px] font-semibold text-[var(--on-primary-container)]">
                Coba Langsung Tanpa Daftar
              </p>
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => {
                  loginDemo("raka@kopinusantara.id", "Raka Pratama");
                  onAuthenticated?.();
                }}
              >
                Masuk Demo Langsung (1-Klik)
              </Button>
              <p className="text-[11px] leading-snug text-[var(--on-surface-variant)]">
                Mode demo berjalan lokal tanpa login. Untuk menguji AI server langsung, masuk lewat tab <strong>Masuk</strong> menggunakan email <span className="font-code font-medium text-[var(--on-surface)]">raka@kopinusantara.id</span>.
              </p>
            </div>

            <Tabs defaultValue="login">
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="login">Masuk</TabsTrigger>
                <TabsTrigger value="register">Daftar Bisnis Baru</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="login-name">Nama Pengguna</Label>
                    <Input
                      id="login-name"
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="login-email">Email Bisnis</Label>
                    <Input
                      id="login-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>
                  {isSupabaseConfigured && (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="login-password">Password</Label>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="Masukkan password akun..."
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                      />
                    </div>
                  )}
                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {submitting
                      ? "Memproses masuk..."
                      : isSupabaseConfigured && loginPassword
                        ? "Masuk ke Akun"
                        : "Masuk ke Dashboard"}
                  </Button>
                  <p className="text-[12px] text-[var(--on-surface-variant)] text-center">
                    Workspace demo siap pakai: Kopi & Roastery Nusantara.
                  </p>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reg-name">Nama Pemilik (Owner)</Label>
                    <Input
                      id="reg-name"
                      placeholder="Contoh: Dimas Wijaya"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="dimas@bisnisanda.id"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="biz-name">Nama Bisnis</Label>
                    <Input
                      id="biz-name"
                      placeholder="Contoh: Kedai Roti Nusantara"
                      value={bizName}
                      onChange={(e) => setBizName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="biz-segment">Segmen UMKM</Label>
                    <SelectNative
                      id="biz-segment"
                      value={segment}
                      onChange={(e) =>
                        setSegment(e.target.value as BusinessSegment)
                      }
                    >
                      <option value="fnb">Food & Beverage (F&B)</option>
                      <option value="retail">Retail Store</option>
                      <option value="distributor">Small Distributor</option>
                      <option value="raw_material">Raw Material Supplier</option>
                      <option value="manufacturer">Small-Scale Manufacturer</option>
                    </SelectNative>
                  </div>
                  <Button type="submit" size="lg" className="w-full mt-1">
                    <Building2 />
                    Buat Workspace Bisnis
                  </Button>
                  <p className="text-[11.5px] text-[var(--on-surface-variant)] text-center">
                    Membuat workspace uji coba baru secara langsung di browser tanpa verifikasi email.
                  </p>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
