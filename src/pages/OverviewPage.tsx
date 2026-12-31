import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  Clock,
  Package,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOpsMate } from "@/context/OpsMateContext";
import {
  buildDailySalesSeries,
  calculateFinancialSummary,
  calculateProductPerformance,
  generateDeterministicInsights,
} from "@/lib/engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatIDR, formatPercent } from "@/lib/utils";

export function OverviewPage() {
  const { dataset, setActiveSection } = useOpsMate();

  const financial = useMemo(() => calculateFinancialSummary(dataset), [dataset]);
  const salesSeries = useMemo(
    () => buildDailySalesSeries(dataset.sales, 14),
    [dataset.sales]
  );
  const topProducts = useMemo(
    () => calculateProductPerformance(dataset.products, dataset.sales).slice(0, 5),
    [dataset.products, dataset.sales]
  );
  const insights = useMemo(
    () => generateDeterministicInsights(dataset),
    [dataset]
  );

  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;
  const pendingPOs = dataset.purchaseOrders.filter((po) =>
    ["draft", "pending_approval", "submitted", "partially_received"].includes(
      po.status
    )
  );
  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  );

  const kpis = [
    {
      label: "Total Pendapatan",
      value: formatIDR(financial.totalRevenue),
      sub: `Gross Margin ${formatPercent(financial.grossMarginPct)}`,
      icon: TrendingUp,
      tone: "primary" as const,
    },
    {
      label: "Estimasi Laba Bersih",
      value: formatIDR(financial.estimatedNetProfit),
      sub: `Net Margin ${formatPercent(financial.netMarginPct)}`,
      icon: Wallet,
      tone: financial.estimatedNetProfit >= 0 ? ("success" as const) : ("error" as const),
    },
    {
      label: "Valuasi Inventory",
      value: formatIDR(financial.inventoryValue),
      sub: `${dataset.products.length} SKU aktif`,
      icon: Package,
      tone: "primary" as const,
    },
    {
      label: "Stok Rendah / Kritis",
      value: `${lowStockCount} SKU`,
      sub: lowStockCount > 0 ? "Perlu pengisian ulang" : "Seluruh stok aman",
      icon: AlertTriangle,
      tone: lowStockCount > 0 ? ("error" as const) : ("success" as const),
    },
    {
      label: "Purchase Order Aktif",
      value: `${pendingPOs.length} PO`,
      sub: `${pendingApprovals.length} menunggu persetujuan`,
      icon: ClipboardList,
      tone: pendingApprovals.length > 0 ? ("warning" as const) : ("success" as const),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const iconBoxClass =
            kpi.tone === "success"
              ? "bg-[#CCFBF1] text-[#0D9488]"
              : kpi.tone === "warning"
                ? "bg-[var(--warning-container)] text-[#855300]"
                : kpi.tone === "error"
                  ? "bg-[var(--error-container)] text-[#BA1A1A]"
                  : "bg-[var(--primary-container)] text-[var(--primary)]";
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
                    {kpi.label}
                  </span>
                  <div
                    className={`flex size-8 items-center justify-center rounded-[8px] ${iconBoxClass}`}
                  >
                    <Icon className="size-4" />
                  </div>
                </div>
                <div>
                  <p className="font-mono-data text-[20px] font-bold tracking-tight text-[var(--on-surface)]">
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--on-surface-variant)]">
                    {kpi.sub}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Chart + AI Business Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Performa Penjualan (14 Hari Terakhir)</CardTitle>
              <CardDescription>
                Perbandingan pendapatan harian dan laba kotor aktual dari transaksi terverifikasi.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveSection("sales")}
            >
              Lihat Penjualan
              <ArrowRight />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={salesSeries}
                  margin={{ top: 8, right: 8, left: 4, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#505F76" }}
                    axisLine={{ stroke: "#E2E8F0" }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `${Math.round(v / 1000000)}jt`}
                    tick={{ fontSize: 11, fill: "#505F76" }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    formatter={(val: number, name: string) => [
                      formatIDR(val),
                      name === "revenue" ? "Pendapatan" : "Laba Kotor",
                    ]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="url(#revGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    stroke="#0D9488"
                    strokeWidth={2}
                    fill="url(#profGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* AI Business Insights & Task Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Insight Operasional</CardTitle>
              <CardDescription>
                Dihitung secara deterministik dari data inventory & kas.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveSection("ai-workspace")}
            >
              <Bot />
              Agent
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[var(--on-surface)]">
                    {ins.title}
                  </span>
                  <Badge
                    variant={
                      ins.severity === "critical"
                        ? "destructive"
                        : ins.severity === "warning"
                          ? "warning"
                          : ins.severity === "success"
                            ? "success"
                            : "default"
                    }
                    className="font-mono-data"
                  >
                    {ins.metricLabel}
                  </Badge>
                </div>
                <p className="text-[12px] leading-relaxed text-[var(--on-surface-variant)]">
                  {ins.detail}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Bottom 3 Panels: Top Products, Recent Transactions, Procurement & AI Status */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Top-Selling Products */}
        <Card>
          <CardHeader>
            <CardTitle>Produk Terlaris</CardTitle>
            <CardDescription>
              Berdasarkan kontribusi pendapatan & margin kotor.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Terjual</TableHead>
                  <TableHead className="text-right">Pendapatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topProducts.map((p) => (
                  <TableRow key={p.productId}>
                    <TableCell>
                      <p className="font-semibold text-[13px]">{p.name}</p>
                      <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                        {p.sku}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono-data">
                      {p.unitsSold} {p.unit}
                    </TableCell>
                    <TableCell className="text-right font-mono-data font-semibold">
                      {formatIDR(p.revenue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <CardTitle>Transaksi Terbaru</CardTitle>
            <CardDescription>
              Penjualan manual & impor CSV terakhir.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.sales.slice(0, 5).map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell>
                      <p className="font-mono-data text-[12px] font-semibold">
                        {sale.invoiceNumber}
                      </p>
                      <p className="text-[11px] text-[var(--on-surface-variant)] truncate max-w-[150px]">
                        {sale.customerName}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          sale.status === "completed" ? "success" : "destructive"
                        }
                      >
                        {sale.status === "completed" ? "Selesai" : "Retur"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono-data font-semibold">
                      {formatIDR(sale.totalRevenue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* AI Task Status & Procurement Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Status Tugas AI & Pengadaan</CardTitle>
              <CardDescription>
                Progres eksekusi agent & PO aktif.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveSection("procurement")}
            >
              Detail
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {dataset.agentTasks.slice(0, 2).map((task) => (
              <div
                key={task.id}
                className="rounded-[10px] border border-[var(--outline-variant)] p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-data text-[11px] font-semibold text-[var(--on-surface-variant)]">
                    {task.id}
                  </span>
                  <Badge
                    variant={
                      task.status === "completed"
                        ? "success"
                        : task.status === "awaiting_approval"
                          ? "warning"
                          : "default"
                    }
                  >
                    {task.status === "completed" ? (
                      <CheckCircle2 />
                    ) : (
                      <Clock />
                    )}
                    {task.status === "awaiting_approval"
                      ? "Menunggu Persetujuan"
                      : task.status === "completed"
                        ? "Selesai"
                        : task.status}
                  </Badge>
                </div>
                <p className="text-[13px] font-semibold text-[var(--on-surface)] line-clamp-2">
                  {task.instruction}
                </p>
                <p className="text-[12px] text-[var(--on-surface-variant)]">
                  {task.summary}
                </p>
              </div>
            ))}

            {dataset.purchaseOrders.slice(0, 2).map((po) => {
              const sup = dataset.suppliers.find((s) => s.id === po.supplierId);
              return (
                <div
                  key={po.id}
                  className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-mono-data text-[12px] font-bold">
                      {po.poNumber}
                    </p>
                    <p className="text-[12px] text-[var(--on-surface-variant)] truncate">
                      {sup?.name ?? "Supplier"} • {formatDateTime(po.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-data text-[12px] font-bold">
                      {formatIDR(po.totalAmount)}
                    </p>
                    <Badge
                      variant={
                        po.status === "received"
                          ? "success"
                          : po.status === "pending_approval"
                            ? "warning"
                            : "default"
                      }
                    >
                      {po.status}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
