import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  FileBarChart2,
  Loader2,
  PackageCheck,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Truck,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import {
  calculateDemandForecast,
  calculateFinancialSummary,
} from "@/lib/engine";
import { HitlApprovalCard } from "@/components/agent/HitlApprovalCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatDateTime, formatIDR } from "@/lib/utils";

const GOAL_BLUEPRINTS = [
  {
    id: "restock-10d",
    title: "Otomasi Restock 10 Hari",
    desc: "Hitung proyeksi permintaan deterministik, bandingkan skor supplier, dan susun draft PO siap setujui.",
    toolsTag: "6 Tools",
    gateTag: "Gerbang HITL",
    icon: PackageCheck,
    prompt:
      "Pastikan seluruh stok bisnis cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
  },
  {
    id: "stock-audit",
    title: "Audit Kesehatan Stok & Risiko",
    desc: "Deteksi SKU kritis rawan habis, overstock >45 hari yang menahan modal, dan bahan mendekati kedaluwarsa.",
    toolsTag: "3 Tools",
    gateTag: "Otomatis",
    icon: AlertTriangle,
    prompt:
      "Audit seluruh kesehatan stok, deteksi produk overstock, slow-moving, dan yang mendekati tanggal kedaluwarsa.",
  },
  {
    id: "finance-report",
    title: "Laporan Laba Rugi & Arus Kas",
    desc: "Hitung Revenue, COGS, Gross Profit, Net Profit, dan kewajiban utang supplier (AP) dari ledger aktual.",
    toolsTag: "3 Tools",
    gateTag: "Otomatis",
    icon: FileBarChart2,
    prompt:
      "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, arus kas, dan kewajiban supplier saat ini.",
  },
  {
    id: "track-orders",
    title: "Lacak PO & Uji Auto-Retry Kanal",
    desc: "Sinkronkan status pengiriman seluruh PO aktif sekaligus buktikan mekanisme retry otomatis saat gateway sibuk.",
    toolsTag: "3 Tools",
    gateTag: "Auto-Retry",
    icon: Truck,
    prompt:
      "Lacak status semua purchase order dan pengiriman aktif saat ini serta verifikasi pemulihan retry kanal supplier.",
  },
];

