import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Plus,
  Receipt,
  Wallet,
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
import { calculateFinancialSummary } from "@/lib/engine";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, SelectNative } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatIDR, formatPercent } from "@/lib/utils";

export function FinancePage({ embedded = false }: { embedded?: boolean }) {
  const { dataset, addExpense, recordPayment } = useOpsMate();
  const fin = useMemo(() => calculateFinancialSummary(dataset), [dataset]);

  const [expOpen, setExpOpen] = useState(false);
  const [expCategory, setExpCategory] = useState("Operasional");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));

  const [payOpen, setPayOpen] = useState(false);
  const [payPoId, setPayPoId] = useState(dataset.purchaseOrders[0]?.id ?? "");
  const [payAmount, setPayAmount] = useState("1000000");
  const [payRef, setPayRef] = useState("");

  const chartData = [
    { name: "Revenue", nilai: fin.totalRevenue },
    { name: "COGS", nilai: fin.totalCogs },
    { name: "Gross Profit", nilai: fin.grossProfit },
    { name: "Opex", nilai: fin.operatingExpenses },
    { name: "Net Profit", nilai: fin.estimatedNetProfit },
    { name: "Net Cash Flow", nilai: fin.netCashFlow },
  ];

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expDesc.trim() || !expAmount) return;
    addExpense({
      category: expCategory,
      description: expDesc.trim(),
      amount: Math.max(0, Number(expAmount) || 0),
      expenseDate: expDate,
    });
    setExpDesc("");
    setExpAmount("");
    setExpOpen(false);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const po = dataset.purchaseOrders.find((p) => p.id === payPoId);
    const sup = po
      ? dataset.suppliers.find((s) => s.id === po.supplierId)
      : undefined;
    recordPayment({
      purchaseOrderId: po?.id,
      poNumber: po?.poNumber,
      supplierId: sup?.id,
      supplierName: sup?.name ?? "Supplier",
      amount: Math.max(1, Number(payAmount) || 0),
      paymentMethod: "bank_transfer",
      status: "confirmed",
      paidAt: new Date().toISOString(),
      referenceNumber: payRef.trim() || `TRF-${Date.now().toString().slice(-6)}`,
    });
    setPayRef("");
    setPayOpen(false);
  };

  const handleExportCSV = () => {
    const rows = [
      ["Metrik", "Nilai (IDR)"],
      ["Total Revenue", fin.totalRevenue],
      ["Cost of Goods Sold (COGS)", fin.totalCogs],
      ["Gross Profit", fin.grossProfit],
      ["Operating Expenses", fin.operatingExpenses],
      ["Estimated Net Profit", fin.estimatedNetProfit],
      ["Cash Inflow", fin.cashInflow],
      ["Cash Outflow", fin.cashOutflow],
      ["Net Cash Flow", fin.netCashFlow],
      ["Accounts Payable", fin.accountsPayable],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-keuangan-${dataset.business.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {!embedded && (
            <h2 className="font-display text-[20px] font-bold">
              Manajemen Keuangan & Laporan Laba Rugi
            </h2>
          )}
          <p className="text-[13px] text-[var(--on-surface-variant)]">
            Pemisahan tegas antara Revenue, COGS, Gross Profit, Net Profit, dan Arus Kas (Cash Flow).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExportCSV}>
            <Download />
            Ekspor CSV
          </Button>
          <Button variant="outline" onClick={() => setExpOpen(true)}>
            <Plus />
            Catat Biaya
          </Button>
          <Button onClick={() => setPayOpen(true)}>
            <Wallet />
            Catat Pembayaran Supplier
          </Button>
        </div>
      </div>

      {/* 4 Strict Financial Pillars (2x2 on mobile, 4-col on xl) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <p className="text-[11.5px] sm:text-[12px] font-semibold text-[var(--on-surface-variant)] truncate">
              Pendapatan (Revenue)
            </p>
            <p className="mt-1 font-mono-data text-[16px] sm:text-[22px] font-bold truncate">
              {formatIDR(fin.totalRevenue)}
            </p>
            <p className="text-[11px] sm:text-[12px] text-[var(--on-surface-variant)] truncate">
              COGS: {formatIDR(fin.totalCogs)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <p className="text-[11.5px] sm:text-[12px] font-semibold text-[var(--on-surface-variant)] truncate">
              Laba Kotor (Gross Profit)
            </p>
            <p className="mt-1 font-mono-data text-[16px] sm:text-[22px] font-bold text-[var(--primary)] truncate">
              {formatIDR(fin.grossProfit)}
            </p>
            <p className="text-[11px] sm:text-[12px] text-[var(--on-surface-variant)] truncate">
              Gross Margin {formatPercent(fin.grossMarginPct)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <p className="text-[11.5px] sm:text-[12px] font-semibold text-[var(--on-surface-variant)] truncate">
              Estimasi Laba Bersih
            </p>
            <p
              className={`mt-1 font-mono-data text-[16px] sm:text-[22px] font-bold truncate ${
                fin.estimatedNetProfit >= 0
                  ? "text-[var(--secondary)]"
                  : "text-[var(--error)]"
              }`}
            >
              {formatIDR(fin.estimatedNetProfit)}
            </p>
            <p className="text-[11px] sm:text-[12px] text-[var(--on-surface-variant)] truncate">
              Biaya Opex: {formatIDR(fin.operatingExpenses)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <p className="text-[11.5px] sm:text-[12px] font-semibold text-[var(--on-surface-variant)] truncate">
              Arus Kas Bersih
            </p>
            <p className="mt-1 font-mono-data text-[16px] sm:text-[22px] font-bold truncate">
              {formatIDR(fin.netCashFlow)}
            </p>
            <p className="text-[11px] sm:text-[12px] text-[var(--on-surface-variant)] truncate">
              Utang Supplier: {formatIDR(fin.accountsPayable)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chart + P&L Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle>Struktur Laba Rugi & Arus Kas</CardTitle>
            <CardDescription>
              Perbandingan komponen keuangan deterministik dalam Rupiah.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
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
                    formatter={(val: number) => formatIDR(val)}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="nilai"
                    fill="#2563EB"
                    radius={[6, 6, 0, 0]}
                    animationDuration={220}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Ringkasan Laba Rugi (P&L)</CardTitle>
            <CardDescription>Kalkulasi otomatis dari ledger transaksi.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 text-[13px]">
            {[
              { label: "Pendapatan Penjualan (Revenue)", val: fin.totalRevenue, bold: false },
              { label: "Harga Pokok Penjualan (COGS)", val: -fin.totalCogs, bold: false },
              { label: "Laba Kotor (Gross Profit)", val: fin.grossProfit, bold: true },
              { label: "Biaya Operasional (Opex)", val: -fin.operatingExpenses, bold: false },
              { label: "Estimasi Laba Bersih (Net Profit)", val: fin.estimatedNetProfit, bold: true },
              { label: "Pembayaran Supplier Terkonfirmasi", val: -fin.paidSupplierTotal, bold: false },
              { label: "Arus Kas Bersih (Net Cash Flow)", val: fin.netCashFlow, bold: true },
            ].map((row) => (
              <div
                key={row.label}
                className={`flex items-center justify-between py-2 border-b border-[var(--outline-variant)] last:border-0 ${
                  row.bold ? "font-bold text-[var(--on-surface)]" : "text-[var(--on-surface-variant)]"
                }`}
              >
                <span>{row.label}</span>
                <span className="font-mono-data">{formatIDR(row.val)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Expenses & Payments Tabs */}
      <Tabs defaultValue="expenses">
        <TabsList>
          <TabsTrigger value="expenses">
            <Receipt className="size-3.5" />
            Biaya Operasional ({dataset.expenses.length})
          </TabsTrigger>
          <TabsTrigger value="payments">
            Pembayaran Supplier ({dataset.payments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="expenses">
          <Card>
            <CardContent className="p-0">
              <div className="md:hidden divide-y divide-[var(--outline-variant)]">
                {dataset.expenses.map((exp) => (
                  <div key={exp.id} className="p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--on-surface)]">
                        {exp.description}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11.5px] text-[var(--on-surface-variant)]">
                        <Badge variant="neutral">{exp.category}</Badge>
                        <span className="font-mono-data">{formatDate(exp.expenseDate)}</span>
                      </div>
                    </div>
                    <span className="font-mono-data text-[13px] font-bold text-[var(--on-surface)] shrink-0">
                      {formatIDR(exp.amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Deskripsi</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.expenses.map((exp) => (
                    <TableRow key={exp.id}>
                      <TableCell className="font-mono-data text-[12px]">
                        {formatDate(exp.expenseDate)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral">{exp.category}</Badge>
                      </TableCell>
                      <TableCell>{exp.description}</TableCell>
                      <TableCell className="text-right font-mono-data font-semibold">
                        {formatIDR(exp.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <CardContent className="p-0">
              <div className="md:hidden divide-y divide-[var(--outline-variant)]">
                {dataset.payments.map((pay) => (
                  <div key={pay.id} className="p-3.5 flex flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[var(--on-surface)] truncate">
                          {pay.supplierName ?? "-"}
                        </p>
                        <p className="font-code text-[11.5px] text-[var(--on-surface-variant)]">
                          {pay.referenceNumber} · {pay.poNumber ?? "-"}
                        </p>
                      </div>
                      <Badge variant="success" className="shrink-0">
                        <CheckCircle2 />
                        {pay.status}
                      </Badge>
                    </div>
                    <p className="font-mono-data text-[13.5px] font-bold text-[var(--on-surface)]">
                      {formatIDR(pay.amount)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Referensi</TableHead>
                    <TableHead>No. PO</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Jumlah</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.payments.map((pay) => (
                    <TableRow key={pay.id}>
                      <TableCell className="font-mono-data text-[12px] font-semibold">
                        {pay.referenceNumber}
                      </TableCell>
                      <TableCell className="font-mono-data text-[12px]">
                        {pay.poNumber ?? "-"}
                      </TableCell>
                      <TableCell>{pay.supplierName ?? "-"}</TableCell>
                      <TableCell>
                        <Badge variant="success">
                          <CheckCircle2 />
                          {pay.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono-data font-bold">
                        {formatIDR(pay.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog Catat Biaya */}
      <Dialog open={expOpen} onOpenChange={setExpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat Biaya Operasional</DialogTitle>
            <DialogDescription>
              Pengeluaran dicatat terpisah dari HPP (COGS) untuk akurasi laba bersih.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddExpense} className="flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Kategori</Label>
                <SelectNative
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                >
                  <option value="Sewa & Utilitas">Sewa & Utilitas</option>
                  <option value="Gaji Operasional">Gaji Operasional</option>
                  <option value="Logistik & Kemasan">Logistik & Kemasan</option>
                  <option value="Pemasaran">Pemasaran</option>
                  <option value="Operasional">Operasional Lainnya</option>
                </SelectNative>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Tanggal</Label>
                <Input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Deskripsi</Label>
              <Input
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Contoh: Tagihan listrik bulan berjalan"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Nominal (Rp)</Label>
              <Input
                type="number"
                min={1}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setExpOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Biaya</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Pembayaran Supplier */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi Pembayaran Supplier</DialogTitle>
            <DialogDescription>
              Hanya Business Owner atau Admin yang dapat mencatat pembayaran terverifikasi.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordPayment} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label>Purchase Order Terkait</Label>
              <SelectNative
                value={payPoId}
                onChange={(e) => {
                  const po = dataset.purchaseOrders.find(
                    (p) => p.id === e.target.value
                  );
                  setPayPoId(e.target.value);
                  if (po) setPayAmount(String(po.totalAmount));
                }}
              >
                {dataset.purchaseOrders.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.poNumber} ({formatIDR(po.totalAmount)})
                  </option>
                ))}
              </SelectNative>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Jumlah Dibayar (Rp)</Label>
                <Input
                  type="number"
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>No. Referensi Transfer</Label>
                <Input
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="TRF-BCA-00123"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPayOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Konfirmasi Pembayaran</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
