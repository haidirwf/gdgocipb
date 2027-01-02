import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  FolderPlus,
  History,
  PackagePlus,
  Search,
  SlidersHorizontal,
  Trash2,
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
import { Input, Label, SelectNative, Textarea } from "@/components/ui/input";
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

export function InventoryPage({
  embedded = false,
  activeTab,
}: {
  embedded?: boolean;
  activeTab?: "catalog" | "movements";
}) {
  const {
    dataset,
    state,
    addProduct,
    addCategory,
    deleteProduct,
    adjustInventory,
  } = useOpsMate();

  const [localTab, setLocalTab] = useState<"catalog" | "movements">("catalog");
  const currentTab = activeTab ?? localTab;

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "low" | "ok">("all");

  const [addOpen, setAddOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [adjustProductId, setAdjustProductId] = useState<string | null>(null);

  // Add Product form state
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(dataset.categories[0]?.id ?? "");
  const [unit, setUnit] = useState("pcs");
  const [stockQty, setStockQty] = useState("20");
  const [minThreshold, setMinThreshold] = useState("10");
  const [purchasePrice, setPurchasePrice] = useState("25000");
  const [sellingPrice, setSellingPrice] = useState("40000");
  const [expiryDate, setExpiryDate] = useState("");
  const [description, setDescription] = useState("");

  // Add Category form
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  // Adjust Stock form
  const [adjustDelta, setAdjustDelta] = useState("0");
  const [adjustNotes, setAdjustNotes] = useState("");

  const filteredProducts = useMemo(() => {
    return dataset.products.filter((p) => {
      const matchQuery =
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.sku.toLowerCase().includes(query.toLowerCase());
      const matchCat =
        categoryFilter === "all" || p.categoryId === categoryFilter;
      const isLow = p.stockQty <= p.minStockThreshold;
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "low" && isLow) ||
        (statusFilter === "ok" && !isLow);
      return matchQuery && matchCat && matchStatus;
    });
  }, [dataset.products, query, categoryFilter, statusFilter]);

  const totalValuation = useMemo(
    () =>
      dataset.products.reduce(
        (acc, p) => acc + p.stockQty * p.purchasePrice,
        0
      ),
    [dataset.products]
  );
  const lowStockProducts = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  );

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;
    addProduct({
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      categoryId: categoryId || dataset.categories[0]?.id || "cat-default",
      description: description.trim(),
      unit: unit.trim() || "pcs",
      stockQty: Math.max(0, Number(stockQty) || 0),
      minStockThreshold: Math.max(0, Number(minThreshold) || 0),
      purchasePrice: Math.max(0, Number(purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      expiryDate: expiryDate || undefined,
    });
    setSku("");
    setName("");
    setDescription("");
    setAddOpen(false);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    addCategory(catName.trim(), catDesc.trim());
    setCatName("");
    setCatDesc("");
    setCatOpen(false);
  };

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProductId) return;
    const delta = Number(adjustDelta);
    if (!Number.isFinite(delta) || delta === 0) return;
    adjustInventory(adjustProductId, delta, adjustNotes.trim());
    setAdjustDelta("0");
    setAdjustNotes("");
    setAdjustProductId(null);
  };

  const targetAdjustProduct = dataset.products.find(
    (p) => p.id === adjustProductId
  );

  return (
    <div className="flex flex-col gap-6">
      {currentTab === "catalog" && (
        <>
          {/* Header Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {!embedded && (
                <h2 className="font-display text-[20px] font-bold">
                  Manajemen Inventory & Pergerakan Stok
                </h2>
              )}
              <p className="text-[13px] text-[var(--on-surface-variant)]">
                Valuasi total:{" "}
                <span className="font-mono-data font-bold text-[var(--on-surface)]">
                  {formatIDR(totalValuation)}
                </span>{" "}
                • {dataset.products.length} produk aktif • {lowStockProducts.length} di
                bawah batas minimum.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => setCatOpen(true)}>
                <FolderPlus />
                Tambah Kategori
              </Button>
              <Button onClick={() => setAddOpen(true)}>
                <PackagePlus />
                Tambah Produk
              </Button>
            </div>
          </div>

          {lowStockProducts.length > 0 && (
            <Alert variant="warning">
              <AlertTriangle />
              <div>
                <AlertTitle>
                  Peringatan Stok Rendah ({lowStockProducts.length} SKU)
                </AlertTitle>
                <AlertDescription>
                  {lowStockProducts
                    .map((p) => `${p.name} (sisa ${p.stockQty}/${p.minStockThreshold} ${p.unit})`)
                    .join(" • ")}
                </AlertDescription>
              </div>
            </Alert>
          )}
        </>
      )}

      <Tabs
        value={currentTab}
        onValueChange={(v) => {
          if (!activeTab) setLocalTab(v as "catalog" | "movements");
        }}
      >
        {!activeTab && (
          <TabsList>
            <TabsTrigger value="catalog">Katalog & Stok</TabsTrigger>
            <TabsTrigger value="movements">
              <History className="size-3.5" />
              Buku Besar Pergerakan ({dataset.stockMovements.length})
            </TabsTrigger>
          </TabsList>
        )}

        <TabsContent value="catalog">
          <Card>
            <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="size-4 text-[var(--outline)] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Cari nama produk atau SKU..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SelectNative
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-44"
                >
                  <option value="all">Semua Kategori</option>
                  {dataset.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectNative>
                <SelectNative
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | "low" | "ok")
                  }
                  className="w-full sm:w-40"
                >
                  <option value="all">Semua Status</option>
                  <option value="low">Stok Rendah</option>
                  <option value="ok">Stok Aman</option>
                </SelectNative>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Card List (Zero Horizontal Scroll) */}
              <div className="md:hidden divide-y divide-[var(--outline-variant)]">
                {filteredProducts.length === 0 ? (
                  <p className="py-10 px-4 text-center text-[13px] text-[var(--on-surface-variant)]">
                    Tidak ada produk yang cocok dengan filter.
                  </p>
                ) : (
                  filteredProducts.map((p) => {
                    const cat = dataset.categories.find(
                      (c) => c.id === p.categoryId
                    );
                    const isLow = p.stockQty <= p.minStockThreshold;
                    return (
                      <div key={p.id} className="p-3.5 flex flex-col gap-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[13.5px] text-[var(--on-surface)]">
                              {p.name}
                            </p>
                            <p className="text-[11.5px] text-[var(--on-surface-variant)] mt-0.5">
                              <span className="font-code">{p.sku}</span> ·{" "}
                              {cat?.name ?? "-"}
                            </p>
                          </div>
                          <Badge
                            variant={isLow ? "destructive" : "success"}
                            className="shrink-0"
                          >
                            {isLow ? <AlertTriangle /> : <CheckCircle2 />}
                            {isLow ? "Rendah" : "Aman"}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5 text-[11.5px]">
                          <div>
                            <p className="text-[var(--on-surface-variant)]">Stok / Min</p>
                            <p className="font-mono-data font-bold text-[var(--on-surface)] mt-0.5">
                              {p.stockQty}/{p.minStockThreshold} {p.unit}
                            </p>
                          </div>
                          <div>
                            <p className="text-[var(--on-surface-variant)]">Harga Jual</p>
                            <p className="font-mono-data font-semibold text-[var(--on-surface)] mt-0.5">
                              {formatIDR(p.sellingPrice)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[var(--on-surface-variant)]">Valuasi</p>
                            <p className="font-mono-data font-semibold text-[var(--on-surface)] mt-0.5">
                              {formatIDR(p.stockQty * p.purchasePrice)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono-data text-[var(--on-surface-variant)]">
                            Beli {formatIDR(p.purchasePrice)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setAdjustProductId(p.id)}
                            >
                              <SlidersHorizontal />
                              Koreksi
                            </Button>
                            {state.activeRole !== "staff" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteProduct(p.id)}
                                aria-label={`Hapus ${p.name}`}
                              >
                                <Trash2 className="text-[var(--error)]" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU & Produk</TableHead>
                    <TableHead className="text-right">Stok / Min</TableHead>
                    <TableHead className="text-right">Harga Beli / Jual</TableHead>
                    <TableHead className="text-right">Valuasi</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((p) => {
                    const cat = dataset.categories.find(
                      (c) => c.id === p.categoryId
                    );
                    const isLow = p.stockQty <= p.minStockThreshold;
                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <p className="font-semibold text-[13px]">{p.name}</p>
                          <p className="text-[11px] text-[var(--on-surface-variant)]">
                            <span className="font-code">{p.sku}</span> •{" "}
                            {cat?.name ?? "-"}
                            {p.expiryDate ? ` • Exp ${p.expiryDate}` : ""}
                          </p>
                        </TableCell>
                        <TableCell className="text-right font-mono-data whitespace-nowrap">
                          <span className="font-bold">{p.stockQty}</span>{" "}
                          <span className="text-[var(--on-surface-variant)]">
                            / {p.minStockThreshold} {p.unit}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono-data whitespace-nowrap">
                          <p className="font-semibold text-[12.5px]">
                            {formatIDR(p.sellingPrice)}
                          </p>
                          <p className="text-[11px] text-[var(--on-surface-variant)]">
                            Beli {formatIDR(p.purchasePrice)}
                          </p>
                        </TableCell>
                        <TableCell className="text-right font-mono-data font-semibold whitespace-nowrap">
                          {formatIDR(p.stockQty * p.purchasePrice)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={isLow ? "destructive" : "success"}>
                            {isLow ? <AlertTriangle /> : <CheckCircle2 />}
                            {isLow ? "Stok Rendah" : "Aman"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setAdjustProductId(p.id)}
                            >
                              <SlidersHorizontal />
                              Koreksi
                            </Button>
                            {state.activeRole !== "staff" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteProduct(p.id)}
                                aria-label={`Hapus ${p.name}`}
                              >
                                <Trash2 className="text-[var(--error)]" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-10 text-center text-[var(--on-surface-variant)]"
                      >
                        Tidak ada produk yang cocok dengan filter.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movements">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Pergerakan Stok (Immutable Ledger)</CardTitle>
              <CardDescription>
                Setiap penjualan, penerimaan PO, penyesuaian, dan retur dicatat otomatis.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Card List: Stock Movements */}
              <div className="md:hidden divide-y divide-[var(--outline-variant)]">
                {dataset.stockMovements.slice(0, 40).map((m) => {
                  const prod = dataset.products.find(
                    (p) => p.id === m.productId
                  );
                  return (
                    <div key={m.id} className="p-3.5 flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[13px] text-[var(--on-surface)] truncate">
                            {prod?.name ?? m.productId}
                          </p>
                          <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                            {formatDateTime(m.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`font-mono-data text-[13px] font-bold shrink-0 ${
                            m.quantityDelta >= 0
                              ? "text-[var(--secondary)]"
                              : "text-[var(--error)]"
                          }`}
                        >
                          {m.quantityDelta >= 0 ? "+" : ""}
                          {m.quantityDelta}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--on-surface-variant)]">
                        <Badge
                          variant={
                            m.movementType === "purchase_receipt"
                              ? "success"
                              : m.movementType === "sale"
                                ? "default"
                                : "warning"
                          }
                        >
                          {m.movementType}
                        </Badge>
                        <span className="font-mono-data">
                          Saldo: <strong className="text-[var(--on-surface)]">{m.quantityAfter}</strong>
                        </span>
                      </div>
                      {m.notes && (
                        <p className="text-[11.5px] text-[var(--on-surface-variant)]">
                          {m.notes} · {m.actorName}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Produk</TableHead>
                    <TableHead>Tipe</TableHead>
                    <TableHead className="text-right">Perubahan</TableHead>
                    <TableHead className="text-right">Saldo Akhir</TableHead>
                    <TableHead>Catatan & Pelaku</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.stockMovements.slice(0, 40).map((m) => {
                    const prod = dataset.products.find(
                      (p) => p.id === m.productId
                    );
                    return (
                      <TableRow key={m.id}>
                        <TableCell className="font-mono-data text-[12px]">
                          {formatDateTime(m.createdAt)}
                        </TableCell>
                        <TableCell className="font-semibold text-[13px]">
                          {prod?.name ?? m.productId}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              m.movementType === "purchase_receipt"
                                ? "success"
                                : m.movementType === "sale"
                                  ? "default"
                                  : "warning"
                            }
                          >
                            <ArrowDownUp />
                            {m.movementType}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono-data font-bold ${
                            m.quantityDelta > 0
                              ? "text-[var(--secondary)]"
                              : "text-[var(--error)]"
                          }`}
                        >
                          {m.quantityDelta > 0
                            ? `+${m.quantityDelta}`
                            : m.quantityDelta}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {m.quantityAfter}
                        </TableCell>
                        <TableCell className="text-[12px] text-[var(--on-surface-variant)]">
                          {m.notes} •{" "}
                          <span className="font-semibold text-[var(--on-surface)]">
                            {m.actorName}
                          </span>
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
      </Tabs>

      {/* Dialog Tambah Produk */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Tambah Produk Baru</DialogTitle>
            <DialogDescription>
              Lengkapi data SKU, batas minimum stok, serta harga beli dan jual.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddProduct} className="flex flex-col gap-3.5">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-sku">SKU</Label>
                <Input
                  id="p-sku"
                  placeholder="KOP-NEW-09"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-cat">Kategori</Label>
                <SelectNative
                  id="p-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {dataset.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectNative>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-name">Nama Produk</Label>
              <Input
                id="p-name"
                placeholder="Contoh: Bubuk Cokelat Belgian (1 kg)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-unit">Satuan</Label>
                <Input
                  id="p-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-stock">Stok Awal</Label>
                <Input
                  id="p-stock"
                  type="number"
                  min={0}
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-min">Min. Stok</Label>
                <Input
                  id="p-min"
                  type="number"
                  min={0}
                  value={minThreshold}
                  onChange={(e) => setMinThreshold(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-buy">Harga Beli (Rp)</Label>
                <Input
                  id="p-buy"
                  type="number"
                  min={0}
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-sell">Harga Jual (Rp)</Label>
                <Input
                  id="p-sell"
                  type="number"
                  min={0}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="p-exp">Kedaluwarsa (Opsional)</Label>
                <Input
                  id="p-exp"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-desc">Deskripsi</Label>
              <Textarea
                id="p-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Produk</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Tambah Kategori */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Kategori Produk</DialogTitle>
            <DialogDescription>
              Kelompokkan SKU untuk mempermudah analisis inventory.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCategory} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-name">Nama Kategori</Label>
              <Input
                id="cat-name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-desc">Deskripsi</Label>
              <Input
                id="cat-desc"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Kategori</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Koreksi Stok */}
      <Dialog
        open={Boolean(adjustProductId)}
        onOpenChange={(open) => !open && setAdjustProductId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Penyesuaian Stok Manual</DialogTitle>
            <DialogDescription>
              {targetAdjustProduct
                ? `${targetAdjustProduct.name} — Stok saat ini: ${targetAdjustProduct.stockQty} ${targetAdjustProduct.unit}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjust} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="adj-delta">
                Perubahan Jumlah (+ tambah / - kurang)
              </Label>
              <Input
                id="adj-delta"
                type="number"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                required
              />
              {state.activeRole === "staff" && (
                <p className="text-[12px] text-[var(--warning)]">
                  Catatan: Penyesuaian ≥10 unit oleh Staff otomatis membutuhkan persetujuan Owner.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="adj-notes">Alasan Penyesuaian</Label>
              <Input
                id="adj-notes"
                placeholder="Contoh: Hasil stock opname mingguan / barang rusak"
                value={adjustNotes}
                onChange={(e) => setAdjustNotes(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdjustProductId(null)}
              >
                Batal
              </Button>
              <Button type="submit">Terapkan Koreksi</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
