import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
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
import type { AgentTask, ApprovalRecord } from "@/types/opsmate";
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

function CollapsibleTaskTrace({
  task,
  toolLogsCount,
  defaultExpanded = false,
}: {
  task: AgentTask;
  toolLogsCount: number;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const completedCount = task.planSteps.filter(
    (s) => s.status === "completed"
  ).length;
  const isRunning = task.status === "running";

  return (
    <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-[12px] font-semibold text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)]/60 motion-state cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          {isRunning ? (
            <Loader2 className="size-3.5 animate-spin text-[var(--primary)] shrink-0" />
          ) : task.status === "awaiting_approval" ? (
            <Clock className="size-3.5 text-[var(--amber-due)] shrink-0" />
          ) : (
            <CheckCircle2 className="size-3.5 text-[var(--secondary)] shrink-0" />
          )}
          <span className="truncate text-[var(--on-surface)]">
            {isRunning
              ? task.summary
              : `Selesai menjalankan ${completedCount} dari ${task.planSteps.length} langkah`}
          </span>
          {toolLogsCount > 0 && (
            <span className="font-mono-data text-[11px] text-[var(--outline)] hidden sm:inline">
              • {toolLogsCount} aksi sistem
            </span>
          )}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-[var(--primary)] shrink-0">
          {expanded ? "Sembunyikan" : "Lihat proses"}
          {expanded ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronRight className="size-3.5" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-[var(--outline-variant)] px-3 py-2.5 flex flex-col gap-2 bg-[var(--surface-card)]">
          {task.planSteps.map((step, idx) => (
            <div
              key={step.id}
              className="flex items-start justify-between gap-2 text-[12px]"
            >
              <div className="flex items-start gap-2 min-w-0">
                <div className="mt-0.5 shrink-0">
                  {step.status === "completed" ? (
                    <CheckCircle2 className="size-3.5 text-[var(--secondary)]" />
                  ) : step.status === "running" ? (
                    <Loader2 className="size-3.5 animate-spin text-[var(--primary)]" />
                  ) : step.status === "awaiting_approval" ? (
                    <Clock className="size-3.5 text-[var(--amber-due)]" />
                  ) : (
                    <span className="inline-block size-3.5 rounded-full border border-[var(--outline)]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-[var(--on-surface)]">
                    {idx + 1}. {step.title}
                  </p>
                  {step.detail && (
                    <p className="text-[11px] text-[var(--on-surface-variant)]">
                      {step.detail}
                    </p>
                  )}
                </div>
              </div>
              {step.toolName && (
                <span className="font-mono-data text-[10px] text-[var(--outline)] shrink-0 mt-0.5">
                  {step.toolName}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InlineApprovalCard({
  approval,
  isStaff,
  onApprove,
  onReject,
}: {
  approval: ApprovalRecord;
  isStaff: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const isPending = approval.status === "pending";
  const isExecuted = approval.status === "executed" || approval.status === "approved";

  return (
    <div
      className={`rounded-[12px] border p-4 flex flex-col gap-3 ${
        isPending
          ? "border-[#F59E0B]/60 bg-[#FFFDF8]"
          : isExecuted
            ? "border-[#0D9488]/35 bg-[#F0FDFA]/60"
            : "border-[var(--outline-variant)] bg-[var(--surface)]"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {isPending ? (
              <Badge variant="warning">
                <ShieldCheck />
                Perlu Persetujuan Anda
              </Badge>
            ) : isExecuted ? (
              <Badge variant="success">
                <CheckCircle2 />
                Disetujui & Dijalankan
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
          <p className="text-[11px] font-medium text-[var(--on-surface-variant)]">Total</p>
          <p className="font-mono-data text-[16px] font-bold text-[var(--on-surface)] whitespace-nowrap mt-0.5">
            {formatIDR(approval.amount)}
          </p>
        </div>
      </div>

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

      {!isPending && approval.decidedBy && (
        <p className="text-[11px] text-[var(--on-surface-variant)] pt-1 border-t border-[var(--outline-variant)]">
          Diputuskan oleh <span className="font-semibold text-[var(--on-surface)]">{approval.decidedBy}</span> pada {formatDateTime(approval.decidedAt ?? approval.createdAt)}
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
    liveToolLogs,
    runAgentInstruction,
    decideApproval,
    setActiveSection,
  } = useOpsMate();

  const [input, setInput] = useState("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [dataset.chatMessages.length, liveTask?.planSteps, isAgentRunning]);

  const triggers = useMemo(() => scanProactiveTriggers(dataset), [dataset]);
  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  );

  // Approvals not yet attached to any chat message (e.g., manual PO or staff adjustment)
  const attachedApprovalIds = useMemo(
    () => new Set(dataset.chatMessages.flatMap((m) => m.approvalIds ?? [])),
    [dataset.chatMessages]
  );
  const standalonePendingApprovals = pendingApprovals.filter(
    (a) => !attachedApprovalIds.has(a.id)
  );

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isAgentRunning) return;
    const text = input.trim();
    setInput("");
    await runAgentInstruction(text);
  };

  const handleQuickRun = async (prompt: string) => {
    if (isAgentRunning) return;
    await runAgentInstruction(prompt);
  };

  return (
    <div className="flex flex-col xl:flex-row gap-5 xl:h-[calc(100vh-6.75rem)] xl:overflow-hidden">
      {/* CENTER: Single Linear Conversational Mission Flow */}
      <div className="flex-1 min-w-0 flex flex-col rounded-[16px] border border-[var(--outline-variant)] bg-[var(--surface-card)] shadow-xs overflow-hidden">
        {/* Minimal Calm Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--outline-variant)] px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 items-center justify-center rounded-[10px] bg-[var(--primary-container)] text-[var(--primary)] shrink-0">
              <Bot className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-[15px] font-bold text-[var(--on-surface)] truncate">
                Asisten Operasional OpsMate
              </p>
              <p className="text-[12px] text-[var(--on-surface-variant)] truncate">
                {isAgentRunning
                  ? "Sedang mengerjakan tugas Anda..."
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

        {/* Linear Scrollable Stream (Top -> Bottom) */}
        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5 bg-[var(--surface)]/50">
          {/* Standalone Pending Approvals (created manually outside chat) */}
          {standalonePendingApprovals.map((apr) => (
            <InlineApprovalCard
              key={apr.id}
              approval={apr}
              isStaff={state.activeRole === "staff"}
              onApprove={() => decideApproval(apr.id, "approve")}
              onReject={() => decideApproval(apr.id, "reject")}
            />
          ))}

          {/* Conversation & Embedded Mission Results */}
          {dataset.chatMessages.map((msg) => {
            const linkedTask = msg.taskId
              ? dataset.agentTasks.find((t) => t.id === msg.taskId)
              : undefined;
            const linkedLogCount = msg.taskId
              ? dataset.agentToolLogs.filter((l) => l.taskId === msg.taskId)
                  .length
              : 0;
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

            return (
              <div key={msg.id} className="flex items-start gap-3 max-w-[92%]">
                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface-card)] text-[var(--primary)]">
                  <Bot className="size-4" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                  {/* Embedded collapsible execution steps */}
                  {linkedTask && (
                    <CollapsibleTaskTrace
                      task={linkedTask}
                      toolLogsCount={linkedLogCount}
                    />
                  )}

                  {/* Clean Assistant Message */}
                  <div className="rounded-[14px] rounded-tl-[4px] border border-[var(--outline-variant)] bg-[var(--surface-card)] px-4 py-3.5 text-[14px] leading-relaxed text-[var(--on-surface)] whitespace-pre-line">
                    {msg.content}
                  </div>

                  {/* Embedded Approval Cards right where the Agent proposed them! */}
                  {linkedApprovals.map((apr) => (
                    <InlineApprovalCard
                      key={apr.id}
                      approval={apr}
                      isStaff={state.activeRole === "staff"}
                      onApprove={() => decideApproval(apr.id, "approve")}
                      onReject={() => decideApproval(apr.id, "reject")}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Live Running Mission Card at the bottom of the stream */}
          {liveTask && (
            <div className="flex items-start gap-3 max-w-[92%]">
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--primary-container)] text-[var(--primary)]">
                <Loader2 className="size-4 animate-spin" />
              </div>
              <div className="flex-1 min-w-0">
                <CollapsibleTaskTrace
                  task={liveTask}
                  toolLogsCount={liveToolLogs.length}
                  defaultExpanded
                />
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Bottom-Anchored Composer (Natural Chat Flow!) */}
        <div className="border-t border-[var(--outline-variant)] bg-[var(--surface-card)] p-4 flex flex-col gap-2.5">
          {/* Concise Quick Suggestions */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_ACTIONS.map((qa) => (
              <button
                key={qa.label}
                type="button"
                disabled={isAgentRunning}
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
              disabled={isAgentRunning}
              className="flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] text-[var(--on-surface)] placeholder:text-[var(--outline)] focus:outline-none max-h-28"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isAgentRunning || !input.trim()}
              aria-label="Kirim instruksi"
              className="shrink-0"
            >
              {isAgentRunning ? (
                <Loader2 className="animate-spin" />
              ) : (
                <ArrowUp />
              )}
            </Button>
          </form>
        </div>
      </div>

      {/* RIGHT: Slim, Calm "Perlu Perhatian Hari Ini" Sidebar */}
      <aside className="xl:w-[320px] shrink-0 flex flex-col gap-4">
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
                    disabled={isAgentRunning}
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

        {/* Compact Quick Links to Data Modules */}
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
