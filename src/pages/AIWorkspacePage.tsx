import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  Lock,
  Package,
  PackageCheck,
  ShieldCheck,
  Terminal,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import type {
  AgentTask,
  ApprovalRecord,
  LiveApprovalExecution,
  NavSection,
  PurchaseOrder,
} from "@/types/opsmate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import { formatDate, formatDateTime, formatIDR } from "@/lib/utils";

const SUGGESTIONS = [
  {
    label: "Restock stok untuk 10 hari",
    prompt:
      "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
  },
  {
    label: "Cek laba rugi & arus kas",
    prompt:
      "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, dan arus kas saat ini.",
  },
  {
    label: "Verifikasi barang PO sampai",
    prompt:
      "Cek PO yang sudah dikirim dan siapkan verifikasi penerimaan barang ke inventory.",
  },
  {
    label: "Audit stok menipis & overstock",
    prompt:
      "Audit seluruh kesehatan inventory, deteksi produk overstock, slow-moving, dan yang mendekati tanggal kedaluwarsa.",
  },
];

interface ProposalItemPreview {
  productName: string;
  quantityOrdered?: number;
  unitPrice?: number;
  unit: string;
}

function getProposalItems(approval: ApprovalRecord): ProposalItemPreview[] {
  const raw = approval.payloadSnapshot?.items;
  if (!Array.isArray(raw)) return [];
  return raw.map((it) => {
    const obj = it as Record<string, unknown>;
    return {
      productName: typeof obj.productName === "string" ? obj.productName : "Produk",
      quantityOrdered:
        typeof obj.quantityOrdered === "number"
          ? obj.quantityOrdered
          : typeof obj.quantityReceived === "number"
            ? obj.quantityReceived
            : undefined,
      unitPrice: typeof obj.unitPrice === "number" ? obj.unitPrice : undefined,
      unit: typeof obj.unit === "string" ? obj.unit : "",
    };
  });
}

