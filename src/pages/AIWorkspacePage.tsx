import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileBarChart2,
  History,
  Loader2,
  PackageCheck,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Terminal,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import {
  calculateDemandForecast,
  calculateFinancialSummary,
} from "@/lib/engine";
import { HitlApprovalCard } from "@/components/agent/HitlApprovalCard";
import { MarkdownText } from "@/components/agent/MarkdownText";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatDateTime } from "@/lib/utils";

const GOAL_BLUEPRINTS = [
  {
    id: "restock-10d",
    title: "Otomasi Restock 10 Hari",
    desc: "Hitung kebutuhan stok 10 hari, bandingkan harga supplier, dan siapkan draft PO.",
    meta: "Otomatis · Perlu persetujuan",
    icon: PackageCheck,
    prompt:
      "Pastikan seluruh stok bisnis cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
  },
  {
    id: "stock-audit",
    title: "Audit Kesehatan Stok",
    desc: "Deteksi produk rawan habis, kelebihan stok >45 hari, dan bahan mendekati kedaluwarsa.",
    meta: "Analisis otomatis",
    icon: AlertTriangle,
    prompt:
      "Audit seluruh kesehatan stok, deteksi produk overstock, slow-moving, dan yang mendekati tanggal kedaluwarsa.",
  },
  {
    id: "finance-report",
    title: "Laporan Laba Rugi & Kas",
    desc: "Ringkas omzet, HPP, laba kotor, laba bersih, dan tagihan supplier dari catatan bisnis.",
    meta: "Analisis otomatis",
    icon: FileBarChart2,
    prompt:
      "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, arus kas, dan kewajiban supplier saat ini.",
  },
  {
    id: "track-orders",
    title: "Lacak Pengiriman & PO Aktif",
    desc: "Pantau status semua Purchase Order aktif dan estimasi kedatangan barang dari supplier.",
    meta: "Pantau otomatis",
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
    selectedApprovalId,
    setSelectedApprovalId,
    isAgentRunning,
    executingApprovalId,
    runAgentInstruction,
    updatePendingApprovalItem,
    decideApproval,
    navigateTo,
  } = useOpsMate();

  const [instruction, setInstruction] = useState("");
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [stepsOpenByTask, setStepsOpenByTask] = useState<
    Record<string, boolean>
  >({});
  const [expandedStepIds, setExpandedStepIds] = useState<
    Record<string, boolean>
  >({});
  const [autoMonitor, setAutoMonitor] = useState<boolean>(() => {
    try {
      return localStorage.getItem("keloola_auto_monitor_v1") === "true";
    } catch {
      return false;
    }
  });
  const autoTriggeredRef = useRef(false);

  const financial = useMemo(() => calculateFinancialSummary(dataset), [dataset]);
  const forecasts = useMemo(
    () => calculateDemandForecast(dataset.products, dataset.sales, 10),
    [dataset.products, dataset.sales]
  );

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

  const standaloneApprovals = useMemo(
    () => dataset.approvals.filter((a) => !a.taskId && a.status === "pending"),
    [dataset.approvals]
  );

  const sortedTasks = useMemo(() => {
    const getLastActiveMs = (t: (typeof dataset.agentTasks)[number]) => {
      let latest = new Date(t.completedAt || t.startedAt).getTime();
      for (const s of t.planSteps) {
        if (s.createdAt) {
          const ts = new Date(s.createdAt).getTime();
          if (ts > latest) latest = ts;
        }
      }
      return latest;
    };
    return [...dataset.agentTasks].sort(
      (a, b) => getLastActiveMs(b) - getLastActiveMs(a)
    );
  }, [dataset.agentTasks]);

  const activeTask = useMemo(() => {
    if (!selectedTaskId) return null;
    return dataset.agentTasks.find((t) => t.id === selectedTaskId) ?? null;
  }, [dataset.agentTasks, selectedTaskId]);

  const activeStandaloneApproval = useMemo(() => {
    if (!selectedApprovalId) return null;
    return (
      dataset.approvals.find((a) => a.id === selectedApprovalId) ??
      null
    );
  }, [dataset.approvals, selectedApprovalId]);

  const taskApprovals = useMemo(() => {
    if (!activeTask) return [];
    return dataset.approvals.filter((a) => a.taskId === activeTask.id);
  }, [dataset.approvals, activeTask]);

  const handleLaunchGoal = async (promptText: string) => {
    if (!promptText.trim() || isAgentRunning) return;
    setSelectedApprovalId(null);
    setInstruction("");
    await runAgentInstruction(promptText);
  };

  // Bounded autonomous mode: when enabled, auto-draft a restock PO once per session
  // for uncovered critical SKUs — still strictly stops at Owner approval.
  useEffect(() => {
    if (!autoMonitor || autoTriggeredRef.current || isAgentRunning) return;
    if (uncoveredShortages.length === 0) return;
    autoTriggeredRef.current = true;
    void runAgentInstruction(GOAL_BLUEPRINTS[0].prompt);
  }, [autoMonitor, isAgentRunning, uncoveredShortages.length, runAgentInstruction]);

  const toggleAutoMonitor = () => {
    setAutoMonitor((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("keloola_auto_monitor_v1", String(next));
      } catch {
        // Ignore storage errors
      }
      if (next) autoTriggeredRef.current = false;
      return next;
    });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleLaunchGoal(instruction);
  };

  // Steps open automatically only while actively running/streaming; once finished,
  // default collapsed so the AI answer / HITL decision stays crisp, and toggle cleanly on click.
  const isStepsExpanded = activeTask
    ? activeTask.status === "running"
      ? true
      : Boolean(stepsOpenByTask[activeTask.id])
    : false;

  const toolOnlySteps = useMemo(
    () =>
      activeTask
        ? activeTask.planSteps.filter(
            (s) =>
              s.entryType !== "user_message" &&
              s.entryType !== "assistant_message"
          )
        : [],
    [activeTask]
  );

  const threadMessages = useMemo(
    () =>
      activeTask
        ? activeTask.planSteps.filter(
            (s) =>
              s.entryType === "user_message" ||
              s.entryType === "assistant_message"
          )
        : [],
    [activeTask]
  );

  const totalStepMs = toolOnlySteps.reduce(
    (acc, s) => acc + (s.durationMs ?? 0),
    0
  );

  const attentionCount =
    uncoveredShortages.length + standaloneApprovals.length + receivablePos.length;

  const renderMissionRailBody = () => (
    <>
      <div className="p-3 border-b border-[var(--outline-variant)] shrink-0 flex items-center gap-2">
        <Button
          type="button"
          variant={!activeTask && !activeStandaloneApproval ? "default" : "outline"}
          size="sm"
          className="flex-1 justify-start"
          onClick={() => {
            setSelectedTaskId(null);
            setSelectedApprovalId(null);
            setMobileRailOpen(false);
          }}
        >
          <Plus />
          Misi Baru
        </Button>
        <button
          type="button"
          onClick={() => setMobileRailOpen(false)}
          aria-label="Tutup daftar misi"
          className="lg:hidden rounded-[6px] p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[var(--outline-variant)]">
        {/* Minimal Proactive Strip (Only when actionable) */}
        {(uncoveredShortages.length > 0 ||
          standaloneApprovals.length > 0 ||
          receivablePos.length > 0) && (
          <div className="p-3 flex flex-col gap-1.5">
            <div className="px-1.5 flex items-center justify-between gap-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--outline)]">
                Perlu Perhatian
              </p>
              <button
                type="button"
                onClick={toggleAutoMonitor}
                title="Otomatis siapkan draft PO saat ada stok kritis (tetap menunggu izin pemilik)"
                className={cn(
                  "text-[10.5px] font-semibold rounded-[5px] px-1.5 py-0.5 motion-state cursor-pointer",
                  autoMonitor
                    ? "bg-[var(--primary-container)] text-[var(--primary)]"
                    : "text-[var(--outline)] hover:bg-[var(--surface-container)]"
                )}
              >
                Auto: {autoMonitor ? "ON" : "OFF"}
              </button>
            </div>

            {uncoveredShortages.length > 0 && (
              <button
                type="button"
                disabled={isAgentRunning}
                onClick={() => {
                  setMobileRailOpen(false);
                  void handleLaunchGoal(GOAL_BLUEPRINTS[0].prompt);
                }}
                className="w-full text-left rounded-[8px] px-2.5 py-2 hover:bg-[var(--surface-container)] motion-state cursor-pointer flex items-center justify-between gap-2 disabled:opacity-50"
              >
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-[var(--error)] flex items-center gap-1.5">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    {uncoveredShortages.length} SKU kritis
                  </p>
                  <p className="text-[11px] text-[var(--on-surface-variant)] truncate">
                    Klik untuk restock 10 hari
                  </p>
                </div>
                <ArrowRight className="size-3.5 shrink-0 text-[var(--on-surface-variant)]" />
              </button>
            )}

            {standaloneApprovals.map((apr) => (
              <button
                key={apr.id}
                type="button"
                onClick={() => {
                  setSelectedTaskId(null);
                  setSelectedApprovalId(apr.id);
                  setMobileRailOpen(false);
                }}
                className={cn(
                  "w-full text-left rounded-[8px] px-2.5 py-2 motion-state cursor-pointer",
                  selectedApprovalId === apr.id
                    ? "bg-[var(--primary-container)]/60"
                    : "hover:bg-[var(--surface-container)]"
                )}
              >
                <p className="text-[12.5px] font-semibold text-[#855300] truncate">
                  {apr.title}
                </p>
                <p className="text-[11px] text-[var(--on-surface-variant)] truncate">
                  Menunggu persetujuan pemilik
                </p>
              </button>
            ))}

            {receivablePos.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMobileRailOpen(false);
                  navigateTo("supply-chain", "orders");
                }}
                className="w-full text-left rounded-[8px] px-2.5 py-2 hover:bg-[var(--surface-container)] motion-state cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-[var(--on-surface)] flex items-center gap-1.5 truncate">
                    <Truck className="size-3.5 shrink-0 text-[var(--primary)]" />
                    {receivablePos.length} pengiriman siap diterima
                  </p>
                  <p className="text-[11px] text-[var(--on-surface-variant)] truncate pl-5">
                    {receivablePos[0].poNumber}
                  </p>
                </div>
                <ArrowRight className="size-3.5 shrink-0 text-[var(--on-surface-variant)]" />
              </button>
            )}
          </div>
        )}

        {/* Mission History */}
        <div className="p-3 flex flex-col gap-1">
          <p className="px-1.5 mb-0.5 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--outline)]">
            Riwayat Misi
          </p>

          {sortedTasks.length === 0 ? (
            <p className="px-1.5 py-3 text-[12px] text-[var(--on-surface-variant)]">
              Belum ada misi di workspace ini.
            </p>
          ) : (
            sortedTasks.map((task) => {
              const isSelected =
                selectedTaskId === task.id && !selectedApprovalId;

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setSelectedApprovalId(null);
                    setSelectedTaskId(task.id);
                    setMobileRailOpen(false);
                  }}
                  className={cn(
                    "w-full text-left rounded-[8px] px-2.5 py-2 motion-state cursor-pointer flex items-start gap-2",
                    isSelected
                      ? "bg-[var(--primary-container)]/60"
                      : "hover:bg-[var(--surface-container)]"
                  )}
                >
                  <span className="mt-0.5 shrink-0">
                    {task.status === "completed" ? (
                      <CheckCircle2 className="size-3.5 text-[#0D9488]" />
                    ) : task.status === "awaiting_approval" ? (
                      <ShieldAlert className="size-3.5 text-[#F59E0B]" />
                    ) : task.status === "running" ? (
                      <Loader2 className="size-3.5 text-[var(--primary)] animate-spin" />
                    ) : (
                      <XCircle className="size-3.5 text-[var(--error)]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-[12.5px] line-clamp-2 leading-snug",
                        isSelected
                          ? "font-semibold text-[var(--on-surface)]"
                          : "font-medium text-[var(--on-surface)]"
                      )}
                    >
                      {task.instruction}
                    </p>
                    <p className="text-[11px] text-[var(--outline)] mt-0.5">
                      {task.status === "awaiting_approval"
                        ? "Perlu persetujuan"
                        : task.status === "completed"
                          ? "Selesai"
                          : task.status === "running"
                            ? "Berjalan..."
                            : "Dibatalkan"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 overflow-hidden bg-[var(--surface)]">
      {/* MOBILE COMPACT TOP BAR (replaces stacked 38vh rail) */}
      <div className="lg:hidden shrink-0 border-b border-[var(--outline-variant)] bg-white px-3 py-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileRailOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--on-surface)] cursor-pointer"
        >
          <History className="size-3.5 text-[var(--primary)]" />
          Riwayat Misi
          {attentionCount > 0 && (
            <span className="rounded-[5px] bg-[var(--warning-container)] px-1.5 py-0.5 font-mono-data text-[10.5px] font-bold text-[var(--on-warning-container)]">
              {attentionCount}
            </span>
          )}
        </button>

        <Button
          type="button"
          variant={!activeTask && !activeStandaloneApproval ? "default" : "outline"}
          size="sm"
          onClick={() => {
            setSelectedTaskId(null);
            setSelectedApprovalId(null);
          }}
        >
          <Plus className="size-3.5" />
          Misi Baru
        </Button>
      </div>

      {/* MOBILE SLIDE-OVER MISSION DRAWER */}
      {mobileRailOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1C30]/40"
            onClick={() => setMobileRailOpen(false)}
          />
          <aside className="relative z-10 flex w-[280px] max-w-[85vw] flex-col bg-white border-r border-[var(--outline-variant)] h-full overflow-hidden">
            {renderMissionRailBody()}
          </aside>
        </div>
      )}

      {/* DESKTOP LEFT RAIL: Clean Flat Mission List */}
      <aside
        data-tour="mission-rail"
        className="hidden lg:flex lg:w-[272px] shrink-0 border-r border-[var(--outline-variant)] bg-white flex-col h-full overflow-hidden"
      >
        {renderMissionRailBody()}
      </aside>

      {/* RIGHT CANVAS: Calm, Focused Execution Workspace */}
      <section className="flex-1 min-w-0 flex flex-col min-h-0 h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto px-3 sm:px-8 py-4 sm:py-7">
          <div
            data-tour="agent-canvas"
            className="max-w-[740px] mx-auto flex flex-col gap-5"
          >
            {activeStandaloneApproval ? (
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
            ) : !activeTask ? (
              /* CLEAN GOAL LAUNCHER */
              <div className="flex flex-col gap-6 py-4">
                <div>
                  <h2 className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--on-surface)]">
                    Apa yang ingin Keloola kerjakan hari ini?
                  </h2>
                  <p className="text-[13.5px] text-[var(--on-surface-variant)] mt-1">
                    Pilih tugas di bawah atau tulis instruksi. Asisten bekerja dengan data bisnis Anda dan selalu meminta izin sebelum mengirim pesanan.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {GOAL_BLUEPRINTS.map((bp, idx) => {
                    const Icon = bp.icon;
                    return (
                      <motion.button
                        key={bp.id}
                        type="button"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{ y: -2 }}
                        disabled={isAgentRunning}
                        onClick={() => handleLaunchGoal(bp.prompt)}
                        className="group text-left rounded-[12px] border border-[var(--outline-variant)] bg-white p-4 hover:border-[var(--primary)] motion-state cursor-pointer flex flex-col justify-between gap-3.5 disabled:opacity-60"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--primary-container)] text-[var(--primary)]">
                            <Icon className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-[14.5px] font-bold text-[var(--on-surface)] group-hover:text-[var(--primary)] motion-state">
                              {bp.title}
                            </p>
                            <p className="text-[12.5px] text-[var(--on-surface-variant)] mt-1 leading-relaxed">
                              {bp.desc}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[var(--outline-variant)] text-[11.5px] text-[var(--outline)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Terminal className="size-3" />
                            {bp.meta}
                          </span>
                          <ArrowRight className="size-3.5 text-[var(--primary)] opacity-75 group-hover:opacity-100 motion-state" />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* ACTIVE MISSION CANVAS — Clean, Layered, Zero Clutter */
              <>
                {/* Quiet Goal Heading + Clean Timestamp */}
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-[var(--outline)]">
                    <span>{formatDateTime(activeTask.startedAt)}</span>
                    <span>·</span>
                    <span>
                      {activeTask.status === "awaiting_approval"
                        ? "Menunggu persetujuan pemilik"
                        : activeTask.status === "completed"
                          ? "Selesai"
                          : activeTask.status === "running"
                            ? "Sedang diproses"
                            : "Dibatalkan"}
                    </span>
                  </div>
                  <h2 className="font-display text-[19px] font-bold text-[var(--on-surface)] leading-snug">
                    {activeTask.instruction}
                  </h2>
                </div>

                {/* Collapsible Execution Trace & Tool Calling Inspector (only when tools/steps exist) */}
                {(toolOnlySteps.length > 0 || activeTask.status === "running") && (
                  <div className="rounded-[12px] border border-[var(--outline-variant)] bg-white overflow-hidden">
                  <button
                    type="button"
                    disabled={activeTask.status === "running"}
                    onClick={() => {
                      const taskId = activeTask.id;
                      setStepsOpenByTask((prev) => ({
                        ...prev,
                        [taskId]: !Boolean(prev[taskId]),
                      }));
                    }}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--surface)]/70 motion-state cursor-pointer disabled:cursor-default"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 text-[13px]">
                      {activeTask.status === "running" ? (
                        <Loader2 className="size-4 shrink-0 text-[var(--primary)] animate-spin" />
                      ) : activeTask.status === "awaiting_approval" ? (
                        <ShieldAlert className="size-4 shrink-0 text-[#F59E0B]" />
                      ) : activeTask.status === "completed" ? (
                        <CheckCircle2 className="size-4 shrink-0 text-[#0D9488]" />
                      ) : (
                        <XCircle className="size-4 shrink-0 text-[var(--error)]" />
                      )}
                      <span className="font-semibold text-[var(--on-surface)] truncate">
                        {activeTask.status === "running"
                          ? "Asisten sedang memeriksa data bisnis..."
                          : activeTask.status === "awaiting_approval"
                            ? `${toolOnlySteps.length} langkah selesai · Menunggu persetujuan pemilik`
                            : `${toolOnlySteps.length} langkah selesai`}
                      </span>
                      {totalStepMs > 0 && (
                        <span className="font-mono-data text-[11.5px] text-[var(--outline)] shrink-0">
                          ({totalStepMs} ms)
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] font-medium text-[var(--primary)] inline-flex items-center gap-1 shrink-0">
                      {isStepsExpanded ? "Tutup" : "Lihat rincian langkah"}
                      {isStepsExpanded ? (
                        <ChevronDown className="size-3.5" />
                      ) : (
                        <ChevronRight className="size-3.5" />
                      )}
                    </span>
                  </button>

                  {isStepsExpanded && (
                    <ol className="border-t border-[var(--outline-variant)] divide-y divide-[var(--outline-variant)]">
                      {toolOnlySteps.map((step, index) => {
                        const matchedLog = step.toolLogId
                          ? dataset.agentToolLogs.find(
                              (l) => l.id === step.toolLogId
                            )
                          : undefined;
                        const isJsonOpen = Boolean(expandedStepIds[step.id]);

                        return (
                          <li key={step.id} className="px-4 py-3 text-[12.5px]">
                            <div className="flex items-start gap-2.5">
                              <span className="mt-0.5 shrink-0">
                                {step.status === "completed" ? (
                                  <CheckCircle2 className="size-3.5 text-[#0D9488]" />
                                ) : step.status === "running" ? (
                                  <Loader2 className="size-3.5 text-[var(--primary)] animate-spin" />
                                ) : step.status === "awaiting_approval" ? (
                                  <ShieldAlert className="size-3.5 text-[#F59E0B]" />
                                ) : step.status === "failed" ? (
                                  <XCircle className="size-3.5 text-[var(--error)]" />
                                ) : (
                                  <Clock className="size-3.5 text-[var(--outline)]" />
                                )}
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-medium text-[var(--on-surface)]">
                                    {index + 1}. {step.title}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0 text-[11px]">
                                    {step.toolName && (
                                      <span className="font-code text-[var(--primary)]">
                                        {step.toolName}()
                                      </span>
                                    )}
                                    {step.durationMs &&
                                      step.status !== "pending" && (
                                        <span className="font-mono-data text-[var(--outline)]">
                                          {step.durationMs}ms
                                        </span>
                                      )}
                                    {matchedLog && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedStepIds((prev) => ({
                                            ...prev,
                                            [step.id]: !prev[step.id],
                                          }))
                                        }
                                        className="font-semibold text-[var(--on-surface-variant)] hover:text-[var(--primary)] cursor-pointer"
                                      >
                                        {isJsonOpen ? "Tutup JSON" : "JSON"}
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {step.detail && step.status !== "pending" && (
                                  <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
                                    {step.detail}
                                  </p>
                                )}

                                {step.retryNote &&
                                  step.status !== "pending" && (
                                    <p className="mt-1 text-[11.5px] text-[#855300] flex items-center gap-1.5">
                                      <RefreshCw className="size-3 shrink-0" />
                                      {step.retryNote}
                                    </p>
                                  )}

                                {isJsonOpen && matchedLog && (
                                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--outline-variant)]">
                                    <pre className="font-code text-[11px] text-[var(--on-surface-variant)] whitespace-pre-wrap break-all bg-[var(--surface)] rounded-[6px] p-2 max-h-32 overflow-y-auto">
                                      {`// input\n${JSON.stringify(matchedLog.inputPayload, null, 2)}`}
                                    </pre>
                                    <pre className="font-code text-[11px] text-[var(--on-surface-variant)] whitespace-pre-wrap break-all bg-[var(--surface)] rounded-[6px] p-2 max-h-32 overflow-y-auto">
                                      {`// output (${matchedLog.status})\n${JSON.stringify(matchedLog.outputPayload, null, 2)}`}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
                )}

                {/* Primary Hero: Interactive HITL Approval Cards */}
                {taskApprovals.length > 0 && (
                  <div className="flex flex-col gap-3">
                    {taskApprovals.map((apr, idx) => (
                      <motion.div
                        key={apr.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <HitlApprovalCard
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
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Conversation Thread (multi-turn inside same mission) OR Single-Turn Summary */}
                {threadMessages.length > 0 ? (
                  <div className="flex flex-col gap-3.5">
                    {threadMessages.map((msg, idx) =>
                      msg.entryType === "user_message" ? (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.24,
                            delay: Math.min(idx * 0.03, 0.15),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="flex justify-end"
                        >
                          <div className="max-w-[85%] rounded-[12px] bg-[var(--primary)] px-4 py-2.5 text-[13.5px] leading-relaxed text-white">
                            {msg.detail || msg.title}
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.28,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="rounded-[12px] border border-[var(--outline-variant)] bg-white p-5 flex flex-col gap-3"
                        >
                          <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--outline-variant)] text-[12px] font-bold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
                            <Bot className="size-4 text-[var(--primary)]" />
                            Ringkasan Keloola AI Agent
                          </div>
                          <MarkdownText content={msg.detail || ""} />
                        </motion.div>
                      )
                    )}
                  </div>
                ) : (
                  activeTask.assistantReply &&
                  activeTask.status !== "running" && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="rounded-[12px] border border-[var(--outline-variant)] bg-white p-5 flex flex-col gap-3"
                    >
                      <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--outline-variant)] text-[12px] font-bold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
                        <Bot className="size-4 text-[var(--primary)]" />
                        Ringkasan Keloola AI Agent
                      </div>
                      <MarkdownText content={activeTask.assistantReply} />
                    </motion.div>
                  )
                )}
              </>
            )}
          </div>
        </div>

        {/* Clean Single-Line Docked Command Bar */}
        <div
          data-tour="command-input"
          className="shrink-0 border-t border-[var(--outline-variant)] bg-white px-3 sm:px-8 py-2.5 sm:py-3"
        >
          <form
            onSubmit={handleFormSubmit}
            className="max-w-[740px] mx-auto flex items-center gap-2"
          >
            <Input
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder={
                activeTask
                  ? 'Balas misi ini (mis. "Iya, lanjutkan")...'
                  : 'Ketik instruksi (mis. "Amankan stok 14 hari")...'
              }
              disabled={isAgentRunning}
              className="flex-1 h-10 min-w-0"
            />
            <Button
              type="submit"
              disabled={isAgentRunning || !instruction.trim()}
              className="h-10 px-3 sm:px-4 shrink-0"
              aria-label={isAgentRunning ? "Memproses" : "Jalankan"}
            >
              {isAgentRunning ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Send />
              )}
              <span className="hidden sm:inline">
                {isAgentRunning ? "Memproses" : "Jalankan"}
              </span>
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
