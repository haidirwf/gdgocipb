import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Lock,
  Send,
  ShieldCheck,
  Terminal,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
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

const QUICK_PROMPTS = [
  {
    label: "Restock 10 Hari + Pilih Supplier Terbaik",
    prompt:
      "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
  },
  {
    label: "Laporan Keuangan & Arus Kas",
    prompt:
      "Analisis laporan keuangan lengkap: revenue, COGS, laba kotor, laba bersih, dan arus kas saat ini.",
  },
  {
    label: "Audit Overstock & Kedaluwarsa",
    prompt:
      "Audit seluruh kesehatan inventory, deteksi produk overstock, slow-moving, dan yang mendekati tanggal kedaluwarsa.",
  },
  {
    label: "Cek Status Semua PO",
    prompt:
      "Cek status semua purchase order dan pengiriman aktif saat ini.",
  },
];

export function AIWorkspacePage() {
  const {
    state,
    dataset,
    isAgentRunning,
    runAgentInstruction,
    decideApproval,
  } = useOpsMate();

  const [instruction, setInstruction] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    dataset.agentTasks[0]?.id ?? null
  );

  const activeTask = useMemo(() => {
    if (selectedTaskId) {
      const found = dataset.agentTasks.find((t) => t.id === selectedTaskId);
      if (found) return found;
    }
    return dataset.agentTasks[0] ?? null;
  }, [dataset.agentTasks, selectedTaskId]);

  const activeTaskLogs = useMemo(() => {
    if (!activeTask) return [];
    return dataset.agentToolLogs.filter((l) => l.taskId === activeTask.id);
  }, [dataset.agentToolLogs, activeTask]);

  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim() || isAgentRunning) return;
    const text = instruction;
    setInstruction("");
    await runAgentInstruction(text);
    setSelectedTaskId(null);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-bold">
            OpsMate AI Workspace
          </h2>
          <p className="text-[13px] text-[var(--on-surface-variant)]">
            Berikan instruksi operasional dalam bahasa natural. AI Agent mengeksekusi tools backend nyata dengan kontrol Human-in-the-Loop.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="default" className="font-mono-data">
            <Cpu />
            Model: {dataset.business.geminiModel}
          </Badge>
          <Badge variant="neutral" className="font-mono-data">
            15 Backend Tools Aktif
          </Badge>
        </div>
      </div>

      {/* Pending Human-in-the-Loop Approval Queue */}
      {pendingApprovals.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[16px] font-bold flex items-center gap-2">
              <ShieldCheck className="size-4 text-[var(--warning)]" />
              Antrean Persetujuan Human-in-the-Loop ({pendingApprovals.length})
            </h3>
            {state.activeRole === "staff" && (
              <Badge variant="destructive">
                <Lock />
                Peran Staff — Hanya Baca
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pendingApprovals.map((apr) => (
              <Card
                key={apr.id}
                className="border-[#F59E0B]/50 bg-[#FFFDF9]"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="warning" className="mb-1.5">
                        <Clock />
                        Memerlukan Otorisasi Owner
                      </Badge>
                      <CardTitle>{apr.title}</CardTitle>
                    </div>
                    <span className="font-mono-data text-[16px] font-bold text-[var(--on-surface)]">
                      {formatIDR(apr.amount)}
                    </span>
                  </div>
                  <CardDescription>{apr.summary}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-3 text-[12px] flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--on-surface-variant)]">
                        Supplier / Target
                      </span>
                      <span className="font-semibold">
                        {apr.supplierName ?? apr.targetEntityId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--on-surface-variant)]">
                        Payload Integrity Hash
                      </span>
                      <span className="font-mono-data font-semibold text-[var(--primary)]">
                        {apr.payloadHash}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--on-surface-variant)]">
                        Batas Waktu Approval
                      </span>
                      <span className="font-mono-data">
                        {formatDateTime(apr.expiresAt)}
                      </span>
                    </div>
                  </div>

                  {state.activeRole === "staff" ? (
                    <Alert variant="warning">
                      <Lock />
                      <div>
                        <AlertTitle>Otorisasi Dibatasi</AlertTitle>
                        <AlertDescription>
                          Ubah peran ke Owner di sidebar untuk menyetujui atau menolak eksekusi tindakan kritis ini.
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
                        Setujui & Eksekusi
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Main Split: Conversation Console (Left) + Live Execution Timeline & Tool Calls (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Conversation & Command Input */}
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle>Konsol Instruksi AI Agent</CardTitle>
            <CardDescription>
              Pilih skenario cepat atau ketik perintah operasional spesifik untuk bisnis Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  disabled={isAgentRunning}
                  onClick={() => runAgentInstruction(qp.prompt)}
                  className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-surface)] hover:border-[var(--primary)] hover:bg-[var(--primary-container)]/50 hover:text-[var(--primary)] motion-state cursor-pointer disabled:opacity-50"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            {/* Conversation History */}
            <div className="flex flex-col gap-3 max-h-[430px] overflow-y-auto rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface)] p-4">
              {dataset.chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 max-w-[92%] ${
                    msg.role === "user" ? "self-end items-end" : "self-start items-start"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--on-surface-variant)]">
                    {msg.role === "assistant" && (
                      <Bot className="size-3.5 text-[var(--primary)]" />
                    )}
                    <span>
                      {msg.role === "user"
                        ? state.currentUser?.fullName ?? "Anda"
                        : "OpsMate AI Agent"}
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
                      Lihat rincian eksekusi ({msg.taskId})
                    </button>
                  )}
                </div>
              ))}
              {isAgentRunning && (
                <div className="rounded-[10px] border border-[var(--primary)]/30 bg-[var(--primary-container)] px-4 py-3 text-[13px] font-semibold text-[var(--on-primary-container)] flex items-center gap-2">
                  <Cpu className="size-4 animate-spin" />
                  Menjalankan perencanaan tugas & pemanggilan tools backend...
                </div>
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
              <Textarea
                rows={3}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder='Contoh: "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian."'
                disabled={isAgentRunning}
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-[var(--on-surface-variant)]">
                  Tindakan kritis (kirim PO, bayar supplier) selalu meminta persetujuan manusia.
                </span>
                <Button
                  type="submit"
                  disabled={isAgentRunning || !instruction.trim()}
                >
                  <Send />
                  {isAgentRunning ? "Memproses..." : "Jalankan Tugas"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right Panel: Task Execution Timeline + Tool Call Activity */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Timeline Eksekusi Tugas</CardTitle>
                  <CardDescription>
                    {activeTask
                      ? `Task ID: ${activeTask.id}`
                      : "Belum ada tugas yang dijalankan."}
                  </CardDescription>
                </div>
                {activeTask && (
                  <Badge
                    variant={
                      activeTask.status === "completed"
                        ? "success"
                        : activeTask.status === "awaiting_approval"
                          ? "warning"
                          : "default"
                    }
                  >
                    {activeTask.status}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {activeTask ? (
                <>
                  <div className="rounded-[10px] bg-[var(--surface)] border border-[var(--outline-variant)] p-3 text-[12px]">
                    <p className="font-semibold text-[var(--on-surface)]">
                      Instruksi:
                    </p>
                    <p className="text-[var(--on-surface-variant)] mt-0.5">
                      {activeTask.instruction}
                    </p>
                  </div>

                  <ol className="flex flex-col gap-2.5">
                    {activeTask.planSteps.map((step, i) => (
                      <li
                        key={step.id}
                        className="rounded-[10px] border border-[var(--outline-variant)] p-3 flex items-start gap-3"
                      >
                        <div className="mt-0.5 shrink-0">
                          {step.status === "completed" ? (
                            <CheckCircle2 className="size-4 text-[var(--secondary)]" />
                          ) : step.status === "awaiting_approval" ? (
                            <Clock className="size-4 text-[var(--amber-due)]" />
                          ) : (
                            <AlertTriangle className="size-4 text-[var(--error)]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="text-[13px] font-semibold">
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
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="text-[13px] text-[var(--on-surface-variant)]">
                  Jalankan instruksi pertama Anda untuk melihat dekomposisi langkah dan log pemanggilan tool.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Tool Activity Indicators */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Terminal className="size-4 text-[var(--primary)]" />
                Aktivitas Tool Backend ({activeTaskLogs.length})
              </CardTitle>
              <CardDescription>
                Jejak panggilan fungsi tervalidasi beserta latensi eksekusi.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 max-h-[280px] overflow-y-auto">
              {activeTaskLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5 flex items-center justify-between gap-2 text-[12px]"
                >
                  <div className="min-w-0">
                    <p className="font-mono-data font-bold text-[var(--on-surface)]">
                      {log.toolName}()
                    </p>
                    <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)] truncate">
                      {JSON.stringify(log.outputPayload)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                        ? "Approval"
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
