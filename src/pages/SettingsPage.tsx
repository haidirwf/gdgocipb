import React, { useState } from "react";
import {
  Building2,
  Cpu,
  Database,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import type { BusinessSegment, UserRole } from "@/types/opsmate";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, SelectNative } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

export function SettingsPage() {
  const {
    state,
    dataset,
    isLiveSupabase,
    updateBusinessSettings,
    inviteMember,
    createBusiness,
    resetDemoData,
  } = useOpsMate();

  const [bizName, setBizName] = useState(dataset.business.name);
  const [bizAddress, setBizAddress] = useState(dataset.business.address);
  const [bizEmail, setBizEmail] = useState(dataset.business.email);
  const [autoLimit, setAutoLimit] = useState(
    String(dataset.business.agentAutoQuoteLimit)
  );
  const [expiryMin, setExpiryMin] = useState(
    String(dataset.business.approvalExpiryMinutes)
  );
  const [geminiModel, setGeminiModel] = useState(dataset.business.geminiModel);

  // Invite member form
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState<UserRole>("staff");

  // New tenant workspace form
  const [newBizName, setNewBizName] = useState("");
  const [newBizSegment, setNewBizSegment] = useState<BusinessSegment>("retail");

  const isStaff = state.activeRole === "staff";

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessSettings({
      name: bizName.trim(),
      address: bizAddress.trim(),
      email: bizEmail.trim(),
      agentAutoQuoteLimit: Math.max(0, Number(autoLimit) || 0),
      approvalExpiryMinutes: Math.max(15, Number(expiryMin) || 120),
      geminiModel: geminiModel.trim() || "gemini-2.5-flash",
    });
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) return;
    inviteMember(memberName.trim(), memberEmail.trim(), memberRole);
    setMemberName("");
    setMemberEmail("");
  };

  const handleCreateBiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBizName.trim()) return;
    createBusiness({
      name: newBizName.trim(),
      segment: newBizSegment,
      address: "Indonesia",
      email: state.currentUser?.email ?? "ops@bisnis.id",
    });
    setNewBizName("");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-bold">
            Pengaturan Workspace, AI Guardrails & Integrasi
          </h2>
          <p className="text-[13px] text-[var(--on-surface-variant)]">
            Kelola profil bisnis, konfigurasi model Gemini, anggota tim RBAC, dan isolasi workspace multi-tenant.
          </p>
        </div>
        <Button variant="outline" onClick={resetDemoData}>
          <RotateCcw />
          Reset Data Demo
        </Button>
      </div>

      {isStaff && (
        <Alert variant="warning">
          <ShieldCheck />
          <div>
            <AlertTitle>Mode Staff / Operator</AlertTitle>
            <AlertDescription>
              Perubahan konfigurasi bisnis, limit otomatisasi AI, dan manajemen akses memerlukan peran Owner atau Admin.
            </AlertDescription>
          </div>
        </Alert>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Business Profile & AI Guardrails */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="size-4 text-[var(--primary)]" />
              Profil Bisnis & Guardrails AI Agent
            </CardTitle>
            <CardDescription>
              Model Gemini dan batas persetujuan dapat dikonfigurasi tanpa mengubah kode.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label>Nama Bisnis</Label>
                <Input
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  disabled={isStaff}
                  required
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Email Operasional</Label>
                  <Input
                    type="email"
                    value={bizEmail}
                    onChange={(e) => setBizEmail(e.target.value)}
                    disabled={isStaff}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Model Google Gemini</Label>
                  <SelectNative
                    value={geminiModel}
                    onChange={(e) => setGeminiModel(e.target.value)}
                    disabled={isStaff}
                  >
                    <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                    <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                  </SelectNative>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Alamat</Label>
                <Input
                  value={bizAddress}
                  onChange={(e) => setBizAddress(e.target.value)}
                  disabled={isStaff}
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Batas Auto-Quotation (Rp)</Label>
                  <Input
                    type="number"
                    value={autoLimit}
                    onChange={(e) => setAutoLimit(e.target.value)}
                    disabled={isStaff}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Masa Berlaku Approval (Menit)</Label>
                  <Input
                    type="number"
                    min={15}
                    value={expiryMin}
                    onChange={(e) => setExpiryMin(e.target.value)}
                    disabled={isStaff}
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isStaff}>
                  <Save />
                  Simpan Konfigurasi
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Backend & Integration Status + Create New Business */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="size-4 text-[var(--primary)]" />
                Status Infrastruktur & Integrasi
              </CardTitle>
              <CardDescription>
                Arsitektur siap deploy ke Vercel + Supabase (PostgreSQL RLS & Edge Functions).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-[13px]">
              {[
                {
                  name: "Supabase PostgreSQL + 21 Entitas RLS",
                  status: isLiveSupabase ? "Terhubung Live" : "Skema Siap (Mode Lokal)",
                  ok: isLiveSupabase,
                },
                {
                  name: "Edge Function: opsmate-agent (Gemini Function Calling)",
                  status: isLiveSupabase ? "Aktif" : "Tersedia di supabase/functions/",
                  ok: isLiveSupabase,
                },
                {
                  name: "Edge Function: execute-approval (Payload Hash + Idempotency)",
                  status: isLiveSupabase ? "Aktif" : "Tersedia di supabase/functions/",
                  ok: isLiveSupabase,
                },
                {
                  name: "Kanal Supplier (Resend Email / Webhook)",
                  status: isLiveSupabase
                    ? "Siap Konfigurasi Secret"
                    : "Simulasi Sandbox Lokal",
                  ok: isLiveSupabase,
                },
              ].map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 py-2.5"
                >
                  <span className="font-medium">{item.name}</span>
                  <Badge variant={item.ok ? "success" : "neutral"}>
                    {item.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-4 text-[var(--primary)]" />
                Buat Workspace Bisnis Baru (Multi-Tenant)
              </CardTitle>
              <CardDescription>
                Data bisnis baru sepenuhnya terisolasi dari workspace aktif saat ini.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreateBiz}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <Input
                  placeholder="Nama bisnis baru..."
                  value={newBizName}
                  onChange={(e) => setNewBizName(e.target.value)}
                  className="flex-1"
                  required
                />
                <SelectNative
                  value={newBizSegment}
                  onChange={(e) =>
                    setNewBizSegment(e.target.value as BusinessSegment)
                  }
                  className="sm:w-40"
                >
                  <option value="retail">Retail</option>
                  <option value="fnb">F&B</option>
                  <option value="distributor">Distributor</option>
                  <option value="raw_material">Bahan Baku</option>
                  <option value="manufacturer">Manufaktur</option>
                </SelectNative>
                <Button type="submit">
                  <Plus />
                  Buat
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Team & RBAC Members */}
      <Card>
        <CardHeader>
          <CardTitle>Anggota Tim & Hak Akses (RBAC)</CardTitle>
          <CardDescription>
            Business Owner & Admin memiliki otoritas persetujuan tindakan kritis; Staff fokus pada pencatatan operasional harian.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {!isStaff && (
            <form
              onSubmit={handleInvite}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3"
            >
              <Input
                placeholder="Nama anggota"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                required
              />
              <Input
                type="email"
                placeholder="email@bisnis.id"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                required
              />
              <SelectNative
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as UserRole)}
              >
                <option value="staff">Staff / Operator</option>
                <option value="admin">Administrator</option>
                <option value="owner">Business Owner</option>
              </SelectNative>
              <Button type="submit">
                <UserPlus />
                Tambah Anggota
              </Button>
            </form>
          )}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead>Bergabung</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold">{m.fullName}</TableCell>
                  <TableCell className="font-mono-data text-[12px]">
                    {m.email}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        m.role === "owner"
                          ? "default"
                          : m.role === "admin"
                            ? "success"
                            : "neutral"
                      }
                    >
                      {m.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono-data text-[12px]">
                    {formatDate(m.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