function StepperBlock({
  task,
  defaultExpanded,
}: {
  task: AgentTask;
  defaultExpanded: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    if (task.status === "running") setExpanded(true);
  }, [task.status]);

  const total = task.planSteps.length;
  const done = task.planSteps.filter((s) => s.status === "completed").length;
  const isRunning = task.status === "running";
  const isAwaiting = task.status === "awaiting_approval";

  return (
    <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-[12px] hover:bg-[var(--surface)] motion-state cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          {isRunning ? (
            <Loader2 className="size-3.5 animate-spin text-[var(--primary)] shrink-0" />
          ) : isAwaiting ? (
            <Clock className="size-3.5 text-[var(--amber-due)] shrink-0" />
          ) : (
            <CheckCircle2 className="size-3.5 text-[var(--secondary)] shrink-0" />
          )}
          <span className="font-medium text-[var(--on-surface)] truncate">
            {isRunning
              ? task.summary
              : isAwaiting
                ? `${done}/${total} langkah selesai · Menunggu konfirmasi di panel kanan`
                : `Selesai ${total} langkah`}
          </span>
        </span>
        {expanded ? (
          <ChevronDown className="size-3.5 text-[var(--on-surface-variant)] shrink-0" />
        ) : (
          <ChevronRight className="size-3.5 text-[var(--on-surface-variant)] shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-[var(--outline-variant)] px-3 py-2.5 flex flex-col gap-1.5 bg-[var(--surface)]/60">
          {task.planSteps.map((step, i) => (
            <div key={step.id} className="flex items-start gap-2 text-[12px]">
              <div className="mt-0.5 shrink-0">
                {step.status === "completed" ? (
                  <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                ) : step.status === "running" ? (
                  <Loader2 className="size-3.5 animate-spin text-[var(--primary)]" />
                ) : step.status === "awaiting_approval" ? (
                  <Clock className="size-3.5 text-[var(--amber-due)]" />
                ) : (
                  <span className="inline-flex size-3.5 items-center justify-center rounded-full border border-[var(--outline)] text-[9px] text-[var(--outline)]">
                    {i + 1}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p
                  className={
                    step.status === "running"
                      ? "font-semibold text-[var(--primary)]"
                      : "font-medium text-[var(--on-surface)]"
                  }
                >
                  {step.title}
                </p>
                {step.detail && step.status !== "running" && (
                  <p className="text-[11px] text-[var(--on-surface-variant)]">
                    {step.detail}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PanelApprovalCard({
  approval,
  isStaff,
  liveExec,
  onApprove,
  onReject,
}: {
  approval: ApprovalRecord;
  isStaff: boolean;
  liveExec: LiveApprovalExecution | null;
  onApprove: () => void;
  onReject: () => void;
}) {
  const isExecuting = liveExec?.approvalId === approval.id;
  const items = getProposalItems(approval);

  return (
    <div
      className={`rounded-[12px] border p-3.5 flex flex-col gap-2.5 ${
        isExecuting
          ? "border-[var(--primary)] bg-[var(--primary-container)]/25"
          : "border-[#F59E0B]/55 bg-[#FFFDF8]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="mb-1">
            {isExecuting ? (
              <Badge variant="default">
                <Loader2 className="animate-spin" />
                Menjalankan...
              </Badge>
            ) : (
              <Badge variant="warning">
                <ShieldCheck />
                Konfirmasi
              </Badge>
            )}
          </div>
          <p className="font-display text-[14px] font-bold text-[var(--on-surface)] leading-snug">
            {approval.title}
          </p>
          {approval.supplierName && (
            <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5 truncate">
              {approval.supplierName}
            </p>
          )}
        </div>
        <span className="font-mono-data text-[14px] font-bold text-[var(--on-surface)] whitespace-nowrap">
          {formatIDR(approval.amount)}
        </span>
      </div>

      {items.length > 0 && (
        <div className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface-card)] divide-y divide-[var(--outline-variant)]">
          {items.map((it, i) => (
            <div
              key={i}
              className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[12px]"
            >
              <span className="truncate font-medium text-[var(--on-surface)]">
                {it.productName}
              </span>
              {it.quantityOrdered !== undefined && (
                <span className="font-mono-data text-[11px] text-[var(--on-surface-variant)] whitespace-nowrap shrink-0">
                  {it.quantityOrdered} {it.unit}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {isExecuting && liveExec ? (
        <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--primary)]/20">
          <p className="text-[11px] font-semibold text-[var(--primary)]">
            {liveExec.activeLabel}
          </p>
          {liveExec.steps.map((st) => (
            <div key={st.id} className="flex items-center gap-2 text-[11px]">
              {st.status === "completed" ? (
                <CheckCircle2 className="size-3 text-[var(--secondary)] shrink-0" />
              ) : st.status === "running" ? (
                <Loader2 className="size-3 animate-spin text-[var(--primary)] shrink-0" />
              ) : (
                <span className="inline-block size-3 rounded-full border border-[var(--outline)] shrink-0" />
              )}
              <span className="text-[var(--on-surface)] truncate">
                {st.title}
              </span>
            </div>
          ))}
        </div>
      ) : isStaff ? (
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--warning)] pt-1 border-t border-[var(--outline-variant)]">
          <Lock className="size-3.5 shrink-0" />
          Hanya Owner yang dapat menyetujui.
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--outline-variant)]">
          <span className="text-[10px] text-[var(--on-surface-variant)]">
            s/d {formatDateTime(approval.expiresAt)}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2.5 text-[11px]"
              onClick={onReject}
            >
              <XCircle />
              Tolak
            </Button>
            <Button
              variant="success"
              size="sm"
              className="h-7 px-2.5 text-[11px]"
              onClick={onApprove}
            >
              <CheckCircle2 />
              Setujui
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function PanelOrderCard({
  po,
  supplierName,
  onConfirmReceive,
}: {
  po: PurchaseOrder;
  supplierName: string;
  onConfirmReceive: () => void;
}) {
  const stageIndex =
    po.status === "draft" || po.status === "pending_approval"
      ? 1
      : po.status === "approved" ||
          po.status === "submitted" ||
          po.status === "partially_received"
        ? 2
        : po.status === "received"
          ? 3
          : 1;

  const stages = ["Cek", "Izin", "Kirim", "Terima"];
  const isWaitingApprove =
    po.status === "pending_approval" || po.status === "draft";
  const isWaitingReceive =
    po.status === "submitted" || po.status === "partially_received";

  return (
    <div className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3 flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-code text-[12px] font-semibold text-[var(--on-surface)] truncate">
            {po.poNumber}
          </p>
          <p className="text-[11px] text-[var(--on-surface-variant)] truncate">
            {supplierName} · ETA {formatDate(po.expectedDeliveryDate)}
          </p>
        </div>
        <span className="font-mono-data text-[12px] font-bold text-[var(--on-surface)] whitespace-nowrap">
          {formatIDR(po.totalAmount)}
        </span>
      </div>

      {/* 4-Stage Visual Bar */}
      <div className="grid grid-cols-4 gap-1">
        {stages.map((label, idx) => {
          const isDone = idx < stageIndex || (idx === 3 && stageIndex === 3);
          const isCurrent = idx === stageIndex && stageIndex < 3;
          return (
            <div key={label} className="flex flex-col gap-1">
              <div
                className={`h-1 rounded-full ${
                  isDone
                    ? "bg-[var(--secondary)]"
                    : isCurrent
                      ? isWaitingApprove
                        ? "bg-[var(--amber-due)]"
                        : "bg-[var(--primary)]"
                      : "bg-[var(--surface-container-high)]"
                }`}
              />
              <span
                className={`text-[10px] font-medium text-center ${
                  isDone
                    ? "text-[var(--secondary)]"
                    : isCurrent
                      ? "text-[var(--on-surface)] font-semibold"
                      : "text-[var(--outline)]"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {isWaitingReceive && (
        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--outline-variant)]">
          <span className="font-code text-[10px] text-[var(--on-surface-variant)] truncate">
            {po.shipmentTrackingCode ?? "Sedang dikirim"}
          </span>
          <Button
            size="sm"
            variant="success"
            className="h-6 px-2 text-[11px]"
            onClick={onConfirmReceive}
          >
            <Truck />
            Barang Sampai
          </Button>
        </div>
      )}

      {isWaitingApprove && (
        <p className="text-[11px] text-[var(--warning)] pt-1 border-t border-[var(--outline-variant)]">
          Menunggu persetujuan di atas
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

  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  );
  const trackedOrders = dataset.purchaseOrders
    .filter((po) => po.status !== "cancelled")
    .slice(0, 5);
  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;

  const conversationMessages = dataset.chatMessages.filter(
    (_, idx) => idx > 0
  );
  const hasConversation = conversationMessages.length > 0 || Boolean(liveTask);

  useEffect(() => {
    if (hasConversation) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [conversationMessages.length, liveTask?.planSteps, hasConversation]);

  const latestTaskMsgId = useMemo(() => {
    for (let i = conversationMessages.length - 1; i >= 0; i--) {
      if (conversationMessages[i].taskId) return conversationMessages[i].id;
    }
    return null;
  }, [conversationMessages]);

  const isBusy = isAgentRunning || Boolean(liveApprovalExec);
  const firstName = (state.currentUser?.fullName ?? "Owner").split(" ")[0];

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isBusy) return;
    const text = input.trim();
    setInput("");
    await runAgentInstruction(text);
  };

  const handleSuggestion = async (prompt: string) => {
    if (isBusy) return;
    await runAgentInstruction(prompt);
  };

  const goTo = (section: NavSection) => setActiveSection(section);

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden">
      {/* LEFT / CENTER: Pure ChatGPT / Gemini-Style Chat Interface (own scroll) */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--surface-card)] overflow-hidden">
        {/* Independently Scrollable Message Area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-6">
          {!hasConversation ? (
            /* Clean Centered Welcome State (ChatGPT / Gemini style) */
            <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto text-center gap-6">
              <KeloolaMark size="lg" />
              <div className="flex flex-col gap-1.5">
                <h2 className="font-display text-[28px] font-bold tracking-[-0.025em] text-[var(--on-surface)]">
                  Halo, {firstName}. Ada yang bisa Keloola bantu?
                </h2>
                <p className="text-[14px] text-[var(--on-surface-variant)]">
                  Ketik perintah operasional untuk{" "}
                  <span className="font-semibold text-[var(--on-surface)]">
                    {dataset.business.name}
                  </span>
                  . Setiap keputusan penting selalu menunggu konfirmasi Anda di panel samping.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 w-full max-w-xl">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSuggestion(s.prompt)}
                    className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] px-4 py-3 text-left text-[13px] font-medium text-[var(--on-surface)] hover:border-[var(--primary)] hover:bg-[var(--primary-container)]/35 motion-state cursor-pointer disabled:opacity-50 flex items-center justify-between gap-2"
                  >
                    <span>{s.label}</span>
                    <ArrowRight className="size-3.5 text-[var(--outline)] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active Clean Message Stream */
            <div className="max-w-3xl mx-auto flex flex-col gap-6 pb-4">
              {conversationMessages.map((msg) => {
                const linkedTask = msg.taskId
                  ? dataset.agentTasks.find((t) => t.id === msg.taskId)
                  : undefined;

                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[76%] rounded-[18px] bg-[var(--surface-container)] px-4 py-2.5 text-[14px] leading-relaxed text-[var(--on-surface)]">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <KeloolaMark size="sm" className="mt-0.5" />
                    <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                      {linkedTask && (
                        <StepperBlock
                          task={linkedTask}
                          defaultExpanded={msg.id === latestTaskMsgId}
                        />
                      )}
                      <div className="text-[14px] leading-relaxed text-[var(--on-surface)] whitespace-pre-line">
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              })}

              {liveTask && (
                <div className="flex items-start gap-3">
                  <KeloolaMark size="sm" className="mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <StepperBlock task={liveTask} defaultExpanded />
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>
          )}
        </div>

        {/* Sticky Bottom ChatGPT/Gemini-Style Input Bar */}
        <div className="px-6 pt-2 pb-5 bg-[var(--surface-card)]">
          <form
            onSubmit={handleSend}
            className="max-w-3xl mx-auto rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-2 flex items-end gap-2 focus-within:border-[var(--primary)] focus-within:bg-[var(--surface-card)] motion-state"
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
              placeholder="Tulis perintah ke Keloola... (mis. Pastikan stok cukup 10 hari)"
              disabled={isBusy}
              className="flex-1 resize-none bg-transparent px-1.5 py-1.5 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--outline)] focus:outline-none max-h-32"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isBusy || !input.trim()}
              aria-label="Kirim perintah"
              className="shrink-0 size-9 rounded-[10px]"
            >
              {isBusy ? <Loader2 className="animate-spin" /> : <ArrowUp />}
            </Button>
          </form>
          <p className="max-w-3xl mx-auto mt-2 text-center text-[11px] text-[var(--on-surface-variant)]">
            Keloola selalu meminta konfirmasi di panel kanan sebelum mengirim pesanan atau mencatat pembayaran.
          </p>
        </div>
      </div>

      {/* RIGHT SIDE PANEL: Dedicated Confirmation & Order Lifecycle Panel (own independent scroll) */}
      <aside className="hidden lg:flex lg:w-[360px] xl:w-[390px] shrink-0 min-h-0 h-full flex-col border-l border-[var(--outline-variant)] bg-[var(--surface)] overflow-hidden">
        {/* Fixed Panel Header */}
        <div className="px-4 py-3.5 shrink-0 border-b border-[var(--outline-variant)] bg-[var(--surface-card)] flex items-center justify-between gap-2">
          <span className="font-display text-[14px] font-bold text-[var(--on-surface)]">
            Panel Operasional
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[11px]"
            onClick={() => goTo("activity-logs")}
          >
            <Terminal />
            Log
          </Button>
        </div>

        {/* Independently Scrollable Panel Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 flex flex-col gap-5">
          {/* Section 1: Pending Confirmations (Human-in-the-Loop) */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)] flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-[var(--warning)]" />
                Perlu Konfirmasi
              </h3>
              <Badge
                variant={pendingApprovals.length > 0 ? "warning" : "neutral"}
                className="font-mono-data"
              >
                {pendingApprovals.length}
              </Badge>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3.5 text-[12px] text-[var(--on-surface-variant)] flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[var(--secondary)] shrink-0" />
                Tidak ada tindakan yang menunggu konfirmasi.
              </div>
            ) : (
              pendingApprovals.map((apr) => (
                <PanelApprovalCard
                  key={apr.id}
                  approval={apr}
                  isStaff={state.activeRole === "staff"}
                  liveExec={liveApprovalExec}
                  onApprove={() => decideApproval(apr.id, "approve")}
                  onReject={() => decideApproval(apr.id, "reject")}
                />
              ))
            )}
          </section>

          {/* Section 2: Order Lifecycle Tracker */}
          <section className="flex flex-col gap-2.5 pt-4 border-t border-[var(--outline-variant)]">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)] flex items-center gap-1.5">
                <PackageCheck className="size-3.5 text-[var(--primary)]" />
                Alur Pesanan Barang
              </h3>
              <button
                type="button"
                onClick={() => goTo("procurement")}
                className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
              >
                Semua PO
              </button>
            </div>

            {trackedOrders.length === 0 ? (
              <div className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3.5 text-[12px] text-[var(--on-surface-variant)]">
                Belum ada pesanan barang aktif.
              </div>
            ) : (
              trackedOrders.map((po) => {
                const sup = dataset.suppliers.find(
                  (s) => s.id === po.supplierId
                );
                return (
                  <PanelOrderCard
                    key={po.id}
                    po={po}
                    supplierName={sup?.name ?? "Supplier"}
                    onConfirmReceive={() =>
                      handleSuggestion(
                        `Cek status PO ${po.poNumber} dan siapkan verifikasi penerimaan barang ke inventory.`
                      )
                    }
                  />
                );
              })
            )}
          </section>

          {/* Section 3: Compact Quick Status Links */}
          <section className="flex flex-col gap-2 pt-4 border-t border-[var(--outline-variant)]">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
              Ringkasan Cepat
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => goTo("inventory")}
                className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-2.5 text-left hover:border-[var(--primary)] motion-state cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--on-surface-variant)]">
                  <span>Stok Kritis</span>
                  <Package className="size-3.5" />
                </div>
                <p className="mt-1 font-mono-data text-[15px] font-bold text-[var(--on-surface)]">
                  {lowStockCount} SKU
                </p>
              </button>
              <button
                type="button"
                onClick={() => goTo("finance")}
                className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-2.5 text-left hover:border-[var(--primary)] motion-state cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--on-surface-variant)]">
                  <span>Keuangan</span>
                  <Wallet className="size-3.5" />
                </div>
                <p className="mt-1 text-[13px] font-bold text-[var(--primary)]">
                  Lihat Kas →
                </p>
              </button>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
