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

export function AnalyticsPage({ embedded = false }: { embedded?: boolean }) {
  const { dataset, navigateTo, runAgentInstruction } = useOpsMate();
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
    navigateTo("ai-workspace");
    await runAgentInstruction(
      `Pastikan seluruh stok bisnis cukup untuk operasional ${horizonDays} hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.`
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {!embedded && (
            <h2 className="font-display text-[20px] font-bold">
              Business Intelligence & Demand Forecasting
            </h2>
          )}
          <p className="text-[13px] text-[var(--on-surface-variant)]">
            Peramalan permintaan berbasis weighted moving average (60% tren 7 hari + 40% tren 30 hari) secara deterministik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-card)] p-1">
            {[7, 10, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setHorizonDays(d)}
                className={`rounded-[8px] px-3 py-1 font-mono-data text-[12px] font-semibold motion-state cursor-pointer ${
                  horizonDays === d
                    ? "bg-[var(--primary)] text-white"
                    : "text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
                }`}
              >
                {d} Hari
              </button>
            ))}
          </div>
          <Button onClick={handleDelegateRestock}>
            <Bot />
            Delegasikan Restock ({horizonDays}h) ke AI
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
                <TableHead className="text-right">Kecepatan / Hari</TableHead>
                <TableHead className="text-right">
                  Proyeksi ({horizonDays}h)
                </TableHead>
                <TableHead className="text-right">Days of Cover</TableHead>
                <TableHead className="text-right">Rekomendasi Beli</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {forecasts.map((f) => (
                <TableRow key={f.productId}>
                  <TableCell>
                    <p className="font-semibold text-[13px]">{f.productName}</p>
                    <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                      {f.sku} • Safety buffer {f.safetyBuffer} {f.unit}
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-mono-data font-bold">
                    {f.stockQty} {f.unit}
                  </TableCell>
                  <TableCell className="text-right font-mono-data">
                    {f.avgDailyDemand} {f.unit}/hr
                  </TableCell>
                  <TableCell className="text-right font-mono-data">
                    {f.projectedDemand} {f.unit}
                  </TableCell>
                  <TableCell className="text-right font-mono-data font-semibold">
                    {f.daysOfCover >= 99 ? ">90 hr" : `${f.daysOfCover} hr`}
                  </TableCell>
                  <TableCell className="text-right font-mono-data font-bold text-[var(--primary)]">
                    {f.recommendedOrderQty > 0
                      ? `${f.recommendedOrderQty} ${f.unit}`
                      : "—"}
                  </TableCell>
                  <TableCell>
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

      {/* Product Profitability Chart + Margin Table (Clean full-width stack — zero squeezed labels or white void) */}
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profitabilitas per Produk</CardTitle>
            <CardDescription>
              Perbandingan pendapatan (biru) dan kontribusi laba kotor (teal) per SKU.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productPerf.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="sku"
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
                    width={48}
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
                  <Bar
                    dataKey="revenue"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    animationDuration={220}
                  />
                  <Bar
                    dataKey="profit"
                    fill="#0D9488"
                    radius={[4, 4, 0, 0]}
                    animationDuration={220}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Peringkat Performa & Margin Produk</CardTitle>
            <CardDescription>
              Identifikasi top-selling dan slow-moving products.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Terjual</TableHead>
                  <TableHead className="text-right">Laba Kotor</TableHead>
                  <TableHead className="text-right">Margin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productPerf.map((p) => (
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
                      {formatIDR(p.profit)}
                    </TableCell>
                    <TableCell className="text-right">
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
    </div>
  );
}
