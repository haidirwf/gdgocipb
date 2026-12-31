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
import { formatIDR, formatPercent } from "@/lib/utils";

export function OverviewPage() {
  const { dataset, navigateTo, openApproval, runAgentInstruction } = useOpsMate();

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
      sub: `Gross margin ${formatPercent(financial.grossMarginPct)}`,
      icon: TrendingUp,
      iconColor: "text-[var(--primary)]",
      onClick: () => navigateTo("operations", "sales"),
    },
    {
      label: "Estimasi Laba Bersih",
      value: formatIDR(financial.estimatedNetProfit),
      sub: `Net margin ${formatPercent(financial.netMarginPct)}`,
      icon: Wallet,
      iconColor: "text-[#0D9488]",
      onClick: () => navigateTo("finance-analytics", "finance"),
    },
    {
      label: "Valuasi Persediaan",
      value: formatIDR(financial.inventoryValue),
      sub:
        lowStockCount > 0
          ? `${lowStockCount} dari ${dataset.products.length} SKU kritis`
          : `${dataset.products.length} SKU aman`,
      icon: lowStockCount > 0 ? AlertTriangle : Package,
      iconColor: lowStockCount > 0 ? "text-[var(--error)]" : "text-[#0D9488]",
      accent: lowStockCount > 0 ? "text-[var(--error)]" : undefined,
      onClick: () => navigateTo("operations", "inventory"),
    },
    {
      label: "Purchase Order Aktif",
      value: `${pendingPOs.length} PO`,
      sub:
        pendingApprovals.length > 0
          ? `${pendingApprovals.length} menunggu persetujuan`
          : "Tidak ada antrean approval",
      icon: ClipboardList,
      iconColor: pendingApprovals.length > 0 ? "text-[#855300]" : "text-[var(--primary)]",
      accent: pendingApprovals.length > 0 ? "text-[#855300]" : undefined,
      onClick: () =>
        pendingApprovals.length > 0
          ? openApproval(pendingApprovals[0].id)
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
      {/* Unified Minimal 4-Column KPI Strip (2x2 on mobile, 4-col on xl) */}
      <div className="rounded-[12px] border border-[var(--outline-variant)] bg-[var(--outline-variant)] grid grid-cols-2 xl:grid-cols-4 gap-px overflow-hidden">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="bg-white p-3.5 sm:p-5 text-left hover:bg-[var(--surface)]/70 motion-state cursor-pointer flex flex-col gap-1 min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11.5px] sm:text-[12px] font-medium text-[var(--on-surface-variant)] truncate">
                  {kpi.label}
                </span>
                <Icon className={`size-4 shrink-0 ${kpi.iconColor}`} />
              </div>
              <span className="font-mono-data text-[16px] sm:text-[21px] font-bold tracking-tight text-[var(--on-surface)] truncate">
                {kpi.value}
              </span>
              <span
                className={`text-[11px] sm:text-[12px] truncate ${kpi.accent ?? "text-[var(--outline)]"}`}
              >
                {kpi.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Chart + Clean Flat Insights List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Performa Penjualan (14 Hari)</CardTitle>
              <CardDescription>
                Pendapatan harian (biru) dan laba kotor aktual (teal).
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigateTo("operations", "sales")}
            >
              Detail
              <ArrowRight />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={salesSeries}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.14} />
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
                      v === 0
                        ? "0"
                        : `${(v / 1000000).toFixed(1).replace(/\.0$/, "")}jt`
                    }
                    tick={{ fontSize: 11, fill: "#505F76" }}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                  />
                  <Tooltip
                    formatter={(val: number, name: string) => [
                      formatIDR(val),
                      name === "revenue" ? "Pendapatan" : "Laba Kotor",
                    ]}
                    contentStyle={{
                      borderRadius: "8px",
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
                    animationDuration={200}
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    stroke="#0D9488"
                    strokeWidth={2}
                    fill="url(#profGrad)"
                    animationDuration={200}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Insight Operasional</CardTitle>
              <CardDescription>
                Dihitung otomatis dari stok & transaksi aktual.
              </CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={handleRunRestock}>
              <Bot />
              Restock AI
            </Button>
          </CardHeader>
          <CardContent className="p-0 flex-1 divide-y divide-[var(--outline-variant)] border-t border-[var(--outline-variant)]">
            {insights.map((ins) => (
              <div key={ins.id} className="px-5 py-3.5 flex items-start gap-2.5">
                <span className="mt-0.5 shrink-0">
                  {ins.severity === "critical" ? (
                    <AlertTriangle className="size-4 text-[var(--error)]" />
                  ) : ins.severity === "warning" ? (
                    <Clock className="size-4 text-[#F59E0B]" />
                  ) : ins.severity === "success" ? (
                    <CheckCircle2 className="size-4 text-[#0D9488]" />
                  ) : (
                    <Package className="size-4 text-[var(--primary)]" />
                  )}
                </span>
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--on-surface)]">
                      {ins.title}
                    </span>
                    <span
                      className={`font-mono-data text-[11.5px] font-semibold shrink-0 ${
                        ins.severity === "critical"
                          ? "text-[var(--error)]"
                          : ins.severity === "warning"
                            ? "text-[#855300]"
                            : ins.severity === "success"
                              ? "text-[#0D9488]"
                              : "text-[var(--primary)]"
                      }`}
                    >
                      {ins.metricLabel}
                    </span>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[var(--on-surface-variant)]">
                    {ins.detail}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Bottom 2-Column Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Produk Terlaris</CardTitle>
            <Button
              variant="ghost"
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
                      <p className="font-medium text-[13px]">{p.name}</p>
                      <p className="font-code text-[11px] text-[var(--outline)]">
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
            <CardTitle>Transaksi Terbaru</CardTitle>
            <Button
              variant="ghost"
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
                  <TableHead>Invoice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.sales.slice(0, 5).map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell>
                      <p className="font-code text-[12px] font-medium">
                        {sale.invoiceNumber}
                      </p>
                      <p className="text-[11px] text-[var(--outline)] truncate max-w-[200px]">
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