export function AIWorkspacePage() {
  const {
    state,
    dataset,
    selectedTaskId,
    setSelectedTaskId,
    isAgentRunning,
    executingApprovalId,
    runAgentInstruction,
    updatePendingApprovalItem,
    decideApproval,
    navigateTo,
  } = useOpsMate();

  const [instruction, setInstruction] = useState("");
  const [selectedStandaloneApprovalId, setSelectedStandaloneApprovalId] =
    useState<string | null>(null);
  const [expandedStepIds, setExpandedStepIds] = useState<Record<string, boolean>>({});

  const financial = useMemo(() => calculateFinancialSummary(dataset), [dataset]);
  const forecasts = useMemo(
    () => calculateDemandForecast(dataset.products, dataset.sales, 10),
    [dataset.products, dataset.sales]
  );

  // Uncovered shortage SKUs (not yet in a pending/draft/submitted PO)
  const uncoveredShortages = useMemo(() => {
    const covered = new Set(
      dataset.purchaseOrders
        .filter((po) =>
          ["pending_approval", "draft", "submitted"].includes(po.status)
        )
        .flatMap((po) => po.items.map((i) => i.productId))
    );
    return forecasts.filter(
      (f) => f.recommendedOrderQty > 0 && !covered.has(f.productId)
    );
  }, [dataset.purchaseOrders, forecasts]);

  const receivablePos = useMemo(
    () =>
      dataset.purchaseOrders.filter(
        (po) => po.status === "submitted" || po.status === "partially_received"
      ),
    [dataset.purchaseOrders]
  );

  // Standalone approvals not tied to an AgentTask (e.g. Staff sensitive stock adjustment or Manual PO)
  const standaloneApprovals = useMemo(
    () => dataset.approvals.filter((a) => !a.taskId),
    [dataset.approvals]
  );

  const activeTask = useMemo(() => {
    if (!selectedTaskId) return null;
    return dataset.agentTasks.find((t) => t.id === selectedTaskId) ?? null;
  }, [dataset.agentTasks, selectedTaskId]);

  const activeStandaloneApproval = useMemo(() => {
    if (!selectedStandaloneApprovalId) return null;
    return (
      dataset.approvals.find((a) => a.id === selectedStandaloneApprovalId) ??
      null
    );
  }, [dataset.approvals, selectedStandaloneApprovalId]);

  const taskApprovals = useMemo(() => {
    if (!activeTask) return [];
    return dataset.approvals.filter((a) => a.taskId === activeTask.id);
  }, [dataset.approvals, activeTask]);

  const toggleStepPayload = (stepId: string) => {
    setExpandedStepIds((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const handleLaunchGoal = async (promptText: string) => {
    if (!promptText.trim() || isAgentRunning) return;
    setSelectedStandaloneApprovalId(null);
    setInstruction("");
    await runAgentInstruction(promptText);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleLaunchGoal(instruction);
  };

  // Compute 4-Phase Lifecycle State for activeTask
  const lifecyclePhases = useMemo(() => {
    if (!activeTask) return [];
    const hasHitl =
      taskApprovals.length > 0 || activeTask.category === "procurement";
    const isRunning = activeTask.status === "running";
    const isWaitingHitl = activeTask.status === "awaiting_approval";
    const isDone = activeTask.status === "completed";
    const isCancelled = activeTask.status === "cancelled";

    const toolsDone =
      isWaitingHitl ||
      isDone ||
      isCancelled ||
      activeTask.planSteps.filter((s) => s.status === "completed").length >=
        Math.max(1, activeTask.planSteps.length - 1);

    return [
      {
        step: "1",
        label: "1. Rencana",
        state: "done" as const,
      },
      {
        step: "2",
        label: "2. Tool Backend",
        state: toolsDone ? ("done" as const) : isRunning ? ("active" as const) : ("pending" as const),
      },
      {
        step: "3",
        label: hasHitl ? "3. Gerbang HITL" : "3. Otomatis",
        state: isWaitingHitl
          ? ("warning" as const)
          : isCancelled
            ? ("error" as const)
            : isDone
              ? ("done" as const)
              : ("pending" as const),
      },
      {
        step: "4",
        label: "4. Eksekusi",
        state: isDone
          ? ("done" as const)
          : isCancelled
            ? ("error" as const)
            : ("pending" as const),
      },
    ];
  }, [activeTask, taskApprovals.length]);

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 overflow-hidden bg-[var(--surface)]">
      {/* LEFT RAIL: Proactive Detections + Mission List (Independent Scroll) */}
      <aside className="w-full lg:w-[310px] xl:w-[330px] shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--outline-variant)] bg-[var(--surface-card)] flex flex-col lg:h-full max-h-[42vh] lg:max-h-none overflow-hidden">
        <div className="p-3.5 border-b border-[var(--outline-variant)] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="font-display text-[14px] font-bold text-[var(--on-surface)]">
              Misi & Deteksi Agen
            </p>
            <p className="text-[11px] text-[var(--on-surface-variant)]">
              {dataset.agentTasks.length} misi •{" "}
              {dataset.approvals.filter((a) => a.status === "pending").length}{" "}
              menunggu otorisasi
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant={!activeTask && !activeStandaloneApproval ? "default" : "outline"}
            onClick={() => {
              setSelectedTaskId(null);
              setSelectedStandaloneApprovalId(null);
            }}
          >
            <Plus />
            Misi Baru
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-4">
          {/* Proactive Operational Triggers */}
          {(uncoveredShortages.length > 0 ||
            receivablePos.length > 0 ||
            standaloneApprovals.some((a) => a.status === "pending")) && (
            <div className="flex flex-col gap-2">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--outline)]">
                Deteksi Proaktif
              </p>

              {uncoveredShortages.length > 0 && (
                <div className="rounded-[10px] border border-[#BA1A1A]/25 bg-[#FEF2F2]/60 p-3 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#7F1D1D] flex items-center gap-1.5">
                      <AlertTriangle className="size-3.5 shrink-0 text-[var(--error)]" />
                      {uncoveredShortages.length} SKU Kritis Belum Dipesan
                    </span>
                  </div>
                  <p className="text-[11px] text-[#7F1D1D]/85 leading-relaxed">
                    {uncoveredShortages
                      .slice(0, 3)
                      .map((u) => `${u.productName} (${u.daysOfCover} hr)`)
                      .join(" • ")}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isAgentRunning}
                    onClick={() => handleLaunchGoal(GOAL_BLUEPRINTS[0].prompt)}
                    className="w-full h-8 text-[12px]"
                  >
                    <Bot />
                    Jalankan Restock 10 Hari
                  </Button>
                </div>
              )}

              {standaloneApprovals
                .filter((a) => a.status === "pending")
                .map((apr) => (
                  <button
                    key={apr.id}
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(null);
                      setSelectedStandaloneApprovalId(apr.id);
                    }}
                    className={cn(
                      "w-full text-left rounded-[10px] border p-3 motion-state cursor-pointer flex flex-col gap-1",
                      selectedStandaloneApprovalId === apr.id
                        ? "border-[var(--primary)] bg-[var(--primary-container)]/50"
                        : "border-[#F59E0B]/40 bg-[#FFFBEB]/70 hover:border-[#F59E0B]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="warning">
                        <ShieldAlert />
                        Approval Manual
                      </Badge>
                      <span className="font-mono-data text-[12px] font-bold">
                        {formatIDR(apr.amount)}
                      </span>
                    </div>
                    <p className="text-[12px] font-bold text-[var(--on-surface)] mt-0.5">
                      {apr.title}
                    </p>
                    <p className="text-[11px] text-[var(--on-surface-variant)] line-clamp-2">
                      {apr.summary}
                    </p>
                  </button>
                ))}

              {receivablePos.length > 0 && (
                <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-[var(--on-surface)] flex items-center gap-1.5">
                      <Truck className="size-3.5 text-[var(--primary)] shrink-0" />
                      {receivablePos.length} Pengiriman Berjalan
                    </p>
                    <p className="text-[11px] text-[var(--on-surface-variant)] truncate">
                      {receivablePos[0].poNumber} siap diterima di gudang
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-[11px] shrink-0"
                    onClick={() => navigateTo("supply-chain", "orders")}
                  >
                    Terima
                    <ArrowRight className="size-3" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Mission History List */}
          <div className="flex flex-col gap-1.5">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--outline)]">
              Riwayat Misi Agen ({dataset.agentTasks.length})
            </p>

            {dataset.agentTasks.length === 0 ? (
              <div className="rounded-[10px] border border-dashed border-[var(--outline-variant)] p-4 text-center text-[12px] text-[var(--on-surface-variant)]">
                Belum ada misi di workspace ini. Pilih salah satu skenario di kanan untuk memulai.
              </div>
            ) : (
              dataset.agentTasks.map((task) => {
                const isSelected =
                  selectedTaskId === task.id && !selectedStandaloneApprovalId;
                const pendingForTask = dataset.approvals.filter(
                  (a) => a.taskId === task.id && a.status === "pending"
                ).length;

                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setSelectedStandaloneApprovalId(null);
                      setSelectedTaskId(task.id);
                    }}
                    className={cn(
                      "w-full text-left rounded-[10px] border p-3 motion-state cursor-pointer flex flex-col gap-1.5",
                      isSelected
                        ? "border-[var(--primary)] bg-[var(--primary-container)]/45"
                        : "border-[var(--outline-variant)] bg-white hover:bg-[var(--surface)]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant={
                          task.status === "completed"
                            ? "success"
                            : task.status === "awaiting_approval"
                              ? "warning"
                              : task.status === "running"
                                ? "default"
                                : "destructive"
                        }
                      >
                        {task.status === "completed" ? (
                          <CheckCircle2 />
                        ) : task.status === "awaiting_approval" ? (
                          <Clock />
                        ) : task.status === "running" ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <XCircle />
                        )}
                        {task.status === "awaiting_approval"
                          ? `Persetujuan (${pendingForTask})`
                          : task.status === "completed"
                            ? "Selesai"
                            : task.status === "running"
                              ? "Berjalan"
                              : "Dibatalkan"}
                      </Badge>
                      <span className="font-mono-data text-[10px] text-[var(--outline)]">
                        {task.planSteps.length} langkah
                      </span>
                    </div>
                    <p className="text-[12.5px] font-semibold text-[var(--on-surface)] line-clamp-2 leading-snug">
                      {task.instruction}
                    </p>
                    <p className="text-[11px] text-[var(--on-surface-variant)] line-clamp-1">
                      {task.summary}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* RIGHT CANVAS: Mission Execution / Goal Launcher + Docked Command Bar */}
      <section className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        {/* Scrollable Canvas Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-[820px] mx-auto flex flex-col gap-5">
            {activeStandaloneApproval ? (
              /* STANDALONE APPROVAL VIEW (e.g. Staff Sensitive Stock Adjustment or Manual PO) */
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="font-display text-[20px] font-bold text-[var(--on-surface)]">
                    Tinjauan Persetujuan Operasional
                  </h2>
                  <p className="text-[13px] text-[var(--on-surface-variant)]">
                    Tindakan sensitif ini membutuhkan otorisasi eksplisit Business Owner sebelum dieksekusi permanen.
                  </p>
                </div>
                <HitlApprovalCard
                  approval={activeStandaloneApproval}
                  linkedPo={dataset.purchaseOrders.find(
                    (po) => po.id === activeStandaloneApproval.targetEntityId
                  )}
                  activeRole={state.activeRole}
                  currentNetCashFlow={financial.netCashFlow}
                  isExecuting={executingApprovalId === activeStandaloneApproval.id}
                  onUpdateItem={updatePendingApprovalItem}
                  onDecide={decideApproval}
                  onGoToReceive={() => navigateTo("supply-chain", "orders")}
                />
              </div>
            ) : !activeTask ? (
              /* STATE 1: CLEAN GOAL LAUNCHER */
              <div className="flex flex-col gap-6 py-2">
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default" className="font-code">
                      <Cpu />
                      {dataset.business.geminiModel}
                    </Badge>
                    <Badge variant="neutral">15 Tools Tervalidasi</Badge>
                    <Badge variant="success">
                      <ShieldCheck />
                      Human-in-the-Loop Aktif
                    </Badge>
                  </div>
                  <h2 className="font-display text-[24px] font-bold tracking-[-0.02em] text-[var(--on-surface)] mt-1">
                    Apa target operasional untuk {dataset.business.name}?
                  </h2>
                  <p className="text-[14px] text-[var(--on-surface-variant)] max-w-2xl">
                    Pilih skenario misi di bawah atau ketik instruksi bebas di kolom perintah. Agen akan memecah rencana, memanggil tools data nyata, dan menjeda di Gerbang HITL sebelum aksi kritis dieksekusi.
                  </p>
                </div>

                {/* 2x2 Goal Blueprint Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {GOAL_BLUEPRINTS.map((bp) => {
                    const Icon = bp.icon;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        disabled={isAgentRunning}
                        onClick={() => handleLaunchGoal(bp.prompt)}
                        className="group text-left rounded-[12px] border border-[var(--outline-variant)] bg-white p-4 hover:border-[var(--primary)] motion-state cursor-pointer flex flex-col justify-between gap-3 disabled:opacity-60"
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--primary-container)] text-[var(--primary)]">
                              <Icon className="size-4" />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Badge variant="neutral">{bp.toolsTag}</Badge>
                              <Badge
                                variant={
                                  bp.gateTag === "Gerbang HITL"
                                    ? "warning"
                                    : bp.gateTag === "Auto-Retry"
                                      ? "default"
                                      : "success"
                                }
                              >
                                {bp.gateTag}
                              </Badge>
                            </div>
                          </div>
                          <div>
                            <p className="font-display text-[15px] font-bold text-[var(--on-surface)] group-hover:text-[var(--primary)] motion-state">
                              {bp.title}
                            </p>
                            <p className="text-[12.5px] text-[var(--on-surface-variant)] mt-0.5 leading-relaxed">
                              {bp.desc}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[var(--outline-variant)] text-[12px] font-semibold text-[var(--primary)]">
                          <span>Jalankan Misi</span>
                          <ArrowRight className="size-3.5 group-hover:translate-x-0.5 motion-state" />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Clear 3-Step Collaboration Guide */}
                <div className="rounded-[12px] border border-[var(--outline-variant)] bg-white p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--outline)] mb-3">
                    Alur Kolaborasi Manusia & AI Agent
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                    <div className="rounded-[8px] bg-[var(--surface)] border border-[var(--outline-variant)] p-3">
                      <p className="font-bold text-[var(--on-surface)]">
                        1. Perencanaan & Tool Calling
                      </p>
                      <p className="text-[var(--on-surface-variant)] mt-1">
                        Agen membaca stok, penjualan, dan penawaran supplier nyata secara deterministik.
                      </p>
                    </div>
                    <div className="rounded-[8px] bg-[var(--surface)] border border-[var(--outline-variant)] p-3">
                      <p className="font-bold text-[var(--on-surface)]">
                        2. Gerbang Otorisasi (HITL)
                      </p>
                      <p className="text-[var(--on-surface-variant)] mt-1">
                        Owner meninjau komparasi supplier, merevisi jumlah bila perlu, lalu menyetujui.
                      </p>
                    </div>
                    <div className="rounded-[8px] bg-[var(--surface)] border border-[var(--outline-variant)] p-3">
                      <p className="font-bold text-[var(--on-surface)]">
                        3. Eksekusi & Jejak Audit
                      </p>
                      <p className="text-[var(--on-surface-variant)] mt-1">
                        PO terkirim dengan hash integritas, resi tercatat, dan siap dikonfirmasi saat tiba.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* STATE 2: ACTIVE MISSION EXECUTION CANVAS */
              <>
                {/* 4-Phase Agentic Lifecycle Stepper */}
                <div className="rounded-[12px] border border-[var(--outline-variant)] bg-white px-4 py-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {lifecyclePhases.map((phase) => (
                      <div
                        key={phase.step}
                        className={cn(
                          "rounded-[8px] border px-2.5 py-2 flex items-center gap-2 text-[12px] font-semibold",
                          phase.state === "done"
                            ? "border-[#0D9488]/25 bg-[#F0FDFA] text-[#003732]"
                            : phase.state === "warning"
                              ? "border-[#F59E0B]/40 bg-[#FFFBEB] text-[#472A00]"
                              : phase.state === "active"
                                ? "border-[var(--primary)]/35 bg-[var(--primary-container)] text-[var(--on-primary-container)]"
                                : phase.state === "error"
                                  ? "border-[#BA1A1A]/25 bg-[#FEF2F2] text-[#7F1D1D]"
                                  : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface-variant)]"
                        )}
                      >
                        {phase.state === "done" ? (
                          <CheckCircle2 className="size-3.5 shrink-0 text-[#0D9488]" />
                        ) : phase.state === "warning" ? (
                          <ShieldAlert className="size-3.5 shrink-0 text-[#855300]" />
                        ) : phase.state === "active" ? (
                          <Loader2 className="size-3.5 shrink-0 animate-spin text-[var(--primary)]" />
                        ) : phase.state === "error" ? (
                          <XCircle className="size-3.5 shrink-0 text-[var(--error)]" />
                        ) : (
                          <Clock className="size-3.5 shrink-0 text-[var(--outline)]" />
                        )}
                        <span className="truncate">{phase.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mission Goal Header */}
                <div className="rounded-[12px] border border-[var(--outline-variant)] bg-white p-4 sm:p-5 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default" className="font-code">
                        {activeTask.id}
                      </Badge>
                      <Badge variant="neutral" className="font-code">
                        <Cpu />
                        {activeTask.modelUsed}
                      </Badge>
                      <span className="font-mono-data text-[11px] text-[var(--outline)]">
                        {formatDateTime(activeTask.startedAt)}
                      </span>
                    </div>
                    <Badge
                      variant={
                        activeTask.status === "completed"
                          ? "success"
                          : activeTask.status === "awaiting_approval"
                            ? "warning"
                            : activeTask.status === "running"
                              ? "default"
                              : "destructive"
                      }
                    >
                      {activeTask.status === "awaiting_approval"
                        ? "Menunggu Persetujuan Owner"
                        : activeTask.status === "completed"
                          ? "Misi Selesai"
                          : activeTask.status === "running"
                            ? "Sedang Mengeksekusi..."
                            : "Dibatalkan"}
                    </Badge>
                  </div>
                  <h2 className="font-display text-[17px] font-bold text-[var(--on-surface)] leading-snug">
                    “{activeTask.instruction}”
                  </h2>
                </div>

                {/* PHASE 1 & 2: Reasoning, Task Decomposition & Live Tool Inspector */}
                <div className="rounded-[12px] border border-[var(--outline-variant)] bg-white overflow-hidden">
                  <div className="px-4 sm:px-5 py-3 border-b border-[var(--outline-variant)] bg-[var(--surface-container)]/40 flex items-center justify-between gap-2">
                    <span className="font-display text-[14px] font-bold text-[var(--on-surface)] flex items-center gap-2">
                      <Terminal className="size-4 text-[var(--primary)]" />
                      Dekomposisi Tugas & Eksekusi Tool Backend (
                      {activeTask.planSteps.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateTo("audit-logs", "tools")}
                      className="text-[12px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Buka Jejak Audit Lengkap
                    </button>
                  </div>

                  <ol className="divide-y divide-[var(--outline-variant)]">
                    {activeTask.planSteps.map((step, index) => {
                      const matchedLog = step.toolLogId
                        ? dataset.agentToolLogs.find(
                            (l) => l.id === step.toolLogId
                          )
                        : undefined;
                      const isExpanded = Boolean(expandedStepIds[step.id]);

                      return (
                        <li key={step.id} className="px-4 sm:px-5 py-3.5">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 shrink-0">
                              {step.status === "completed" ? (
                                <CheckCircle2 className="size-4 text-[#0D9488]" />
                              ) : step.status === "running" ? (
                                <Loader2 className="size-4 text-[var(--primary)] animate-spin" />
                              ) : step.status === "awaiting_approval" ? (
                                <ShieldAlert className="size-4 text-[#F59E0B]" />
                              ) : step.status === "failed" ? (
                                <XCircle className="size-4 text-[var(--error)]" />
                              ) : (
                                <Clock className="size-4 text-[var(--outline)]" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 flex flex-col gap-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[13px] font-semibold text-[var(--on-surface)]">
                                  {index + 1}. {step.title}
                                </span>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {step.toolName && (
                                    <span className="rounded-[6px] border border-[var(--outline-variant)] bg-[var(--surface)] px-2 py-0.5 font-code text-[11px] font-medium text-[var(--primary)]">
                                      {step.toolName}()
                                    </span>
                                  )}
                                  {step.durationMs && step.status !== "pending" && (
                                    <span className="font-mono-data text-[11px] text-[var(--outline)]">
                                      {step.durationMs}ms
                                    </span>
                                  )}
                                  {matchedLog && (
                                    <button
                                      type="button"
                                      onClick={() => toggleStepPayload(step.id)}
                                      className="inline-flex items-center gap-0.5 rounded-[6px] border border-[var(--outline-variant)] bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)] cursor-pointer"
                                    >
                                      {isExpanded ? (
                                        <ChevronDown className="size-3" />
                                      ) : (
                                        <ChevronRight className="size-3" />
                                      )}
                                      JSON
                                    </button>
                                  )}
                                </div>
                              </div>

                              {step.reasoning && (
                                <p className="text-[12px] text-[var(--on-surface-variant)]">
                                  <span className="font-semibold text-[var(--on-surface)]">
                                    Alasan:
                                  </span>{" "}
                                  {step.reasoning}
                                </p>
                              )}

                              {step.detail && step.status !== "pending" && (
                                <p className="text-[12px] font-medium text-[var(--on-surface)]">
                                  → {step.detail}
                                </p>
                              )}

                              {step.retryNote && step.status !== "pending" && (
                                <div className="mt-1 rounded-[8px] border border-[#F59E0B]/35 bg-[#FFFBEB] px-3 py-1.5 text-[11.5px] text-[#472A00] flex items-center gap-1.5">
                                  <RefreshCw className="size-3.5 shrink-0 text-[#855300]" />
                                  <span>{step.retryNote}</span>
                                </div>
                              )}

                              {/* Expandable Structured Tool Input/Output Inspector */}
                              {isExpanded && matchedLog && (
                                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5">
                                  <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--outline)] mb-1">
                                      Input Parameters
                                    </p>
                                    <pre className="font-code text-[11px] text-[var(--on-surface)] whitespace-pre-wrap break-all bg-white rounded-[6px] border border-[var(--outline-variant)] p-2 max-h-36 overflow-y-auto">
                                      {JSON.stringify(
                                        matchedLog.inputPayload,
                                        null,
                                        2
                                      )}
                                    </pre>
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--outline)] mb-1">
                                      Output Response ({matchedLog.status})
                                    </p>
                                    <pre className="font-code text-[11px] text-[var(--on-surface)] whitespace-pre-wrap break-all bg-white rounded-[6px] border border-[var(--outline-variant)] p-2 max-h-36 overflow-y-auto">
                                      {JSON.stringify(
                                        matchedLog.outputPayload,
                                        null,
                                        2
                                      )}
                                    </pre>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* PHASE 3 & 4: Interactive Human-in-the-Loop Gate (Always persists after execution!) */}
                {taskApprovals.length > 0 && (
                  <div className="flex flex-col gap-3">
                    {taskApprovals.map((apr) => (
                      <HitlApprovalCard
                        key={apr.id}
                        approval={apr}
                        linkedPo={dataset.purchaseOrders.find(
                          (po) => po.id === apr.targetEntityId
                        )}
                        comparisonEvidence={activeTask.comparisonEvidence}
                        activeRole={state.activeRole}
                        currentNetCashFlow={financial.netCashFlow}
                        isExecuting={executingApprovalId === apr.id}
                        onUpdateItem={updatePendingApprovalItem}
                        onDecide={decideApproval}
                        onGoToReceive={() =>
                          navigateTo("supply-chain", "orders")
                        }
                      />
                    ))}
                  </div>
                )}

                {/* Executive Synthesis Output */}
                {activeTask.assistantReply && activeTask.status !== "running" && (
                  <div className="rounded-[12px] border border-[var(--outline-variant)] bg-white p-4 sm:p-5 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-[12px] font-bold text-[var(--on-surface)]">
                      <Bot className="size-4 text-[var(--primary)]" />
                      Ringkasan Eksekutif Keloola AI Agent
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--on-surface-variant)] whitespace-pre-line">
                      {activeTask.assistantReply}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* BOTTOM DOCKED GOAL COMMAND BAR */}
        <div className="shrink-0 border-t border-[var(--outline-variant)] bg-white px-4 sm:px-6 lg:px-8 py-3">
          <form
            onSubmit={handleFormSubmit}
            className="max-w-[820px] mx-auto flex flex-col gap-2"
          >
            <div className="flex items-center gap-2">
              <Input
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder='Beri tujuan operasional (mis. "Amankan stok 14 hari ke depan", "Analisis laba bersih & arus kas")...'
                disabled={isAgentRunning}
                className="flex-1 h-10"
              />
              <Button
                type="submit"
                size="lg"
                disabled={isAgentRunning || !instruction.trim()}
                className="shrink-0"
              >
                {isAgentRunning ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <Send />
                    Jalankan
                  </>
                )}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[var(--outline)]">
                  Cepat:
                </span>
                {GOAL_BLUEPRINTS.slice(0, 3).map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    disabled={isAgentRunning}
                    onClick={() => handleLaunchGoal(bp.prompt)}
                    className="rounded-[6px] border border-[var(--outline-variant)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--on-surface-variant)] hover:border-[var(--primary)] hover:text-[var(--primary)] motion-state cursor-pointer disabled:opacity-50"
                  >
                    {bp.title}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[var(--outline)] hidden sm:inline">
                Aksi kritis selalu berhenti di Gerbang Persetujuan Owner.
              </span>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
