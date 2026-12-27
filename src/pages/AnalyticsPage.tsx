import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Package,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useOpsMate } from "@/context/OpsMateContext";
import {
  calculateDemandForecast,
  calculateProductPerformance,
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

export function AnalyticsPage() {
  const { dataset, setActiveSection, runAgentInstruction } = useOpsMate();
  const [horizonDays, setHorizonDays] = useState(10);

  const forecasts = useMemo(
    () => calculateDemandForecast(dataset.products, dataset.sales, horizonDays),
    [dataset.products, dataset.sales, horizonDays]
  );

  const productPerf = useMemo(
    () => calculateProductPerformance(dataset.products, dataset.sales),
    [dataset.products, dataset.sales]
  );

  const shortageCount = forecasts.filter(
    (f) => f.recommendedOrderQty > 0
  ).length;
  const totalEstimatedRestock = forecasts.reduce(
    (acc, f) => acc + f.estimatedOrderCost,
    0
  );

  const handleDelegateRestock = async () => {
    setActiveSection("ai-workspace");
    await runAgentInstruction(
      `Pastikan seluruh stok bisnis cukup untuk operasional ${horizonDays} hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.`
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-bold">
            Analitik & Peramalan Stok
          </h2>
          <p className="mt-1 text-[13px] text-[var(--on-surface-variant)]">
            Proyeksi kebutuhan deterministik (60% tren 7 hari + 40% tren 30 hari).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-1">
            {[7, 10, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setHorizonDays(d)}
                className={`rounded-[8px] px-2.5 py-1 font-mono-data text-[12px] font-semibold motion-state cursor-pointer whitespace-nowrap ${
                  horizonDays === d
                    ? "bg-[var(--primary)] text-white"
                    : "text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
                }`}
              >
                {d} Hari
              </button>
            ))}
          </div>
          <Button size="sm" onClick={handleDelegateRestock}>
            <Bot />
            Restock ({horizonDays}h) via AI
          </Button>
        </div>
      </div>

      {/* Forecast Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle>
              Prediksi Kebutuhan & Risiko Stockout ({horizonDays} Hari ke Depan)
            </CardTitle>
            <CardDescription>
              {shortageCount} SKU memerlukan restock dengan estimasi nilai pengadaan{" "}
              <span className="font-mono-data font-bold text-[var(--on-surface)]">
                {formatIDR(totalEstimatedRestock)}
              </span>
              .
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead className="text-right">Stok Saat Ini</TableHead>
                <TableHead className="text-right">Rata-Rata / Hari</TableHead>
                <TableHead className="text-right">
                  Proyeksi ({horizonDays}h)
                </TableHead>
                <TableHead className="text-right">Estimasi Habis</TableHead>
                <TableHead className="text-right">Rekomendasi Beli</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {forecasts.map((f) => (
                <TableRow key={f.productId}>
                  <TableCell className="min-w-[220px]">
                    <p className="font-semibold text-[13px]">{f.productName}</p>
                    <p className="mt-0.5 font-code text-[11px] text-[var(--on-surface-variant)] whitespace-nowrap">
                      {f.sku} · Buffer {f.safetyBuffer} {f.unit}
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-mono-data font-bold whitespace-nowrap">
                    {f.stockQty} {f.unit}
                  </TableCell>
                  <TableCell className="text-right font-mono-data whitespace-nowrap">
                    {f.avgDailyDemand} {f.unit}/hr
                  </TableCell>
                  <TableCell className="text-right font-mono-data whitespace-nowrap">
                    {f.projectedDemand} {f.unit}
                  </TableCell>
                  <TableCell className="text-right font-mono-data font-semibold whitespace-nowrap">
                    {f.daysOfCover >= 99 ? ">90 hari" : `${f.daysOfCover} hari`}
                  </TableCell>
                  <TableCell className="text-right font-mono-data font-bold text-[var(--primary)] whitespace-nowrap">
                    {f.recommendedOrderQty > 0
                      ? `${f.recommendedOrderQty} ${f.unit}`
                      : "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge
                      variant={
                        f.status === "critical"
                          ? "destructive"
                          : f.status === "low"
                            ? "warning"
                            : f.status === "overstock"
                              ? "default"
                              : "success"
                      }
                    >
                      {f.status === "critical" ? (
                        <AlertTriangle />
                      ) : f.status === "healthy" ? (
                        <CheckCircle2 />
                      ) : (
                        <Package />
                      )}
                      {f.status === "critical"
                        ? "Kritis"
                        : f.status === "low"
                          ? "Perlu Restock"
                          : f.status === "overstock"
                            ? "Overstock"
                            : "Sehat"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Full-Width Profitability Chart (All SKUs legible, zero white void) */}
      <Card>
        <CardHeader>
          <CardTitle>Profitabilitas per Produk</CardTitle>
          <CardDescription>
            Perbandingan pendapatan dan kontribusi laba kotor seluruh SKU aktif.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={productPerf}
                margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="sku"
                  interval={0}
                  tick={{ fontSize: 11, fill: "#505F76" }}
                  axisLine={{ stroke: "#E2E8F0" }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => `${Math.round(v / 1000000)}jt`}
                  tick={{ fontSize: 11, fill: "#505F76" }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  formatter={(val: number, key: string) => [
                    formatIDR(val),
                    key === "revenue" ? "Pendapatan" : "Laba Kotor",
                  ]}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ fontSize: "12px", paddingBottom: "10px" }}
                />
                <Bar
                  dataKey="revenue"
                  name="Pendapatan"
                  fill="#2563EB"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="profit"
                  name="Laba Kotor"
                  fill="#0D9488"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Full-Width Product Performance & Margin Table */}
      <Card>
        <CardHeader>
          <CardTitle>Peringkat Performa & Margin Produk</CardTitle>
          <CardDescription>
            Identifikasi produk terlaris, perputaran lambat, dan kontribusi margin.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead className="text-right">Terjual</TableHead>
                <TableHead className="text-right">Pendapatan</TableHead>
                <TableHead className="text-right">Laba Kotor</TableHead>
                <TableHead className="text-right">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productPerf.map((p) => (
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
                  <TableCell className="text-right font-mono-data whitespace-nowrap">
                    {formatIDR(p.revenue)}
                  </TableCell>
                  <TableCell className="text-right font-mono-data font-semibold whitespace-nowrap">
                    {formatIDR(p.profit)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Badge
                      variant={
                        p.marginPct >= 38
                          ? "success"
                          : p.marginPct >= 25
                            ? "default"
                            : "warning"
                      }
                      className="font-mono-data"
                    >
                      <TrendingUp />
                      {formatPercent(p.marginPct)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
