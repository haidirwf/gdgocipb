import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  Lock,
  PackageCheck,
  ShieldCheck,
  Terminal,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { scanProactiveTriggers } from "@/lib/agentRuntime";
import type {
  AgentTask,
  ApprovalRecord,
  LiveApprovalExecution,
  NavSection,
} from "@/types/opsmate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatIDR } from "@/lib/utils";

const QUICK_ACTIONS = [
  {
    label: "Restock 10 hari",
    prompt:
      "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
  },
  {
    label: "Laba rugi & arus kas",
    prompt:
      "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, dan arus kas saat ini.",
  },
  {
    label: "Terima barang PO",
    prompt:
      "Cek PO yang sudah dikirim dan siapkan verifikasi penerimaan barang ke inventory.",
  },
];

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
    if (task.status === "running" || defaultExpanded) {
      setExpanded(true);
    }
  }, [task.status, defaultExpanded]);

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
      {/* Header + Progress Summary */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex flex-col gap-2 px-4 py-3 text-left hover:bg-[var(--surface)]/70 motion-state cursor-pointer"
      >
        <div className="flex items-center justify-between gap-3">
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
                ? `Langkah ${Math.min(runningStepIdx + 1, totalSteps)} dari ${totalSteps} — ${task.summary}`
                : isAwaiting
                  ? `Selesai ${completedSteps}/${totalSteps} langkah · Menunggu persetujuan Anda`
                  : `Selesai menjalankan seluruh ${totalSteps} langkah`}
            </span>
          </div>
          <span className="flex items-center gap-1 text-[12px] font-medium text-[var(--primary)] shrink-0">
            {expanded ? "Ringkas" : "Lihat langkah"}
            {expanded ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </span>
        </div>

        {/* Visual Progress Bar */}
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

      {/* Detailed Step-by-Step Timeline */}
      {expanded && (
        <div className="border-t border-[var(--outline-variant)] px-4 py-3 flex flex-col gap-2 bg-[var(--surface)]/45">
          {task.planSteps.map((step, idx) => {
            const isStepRunning = step.status === "running";
            const isStepDone = step.status === "completed";
            const isStepWaiting = step.status === "awaiting_approval";
            return (
              <div
                key={step.id}
                className={`rounded-[10px] px-3 py-2 flex items-start justify-between gap-3 transition-colors ${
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
                        Sedang diproses oleh OpsMate...
                      </p>
                    )}
                    {!isStepRunning && step.detail && (
                      <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
                        {step.detail}
                      </p>
                    )}
                  </div>
                </div>

                <span className="shrink-0 mt-0.5">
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

function InlineApprovalCard({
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
      className={`rounded-[12px] border p-4 flex flex-col gap-3 ${
        isExecuting
          ? "border-[var(--primary)] bg-[var(--primary-container)]/25"
          : isPending
            ? "border-[#F59E0B]/60 bg-[#FFFDF8]"
            : isExecuted
              ? "border-[#0D9488]/35 bg-[#F0FDFA]/70"
              : "border-[var(--outline-variant)] bg-[var(--surface)]"
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {isExecuting ? (
              <Badge variant="default">
                <Loader2 className="animate-spin" />
                AI Sedang Menjalankan Persetujuan
              </Badge>
            ) : isPending ? (
              <Badge variant="warning">
                <ShieldCheck />
                Menunggu Persetujuan Anda
              </Badge>
            ) : isExecuted ? (
              <Badge variant="success">
                <CheckCircle2 />
                Selesai Dijalankan AI
              </Badge>
            ) : (
              <Badge variant="destructive">
                <XCircle />
                Ditolak
              </Badge>
            )}
          </div>
          <p className="font-display text-[15px] font-bold text-[var(--on-surface)]">
            {approval.title}
          </p>
          <p className="text-[13px] text-[var(--on-surface-variant)] mt-0.5 leading-relaxed">
            {approval.summary}
          </p>
        </div>

        <div className="text-right shrink-0 pl-2">
          <p className="text-[11px] font-medium text-[var(--on-surface-variant)]">
            Total
          </p>
          <p className="font-mono-data text-[16px] font-bold text-[var(--on-surface)] whitespace-nowrap mt-0.5">
            {formatIDR(approval.amount)}
          </p>
        </div>
      </div>

      {/* BEFORE APPROVE: Crystal-clear preview of what AI will do next */}
      {isPending && (
        <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-3.5 py-2.5 flex flex-col gap-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
            Yang akan dilakukan AI setelah Anda setujui:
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

      {/* DURING APPROVE: Live visible post-approval execution stepper! */}
      {isExecuting && liveExec && (
        <div className="rounded-[10px] border border-[var(--primary)]/35 bg-[var(--surface-card)] p-3 flex flex-col gap-2">
          <p className="text-[12px] font-semibold text-[var(--primary)] flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin shrink-0" />
            {liveExec.activeLabel}
          </p>
          <div className="flex flex-col gap-1.5 pt-1 border-t border-[var(--outline-variant)]">
            {liveExec.steps.map((st, idx) => (
              <div
                key={st.id}
                className="flex items-center gap-2 text-[12px]"
              >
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

      {/* Action Buttons while Pending */}
      {isPending && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--outline-variant)]">
          {isStaff ? (
            <span className="text-[12px] font-medium text-[var(--warning)] flex items-center gap-1.5">
              <Lock className="size-3.5" />
              Hanya Business Owner yang dapat menyetujui tindakan ini.
            </span>
          ) : (
            <>
              <span className="text-[11px] text-[var(--on-surface-variant)]">
                Berlaku hingga {formatDateTime(approval.expiresAt)}
              </span>
              <div className="flex items-center gap-2">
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

      {/* AFTER EXECUTE: Clear Next-Step Action Buttons */}
      {isExecuted && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#0D9488]/20">
          <p className="text-[12px] text-[var(--on-surface-variant)]">
            Disetujui oleh{" "}
            <span className="font-semibold text-[var(--on-surface)]">
              {approval.decidedBy}
            </span>{" "}
            · {formatDateTime(approval.decidedAt ?? approval.createdAt)}
          </p>
          <div className="flex items-center gap-2">
            {approval.actionType === "submit_purchase_order" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigate("procurement")}
                >
                  Lihat di Pengadaan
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
                  Konfirmasi Barang Sampai
                </Button>
              </>
            )}
            {approval.actionType === "record_payment" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigate("finance")}
              >
                Lihat di Keuangan
                <ArrowRight />
              </Button>
            )}
            {approval.actionType === "inventory_adjustment" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigate("inventory")}
              >
                Cek Stok Terbaru
                <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      )}

      {!isPending && !isExecuting && !isExecuted && approval.decidedBy && (
        <p className="text-[11px] text-[var(--on-surface-variant)] pt-1 border-t border-[var(--outline-variant)]">
          Ditolak oleh{" "}
          <span className="font-semibold text-[var(--on-surface)]">
            {approval.decidedBy}
          </span>{" "}
          pada {formatDateTime(approval.decidedAt ?? approval.createdAt)}
        </p>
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

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [
    dataset.chatMessages.length,
    liveTask?.planSteps,
    liveApprovalExec?.activeLabel,
    isAgentRunning,
  ]);

  const triggers = useMemo(() => scanProactiveTriggers(dataset), [dataset]);
  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  );

  const attachedApprovalIds = useMemo(
    () => new Set(dataset.chatMessages.flatMap((m) => m.approvalIds ?? [])),
    [dataset.chatMessages]
  );
  const standalonePendingApprovals = pendingApprovals.filter(
    (a) => !attachedApprovalIds.has(a.id)
  );

  // Identify latest message with a taskId so we keep its stepper open by default
  const latestTaskMessageId = useMemo(() => {
    for (let i = dataset.chatMessages.length - 1; i >= 0; i--) {
      if (dataset.chatMessages[i].taskId) return dataset.chatMessages[i].id;
    }
    return null;
  }, [dataset.chatMessages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isAgentRunning || Boolean(liveApprovalExec)) return;
    const text = input.trim();
    setInput("");
    await runAgentInstruction(text);
  };

  const handleQuickRun = async (prompt: string) => {
    if (isAgentRunning || Boolean(liveApprovalExec)) return;
    await runAgentInstruction(prompt);
  };

  const isBusy = isAgentRunning || Boolean(liveApprovalExec);

  return (
    <div className="flex flex-col xl:flex-row gap-5 xl:h-[calc(100vh-6.75rem)] xl:overflow-hidden">
      {/* CENTER: Single Linear Conversational Mission Flow */}
      <div className="flex-1 min-w-0 flex flex-col rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface-card)] shadow-xs overflow-hidden">
        {/* Live Status Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--outline-variant)] px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 items-center justify-center rounded-[10px] bg-[var(--primary-container)] text-[var(--primary)] shrink-0">
              {isBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Bot className="size-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display text-[15px] font-bold text-[var(--on-surface)] truncate">
                Asisten Operasional OpsMate
              </p>
              <p className="text-[12px] text-[var(--on-surface-variant)] truncate">
                {liveTask
                  ? liveTask.summary
                  : liveApprovalExec
                    ? liveApprovalExec.activeLabel
                    : `Siap membantu operasional ${dataset.business.name}`}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveSection("activity-logs")}
            className="text-[12px] shrink-0"
          >
            <Terminal />
            Log Teknis
          </Button>
        </div>

        {/* Linear Scrollable Stream */}
        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5 bg-[var(--surface)]/50">
          {/* Standalone Pending Approvals */}
          {standalonePendingApprovals.map((apr) => (
            <InlineApprovalCard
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

          {/* Conversation & Embedded Mission Results */}
          {dataset.chatMessages.map((msg) => {
            const linkedTask = msg.taskId
              ? dataset.agentTasks.find((t) => t.id === msg.taskId)
              : undefined;
            const linkedApprovals = (msg.approvalIds ?? [])
              .map((id) => dataset.approvals.find((a) => a.id === id))
              .filter((a): a is ApprovalRecord => Boolean(a));

            if (msg.role === "user") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[82%] rounded-[14px] rounded-tr-[4px] bg-[var(--primary)] px-4 py-3 text-[14px] leading-relaxed text-white shadow-xs">
                    {msg.content}
                  </div>
                </div>
              );
            }

            const keepExpanded = msg.id === latestTaskMessageId;

            return (
              <div key={msg.id} className="flex items-start gap-3 max-w-[94%]">
                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface-card)] text-[var(--primary)]">
                  <Bot className="size-4" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                  {/* Clear step-by-step progress card (latest stays expanded so user clearly sees every step!) */}
                  {linkedTask && (
                    <MissionStepperCard
                      task={linkedTask}
                      defaultExpanded={keepExpanded}
                    />
                  )}

                  {/* Assistant Summary */}
                  <div className="rounded-[14px] rounded-tl-[4px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-4 py-3.5 text-[14px] leading-relaxed text-[var(--on-surface)] whitespace-pre-line">
                    {msg.content}
                  </div>

                  {/* Embedded Transparent Approval Cards */}
                  {linkedApprovals.map((apr) => (
                    <InlineApprovalCard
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

          {/* Live Running Mission Stepper */}
          {liveTask && (
            <div className="flex items-start gap-3 max-w-[94%]">
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--primary-container)] text-[var(--primary)]">
                <Loader2 className="size-4 animate-spin" />
              </div>
              <div className="flex-1 min-w-0">
                <MissionStepperCard task={liveTask} defaultExpanded />
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Bottom-Anchored Composer */}
        <div className="border-t border-[var(--outline-variant)] bg-[var(--surface-card)] p-4 flex flex-col gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_ACTIONS.map((qa) => (
              <button
                key={qa.label}
                type="button"
                disabled={isBusy}
                onClick={() => handleQuickRun(qa.prompt)}
                className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--on-surface)] hover:border-[var(--primary)] hover:bg-[var(--primary-container)]/50 hover:text-[var(--primary)] motion-state cursor-pointer disabled:opacity-50"
              >
                {qa.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-end gap-2 rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2 focus-within:border-[var(--primary)] focus-within:bg-[var(--surface-card)] focus-within:ring-2 focus-within:ring-[var(--primary)]/15 motion-state"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Ketik perintah operasional... (mis. Pastikan stok cukup 10 hari dan siapkan PO)"
              disabled={isBusy}
              className="flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--outline)] focus:outline-none max-h-28"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isBusy || !input.trim()}
              aria-label="Kirim instruksi"
              className="shrink-0"
            >
              {isBusy ? <Loader2 className="animate-spin" /> : <ArrowUp />}
            </Button>
          </form>
        </div>
      </div>

      {/* RIGHT: Slim, Calm "Perlu Perhatian Hari Ini" Sidebar */}
      <aside className="xl:w-[320px] shrink-0 flex flex-col gap-4 xl:overflow-y-auto">
        <div className="rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-4 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-[var(--on-surface)]">
              Perlu Perhatian Hari Ini
            </h2>
            <Badge
              variant={triggers.length > 0 ? "warning" : "success"}
              className="font-mono-data"
            >
              {triggers.length}
            </Badge>
          </div>

          {triggers.length === 0 ? (
            <div className="rounded-[10px] bg-[var(--surface)] p-3.5 text-[13px] text-[var(--on-surface-variant)] flex items-center gap-2">
              <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
              Operasional bisnis berjalan lancar.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {triggers.slice(0, 4).map((trig) => (
                <div
                  key={trig.id}
                  className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-start gap-2">
                    {trig.severity === "critical" ? (
                      <AlertTriangle className="size-4 text-[var(--error)] shrink-0 mt-0.5" />
                    ) : trig.category === "receiving" ? (
                      <PackageCheck className="size-4 text-[var(--primary)] shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="size-4 text-[var(--amber-due)] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--on-surface)] leading-snug">
                        {trig.title}
                      </p>
                      <p className="text-[12px] text-[var(--on-surface-variant)] mt-1 leading-relaxed">
                        {trig.detail}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => handleQuickRun(trig.suggestedPrompt)}
                    className="w-full"
                  >
                    Tangani Otomatis
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Links */}
        <div className="rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-4 flex flex-col gap-2 shadow-xs">
          <p className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
            Akses Cepat Data Bisnis
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "inventory", label: "Stok & SKU" },
                { id: "sales", label: "Penjualan" },
                { id: "procurement", label: "Purchase Order" },
                { id: "finance", label: "Keuangan" },
              ] as const
            ).map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => setActiveSection(link.id)}
                className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-2 text-left text-[12px] font-semibold text-[var(--on-surface)] hover:border-[var(--primary)] hover:text-[var(--primary)] motion-state cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
