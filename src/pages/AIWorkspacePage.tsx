import React, { useMemo, useRef, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cpu,
  Loader2,
  Lock,
  Package,
  Play,
  Radar,
  Send,
  ShieldCheck,
  Terminal,
  Wallet,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { scanProactiveTriggers } from "@/lib/agentRuntime";
import { calculateFinancialSummary } from "@/lib/engine";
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
import { Textarea } from "@/components/ui/input";
import { formatDateTime, formatIDR } from "@/lib/utils";

const MISSION_PRESETS = [
  {
    label: "Amankan Stok 10 Hari + Supplier Terbaik",
    prompt:
      "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
  },
  {
    label: "Restock Hemat (Budget Maks 5 Juta)",
    prompt:
      "Pastikan stok kritis aman untuk 10 hari dengan budget maksimal 5 juta. Prioritaskan item yang paling cepat habis dan siapkan draft PO.",
  },
  {
    label: "Konfirmasi Terima Barang PO",
    prompt:
      "Cek PO yang sudah dikirim dan siapkan verifikasi penerimaan barang ke inventory.",
  },
  {
    label: "Audit Tagihan & Bayar Supplier",
    prompt:
      "Audit tagihan supplier yang belum dibayar dan siapkan pengajuan pembayaran dengan persetujuan Owner.",
  },
  {
    label: "Laporan Keuangan & Arus Kas",
    prompt:
      "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, dan arus kas saat ini.",
  },
];

export function AIWorkspacePage() {
  const {
    state,
    dataset,
    isAgentRunning,
    liveTask,
    liveToolLogs,
    autopilotEnabled,
    setAutopilotEnabled,
    runAgentInstruction,
    decideApproval,
    setActiveSection,
  } = useOpsMate();

  const [instruction, setInstruction] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [dataset.chatMessages.length, liveTask?.planSteps]);

  const triggers = useMemo(() => scanProactiveTriggers(dataset), [dataset]);
  const financial = useMemo(() => calculateFinancialSummary(dataset), [dataset]);

  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;
  const activePOs = dataset.purchaseOrders.filter((po) =>
    ["draft", "pending_approval", "submitted", "partially_received"].includes(
      po.status
    )
  ).length;
  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  );

  const inspectedTask = useMemo(() => {
    if (liveTask) return liveTask;
    if (selectedTaskId) {
      const found = dataset.agentTasks.find((t) => t.id === selectedTaskId);
      if (found) return found;
    }
    return dataset.agentTasks[0] ?? null;
  }, [liveTask, selectedTaskId, dataset.agentTasks]);

  const inspectedToolLogs = useMemo(() => {
    if (liveTask) return liveToolLogs;
    if (!inspectedTask) return [];
    return dataset.agentToolLogs.filter((l) => l.taskId === inspectedTask.id);
  }, [liveTask, liveToolLogs, inspectedTask, dataset.agentToolLogs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim() || isAgentRunning) return;
    const text = instruction;
    setInstruction("");
    setSelectedTaskId(null);
    await runAgentInstruction(text);
  };

  const handleRunPreset = async (prompt: string) => {
    if (isAgentRunning) return;
    setSelectedTaskId(null);
    await runAgentInstruction(prompt);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Agentic Mission Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]">
              AI Command Center
            </h2>
            <Badge
              variant={isAgentRunning ? "default" : "success"}
              className="font-mono-data"
            >
              {isAgentRunning ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Cpu />
              )}
              {isAgentRunning ? "Agent Sedang Bekerja" : "Agent Siaga"}
            </Badge>
          </div>
          <p className="text-[13px] text-[var(--on-surface-variant)] mt-0.5">
            Delegasikan tujuan operasional bisnis Anda — OpsMate merencanakan langkah, mengeksekusi 15 tools backend, dan meminta persetujuan Anda pada setiap keputusan kritis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="neutral" className="font-mono-data">
            Model: {dataset.business.geminiModel}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveSection("overview")}
          >
            Ringkasan Dashboard
            <ArrowRight />
          </Button>
        </div>
      </div>

      {/* Live Business Context Telemetry Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveSection("inventory")}
          className="card-surface p-3.5 text-left hover:border-[var(--primary)]/50 motion-state cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
              Stok Kritis
            </p>
            <p className="font-mono-data text-[18px] font-bold mt-0.5 text-[var(--on-surface)]">
              {lowStockCount} SKU
            </p>
          </div>
          <div
            className={`size-9 rounded-[10px] flex items-center justify-center ${
              lowStockCount > 0
                ? "bg-[var(--error-container)] text-[var(--error)]"
                : "bg-[#CCFBF1] text-[var(--secondary)]"
            }`}
          >
            <Package className="size-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("procurement")}
          className="card-surface p-3.5 text-left hover:border-[var(--primary)]/50 motion-state cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
              PO Aktif
            </p>
            <p className="font-mono-data text-[18px] font-bold mt-0.5 text-[var(--on-surface)]">
              {activePOs} PO
            </p>
          </div>
          <div className="size-9 rounded-[10px] bg-[var(--primary-container)] text-[var(--primary)] flex items-center justify-center">
            <ClipboardList className="size-4" />
          </div>
        </button>

        <div className="card-surface p-3.5 flex items-center justify-between gap-3 border-[#F59E0B]/40">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
              Gerbang Persetujuan
            </p>
            <p className="font-mono-data text-[18px] font-bold mt-0.5 text-[var(--warning)]">
              {pendingApprovals.length} Menunggu
            </p>
          </div>
          <div className="size-9 rounded-[10px] bg-[var(--warning-container)] text-[var(--warning)] flex items-center justify-center">
            <ShieldCheck className="size-4" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection("finance")}
          className="card-surface p-3.5 text-left hover:border-[var(--primary)]/50 motion-state cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
              Arus Kas Bersih
            </p>
            <p className="font-mono-data text-[18px] font-bold mt-0.5 text-[var(--secondary)] truncate">
              {formatIDR(financial.netCashFlow)}
            </p>
          </div>
          <div className="size-9 rounded-[10px] bg-[#CCFBF1] text-[var(--secondary)] flex items-center justify-center shrink-0">
            <Wallet className="size-4" />
          </div>
        </button>
      </div>

      {/* Main Split: Mission Console (7 cols) + Autopilot Radar & Live Brain (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Primary Agentic Mission Stream & Goal Composer */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          {/* Goal Command Composer (Top-Anchored for Agent-First UX) */}
          <Card className="border-[var(--primary)]/35 shadow-sm">
            <CardHeader className="pb-2.5">
              <CardTitle className="flex items-center gap-2 text-[16px]">
                <Bot className="size-4 text-[var(--primary)]" />
                Instruksikan Misi ke OpsMate Agent
              </CardTitle>
              <CardDescription>
                Tentukan target operasional (hari cover, batas budget, SKU spesifik, pelacakan PO, atau pembayaran) dalam bahasa natural.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
                <Textarea
                  rows={2}
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSubmit(e);
                    }
                  }}
                  placeholder='Contoh: "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian."'
                  disabled={isAgentRunning}
                  className="text-[14px]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--on-surface-variant)]">
                    Enter untuk kirim • Shift+Enter baris baru • Tindakan berisiko tinggi wajib otorisasi Owner.
                  </span>
                  <Button
                    type="submit"
                    disabled={isAgentRunning || !instruction.trim()}
                  >
                    {isAgentRunning ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Send />
                    )}
                    {isAgentRunning ? "Menjalankan Misi..." : "Jalankan Misi Agent"}
                  </Button>
                </div>
              </form>

              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--outline-variant)]">
                {MISSION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isAgentRunning}
                    onClick={() => handleRunPreset(preset.prompt)}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--on-surface)] hover:border-[var(--primary)] hover:bg-[var(--primary-container)]/50 hover:text-[var(--primary)] motion-state cursor-pointer disabled:opacity-50"
                  >
                    <Play className="size-3" />
                    {preset.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Pending Human-in-the-Loop Decision Cards */}
          {pendingApprovals.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[15px] font-bold text-[var(--on-surface)] flex items-center gap-2">
                  <ShieldCheck className="size-4 text-[var(--warning)]" />
                  Menunggu Persetujuan Anda ({pendingApprovals.length})
                </span>
                {state.activeRole === "staff" && (
                  <Badge variant="destructive">
                    <Lock />
                    Peran Staff — Hanya Owner/Admin
                  </Badge>
                )}
              </div>

              {pendingApprovals.map((apr) => (
                <Card
                  key={apr.id}
                  className="border-[#F59E0B]/60 bg-[#FFFDF8]"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <Badge variant="warning">
                            <Clock />
                            Gerbang Human-in-the-Loop
                          </Badge>
                          <Badge variant="neutral" className="font-mono-data">
                            {apr.actionType}
                          </Badge>
                        </div>
                        <CardTitle>{apr.title}</CardTitle>
                      </div>
                      <span className="font-mono-data text-[16px] font-bold text-[var(--on-surface)] shrink-0">
                        {formatIDR(apr.amount)}
                      </span>
                    </div>
                    <CardDescription>{apr.summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="grid sm:grid-cols-3 gap-2 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-2.5 text-[12px]">
                      <div>
                        <p className="text-[11px] text-[var(--on-surface-variant)]">
                          Target / Supplier
                        </p>
                        <p className="font-semibold truncate">
                          {apr.supplierName ?? apr.targetEntityId}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--on-surface-variant)]">
                          Integrity Hash
                        </p>
                        <p className="font-mono-data font-semibold text-[var(--primary)]">
                          {apr.payloadHash}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--on-surface-variant)]">
                          Kedaluwarsa
                        </p>
                        <p className="font-mono-data">
                          {formatDateTime(apr.expiresAt)}
                        </p>
                      </div>
                    </div>

                    {state.activeRole === "staff" ? (
                      <Alert variant="warning">
                        <Lock />
                        <div>
                          <AlertTitle>Memerlukan Otorisasi Owner</AlertTitle>
                          <AlertDescription>
                            Ubah peran ke Owner pada sidebar kiri untuk menyetujui dan melanjutkan eksekusi misi agent.
                          </AlertDescription>
                        </div>
                      </Alert>
                    ) : (
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => decideApproval(apr.id, "reject")}
                        >
                          <XCircle />
                          Tolak
                        </Button>
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => decideApproval(apr.id, "approve")}
                        >
                          <CheckCircle2 />
                          Setujui & Lanjutkan Misi
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Live Streaming Execution Banner */}
          {liveTask && (
            <Card className="border-[var(--primary)] bg-[var(--primary-container)]/35">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-[15px] text-[var(--on-primary-container)]">
                    <Loader2 className="size-4 animate-spin text-[var(--primary)]" />
                    Eksekusi Misi Berjalan — {liveTask.id}
                  </CardTitle>
                  <Badge variant="default" className="font-mono-data">
                    {liveTask.planSteps.filter((s) => s.status === "completed").length}/
                    {liveTask.planSteps.length} langkah
                  </Badge>
                </div>
                <CardDescription className="text-[var(--on-primary-container)]/80">
                  {liveTask.summary}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {liveTask.planSteps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-3 py-2 text-[12px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {step.status === "completed" ? (
                        <CheckCircle2 className="size-3.5 text-[var(--secondary)] shrink-0" />
                      ) : step.status === "running" ? (
                        <Loader2 className="size-3.5 animate-spin text-[var(--primary)] shrink-0" />
                      ) : step.status === "awaiting_approval" ? (
                        <Clock className="size-3.5 text-[var(--amber-due)] shrink-0" />
                      ) : (
                        <span className="size-3.5 rounded-full border border-[var(--outline)] shrink-0" />
                      )}
                      <span className="font-semibold truncate">
                        {idx + 1}. {step.title}
                      </span>
                    </div>
                    {step.toolName && (
                      <Badge variant="neutral" className="font-mono-data shrink-0">
                        {step.toolName}
                      </Badge>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Mission Conversation Stream */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Alur Percakapan & Laporan Misi</CardTitle>
              <CardDescription>
                Riwayat instruksi, temuan proaktif Autopilot, dan konfirmasi eksekusi pasca-persetujuan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3 max-h-[420px] overflow-y-auto rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] p-4">
                {dataset.chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-1 max-w-[94%] ${
                      msg.role === "user"
                        ? "self-end items-end"
                        : "self-start items-start"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--on-surface-variant)]">
                      {msg.role === "assistant" && (
                        <Bot className="size-3.5 text-[var(--primary)]" />
                      )}
                      <span>
                        {msg.role === "user"
                          ? state.currentUser?.fullName ?? "Anda"
                          : "OpsMate Agent"}
                      </span>
                      <span className="font-mono-data text-[10px]">
                        {formatDateTime(msg.createdAt)}
                      </span>
                    </div>
                    <div
                      className={`rounded-[12px] px-4 py-3 text-[13px] leading-relaxed whitespace-pre-line ${
                        msg.role === "user"
                          ? "bg-[var(--primary)] text-white"
                          : "border border-[var(--outline-variant)] bg-[var(--surface-card)] text-[var(--on-surface)]"
                      }`}
                    >
                      {msg.content}
                    </div>
                    {msg.taskId && (
                      <button
                        type="button"
                        onClick={() => setSelectedTaskId(msg.taskId!)}
                        className="font-mono-data text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        Inspeksi rencana & tool logs ({msg.taskId})
                      </button>
                    )}
                  </div>
                ))}
                <div ref={feedEndRef} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: Autopilot Proactive Radar + Active Mission Brain & Tool Telemetry */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          {/* Autopilot Proactive Monitor */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-[16px]">
                  <Radar className="size-4 text-[var(--primary)]" />
                  Autopilot Proactive Radar
                </CardTitle>
                <button
                  type="button"
                  onClick={() => setAutopilotEnabled(!autopilotEnabled)}
                  className={`rounded-[8px] border px-2.5 py-1 text-[11px] font-semibold motion-state cursor-pointer ${
                    autopilotEnabled
                      ? "border-[#0D9488]/30 bg-[#CCFBF1] text-[#003732]"
                      : "border-[var(--outline-variant)] bg-[var(--surface-container)] text-[var(--on-surface-variant)]"
                  }`}
                >
                  {autopilotEnabled ? "Pemantauan Aktif" : "Pemantauan Dijeda"}
                </button>
              </div>
              <CardDescription>
                Agent memindai inventory, PO, dan arus kas secara kontinu lalu menyarankan misi otomatis.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {!autopilotEnabled ? (
                <p className="text-[12px] text-[var(--on-surface-variant)] py-2">
                  Pemantauan proaktif dijeda. Aktifkan kembali agar agent otomatis mendeteksi risiko stockout dan tagihan jatuh tempo.
                </p>
              ) : triggers.length === 0 ? (
                <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 text-[12px] text-[var(--on-surface-variant)] flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-[var(--secondary)]" />
                  Seluruh indikator operasional dalam kondisi optimal.
                </div>
              ) : (
                triggers.map((trig) => (
                  <div
                    key={trig.id}
                    className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-bold text-[var(--on-surface)]">
                        {trig.title}
                      </span>
                      <Badge
                        variant={
                          trig.severity === "critical"
                            ? "destructive"
                            : trig.severity === "warning"
                              ? "warning"
                              : "default"
                        }
                        className="font-mono-data shrink-0"
                      >
                        {trig.impactLabel}
                      </Badge>
                    </div>
                    <p className="text-[12px] text-[var(--on-surface-variant)] leading-relaxed">
                      {trig.detail}
                    </p>
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isAgentRunning}
                        onClick={() => handleRunPreset(trig.suggestedPrompt)}
                      >
                        <Play />
                        Tugaskan ke Agent
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Active Mission Plan Inspector */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-[16px]">
                    Rencana & Progres Misi
                  </CardTitle>
                  <CardDescription>
                    {inspectedTask
                      ? `${inspectedTask.id} • ${inspectedTask.planSteps.length} tahap`
                      : "Pilih atau jalankan misi untuk melihat tahapannya."}
                  </CardDescription>
                </div>
                {inspectedTask && (
                  <Badge
                    variant={
                      inspectedTask.status === "completed"
                        ? "success"
                        : inspectedTask.status === "awaiting_approval"
                          ? "warning"
                          : "default"
                    }
                  >
                    {inspectedTask.status}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {inspectedTask ? (
                inspectedTask.planSteps.map((step, i) => (
                  <div
                    key={step.id}
                    className="rounded-[10px] border border-[var(--outline-variant)] p-2.5 flex items-start gap-2.5"
                  >
                    <div className="mt-0.5 shrink-0">
                      {step.status === "completed" ? (
                        <CheckCircle2 className="size-4 text-[var(--secondary)]" />
                      ) : step.status === "running" ? (
                        <Loader2 className="size-4 animate-spin text-[var(--primary)]" />
                      ) : step.status === "awaiting_approval" ? (
                        <Clock className="size-4 text-[var(--amber-due)]" />
                      ) : (
                        <AlertTriangle className="size-4 text-[var(--outline)]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-[12px] font-bold text-[var(--on-surface)]">
                          {i + 1}. {step.title}
                        </span>
                        {step.toolName && (
                          <Badge variant="neutral" className="font-mono-data">
                            {step.toolName}
                          </Badge>
                        )}
                      </div>
                      {step.detail && (
                        <p className="mt-0.5 text-[12px] text-[var(--on-surface-variant)]">
                          {step.detail}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-[12px] text-[var(--on-surface-variant)]">
                  Belum ada misi aktif.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Backend Tool Telemetry */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-[15px]">
                  <Terminal className="size-4 text-[var(--primary)]" />
                  Telemetri Tool Calls ({inspectedToolLogs.length})
                </CardTitle>
                <button
                  type="button"
                  onClick={() => setActiveSection("activity-logs")}
                  className="text-[12px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Semua Log
                </button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 max-h-[240px] overflow-y-auto">
              {inspectedToolLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
                >
                  <div className="min-w-0">
                    <p className="font-mono-data font-bold text-[var(--on-surface)]">
                      {log.toolName}()
                    </p>
                    <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)] truncate">
                      {JSON.stringify(log.outputPayload)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-data text-[11px] text-[var(--outline)]">
                      {log.durationMs}ms
                    </span>
                    <Badge
                      variant={
                        log.status === "success"
                          ? "success"
                          : log.status === "blocked_for_approval"
                            ? "warning"
                            : "destructive"
                      }
                    >
                      {log.status === "blocked_for_approval"
                        ? "Gate"
                        : log.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
