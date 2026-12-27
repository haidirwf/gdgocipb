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
  const periodSummary = useMemo(() => {
    const rev = salesSeries.reduce((a, d) => a + d.revenue, 0);
    const prof = salesSeries.reduce((a, d) => a + d.profit, 0);
    const orders = salesSeries.reduce((a, d) => a + d.orders, 0);
    return {
      revenue: rev,
      profit: prof,
      avgDaily: salesSeries.length > 0 ? rev / salesSeries.length : 0,
      orders,
    };
  }, [salesSeries]);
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
      label: "Laba Bersih",
      value: formatIDR(financial.estimatedNetProfit),
      sub: `Net Margin ${formatPercent(financial.netMarginPct)}`,
      icon: Wallet,
      tone: financial.estimatedNetProfit >= 0 ? ("success" as const) : ("error" as const),
    },
    {
      label: "Nilai Inventory",
      value: formatIDR(financial.inventoryValue),
      sub: `${dataset.products.length} SKU aktif`,
      icon: Package,
      tone: "primary" as const,
    },
    {
      label: "Stok Kritis",
      value: `${lowStockCount} SKU`,
      sub: lowStockCount > 0 ? "Perlu pengisian ulang" : "Seluruh stok aman",
      icon: AlertTriangle,
      tone: lowStockCount > 0 ? ("error" as const) : ("success" as const),
    },
    {
      label: "PO Aktif",
      value: `${pendingPOs.length} PO`,
      sub: `${pendingApprovals.length} menunggu persetujuan`,
      icon: ClipboardList,
      tone: pendingApprovals.length > 0 ? ("warning" as const) : ("success" as const),
    },
  ];

  const poStatusLabel: Record<string, string> = {
    draft: "Draft",
    pending_approval: "Menunggu Persetujuan",
    approved: "Disetujui",
    submitted: "Terkirim",
    partially_received: "Diterima Sebagian",
    received: "Diterima",
    cancelled: "Dibatalkan",
    delivery_failed: "Gagal Kirim",
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top KPI Grid: 1 full highlight + 2x2 on mobile, 5-across on xl */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 sm:gap-4">
        {kpis.map((kpi, idx) => {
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
            <Card
              key={kpi.label}
              className={idx === 0 ? "col-span-2 xl:col-span-1" : ""}
            >
              <CardContent className="p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] sm:text-[12px] font-medium text-[var(--on-surface-variant)] whitespace-nowrap truncate">
                    {kpi.label}
                  </span>
                  <div
                    className={`flex size-7 shrink-0 items-center justify-center rounded-[8px] ${iconBoxClass}`}
                  >
                    <Icon className="size-3.5" />
                  </div>
                </div>
                <div>
                  <p className="font-mono-data text-[17px] sm:text-[20px] font-bold tracking-tight text-[var(--on-surface)] whitespace-nowrap">
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 text-[11px] sm:text-[12px] text-[var(--on-surface-variant)] truncate">
                    {kpi.sub}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Chart + AI Business Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        <Card className="xl:col-span-2 flex flex-col">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4">
            <div>
              <CardTitle>Performa Penjualan (14 Hari Terakhir)</CardTitle>
              <CardDescription className="mt-0.5">
                Pendapatan harian dan laba kotor aktual dari transaksi terverifikasi.
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden sm:flex items-center gap-3 text-[12px] font-medium text-[var(--on-surface-variant)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#2563EB]" />
                  Pendapatan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#0D9488]" />
                  Laba Kotor
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSection("sales")}
              >
                Lihat Penjualan
                <ArrowRight />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col gap-4">
            {/* Compact 14-Day Summary Strip (2 cols + full row on mobile) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 py-3">
              <div>
                <p className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                  Pendapatan 14 Hari
                </p>
                <p className="mt-0.5 font-mono-data text-[14px] sm:text-[16px] font-bold text-[var(--on-surface)]">
                  {formatIDR(periodSummary.revenue)}
                </p>
              </div>
              <div className="border-l border-[var(--outline-variant)] pl-3 sm:pl-4">
                <p className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                  Laba Kotor 14 Hari
                </p>
                <p className="mt-0.5 font-mono-data text-[14px] sm:text-[16px] font-bold text-[var(--secondary)]">
                  {formatIDR(periodSummary.profit)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 border-t sm:border-t-0 sm:border-l border-[var(--outline-variant)] pt-2 sm:pt-0 sm:pl-4">
                <p className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                  Rata-Rata / Hari ({periodSummary.orders} order)
                </p>
                <p className="mt-0.5 font-mono-data text-[14px] sm:text-[16px] font-bold text-[var(--primary)]">
                  {formatIDR(periodSummary.avgDaily)}
                </p>
              </div>
            </div>

            {/* Chart Area Filling Full Card Frame */}
            <div className="flex-1 min-h-[280px] w-full rounded-[10px] border border-[var(--outline-variant)]/70 bg-[var(--surface-card)] pt-4 pr-3 pb-2 pl-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={salesSeries}
                  margin={{ top: 6, right: 12, left: 4, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="3 3"
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="label"
                    interval={1}
                    padding={{ left: 8, right: 8 }}
                    tick={{ fontSize: 11, fill: "#505F76" }}
                    axisLine={{ stroke: "#E2E8F0" }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tickFormatter={(v: number) =>
                      v >= 1000000
                        ? `${(v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1)}jt`
                        : v >= 1000
                          ? `${Math.round(v / 1000)}rb`
                          : `${v}`
                    }
                    tick={{ fontSize: 11, fill: "#505F76" }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    formatter={(val: number, name: string) => [
                      formatIDR(val),
                      name === "revenue" || name === "Pendapatan"
                        ? "Pendapatan"
                        : "Laba Kotor",
                    ]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      boxShadow: "0 4px 12px rgba(11, 28, 48, 0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Pendapatan"
                    stroke="#2563EB"
                    strokeWidth={2.25}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#FFFFFF" }}
                    fill="url(#revGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name="Laba Kotor"
                    stroke="#0D9488"
                    strokeWidth={2.25}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#FFFFFF" }}
                    fill="url(#profGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* AI Business Insights */}
        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle>Insight Operasional</CardTitle>
              <CardDescription className="mt-0.5">
                Dihitung deterministik dari stok & kas.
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
          <CardContent className="flex-1 flex flex-col gap-2.5">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 flex flex-col gap-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[13px] font-semibold leading-snug text-[var(--on-surface)]">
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
                    className="font-mono-data shrink-0"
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

      {/* Bottom Spacious 2-Column Data Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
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
                      <p className="font-code text-[11px] text-[var(--on-surface-variant)] whitespace-nowrap">
                        {p.sku}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono-data whitespace-nowrap">
                      {p.unitsSold} {p.unit}
                    </TableCell>
                    <TableCell className="text-right font-mono-data font-semibold whitespace-nowrap">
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
                  <TableHead>Invoice & Pelanggan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.sales.slice(0, 5).map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell>
                      <p className="font-code text-[12px] font-semibold whitespace-nowrap">
                        {sale.invoiceNumber}
                      </p>
                      <p className="text-[12px] text-[var(--on-surface-variant)]">
                        {sale.customerName}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge
                        variant={
                          sale.status === "completed" ? "success" : "destructive"
                        }
                      >
                        {sale.status === "completed" ? "Selesai" : "Retur"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono-data font-semibold whitespace-nowrap">
                      {formatIDR(sale.totalRevenue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Full-Width AI Tasks & Active PO Summary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Status Tugas AI & Pengadaan Terbaru</CardTitle>
            <CardDescription>
              Progres eksekusi asisten AI dan Purchase Order aktif.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveSection("procurement")}
          >
            Kelola Pengadaan
            <ArrowRight />
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3">
            {dataset.agentTasks.slice(0, 2).map((task, idx) => (
              <div
                key={task.id}
                className="rounded-[10px] border border-[var(--outline-variant)] p-3.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
                    Misi AI #{dataset.agentTasks.length - idx}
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
                    {task.status === "completed" ? <CheckCircle2 /> : <Clock />}
                    {task.status === "awaiting_approval"
                      ? "Menunggu Persetujuan"
                      : task.status === "completed"
                        ? "Selesai"
                        : "Berjalan"}
                  </Badge>
                </div>
                <p className="text-[13px] font-semibold text-[var(--on-surface)]">
                  {task.instruction}
                </p>
                <p className="text-[12px] text-[var(--on-surface-variant)]">
                  {task.summary}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {dataset.purchaseOrders.slice(0, 3).map((po) => {
              const sup = dataset.suppliers.find((s) => s.id === po.supplierId);
              return (
                <div
                  key={po.id}
                  className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-code text-[12px] font-semibold whitespace-nowrap">
                      {po.poNumber}
                    </p>
                    <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
                      {sup?.name ?? "Supplier"} • {formatDateTime(po.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <p className="font-mono-data text-[13px] font-bold whitespace-nowrap">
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
                      {poStatusLabel[po.status] ?? po.status}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
