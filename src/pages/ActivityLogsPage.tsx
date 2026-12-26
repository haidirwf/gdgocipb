import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-bold">
            Activity Logs & Jejak Audit
          </h2>
          <p className="text-[13px] text-[var(--on-surface-variant)]">
            Transparansi penuh atas setiap pemanggilan tool AI Agent, keputusan Human-in-the-Loop, dan riwayat tugas.
          </p>
        </div>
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
            Riwayat Persetujuan ({dataset.approvals.length})
          </TabsTrigger>
          <TabsTrigger value="tasks">
            Tugas Agent ({dataset.agentTasks.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tools">
          <Card>
            <CardHeader>
              <CardTitle>Log Eksekusi Tool Backend</CardTitle>
              <CardDescription>
                Setiap pemanggilan fungsi tervalidasi dengan input, output terstruktur, dan latensi.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Task ID</TableHead>
                    <TableHead>Tool</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Durasi</TableHead>
                    <TableHead>Ringkasan Output</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono-data text-[12px] whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </TableCell>
                      <TableCell className="font-mono-data text-[12px]">
                        {log.taskId}
                      </TableCell>
                      <TableCell className="font-mono-data text-[12px] font-bold text-[var(--primary)]">
                        {log.toolName}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            log.status === "success"
                              ? "success"
                              : log.status === "blocked_for_approval"
                                ? "warning"
                                : "destructive"
                          }
                        >
                          {log.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono-data text-[12px]">
                        {log.durationMs} ms
                      </TableCell>
                      <TableCell className="max-w-md">
                        <code className="block truncate rounded-[6px] bg-[var(--surface-container)] px-2 py-1 font-mono-data text-[11px] text-[var(--on-surface)]">
                          {JSON.stringify(log.outputPayload)}
                        </code>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approvals">
          <Card>
            <CardHeader>
              <CardTitle>Audit Trail Persetujuan Human-in-the-Loop</CardTitle>
              <CardDescription>
                Menyimpan hash integritas payload, pengambil keputusan, waktu, dan status kanal eksekusi.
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
                    <TableHead>Keputusan & Kanal</TableHead>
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
                        </p>
                      </TableCell>
                      <TableCell className="font-mono-data text-[12px] text-[var(--primary)]">
                        {a.payloadHash}
                      </TableCell>
                      <TableCell className="text-right font-mono-data font-bold">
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
                        {a.executionChannelNote && (
                          <p className="mt-0.5 text-[11px] text-[var(--on-surface)]">
                            {a.executionChannelNote}
                          </p>
                        )}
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
              <CardTitle>Riwayat Tugas AI Agent</CardTitle>
              <CardDescription>
                Seluruh instruksi pengguna yang dijalankan pada workspace {dataset.business.name}.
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
                      <TableCell className="font-mono-data text-[12px] font-semibold">
                        {t.id}
                      </TableCell>
                      <TableCell className="max-w-xs font-medium">
                        {t.instruction}
                      </TableCell>
                      <TableCell className="font-mono-data text-[12px]">
                        {t.modelUsed}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            t.status === "completed"
                              ? "success"
                              : t.status === "awaiting_approval"
                                ? "warning"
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
