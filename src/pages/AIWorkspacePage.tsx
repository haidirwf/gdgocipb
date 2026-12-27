import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Loader2,
  Lock,
  Package,
  PackageCheck,
  ShieldCheck,
  Terminal,
  Wallet,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { calculateFinancialSummary } from "@/lib/engine";
import type {
  AgentTask,
  ApprovalRecord,
  LiveApprovalExecution,
  NavSection,
} from "@/types/opsmate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatIDR } from "@/lib/utils";

function getApprovalActionPlan(approval: ApprovalRecord): string[] {
  if (approval.actionType === "submit_purchase_order") {
    return [
      `Mengirim PO resmi ke ${approval.supplierName ?? "supplier terpilih"}`,
      "Menerbitkan nomor resi & mengaktifkan pantauan estimasi tiba",
      "Menyiapkan konfirmasi penerimaan barang agar stok otomatis bertambah",
    ];
  }
  if (approval.actionType === "record_payment") {
    return [
      `Mencatat pembayaran ${formatIDR(approval.amount)} untuk ${approval.supplierName ?? "supplier"}`,
      "Memperbarui saldo arus kas & mengurangi utang supplier di Keuangan",
    ];
  }
  if (approval.payloadSnapshot.mode === "goods_receipt") {
    return [
      "Menambahkan kuantitas barang diterima langsung ke stok inventory",
      "Mencatat buku besar pergerakan stok & menutup status PO menjadi Diterima",
    ];
  }
  return [
    "Menerapkan penyesuaian jumlah stok pada katalog produk",
    "Mencatat riwayat audit pergerakan stok dengan otorisasi Owner",
  ];
}

