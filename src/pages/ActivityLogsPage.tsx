import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  XCircle,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime, formatIDR } from "@/lib/utils";

export function ActivityLogsPage() {
  const { dataset } = useOpsMate();
  const [query, setQuery] = useState("");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    const q = query.toLowerCase();
    return dataset.agentToolLogs.filter(
      (l) =>
        l.toolName.toLowerCase().includes(q) ||
        l.taskId.toLowerCase().includes(q) ||
        JSON.stringify(l.outputPayload).toLowerCase().includes(q)
    );
  }, [dataset.agentToolLogs, query]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[var(--on-surface-variant)]">
          Transparansi penuh atas setiap pemanggilan tool backend, pemulihan retry, integritas hash payload, dan keputusan Human-in-the-Loop.
        </p>
        <div className="relative w-full sm:w-72">
          <Search className="size-4 text-[var(--outline)] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Filter tool, task ID, atau payload..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <Tabs defaultValue="tools">
        <TabsList>
          <TabsTrigger value="tools">
            <Terminal className="size-3.5" />
            Log Tool Agent ({dataset.agentToolLogs.length})
          </TabsTrigger>
          <TabsTrigger value="approvals">
            <ShieldCheck className="size-3.5" />
            Audit Persetujuan HITL ({dataset.approvals.length})
          </TabsTrigger>
          <TabsTrigger value="tasks">
            Riwayat Misi ({dataset.agentTasks.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tools">
          <Card>
            <CardHeader>
              <CardTitle>Log Eksekusi Tool Backend</CardTitle>
              <CardDescription>
                Klik baris tool untuk memeriksa JSON parameter input dan output terstruktur.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Card List: Tool Logs */}
              <div className="md:hidden divide-y divide-[var(--outline-variant)]">
                {filteredLogs.map((log) => {
                  const isOpen = expandedLogId === log.id;
                  return (
                    <div key={log.id} className="p-3.5 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedLogId(isOpen ? null : log.id)}
                        className="w-full text-left flex items-start justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-code text-[12.5px] font-semibold text-[var(--primary)] truncate">
                            {log.toolName}()
                          </p>
                          <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)] mt-0.5">
                            {formatDateTime(log.createdAt)} · {log.durationMs} ms
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge
                            variant={
                              log.status === "success"
                                ? "success"
                                : log.status === "retried_success"
                                  ? "default"
                                  : log.status === "blocked_for_approval"
                                    ? "warning"
                                    : "destructive"
                            }
                          >
                            {log.status === "blocked_for_approval"
                              ? "Persetujuan"
                              : log.status}
                          </Badge>
                          {isOpen ? (
                            <ChevronDown className="size-4 text-[var(--on-surface-variant)]" />
                          ) : (
                            <ChevronRight className="size-4 text-[var(--on-surface-variant)]" />
                          )}
                        </div>
                      </button>
                      {isOpen && (
                        <div className="flex flex-col gap-2 pt-2 border-t border-[var(--outline-variant)]">
                          <pre className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5 font-code text-[11px] whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
                            {`// input\n${JSON.stringify(log.inputPayload, null, 2)}`}
                          </pre>
                          <pre className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5 font-code text-[11px] whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
                            {`// output\n${JSON.stringify(log.outputPayload, null, 2)}`}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8" />
                    <TableHead>Waktu</TableHead>
                    <TableHead>Task ID</TableHead>
                    <TableHead>Tool</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Durasi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => {
                    const isOpen = expandedLogId === log.id;
                    return (
                      <React.Fragment key={log.id}>
                        <TableRow
                          onClick={() =>
                            setExpandedLogId(isOpen ? null : log.id)
                          }
                          className="cursor-pointer"
                        >
                          <TableCell className="pr-0">
                            {isOpen ? (
                              <ChevronDown className="size-4 text-[var(--on-surface-variant)]" />
                            ) : (
                              <ChevronRight className="size-4 text-[var(--on-surface-variant)]" />
                            )}
                          </TableCell>
                          <TableCell className="font-mono-data text-[12px] whitespace-nowrap">
                            {formatDateTime(log.createdAt)}
                          </TableCell>
                          <TableCell className="font-code text-[12px]">
                            {log.taskId}
                          </TableCell>
                          <TableCell className="font-code text-[12px] font-semibold text-[var(--primary)]">
                            {log.toolName}()
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                log.status === "success"
                                  ? "success"
                                  : log.status === "retried_success"
                                    ? "default"
                                    : log.status === "blocked_for_approval"
                                      ? "warning"
                                      : "destructive"
                              }
                            >
                              {log.status === "retried_success" && (
                                <RefreshCw />
                              )}
                              {log.status === "retried_success"
                                ? `Auto-Retry (${log.attempts ?? 2}x)`
                                : log.status === "blocked_for_approval"
                                  ? "Gerbang HITL"
                                  : log.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono-data text-[12px] whitespace-nowrap">
                            {log.durationMs} ms
                          </TableCell>
                        </TableRow>
                        {isOpen && (
                          <TableRow className="bg-[var(--surface)] hover:bg-[var(--surface)]">
                            <TableCell colSpan={6} className="p-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--outline)] mb-1">
                                    Input Payload
                                  </p>
                                  <pre className="rounded-[8px] border border-[var(--outline-variant)] bg-white p-3 font-code text-[11px] whitespace-pre-wrap break-all">
                                    {JSON.stringify(log.inputPayload, null, 2)}
                                  </pre>
                                </div>
                                <div>
                                  <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--outline)] mb-1">
                                    Output Payload
                                  </p>
                                  <pre className="rounded-[8px] border border-[var(--outline-variant)] bg-white p-3 font-code text-[11px] whitespace-pre-wrap break-all">
                                    {JSON.stringify(log.outputPayload, null, 2)}
                                  </pre>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approvals">
          <Card>
            <CardHeader>
              <CardTitle>Audit Trail Persetujuan Human-in-the-Loop</CardTitle>
              <CardDescription>
                Menyimpan hash integritas payload, revisi Owner, pengambil keputusan, dan kanal eksekusi.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Tindakan</TableHead>
                    <TableHead>Hash Integritas</TableHead>
                    <TableHead className="text-right">Nilai</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Keputusan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.approvals.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono-data text-[12px] whitespace-nowrap">
                        {formatDateTime(a.createdAt)}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-[13px]">{a.title}</p>
                        <p className="text-[12px] text-[var(--on-surface-variant)]">
                          {a.supplierName ?? a.actionType}
                          {a.humanModified ? " • Direvisi Owner" : ""}
                        </p>
                      </TableCell>
                      <TableCell className="font-code text-[12px] text-[var(--primary)]">
                        {a.payloadHash}
                      </TableCell>
                      <TableCell className="text-right font-mono-data font-bold whitespace-nowrap">
                        {formatIDR(a.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            a.status === "executed" || a.status === "approved"
                              ? "success"
                              : a.status === "pending"
                                ? "warning"
                                : "destructive"
                          }
                        >
                          {a.status === "executed" ? (
                            <CheckCircle2 />
                          ) : a.status === "pending" ? (
                            <Clock />
                          ) : (
                            <XCircle />
                          )}
                          {a.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-[12px] text-[var(--on-surface-variant)] max-w-xs">
                        {a.decidedBy
                          ? `${a.decidedBy} (${formatDateTime(a.decidedAt ?? a.createdAt)})`
                          : "Menunggu keputusan"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tasks">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Misi AI Agent</CardTitle>
              <CardDescription>
                Seluruh tujuan pengguna yang dieksekusi pada workspace {dataset.business.name}.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task ID</TableHead>
                    <TableHead>Instruksi</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ringkasan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.agentTasks.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-code text-[12px] font-semibold">
                        {t.id}
                      </TableCell>
                      <TableCell className="max-w-xs font-medium">
                        {t.instruction}
                      </TableCell>
                      <TableCell className="font-code text-[12px]">
                        {t.modelUsed}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            t.status === "completed"
                              ? "success"
                              : t.status === "awaiting_approval"
                                ? "warning"
                                : t.status === "cancelled"
                                  ? "destructive"
                                  : "default"
                          }
                        >
                          {t.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-[12px] text-[var(--on-surface-variant)]">
                        {t.summary}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
