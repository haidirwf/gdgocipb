import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  ClipboardList,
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
import { formatIDR, formatPercent } from "@/lib/utils";

export function OverviewPage() {
  const { dataset, navigateTo, runAgentInstruction } = useOpsMate();

  const financial = useMemo(() => calculateFinancialSummary(dataset), [dataset]);
  const salesSeries = useMemo(
    () => buildDailySalesSeries(dataset.sales, 14),
    [dataset.sales]
  );
  const topProducts = useMemo(
    () =>
      calculateProductPerformance(dataset.products, dataset.sales).slice(0, 5),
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
      onClick: () => navigateTo("operations", "sales"),
    },
    {
      label: "Estimasi Laba Bersih",
      value: formatIDR(financial.estimatedNetProfit),
      sub: `Net Margin ${formatPercent(financial.netMarginPct)}`,
      icon: Wallet,
      tone:
        financial.estimatedNetProfit >= 0
          ? ("success" as const)
          : ("error" as const),
      onClick: () => navigateTo("finance-analytics", "finance"),
    },
    {
      label: "Valuasi & Kesehatan Stok",
      value: formatIDR(financial.inventoryValue),
      sub:
        lowStockCount > 0
          ? `${lowStockCount} dari ${dataset.products.length} SKU kritis`
          : `${dataset.products.length} SKU dalam kondisi aman`,
      icon: lowStockCount > 0 ? AlertTriangle : Package,
      tone: lowStockCount > 0 ? ("error" as const) : ("success" as const),
      onClick: () => navigateTo("operations", "inventory"),
    },
    {
      label: "Purchase Order & HITL",
      value: `${pendingPOs.length} PO Aktif`,
      sub:
        pendingApprovals.length > 0
          ? `${pendingApprovals.length} menunggu persetujuan Owner`
          : "Tidak ada antrean approval",
      icon: ClipboardList,
      tone: pendingApprovals.length > 0 ? ("warning" as const) : ("success" as const),
      onClick: () =>
        pendingApprovals.length > 0
          ? navigateTo("ai-workspace")
          : navigateTo("supply-chain", "orders"),
    },
  ];

  const handleRunRestock = async () => {
    navigateTo("ai-workspace");
    await runAgentInstruction(
      "Pastikan seluruh stok bisnis cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian."
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 4-Column Executive KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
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
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="card-surface p-5 text-left flex flex-col gap-3 hover:border-[var(--primary)]/50 motion-state cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
                  {kpi.label}
                </span>
                <div
                  className={`flex size-8 items-center justify-center rounded-[8px] shrink-0 ${iconBoxClass}`}
                >
                  <Icon className="size-4" />
                </div>
              </div>
              <div>
                <p className="font-mono-data text-[21px] font-bold tracking-tight text-[var(--on-surface)]">
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--on-surface-variant)]">
                  {kpi.sub}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Chart + Actionable Deterministic Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Performa Penjualan (14 Hari Terakhir)</CardTitle>
              <CardDescription>
                Pendapatan harian (biru) dibanding laba kotor aktual (teal).
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateTo("operations", "sales")}
            >
              Penjualan
              <ArrowRight />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={salesSeries}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.18} />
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
                    tickFormatter={(v: number) =>
                      v === 0 ? "0" : `${(v / 1000000).toFixed(1).replace(/\.0$/, "")}jt`
                    }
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
                    animationDuration={220}
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    stroke="#0D9488"
                    strokeWidth={2}
                    fill="url(#profGrad)"
                    animationDuration={220}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Actionable Deterministic Insights */}
        <Card className="xl:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Insight Deterministik</CardTitle>
              <CardDescription>
                Sinyal operasional yang bisa langsung didelegasikan ke AI Agent.
              </CardDescription>
            </div>
            <Button
              size="sm"
              onClick={handleRunRestock}
            >
              <Bot />
              Delegasikan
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

      {/* Balanced 2-Column Bottom Grid (Zero Horizontal Overflow at 1280x800) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Produk Terlaris</CardTitle>
              <CardDescription>
                Kontribusi omzet & margin kotor tertinggi periode aktif.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateTo("finance-analytics", "forecast")}
            >
              Analitik
              <ArrowRight />
            </Button>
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
                      <p className="font-code text-[11px] text-[var(--on-surface-variant)]">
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

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Transaksi Terbaru</CardTitle>
              <CardDescription>
                Penjualan manual & impor CSV/Excel terakhir.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateTo("operations", "sales")}
            >
              Semua
              <ArrowRight />
            </Button>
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
                      <p className="font-code text-[12px] font-semibold">
                        {sale.invoiceNumber}
                      </p>
                      <p className="text-[11px] text-[var(--on-surface-variant)] truncate max-w-[200px]">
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
    </div>
  );
}
