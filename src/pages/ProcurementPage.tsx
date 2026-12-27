import React, { useState } from "react";
import {
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  PackageCheck,
  Plus,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import type { PurchaseOrder } from "@/types/opsmate";
import { compareSuppliersForProduct } from "@/lib/engine";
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
import { formatDate, formatDateTime, formatIDR } from "@/lib/utils";

const PO_STATUS_LABEL: Record<PurchaseOrder["status"], string> = {
  draft: "Draft",
  pending_approval: "Menunggu",
  approved: "Disetujui",
  submitted: "Terkirim",
  partially_received: "Parsial",
  received: "Diterima",
  cancelled: "Dibatalkan",
  delivery_failed: "Gagal Kirim",
};

export function ProcurementPage() {
  const {
    dataset,
    createManualPO,
    receiveGoods,
    setActiveSection,
    delegateToAgent,
  } = useOpsMate();

  const [newPoOpen, setNewPoOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(dataset.suppliers[0]?.id ?? "");
  const [productId, setProductId] = useState(dataset.products[0]?.id ?? "");
  const [qty, setQty] = useState("20");
  const [unitPrice, setUnitPrice] = useState(
    String(dataset.products[0]?.purchasePrice ?? 20000)
  );
  const [notes, setNotes] = useState("");

  // Goods receiving modal state
  const [receivingPo, setReceivingPo] = useState<PurchaseOrder | null>(null);
  const [receiveInputs, setReceiveInputs] = useState<
    Record<string, { qty: string; notes: string }>
  >({});

  // Quotation comparison product selector
  const [compareProductId, setCompareProductId] = useState(
    dataset.products[0]?.id ?? ""
  );

  const openReceiveModal = (po: PurchaseOrder) => {
    const map: Record<string, { qty: string; notes: string }> = {};
    for (const item of po.items) {
      const remaining = Math.max(0, item.quantityOrdered - item.quantityReceived);
      map[item.productId] = { qty: String(remaining), notes: "Kondisi baik" };
    }
    setReceiveInputs(map);
    setReceivingPo(po);
  };

  const handleConfirmReceive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingPo) return;
    const items = receivingPo.items
      .map((it) => ({
        productId: it.productId,
        quantityReceived: Math.max(
          0,
          Number(receiveInputs[it.productId]?.qty ?? 0)
        ),
        conditionNotes: receiveInputs[it.productId]?.notes ?? "",
      }))
      .filter((x) => x.quantityReceived > 0);

    if (items.length > 0) {
      receiveGoods({ purchaseOrderId: receivingPo.id, items });
    }
    setReceivingPo(null);
  };

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !productId) return;
    createManualPO({
      supplierId,
      items: [
        {
          productId,
          quantity: Math.max(1, Number(qty) || 1),
          unitPrice: Math.max(0, Number(unitPrice) || 0),
        },
      ],
      notes: notes.trim() || undefined,
    });
    setNotes("");
    setNewPoOpen(false);
  };

  const comparisonOptions = compareProductId
    ? compareSuppliersForProduct(
        compareProductId,
        30,
        dataset.suppliers,
        dataset.supplierProducts,
        dataset.quotations
      )
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-bold">
            Pengadaan & Penerimaan (PO)
          </h2>
          <p className="mt-1 text-[13px] text-[var(--on-surface-variant)]">
            Kelola Purchase Order, komparasi penawaran supplier, dan penerimaan barang parsial.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            onClick={() =>
              delegateToAgent(
                "Pastikan seluruh stok bisnis cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian."
              )
            }
          >
            <Bot />
            Otomasi via Agent
          </Button>
          <Button onClick={() => setNewPoOpen(true)}>
            <Plus />
            Buat Draft PO
          </Button>
        </div>
      </div>

      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">
            Purchase Orders ({dataset.purchaseOrders.length})
          </TabsTrigger>
          <TabsTrigger value="quotations">
            Perbandingan Penawaran ({dataset.quotations.length})
          </TabsTrigger>
          <TabsTrigger value="receipts">
            Penerimaan Barang ({dataset.goodsReceipts.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle>Daftar Purchase Order</CardTitle>
              <CardDescription>
                PO yang menunggu persetujuan hanya dapat dikirim setelah otorisasi Owner di AI Workspace.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-[var(--outline-variant)]">
                {dataset.purchaseOrders.map((po) => {
                  const sup = dataset.suppliers.find(
                    (s) => s.id === po.supplierId
                  );
                  const canReceive =
                    po.status === "submitted" ||
                    po.status === "partially_received";
                  return (
                    <div key={po.id} className="p-4 flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[14px] text-[var(--on-surface)]">
                            {sup?.name ?? po.supplierId}
                          </p>
                          <p className="text-[11px] text-[var(--on-surface-variant)] mt-0.5">
                            <span className="font-code font-medium text-[var(--on-surface)]">
                              {po.poNumber}
                            </span>{" "}
                            · ETA {formatDate(po.expectedDeliveryDate)}
                          </p>
                        </div>
                        <Badge
                          variant={
                            po.status === "received"
                              ? "success"
                              : po.status === "pending_approval"
                                ? "warning"
                                : po.status === "cancelled" ||
                                    po.status === "delivery_failed"
                                  ? "destructive"
                                  : "default"
                          }
                          className="shrink-0"
                        >
                          {PO_STATUS_LABEL[po.status]}
                        </Badge>
                      </div>

                      <div className="rounded-[10px] bg-[var(--surface)] p-2.5 text-[12px] text-[var(--on-surface-variant)] flex flex-col gap-1">
                        {po.items.map((it) => (
                          <div key={it.id} className="flex justify-between gap-2">
                            <span className="truncate">{it.productName}</span>
                            <span className="font-mono-data font-semibold text-[var(--on-surface)] shrink-0">
                              {it.quantityReceived}/{it.quantityOrdered} {it.unit}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div>
                          <p className="font-mono-data text-[15px] font-bold text-[var(--on-surface)]">
                            {formatIDR(po.totalAmount)}
                          </p>
                          {po.shipmentTrackingCode && (
                            <p className="font-code text-[11px] text-[var(--primary)]">
                              Resi {po.shipmentTrackingCode}
                            </p>
                          )}
                        </div>
                        {po.status === "pending_approval" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setActiveSection("ai-workspace")}
                          >
                            Tinjau
                          </Button>
                        )}
                        {canReceive && (
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => openReceiveModal(po)}
                          >
                            <PackageCheck />
                            Terima
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block">
                <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. PO & Supplier</TableHead>
                    <TableHead>Rincian Item</TableHead>
                    <TableHead className="text-right">Total Nilai</TableHead>
                    <TableHead>Estimasi & Resi</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.purchaseOrders.map((po) => {
                    const sup = dataset.suppliers.find(
                      (s) => s.id === po.supplierId
                    );
                    const canReceive =
                      po.status === "submitted" ||
                      po.status === "partially_received";
                    return (
                      <TableRow key={po.id}>
                        <TableCell>
                          <p className="font-semibold text-[13px]">
                            {sup?.name ?? po.supplierId}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--on-surface-variant)] whitespace-nowrap">
                            <span className="font-code font-medium text-[var(--on-surface)]">
                              {po.poNumber}
                            </span>{" "}
                            · {formatDateTime(po.createdAt)}
                          </p>
                        </TableCell>
                        <TableCell className="text-[12px] text-[var(--on-surface-variant)]">
                          {po.items.map((it) => (
                            <div key={it.id} className="leading-snug">
                              <span>{it.productName}</span>{" "}
                              <span className="font-mono-data font-semibold text-[var(--on-surface)] whitespace-nowrap">
                                ({it.quantityReceived}/{it.quantityOrdered}{" "}
                                {it.unit})
                              </span>
                            </div>
                          ))}
                        </TableCell>
                        <TableCell className="text-right font-mono-data font-bold whitespace-nowrap">
                          {formatIDR(po.totalAmount)}
                        </TableCell>
                        <TableCell className="text-[12px] whitespace-nowrap">
                          <p className="font-mono-data">
                            ETA {formatDate(po.expectedDeliveryDate)}
                          </p>
                          {po.shipmentTrackingCode && (
                            <p className="font-code text-[11px] text-[var(--primary)] mt-0.5">
                              {po.shipmentTrackingCode}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge
                            variant={
                              po.status === "received"
                                ? "success"
                                : po.status === "pending_approval"
                                  ? "warning"
                                  : po.status === "cancelled" ||
                                      po.status === "delivery_failed"
                                    ? "destructive"
                                    : "default"
                            }
                          >
                            {po.status === "received" ? (
                              <CheckCircle2 />
                            ) : po.status === "pending_approval" ? (
                              <ShieldAlert />
                            ) : po.status === "submitted" ? (
                              <Truck />
                            ) : (
                              <Clock />
                            )}
                            {PO_STATUS_LABEL[po.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {po.status === "pending_approval" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setActiveSection("ai-workspace")}
                            >
                              Tinjau
                            </Button>
                          )}
                          {canReceive && (
                            <Button
                              size="sm"
                              variant="success"
                              onClick={() => openReceiveModal(po)}
                            >
                              <PackageCheck />
                              Terima
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quotations">
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle>Matriks Komparasi Supplier Deterministik</CardTitle>
                  <CardDescription>
                    Bobot penilaian: 50% harga satuan, 25% kecepatan pengiriman, 25% keandalan (on-time & fill rate).
                  </CardDescription>
                </div>
                <SelectNative
                  value={compareProductId}
                  onChange={(e) => setCompareProductId(e.target.value)}
                  className="w-64"
                >
                  {dataset.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectNative>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Peringkat & Supplier</TableHead>
                      <TableHead>Sumber Harga</TableHead>
                      <TableHead className="text-right">Harga Satuan</TableHead>
                      <TableHead className="text-right">MOQ</TableHead>
                      <TableHead className="text-right">Lead Time</TableHead>
                      <TableHead className="text-right">Keandalan</TableHead>
                      <TableHead className="text-right">Skor Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {comparisonOptions.map((opt, idx) => (
                      <TableRow key={opt.supplierId}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant={idx === 0 ? "success" : "neutral"}>
                              #{idx + 1}
                            </Badge>
                            <div>
                              <p className="font-semibold">{opt.supplierName}</p>
                              <p className="text-[11px] text-[var(--on-surface-variant)]">
                                {opt.city} • {opt.paymentTerms}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              opt.source === "quotation" ? "default" : "neutral"
                            }
                          >
                            {opt.source === "quotation"
                              ? "Penawaran Aktif"
                              : "Katalog Kontrak"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono-data font-bold">
                          {formatIDR(opt.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {opt.minOrderQty}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {opt.deliveryDays} hari
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {opt.onTimeRate}% / {opt.fillRate}%
                        </TableCell>
                        <TableCell className="text-right font-mono-data font-bold text-[var(--primary)]">
                          {opt.score} / 100
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="receipts">
          <Card>
            <CardHeader>
              <CardTitle>Log Penerimaan Barang (Goods Receipts)</CardTitle>
              <CardDescription>
                Mencatat kuantitas diterima, selisih pengiriman (discrepancy), dan kondisi fisik barang.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu Terima</TableHead>
                    <TableHead>No. PO</TableHead>
                    <TableHead>Produk</TableHead>
                    <TableHead className="text-right">Diharapkan</TableHead>
                    <TableHead className="text-right">Diterima</TableHead>
                    <TableHead className="text-right">Selisih</TableHead>
                    <TableHead>Catatan & Penerima</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.goodsReceipts.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-10 text-center text-[var(--on-surface-variant)]"
                      >
                        Belum ada penerimaan barang yang dicatat. Klik "Konfirmasi Terima" pada PO berstatus terkirim.
                      </TableCell>
                    </TableRow>
                  ) : (
                    dataset.goodsReceipts.map((gr) => (
                      <TableRow key={gr.id}>
                        <TableCell className="font-mono-data text-[12px]">
                          {formatDateTime(gr.receivedAt)}
                        </TableCell>
                        <TableCell className="font-mono-data font-semibold">
                          {gr.poNumber}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {gr.productName}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {gr.quantityExpected}
                        </TableCell>
                        <TableCell className="text-right font-mono-data font-bold text-[var(--secondary)]">
                          {gr.quantityReceived}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          <Badge
                            variant={
                              gr.discrepancyQty === 0 ? "success" : "warning"
                            }
                          >
                            {gr.discrepancyQty === 0
                              ? "Sesuai"
                              : gr.discrepancyQty}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-[12px] text-[var(--on-surface-variant)]">
                          {gr.conditionNotes} • {gr.receivedBy}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog Buat Draft PO Manual */}
      <Dialog open={newPoOpen} onOpenChange={setNewPoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Draft Purchase Order</DialogTitle>
            <DialogDescription>
              Draft PO otomatis masuk ke alur persetujuan sebelum dikirim ke supplier.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePO} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="po-sup">Supplier</Label>
              <SelectNative
                id="po-sup"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                {dataset.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </SelectNative>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="po-prod">Produk</Label>
              <SelectNative
                id="po-prod"
                value={productId}
                onChange={(e) => {
                  const p = dataset.products.find(
                    (x) => x.id === e.target.value
                  );
                  setProductId(e.target.value);
                  if (p) setUnitPrice(String(p.purchasePrice));
                }}
              >
                {dataset.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </SelectNative>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="po-qty">Jumlah Pesan</Label>
                <Input
                  id="po-qty"
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="po-price">Harga Satuan (Rp)</Label>
                <Input
                  id="po-price"
                  type="number"
                  min={0}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="po-notes">Catatan Pengadaan</Label>
              <Input
                id="po-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Kirim sebelum jam 15.00"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewPoOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">
                <ClipboardCheck />
                Ajukan Draft PO
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Penerimaan Barang (Mendukung Parsial) */}
      <Dialog
        open={Boolean(receivingPo)}
        onOpenChange={(open) => !open && setReceivingPo(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              Konfirmasi Penerimaan Barang — {receivingPo?.poNumber}
            </DialogTitle>
            <DialogDescription>
              Masukkan kuantitas aktual yang diterima. Penerimaan parsial akan menjaga PO tetap terbuka hingga sisa barang tiba.
            </DialogDescription>
          </DialogHeader>
          {receivingPo && (
            <form onSubmit={handleConfirmReceive} className="flex flex-col gap-3.5">
              {receivingPo.items.map((item) => {
                const remaining = Math.max(
                  0,
                  item.quantityOrdered - item.quantityReceived
                );
                const val = receiveInputs[item.productId] ?? {
                  qty: String(remaining),
                  notes: "",
                };
                return (
                  <div
                    key={item.id}
                    className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[13px]">
                        {item.productName}
                      </span>
                      <span className="font-mono-data text-[12px] text-[var(--on-surface-variant)]">
                        Sisa diharapkan: {remaining} {item.unit}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <Label>Diterima ({item.unit})</Label>
                        <Input
                          type="number"
                          min={0}
                          max={remaining + 50}
                          value={val.qty}
                          onChange={(e) =>
                            setReceiveInputs((prev) => ({
                              ...prev,
                              [item.productId]: { ...val, qty: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="col-span-2">
                        <Label>Catatan Kondisi / Selisih</Label>
                        <Input
                          value={val.notes}
                          onChange={(e) =>
                            setReceiveInputs((prev) => ({
                              ...prev,
                              [item.productId]: {
                                ...val,
                                notes: e.target.value,
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReceivingPo(null)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="success">
                  <PackageCheck />
                  Simpan & Tambah Stok
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
