import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Settings2,
  ShoppingCart,
  Trash2,
  Upload,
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
import { formatDateTime, formatIDR } from "@/lib/utils";

interface CartLine {
  productId: string;
  quantity: number;
  unitPrice: number;
}

interface ParsedImportRow {
  invoiceNumber: string;
  customerName: string;
  sku: string;
  quantity: number;
  unitPrice?: number;
  soldAt?: string;
}

export function SalesPage({ embedded = false }: { embedded?: boolean }) {
  const { dataset, recordSale, importSalesBatch, refundSale } = useOpsMate();

  const [newSaleOpen, setNewSaleOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const selectedSale = useMemo(
    () => dataset.sales.find((s) => s.id === selectedSaleId) ?? null,
    [dataset.sales, selectedSaleId]
  );
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<CartLine[]>(() => {
    const first = dataset.products[0];
    return first
      ? [{ productId: first.id, quantity: 1, unitPrice: first.sellingPrice }]
      : [];
  });

  // CSV/Excel Import preview state
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const stats = useMemo(() => {
    const completed = dataset.sales.filter((s) => s.status === "completed");
    const revenue = completed.reduce((a, s) => a + s.totalRevenue, 0);
    const cogs = completed.reduce((a, s) => a + s.totalCogs, 0);
    return {
      count: completed.length,
      revenue,
      grossProfit: revenue - cogs,
      avgOrder: completed.length > 0 ? revenue / completed.length : 0,
    };
  }, [dataset.sales]);

  const handleAddLine = () => {
    const first = dataset.products[0];
    if (!first) return;
    setLines((prev) => [
      ...prev,
      { productId: first.id, quantity: 1, unitPrice: first.sellingPrice },
    ]);
  };

  const handleSubmitSale = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = recordSale({
      customerName: customerName.trim() || "Pelanggan Umum",
      notes: notes.trim() || undefined,
      items: lines,
    });
    if (ok) {
      setCustomerName("");
      setNotes("");
      setNewSaleOpen(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      const mapped: ParsedImportRow[] = rawJson.map((r, i) => ({
        invoiceNumber: String(
          r.invoice_number ?? r.invoiceNumber ?? r.Invoice ?? `IMP-${i + 1}`
        ),
        customerName: String(
          r.customer_name ?? r.customerName ?? r.Customer ?? "Pelanggan Impor"
        ),
        sku: String(r.sku ?? r.SKU ?? "").trim(),
        quantity: Number(r.quantity ?? r.qty ?? r.Qty ?? 0),
        unitPrice: r.unit_price ? Number(r.unit_price) : undefined,
        soldAt: r.sold_at ? String(r.sold_at) : undefined,
      }));
      setParsedRows(mapped);
      setImportErrors([]);
    } catch {
      setImportErrors([
        "Format file tidak dapat dibaca. Gunakan file .csv atau .xlsx yang valid.",
      ]);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleSku = dataset.products[0]?.sku ?? "KOP-ARB-01";
    const sampleSku2 = dataset.products[1]?.sku ?? "DRY-UHT-02";
    const csv = [
      "invoice_number,customer_name,sku,quantity,unit_price,sold_at",
      `INV-CSV-001,Kafe Senja,${sampleSku},2,,${new Date().toISOString().slice(0, 10)}`,
      `INV-CSV-001,Kafe Senja,${sampleSku2},6,,${new Date().toISOString().slice(0, 10)}`,
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "keloola-sales-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    const res = importSalesBatch(parsedRows);
    setImportErrors(res.errors);
    if (res.importedCount > 0 && res.errors.length === 0) {
      setParsedRows([]);
      setImportOpen(false);
    }
  };

  const cartTotal = lines.reduce((a, l) => a + l.quantity * l.unitPrice, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {!embedded && (
            <h2 className="font-display text-[20px] font-bold">
              Penjualan & Transaksi
            </h2>
          )}
          <p className="text-[13px] text-[var(--on-surface-variant)]">
            Setiap transaksi otomatis mengurangi stok inventory dan menghitung HPP (COGS).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload />
            Impor CSV / Excel
          </Button>
          <Button onClick={() => setNewSaleOpen(true)}>
            <ShoppingCart />
            Catat Penjualan
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
              Total Pendapatan
            </p>
            <p className="mt-1 font-mono-data text-[22px] font-bold">
              {formatIDR(stats.revenue)}
            </p>
            <p className="text-[12px] text-[var(--on-surface-variant)]">
              Dari {stats.count} transaksi selesai
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
              Laba Kotor Penjualan
            </p>
            <p className="mt-1 font-mono-data text-[22px] font-bold text-[var(--secondary)]">
              {formatIDR(stats.grossProfit)}
            </p>
            <p className="text-[12px] text-[var(--on-surface-variant)]">
              Pendapatan dikurangi COGS aktual
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-[12px] font-semibold text-[var(--on-surface-variant)]">
              Rata-Rata Nilai Transaksi
            </p>
            <p className="mt-1 font-mono-data text-[22px] font-bold">
              {formatIDR(stats.avgOrder)}
            </p>
            <p className="text-[12px] text-[var(--on-surface-variant)]">
              Average Order Value (AOV)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <CardTitle>Riwayat Transaksi</CardTitle>
          <CardDescription>
            Menampilkan transaksi manual, impor batch CSV/Excel, dan status retur.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile Card List (Zero Horizontal Scroll) */}
          <div className="md:hidden divide-y divide-[var(--outline-variant)]">
            {dataset.sales.map((sale) => (
              <div key={sale.id} className="p-3.5 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-code text-[12px] font-semibold text-[var(--on-surface)]">
                      {sale.invoiceNumber}
                    </p>
                    <p className="text-[13px] font-medium text-[var(--on-surface)] truncate">
                      {sale.customerName}
                    </p>
                    <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                      {formatDateTime(sale.soldAt)} ·{" "}
                      {sale.channel === "csv_import" ? "CSV/Excel" : "Manual"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      sale.status === "completed" ? "success" : "destructive"
                    }
                    className="shrink-0"
                  >
                    {sale.status === "completed" ? (
                      <CheckCircle2 />
                    ) : (
                      <RotateCcw />
                    )}
                    {sale.status === "completed" ? "Selesai" : "Retur"}
                  </Badge>
                </div>

                <p className="text-[12px] text-[var(--on-surface-variant)] truncate">
                  {sale.items[0]
                    ? `${sale.items[0].quantity}× ${sale.items[0].productName}`
                    : "-"}
                  {sale.items.length > 1
                    ? ` (+${sale.items.length - 1} item)`
                    : ""}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--outline-variant)]">
                  <div>
                    <p className="font-mono-data text-[13.5px] font-bold text-[var(--on-surface)]">
                      {formatIDR(sale.totalRevenue)}
                    </p>
                    <p className="font-mono-data text-[11px] text-[var(--secondary)] font-semibold">
                      Laba {formatIDR(sale.totalRevenue - sale.totalCogs)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedSaleId(sale.id)}
                  >
                    <Settings2 />
                    Atur
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice & Waktu</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Ringkasan Item</TableHead>
                <TableHead className="text-right">Pendapatan / Laba</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.sales.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell className="whitespace-nowrap">
                    <p className="font-code text-[12px] font-semibold">
                      {sale.invoiceNumber}
                    </p>
                    <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                      {formatDateTime(sale.soldAt)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-[13px]">{sale.customerName}</p>
                    <Badge variant="neutral" className="mt-0.5">
                      {sale.channel === "csv_import" ? "CSV/Excel" : "Manual"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[12px] text-[var(--on-surface-variant)] max-w-[260px]">
                    <p className="truncate font-medium text-[var(--on-surface)]">
                      {sale.items[0]
                        ? `${sale.items[0].quantity}× ${sale.items[0].productName}`
                        : "-"}
                    </p>
                    {sale.items.length > 1 && (
                      <p className="text-[11px] text-[var(--outline)]">
                        +{sale.items.length - 1} item lainnya (total{" "}
                        {sale.items.reduce((acc, i) => acc + i.quantity, 0)} unit)
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono-data whitespace-nowrap">
                    <p className="font-semibold text-[13px]">
                      {formatIDR(sale.totalRevenue)}
                    </p>
                    <p className="text-[11px] text-[var(--secondary)] font-semibold">
                      Laba {formatIDR(sale.totalRevenue - sale.totalCogs)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        sale.status === "completed" ? "success" : "destructive"
                      }
                    >
                      {sale.status === "completed" ? (
                        <CheckCircle2 />
                      ) : (
                        <RotateCcw />
                      )}
                      {sale.status === "completed" ? "Selesai" : "Retur"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedSaleId(sale.id)}
                    >
                      <Settings2 />
                      Atur
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Catat Penjualan Manual */}
      <Dialog open={newSaleOpen} onOpenChange={setNewSaleOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Catat Transaksi Penjualan</DialogTitle>
            <DialogDescription>
              Stok produk yang dipilih akan langsung dikurangi secara atomik.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitSale} className="flex flex-col gap-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cust-name">Nama Pelanggan / Outlet</Label>
                <Input
                  id="cust-name"
                  placeholder="Contoh: Kafe Mitra Bogor"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sale-notes">Catatan (Opsional)</Label>
                <Input
                  id="sale-notes"
                  placeholder="Shift pagi / pembayaran tunai"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label>Daftar Produk</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddLine}
                >
                  <Plus />
                  Tambah Baris
                </Button>
              </div>
              {lines.map((line, idx) => {
                const selectedProd = dataset.products.find(
                  (p) => p.id === line.productId
                );
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-[10px] border border-[var(--outline-variant)] p-2.5 bg-[var(--surface)]"
                  >
                    <div className="sm:col-span-6">
                      <SelectNative
                        value={line.productId}
                        onChange={(e) => {
                          const p = dataset.products.find(
                            (x) => x.id === e.target.value
                          );
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? {
                                    ...l,
                                    productId: e.target.value,
                                    unitPrice: p?.sellingPrice ?? l.unitPrice,
                                  }
                                : l
                            )
                          );
                        }}
                      >
                        {dataset.products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stok: {p.stockQty} {p.unit})
                          </option>
                        ))}
                      </SelectNative>
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        type="number"
                        min={1}
                        max={selectedProd?.stockQty ?? 999}
                        value={line.quantity}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? { ...l, quantity: Number(e.target.value) || 1 }
                                : l
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        min={0}
                        value={line.unitPrice}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? {
                                    ...l,
                                    unitPrice: Number(e.target.value) || 0,
                                  }
                                : l
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-1 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={lines.length <= 1}
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="text-[var(--error)]" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-[10px] bg-[var(--primary-container)] px-4 py-3">
              <span className="text-[13px] font-semibold text-[var(--on-primary-container)]">
                Total Transaksi
              </span>
              <span className="font-mono-data text-[18px] font-bold text-[var(--on-primary-container)]">
                {formatIDR(cartTotal)}
              </span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewSaleOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Transaksi</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Impor CSV/Excel */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Impor Penjualan (CSV / Excel)</DialogTitle>
            <DialogDescription>
              Data akan divalidasi terhadap katalog SKU sebelum memperbarui transaksi dan stok.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="size-5 text-[var(--primary)]" />
                <div>
                  <p className="text-[13px] font-semibold">
                    Unduh Template CSV
                  </p>
                  <p className="text-[12px] text-[var(--on-surface-variant)]">
                    Kolom wajib: invoice_number, customer_name, sku, quantity
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadTemplate}
              >
                <Download />
                Unduh Template
              </Button>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="csv-file">Pilih File (.csv, .xlsx, .xls)</Label>
              <Input
                id="csv-file"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
              />
            </div>

            {importErrors.length > 0 && (
              <Alert variant="destructive">
                <div>
                  <AlertTitle>Validasi Impor Menemukan Kesalahan</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc pl-4 mt-1">
                      {importErrors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </div>
              </Alert>
            )}

            {parsedRows.length > 0 && (
              <div className="rounded-[10px] border border-[var(--outline-variant)] max-h-52 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Pelanggan</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedRows.slice(0, 20).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono-data text-[12px]">
                          {r.invoiceNumber}
                        </TableCell>
                        <TableCell>{r.customerName}</TableCell>
                        <TableCell className="font-mono-data text-[12px]">
                          {r.sku}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {r.quantity}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setImportOpen(false)}
            >
              Tutup
            </Button>
            <Button
              type="button"
              disabled={parsedRows.length === 0}
              onClick={handleConfirmImport}
            >
              Validasi & Impor ({parsedRows.length} baris)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Atur / Detail Transaksi Penjualan */}
      <Dialog
        open={Boolean(selectedSale)}
        onOpenChange={(open) => !open && setSelectedSaleId(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-code text-[16px]">
              {selectedSale?.invoiceNumber}
            </DialogTitle>
            <DialogDescription>
              Rincian transaksi penjualan dan opsi pengembalian (retur).
            </DialogDescription>
          </DialogHeader>
          {selectedSale && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 text-[12.5px]">
                <div>
                  <p className="text-[var(--on-surface-variant)]">Pelanggan</p>
                  <p className="font-semibold text-[var(--on-surface)] mt-0.5">
                    {selectedSale.customerName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[var(--on-surface-variant)]">Status</p>
                  <div className="mt-0.5 flex justify-end">
                    <Badge
                      variant={
                        selectedSale.status === "completed"
                          ? "success"
                          : "destructive"
                      }
                    >
                      {selectedSale.status === "completed" ? "Selesai" : "Retur"}
                    </Badge>
                  </div>
                </div>
                <div>
                  <p className="text-[var(--on-surface-variant)]">Waktu</p>
                  <p className="font-mono-data text-[var(--on-surface)] mt-0.5">
                    {formatDateTime(selectedSale.soldAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[var(--on-surface-variant)]">Total</p>
                  <p className="font-mono-data font-bold text-[var(--on-surface)] mt-0.5">
                    {formatIDR(selectedSale.totalRevenue)}
                  </p>
                </div>
              </div>

              <div className="rounded-[10px] border border-[var(--outline-variant)] divide-y divide-[var(--outline-variant)] overflow-hidden">
                {selectedSale.items.map((it) => (
                  <div
                    key={it.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12.5px]"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--on-surface)] truncate">
                        {it.productName}
                      </p>
                      <p className="font-mono-data text-[11.5px] text-[var(--on-surface-variant)]">
                        {it.quantity} × {formatIDR(it.unitPrice)}
                      </p>
                    </div>
                    <span className="font-mono-data font-semibold shrink-0">
                      {formatIDR(it.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              {selectedSale.status === "completed" && (
                <p className="text-[12px] text-[var(--on-surface-variant)]">
                  Retur akan mengubah status transaksi menjadi <strong>Retur</strong> dan mengembalikan stok produk ke inventaris secara otomatis.
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedSaleId(null)}
            >
              Tutup
            </Button>
            {selectedSale?.status === "completed" && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  refundSale(selectedSale.id);
                  setSelectedSaleId(null);
                }}
              >
                <RotateCcw />
                Retur Transaksi
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