function MissionStepperCard({
  task,
  defaultExpanded,
}: {
  task: AgentTask;
  defaultExpanded: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    if (task.status === "running") {
      setExpanded(true);
    }
  }, [task.status]);

  const totalSteps = task.planSteps.length;
  const completedSteps = task.planSteps.filter(
    (s) => s.status === "completed"
  ).length;
  const runningStepIdx = task.planSteps.findIndex((s) => s.status === "running");
  const isRunning = task.status === "running";
  const isAwaiting = task.status === "awaiting_approval";

  const progressPct =
    totalSteps > 0
      ? Math.round(
          ((completedSteps + (runningStepIdx >= 0 ? 0.5 : 0)) / totalSteps) * 100
        )
      : 0;

  return (
    <div
      className={`rounded-[12px] border overflow-hidden ${
        isRunning
          ? "border-[var(--primary)]/50 bg-[var(--surface-card)] shadow-xs"
          : "border-[var(--outline-variant)] bg-[var(--surface-card)]"
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex flex-col gap-2 px-3.5 py-3 text-left hover:bg-[var(--surface)]/70 motion-state cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isRunning ? (
              <Loader2 className="size-4 animate-spin text-[var(--primary)] shrink-0" />
            ) : isAwaiting ? (
              <Clock className="size-4 text-[var(--amber-due)] shrink-0" />
            ) : (
              <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
            )}
            <span className="text-[13px] font-semibold text-[var(--on-surface)] truncate">
              {isRunning
                ? `Langkah ${Math.min(runningStepIdx + 1, totalSteps)}/${totalSteps} — ${task.summary}`
                : isAwaiting
                  ? `${completedSteps}/${totalSteps} langkah selesai · Menunggu persetujuan`
                  : `Selesai menjalankan ${totalSteps} langkah`}
            </span>
          </div>
          <span className="flex items-center gap-1 text-[12px] font-medium text-[var(--primary)] shrink-0">
            <span className="hidden sm:inline">
              {expanded ? "Ringkas" : "Lihat langkah"}
            </span>
            {expanded ? (
              <ChevronDown className="size-4" />
            ) : (
              <ChevronRight className="size-4" />
            )}
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[var(--surface-container)] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isAwaiting
                ? "bg-[var(--amber-due)]"
                : isRunning
                  ? "bg-[var(--primary)]"
                  : "bg-[var(--secondary)]"
            }`}
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-[var(--outline-variant)] px-3.5 py-3 flex flex-col gap-2 bg-[var(--surface)]/45">
          {task.planSteps.map((step, idx) => {
            const isStepRunning = step.status === "running";
            const isStepDone = step.status === "completed";
            const isStepWaiting = step.status === "awaiting_approval";
            return (
              <div
                key={step.id}
                className={`rounded-[10px] px-3 py-2 flex items-start justify-between gap-2.5 transition-colors ${
                  isStepRunning
                    ? "border border-[var(--primary)]/40 bg-[var(--primary-container)]/50"
                    : isStepWaiting
                      ? "border border-[#F59E0B]/40 bg-[var(--warning-container)]/40"
                      : "bg-transparent"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 shrink-0">
                    {isStepDone ? (
                      <CheckCircle2 className="size-4 text-[var(--secondary)]" />
                    ) : isStepRunning ? (
                      <Loader2 className="size-4 animate-spin text-[var(--primary)]" />
                    ) : isStepWaiting ? (
                      <Clock className="size-4 text-[var(--amber-due)]" />
                    ) : (
                      <span className="inline-flex size-4 items-center justify-center rounded-full border border-[var(--outline)] text-[10px] font-semibold text-[var(--outline)]">
                        {idx + 1}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-[13px] leading-snug ${
                        isStepRunning
                          ? "font-bold text-[var(--on-primary-container)]"
                          : isStepDone || isStepWaiting
                            ? "font-semibold text-[var(--on-surface)]"
                            : "font-medium text-[var(--on-surface-variant)]"
                      }`}
                    >
                      {step.title}
                    </p>
                    {isStepRunning && (
                      <p className="text-[12px] text-[var(--primary)] mt-0.5">
                        Sedang diproses oleh Keloola...
                      </p>
                    )}
                    {!isStepRunning && step.detail && (
                      <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
                        {step.detail}
                      </p>
                    )}
                  </div>
                </div>

                <span className="shrink-0 mt-0.5 hidden sm:inline">
                  {isStepRunning ? (
                    <Badge variant="default">Berjalan</Badge>
                  ) : isStepWaiting ? (
                    <Badge variant="warning">Perlu Izin</Badge>
                  ) : isStepDone ? (
                    <span className="text-[11px] font-semibold text-[var(--secondary)]">
                      Selesai
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--outline)]">
                      Antrean
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ApprovalActionCard({
  approval,
  isStaff,
  liveExec,
  onApprove,
  onReject,
  onQuickFollowUp,
  onNavigate,
}: {
  approval: ApprovalRecord;
  isStaff: boolean;
  liveExec: LiveApprovalExecution | null;
  onApprove: () => void;
  onReject: () => void;
  onQuickFollowUp: (prompt: string) => void;
  onNavigate: (section: NavSection) => void;
}) {
  const isExecuting = liveExec?.approvalId === approval.id;
  const isPending = approval.status === "pending" && !isExecuting;
  const isExecuted =
    approval.status === "executed" || approval.status === "approved";
  const actionPlan = getApprovalActionPlan(approval);

  return (
    <div
      className={`rounded-[14px] border p-4 flex flex-col gap-3 shadow-xs ${
        isExecuting
          ? "border-[var(--primary)] bg-[var(--primary-container)]/25"
          : isPending
            ? "border-[#F59E0B]/60 bg-[#FFFDF8]"
            : isExecuted
              ? "border-[#0D9488]/35 bg-[#F0FDFA]/70"
              : "border-[var(--outline-variant)] bg-[var(--surface-card)]"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {isExecuting ? (
              <Badge variant="default">
                <Loader2 className="animate-spin" />
                Sedang Dijalankan
              </Badge>
            ) : isPending ? (
              <Badge variant="warning">
                <ShieldCheck />
                Butuh Persetujuan Anda
              </Badge>
            ) : isExecuted ? (
              <Badge variant="success">
                <CheckCircle2 />
                Selesai Dijalankan
              </Badge>
            ) : (
              <Badge variant="destructive">
                <XCircle />
                Ditolak
              </Badge>
            )}
          </div>
          <p className="font-display text-[15px] sm:text-[16px] font-bold text-[var(--on-surface)]">
            {approval.title}
          </p>
          <p className="text-[13px] text-[var(--on-surface-variant)] mt-0.5 leading-relaxed">
            {approval.summary}
          </p>
        </div>

        <div className="sm:text-right shrink-0 flex sm:flex-col items-baseline sm:items-end justify-between border-t sm:border-t-0 border-[var(--outline-variant)] pt-2 sm:pt-0">
          <span className="text-[11px] font-medium text-[var(--on-surface-variant)]">
            Total Nilai
          </span>
          <span className="font-mono-data text-[17px] font-bold text-[var(--on-surface)] whitespace-nowrap">
            {formatIDR(approval.amount)}
          </span>
        </div>
      </div>

      {isPending && (
        <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-3.5 py-2.5 flex flex-col gap-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
            Yang akan dilakukan setelah Anda setujui:
          </p>
          <ul className="flex flex-col gap-1">
            {actionPlan.map((line, i) => (
              <li
                key={i}
                className="text-[12px] text-[var(--on-surface)] flex items-start gap-2"
              >
                <span className="font-mono-data font-bold text-[var(--primary)]">
                  {i + 1}.
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isExecuting && liveExec && (
        <div className="rounded-[10px] border border-[var(--primary)]/35 bg-[var(--surface-card)] p-3 flex flex-col gap-2">
          <p className="text-[12px] font-semibold text-[var(--primary)] flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin shrink-0" />
            {liveExec.activeLabel}
          </p>
          <div className="flex flex-col gap-1.5 pt-1 border-t border-[var(--outline-variant)]">
            {liveExec.steps.map((st, idx) => (
              <div key={st.id} className="flex items-center gap-2 text-[12px]">
                {st.status === "completed" ? (
                  <CheckCircle2 className="size-3.5 text-[var(--secondary)] shrink-0" />
                ) : st.status === "running" ? (
                  <Loader2 className="size-3.5 animate-spin text-[var(--primary)] shrink-0" />
                ) : (
                  <span className="inline-flex size-3.5 items-center justify-center rounded-full border border-[var(--outline)] text-[9px] text-[var(--outline)] shrink-0">
                    {idx + 1}
                  </span>
                )}
                <span
                  className={
                    st.status === "running"
                      ? "font-semibold text-[var(--primary)]"
                      : st.status === "completed"
                        ? "text-[var(--on-surface)]"
                        : "text-[var(--on-surface-variant)]"
                  }
                >
                  {st.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {isPending && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[var(--outline-variant)]">
          {isStaff ? (
            <span className="text-[12px] font-medium text-[var(--warning)] flex items-center gap-1.5">
              <Lock className="size-3.5 shrink-0" />
              Hanya Business Owner yang dapat menyetujui tindakan ini.
            </span>
          ) : (
            <>
              <span className="text-[11px] text-[var(--on-surface-variant)]">
                Berlaku hingga {formatDateTime(approval.expiresAt)}
              </span>
              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onReject}>
                  Tolak
                </Button>
                <Button variant="success" size="sm" onClick={onApprove}>
                  <CheckCircle2 />
                  Setujui & Jalankan
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {isExecuted && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[#0D9488]/20">
          <p className="text-[12px] text-[var(--on-surface-variant)]">
            Disetujui oleh{" "}
            <span className="font-semibold text-[var(--on-surface)]">
              {approval.decidedBy}
            </span>{" "}
            · {formatDateTime(approval.decidedAt ?? approval.createdAt)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {approval.actionType === "submit_purchase_order" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigate("procurement")}
                >
                  Lihat PO
                  <ArrowRight />
                </Button>
                <Button
                  size="sm"
                  onClick={() =>
                    onQuickFollowUp(
                      "Cek PO yang sudah dikirim dan siapkan verifikasi penerimaan barang ke inventory."
                    )
                  }
                >
                  <PackageCheck />
                  Konfirmasi Terima
                </Button>
              </>
            )}
            {approval.actionType === "record_payment" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigate("finance")}
              >
                Lihat Keuangan
                <ArrowRight />
              </Button>
            )}
            {approval.actionType === "inventory_adjustment" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigate("inventory")}
              >
                Cek Stok
                <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AIWorkspacePage() {
  const {
    state,
    dataset,
    isAgentRunning,
    liveTask,
    liveApprovalExec,
    runAgentInstruction,
    decideApproval,
    setActiveSection,
  } = useOpsMate();

  const [input, setInput] = useState("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const financial = useMemo(() => calculateFinancialSummary(dataset), [dataset]);
  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;
  const receivablePOs = dataset.purchaseOrders.filter(
    (po) => po.status === "submitted" || po.status === "partially_received"
  ).length;
  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  );

  // Separate user-initiated conversations from the initial seed greeting
  const hasUserConversation = dataset.chatMessages.some(
    (m) => m.role === "user"
  );

  useEffect(() => {
    if (hasUserConversation || liveTask || liveApprovalExec) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [
    dataset.chatMessages.length,
    liveTask?.planSteps,
    liveApprovalExec?.activeLabel,
    hasUserConversation,
  ]);

  const latestTaskMessageId = useMemo(() => {
    for (let i = dataset.chatMessages.length - 1; i >= 0; i--) {
      if (dataset.chatMessages[i].taskId) return dataset.chatMessages[i].id;
    }
    return null;
  }, [dataset.chatMessages]);

  const isBusy = isAgentRunning || Boolean(liveApprovalExec);
  const firstName = (state.currentUser?.fullName ?? "Pemilik").split(" ")[0];

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isBusy) return;
    const text = input.trim();
    setInput("");
    await runAgentInstruction(text);
  };

  const handleQuickRun = async (prompt: string) => {
    if (isBusy) return;
    await runAgentInstruction(prompt);
  };

  const launcherCards = [
    {
      id: "restock",
      title: "Restock Stok Menipis",
      metric: lowStockCount > 0 ? `${lowStockCount} produk kritis` : "Semua stok aman",
      sub: "Cek kebutuhan 10 hari, pilih supplier terbaik & buat draft PO",
      icon: Package,
      accent:
        lowStockCount > 0
          ? "bg-[var(--error-container)] text-[var(--error)]"
          : "bg-[#CCFBF1] text-[var(--secondary)]",
      prompt:
        "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
    },
    {
      id: "receive",
      title: "Cek & Terima Barang PO",
      metric:
        receivablePOs > 0 ? `${receivablePOs} PO sedang dikirim` : "Tidak ada PO dikirim",
      sub: "Verifikasi kedatangan barang agar stok otomatis bertambah",
      icon: ClipboardCheck,
      accent: "bg-[var(--primary-container)] text-[var(--primary)]",
      prompt:
        "Cek PO yang sudah dikirim dan siapkan verifikasi penerimaan barang ke inventory.",
    },
    {
      id: "finance",
      title: "Cek Laba & Arus Kas",
      metric: `Laba ${formatIDR(financial.estimatedNetProfit)}`,
      sub: "Ringkasan pendapatan, HPP, biaya operasional, dan tagihan",
      icon: Wallet,
      accent: "bg-[#CCFBF1] text-[var(--secondary)]",
      prompt:
        "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, dan arus kas saat ini.",
    },
  ];

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6">
      {/* 1. CLEAR VISUAL ORIENTATION HEADER + GOAL COMPOSER */}
      <section className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--on-surface)] leading-tight">
              Halo, {firstName}. Mau Keloola bantu apa hari ini?
            </h2>
            <p className="mt-1 text-[13px] sm:text-[14px] text-[var(--on-surface-variant)]">
              Pilih salah satu tugas cepat di bawah, atau ketik perintah langsung untuk{" "}
              <span className="font-semibold text-[var(--on-surface)]">
                {dataset.business.name}
              </span>
              .
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveSection("activity-logs")}
            className="hidden sm:inline-flex shrink-0 text-[12px]"
          >
            <Terminal />
            Log Teknis
          </Button>
        </div>

        {/* Prominent Command Composer */}
        <form
          onSubmit={handleSend}
          className="rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-2.5 shadow-sm focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary)]/15 motion-state"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Contoh: Pastikan stok aman untuk 10 hari ke depan dan carikan supplier termurah..."
              disabled={isBusy}
              className="flex-1 resize-none bg-transparent px-2.5 py-1.5 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--outline)] focus:outline-none"
            />
            <Button
              type="submit"
              disabled={isBusy || !input.trim()}
              className="shrink-0 h-10 px-4"
            >
              {isBusy ? (
                <Loader2 className="animate-spin" />
              ) : (
                <ArrowUp />
              )}
              <span className="hidden sm:inline">Jalankan</span>
            </Button>
          </div>
        </form>

        {/* 3 Clear Visual Launcher Cards — Instant Clarity on What This App Does */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {launcherCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                disabled={isBusy}
                onClick={() => handleQuickRun(card.prompt)}
                className="group rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-4 text-left hover:border-[var(--primary)] hover:shadow-sm motion-state cursor-pointer disabled:opacity-50 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex size-9 items-center justify-center rounded-[10px] ${card.accent}`}
                  >
                    <Icon className="size-4" />
                  </div>
                  <ArrowRight className="size-4 text-[var(--outline)] group-hover:text-[var(--primary)] group-hover:translate-x-0.5 motion-state" />
                </div>
                <div>
                  <p className="font-display text-[14px] font-bold text-[var(--on-surface)] leading-snug">
                    {card.title}
                  </p>
                  <p className="mt-0.5 font-mono-data text-[12px] font-semibold text-[var(--primary)]">
                    {card.metric}
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--on-surface-variant)] leading-snug">
                    {card.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. PRIORITY DECISION SPOTLIGHT (Unmistakable Action Required) */}
      {(pendingApprovals.length > 0 || liveApprovalExec) && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[15px] font-bold text-[var(--on-surface)] flex items-center gap-2">
              <ShieldCheck className="size-4 text-[var(--warning)]" />
              Perlu Keputusan Anda ({pendingApprovals.length})
            </h3>
          </div>
          {pendingApprovals.map((apr) => (
            <ApprovalActionCard
              key={apr.id}
              approval={apr}
              isStaff={state.activeRole === "staff"}
              liveExec={liveApprovalExec}
              onApprove={() => decideApproval(apr.id, "approve")}
              onReject={() => decideApproval(apr.id, "reject")}
              onQuickFollowUp={handleQuickRun}
              onNavigate={setActiveSection}
            />
          ))}
        </section>
      )}

      {/* 3. LIVE RUNNING MISSION STEPPER */}
      {liveTask && (
        <section className="flex flex-col gap-2">
          <h3 className="font-display text-[14px] font-bold text-[var(--primary)] flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" />
            Keloola Sedang Bekerja
          </h3>
          <MissionStepperCard task={liveTask} defaultExpanded />
        </section>
      )}

      {/* 4. ACTIVITY & CONVERSATION FEED (Shown once user interacts or approvals complete) */}
      {hasUserConversation && (
        <section className="flex flex-col gap-4 pt-2 border-t border-[var(--outline-variant)]">
          <h3 className="font-display text-[14px] font-bold text-[var(--on-surface-variant)]">
            Riwayat Tugas & Jawaban Keloola
          </h3>

          <div className="flex flex-col gap-4">
            {dataset.chatMessages
              .filter((_, idx) => idx > 0)
              .map((msg) => {
                const linkedTask = msg.taskId
                  ? dataset.agentTasks.find((t) => t.id === msg.taskId)
                  : undefined;
                const completedLinkedApprovals = (msg.approvalIds ?? [])
                  .map((id) => dataset.approvals.find((a) => a.id === id))
                  .filter(
                    (a): a is ApprovalRecord =>
                      a !== undefined && a.status !== "pending"
                  );

                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[88%] sm:max-w-[80%] rounded-[14px] rounded-tr-[4px] bg-[var(--primary)] px-4 py-2.5 text-[14px] leading-relaxed text-white shadow-xs">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface-card)] text-[var(--primary)]">
                      <Bot className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                      {linkedTask && (
                        <MissionStepperCard
                          task={linkedTask}
                          defaultExpanded={msg.id === latestTaskMessageId}
                        />
                      )}
                      <div className="rounded-[14px] rounded-tl-[4px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-4 py-3 text-[14px] leading-relaxed text-[var(--on-surface)] whitespace-pre-line">
                        {msg.content}
                      </div>
                      {completedLinkedApprovals.map((apr) => (
                        <ApprovalActionCard
                          key={apr.id}
                          approval={apr}
                          isStaff={state.activeRole === "staff"}
                          liveExec={liveApprovalExec}
                          onApprove={() => decideApproval(apr.id, "approve")}
                          onReject={() => decideApproval(apr.id, "reject")}
                          onQuickFollowUp={handleQuickRun}
                          onNavigate={setActiveSection}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      <div ref={scrollEndRef} />
    </div>
  );
}
