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
  ShoppingCart,
  Terminal,
  Truck,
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
  PurchaseOrder,
} from "@/types/opsmate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, formatIDR } from "@/lib/utils";

interface ProposalItemPreview {
  productName?: string;
  quantityOrdered?: number;
  unitPrice?: number;
  unit?: string;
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

function getApprovalActionPlan(approval: ApprovalRecord): string[] {
  if (approval.actionType === "submit_purchase_order") {
    return [
      `Kirim pesanan ke ${approval.supplierName ?? "supplier terpilih"}`,
      "Terbitkan nomor pelacakan & pantau jadwal tiba",
      "Siapkan tombol konfirmasi terima barang agar stok otomatis bertambah",
    ];
  }
  if (approval.actionType === "record_payment") {
    return [
      `Catat pembayaran ${formatIDR(approval.amount)} ke ${approval.supplierName ?? "supplier"}`,
      "Perbarui saldo arus kas & kurangi utang supplier",
    ];
  }
  if (approval.payloadSnapshot.mode === "goods_receipt") {
    return [
      "Tambahkan jumlah barang diterima langsung ke stok produk",
      "Tutup status pesanan menjadi Selesai Diterima",
    ];
  }
  return [
    "Terapkan penyesuaian stok pada katalog produk",
    "Catat riwayat koreksi stok dengan otorisasi Owner",
  ];
}

function OrderLifecycleTracker({
  po,
  supplierName,
  onReviewApproval,
  onConfirmReceive,
}: {
  po: PurchaseOrder;
  supplierName: string;
  onReviewApproval: () => void;
  onConfirmReceive: () => void;
}) {
  const stageIndex =
    po.status === "draft" || po.status === "pending_approval"
      ? 1
      : po.status === "approved" || po.status === "submitted"
        ? 2
        : po.status === "partially_received"
          ? 2
          : po.status === "received"
            ? 3
            : 1;

  const stages = [
    { label: "Cek Stok" },
    { label: "Setujui" },
    { label: "Dikirim" },
    { label: "Diterima" },
  ];

  const isWaitingApprove = po.status === "pending_approval" || po.status === "draft";
  const isWaitingReceive = po.status === "submitted" || po.status === "partially_received";

  return (
    <div className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3.5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-code text-[12px] font-semibold text-[var(--on-surface)]">
              {po.poNumber}
            </span>
            <Badge
              variant={
                po.status === "received"
                  ? "success"
                  : isWaitingApprove
                    ? "warning"
                    : "default"
              }
            >
              {po.status === "received"
                ? "Selesai"
                : isWaitingApprove
                  ? "Menunggu Izin"
                  : "Dalam Pengiriman"}
            </Badge>
          </div>
          <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5 truncate">
            {supplierName} · ETA {formatDate(po.expectedDeliveryDate)}
          </p>
        </div>
        <span className="font-mono-data text-[13px] font-bold text-[var(--on-surface)] whitespace-nowrap">
          {formatIDR(po.totalAmount)}
        </span>
      </div>

      {/* 4-Stage Visual Step Progress */}
      <div className="grid grid-cols-4 gap-1.5">
        {stages.map((st, idx) => {
          const isDone = idx < stageIndex || (idx === 3 && stageIndex === 3);
          const isCurrent = idx === stageIndex && stageIndex < 3;
          return (
            <div key={st.label} className="flex flex-col gap-1">
              <div
                className={`h-1.5 rounded-full ${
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
                className={`text-[10px] sm:text-[11px] font-semibold text-center leading-tight ${
                  isDone
                    ? "text-[var(--secondary)]"
                    : isCurrent
                      ? "text-[var(--on-surface)]"
                      : "text-[var(--outline)]"
                }`}
              >
                {idx + 1}. {st.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Clear Single Next-Step Action */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--outline-variant)]">
        <span className="text-[11px] text-[var(--on-surface-variant)] truncate">
          {isWaitingApprove
            ? "Langkah berikut: Setujui pesanan di atas"
            : isWaitingReceive
              ? po.shipmentTrackingCode
                ? `Resi: ${po.shipmentTrackingCode}`
                : "Langkah berikut: Konfirmasi saat barang tiba"
              : "Stok sudah otomatis bertambah"}
        </span>
        {isWaitingApprove && (
          <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] shrink-0" onClick={onReviewApproval}>
            Tinjau
          </Button>
        )}
        {isWaitingReceive && (
          <Button size="sm" variant="success" className="h-7 px-2.5 text-[11px] shrink-0" onClick={onConfirmReceive}>
            <Truck />
            Barang Sampai
          </Button>
        )}
      </div>
    </div>
  );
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
                  ? `${completedSteps}/${totalSteps} selesai · Menunggu izin Anda`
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
                className={`rounded-[10px] px-3 py-2 flex items-start gap-2.5 ${
                  isStepRunning
                    ? "border border-[var(--primary)]/40 bg-[var(--primary-container)]/50"
                    : isStepWaiting
                      ? "border border-[#F59E0B]/40 bg-[var(--warning-container)]/40"
                      : "bg-transparent"
                }`}
              >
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
                <div className="min-w-0 flex-1">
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
                      Sedang diproses...
                    </p>
                  )}
                  {!isStepRunning && step.detail && (
                    <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
                      {step.detail}
                    </p>
                  )}
                </div>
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
  const items = getProposalItems(approval);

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
                Butuh Persetujuan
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
          {approval.supplierName && (
            <p className="text-[12px] font-medium text-[var(--on-surface-variant)] mt-0.5">
              Supplier: <span className="text-[var(--on-surface)] font-semibold">{approval.supplierName}</span>
            </p>
          )}
        </div>

        <div className="sm:text-right shrink-0 flex sm:flex-col items-baseline sm:items-end justify-between border-t sm:border-t-0 border-[var(--outline-variant)] pt-2 sm:pt-0">
          <span className="text-[11px] font-medium text-[var(--on-surface-variant)]">
            Total Biaya
          </span>
          <span className="font-mono-data text-[17px] font-bold text-[var(--on-surface)] whitespace-nowrap">
            {formatIDR(approval.amount)}
          </span>
        </div>
      </div>

      {/* Structured item breakdown (easy 3-second scan, no wall of text!) */}
      {items.length > 0 && (
        <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] divide-y divide-[var(--outline-variant)]">
          {items.map((it, idx) => (
            <div
              key={idx}
              className="px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
            >
              <div className="min-w-0">
                <p className="font-semibold text-[var(--on-surface)] truncate">
                  {it.productName}
                </p>
                {it.quantityOrdered !== undefined && (
                  <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                    {it.quantityOrdered} {it.unit}
                    {it.unitPrice ? ` × ${formatIDR(it.unitPrice)}` : ""}
                  </p>
                )}
              </div>
              {it.quantityOrdered !== undefined && it.unitPrice !== undefined && (
                <span className="font-mono-data font-semibold text-[var(--on-surface)] whitespace-nowrap">
                  {formatIDR(it.quantityOrdered * it.unitPrice)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {isPending && (
        <div className="rounded-[10px] bg-[var(--surface)] px-3 py-2.5 flex flex-col gap-1">
          <p className="text-[11px] font-semibold text-[var(--on-surface-variant)]">
            Setelah Anda setujui, Keloola akan:
          </p>
          {actionPlan.map((line, i) => (
            <p
              key={i}
              className="text-[12px] text-[var(--on-surface)] flex items-start gap-1.5"
            >
              <span className="font-mono-data font-bold text-[var(--primary)]">
                {i + 1}.
              </span>
              <span>{line}</span>
            </p>
          ))}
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
              Hanya Business Owner yang dapat menyetujui.
            </span>
          ) : (
            <>
              <span className="text-[11px] text-[var(--on-surface-variant)]">
                Berlaku s/d {formatDateTime(approval.expiresAt)}
              </span>
              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onReject}>
                  Tolak
                </Button>
                <Button variant="success" size="sm" onClick={onApprove}>
                  <CheckCircle2 />
                  Setujui & Pesan
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {isExecuted && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#0D9488]/20">
          <p className="text-[12px] text-[var(--on-surface-variant)]">
            Disetujui oleh <span className="font-semibold text-[var(--on-surface)]">{approval.decidedBy}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {approval.actionType === "submit_purchase_order" && (
              <Button
                size="sm"
                onClick={() =>
                  onQuickFollowUp(
                    "Cek PO yang sudah dikirim dan siapkan verifikasi penerimaan barang ke inventory."
                  )
                }
              >
                <PackageCheck />
                Barang Sudah Sampai
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onNavigate(
                  approval.actionType === "record_payment"
                    ? "finance"
                    : approval.actionType === "inventory_adjustment"
                      ? "inventory"
                      : "procurement"
                )
              }
            >
              Lihat Detail
              <ArrowRight />
            </Button>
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
  const approvalSectionRef = useRef<HTMLDivElement | null>(null);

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
  // Keep recent active/completed orders visible right on Home so nothing ever "disappears"!
  const trackedOrders = dataset.purchaseOrders.filter(
    (po) => po.status !== "cancelled"
  ).slice(0, 3);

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

  // Symmetrical 2x2 Quick Action Grid — crisp on both mobile and desktop!
  const quickGrid = [
    {
      id: "restock",
      title: "Restock Stok",
      metric: lowStockCount > 0 ? `${lowStockCount} menipis` : "Aman",
      icon: Package,
      accent:
        lowStockCount > 0
          ? "bg-[var(--error-container)] text-[var(--error)]"
          : "bg-[#CCFBF1] text-[var(--secondary)]",
      action: () =>
        handleQuickRun(
          "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian."
        ),
    },
    {
      id: "receive",
      title: "Terima Barang",
      metric: receivablePOs > 0 ? `${receivablePOs} dikirim` : "Kosong",
      icon: ClipboardCheck,
      accent: "bg-[var(--primary-container)] text-[var(--primary)]",
      action: () =>
        handleQuickRun(
          "Cek PO yang sudah dikirim dan siapkan verifikasi penerimaan barang ke inventory."
        ),
    },
    {
      id: "finance",
      title: "Laba & Kas",
      metric: formatIDR(financial.estimatedNetProfit),
      icon: Wallet,
      accent: "bg-[#CCFBF1] text-[var(--secondary)]",
      action: () =>
        handleQuickRun(
          "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, dan arus kas saat ini."
        ),
    },
    {
      id: "sales",
      title: "Catat Jual",
      metric: `${dataset.sales.length} transaksi`,
      icon: ShoppingCart,
      accent: "bg-[var(--surface-container)] text-[var(--on-surface)]",
      action: () => setActiveSection("sales"),
    },
  ];

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6">
      {/* Greeting */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[21px] sm:text-[25px] font-bold tracking-[-0.025em] text-[var(--on-surface)] leading-tight">
            Halo, {firstName}
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--on-surface-variant)]">
            Ringkasan aksi penting untuk{" "}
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

      {/* 1. PRIORITY: Needs Your Decision Now (Top of hierarchy!) */}
      {(pendingApprovals.length > 0 || liveApprovalExec) && (
        <section ref={approvalSectionRef} className="flex flex-col gap-3">
          <h3 className="font-display text-[14px] font-bold text-[var(--on-surface)] flex items-center gap-2">
            <ShieldCheck className="size-4 text-[var(--warning)]" />
            Perlu Keputusan Anda ({pendingApprovals.length})
          </h3>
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

      {/* 2. SYMMETRICAL 2×2 QUICK ACTIONS (Perfect on mobile!) */}
      <section className="flex flex-col gap-2.5">
        <h3 className="font-display text-[14px] font-bold text-[var(--on-surface)]">
          Mau Lakukan Apa?
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {quickGrid.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                disabled={isBusy}
                onClick={item.action}
                className="group rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3.5 sm:p-4 text-left hover:border-[var(--primary)] hover:shadow-xs motion-state cursor-pointer disabled:opacity-50 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex size-9 items-center justify-center rounded-[10px] ${item.accent}`}
                  >
                    <Icon className="size-4" />
                  </div>
                  <ArrowRight className="size-4 text-[var(--outline)] group-hover:text-[var(--primary)] motion-state" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-[14px] font-bold text-[var(--on-surface)] leading-tight">
                    {item.title}
                  </p>
                  <p className="mt-0.5 font-mono-data text-[12px] font-semibold text-[var(--primary)] truncate">
                    {item.metric}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. CUSTOM COMMAND BAR (Cleanly positioned under Quick Actions) */}
      <section className="flex flex-col gap-2">
        <form
          onSubmit={handleSend}
          className="rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-2 shadow-xs focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary)]/15 motion-state flex items-end gap-2"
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
            placeholder="Atau ketik perintah bebas... (mis. restock 10 hari)"
            disabled={isBusy}
            className="flex-1 resize-none bg-transparent px-2.5 py-2 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--outline)] focus:outline-none max-h-24"
          />
          <Button
            type="submit"
            size="icon"
            disabled={isBusy || !input.trim()}
            aria-label="Jalankan perintah"
            className="shrink-0 size-9"
          >
            {isBusy ? <Loader2 className="animate-spin" /> : <ArrowUp />}
          </Button>
        </form>
      </section>

      {/* 4. LIVE RUNNING MISSION STEPPER */}
      {liveTask && (
        <section className="flex flex-col gap-2">
          <h3 className="font-display text-[14px] font-bold text-[var(--primary)] flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" />
            Keloola Sedang Bekerja
          </h3>
          <MissionStepperCard task={liveTask} defaultExpanded />
        </section>
      )}

      {/* 5. PERMANENT 4-STAGE ORDER TRACKER (Never disappears after Approve!) */}
      {trackedOrders.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[14px] font-bold text-[var(--on-surface)]">
              Alur Pesanan Barang (Restock)
            </h3>
            <button
              type="button"
              onClick={() => setActiveSection("procurement")}
              className="text-[12px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
            >
              Semua PO
            </button>
          </div>
          <div className="flex flex-col gap-2.5">
            {trackedOrders.map((po) => {
              const sup = dataset.suppliers.find((s) => s.id === po.supplierId);
              return (
                <OrderLifecycleTracker
                  key={po.id}
                  po={po}
                  supplierName={sup?.name ?? "Supplier"}
                  onReviewApproval={() =>
                    approvalSectionRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    })
                  }
                  onConfirmReceive={() =>
                    handleQuickRun(
                      `Cek status PO ${po.poNumber} dan siapkan verifikasi penerimaan barang ke inventory.`
                    )
                  }
                />
              );
            })}
          </div>
        </section>
      )}

      {/* 6. CONVERSATION & TASK HISTORY */}
      {hasUserConversation && (
        <section className="flex flex-col gap-3 pt-2 border-t border-[var(--outline-variant)]">
          <h3 className="font-display text-[14px] font-bold text-[var(--on-surface-variant)]">
            Riwayat Jawaban Keloola
          </h3>

          <div className="flex flex-col gap-3">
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
                      <div className="max-w-[88%] rounded-[14px] rounded-tr-[4px] bg-[var(--primary)] px-4 py-2.5 text-[13px] leading-relaxed text-white shadow-xs">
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
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      {linkedTask && (
                        <MissionStepperCard
                          task={linkedTask}
                          defaultExpanded={msg.id === latestTaskMessageId}
                        />
                      )}
                      <div className="rounded-[14px] rounded-tl-[4px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-4 py-3 text-[13px] leading-relaxed text-[var(--on-surface)] whitespace-pre-line">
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
