import React, { useState } from "react";
import {
  CheckCircle2,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Send,
  Truck,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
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

export function SuppliersPage({ embedded = false }: { embedded?: boolean }) {
  const { dataset, addSupplier, sendSupplierInquiry } = useOpsMate();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [inqSupplierId, setInqSupplierId] = useState<string | null>(null);

  // Add supplier state
  const [name, setName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [channelType, setChannelType] = useState<
    "email" | "webhook" | "whatsapp_bridge"
  >("email");
  const [paymentTerms, setPaymentTerms] = useState("Net 14");
  const [leadDays, setLeadDays] = useState("2");

  // Inquiry state
  const [inqProductId, setInqProductId] = useState(
    dataset.products[0]?.id ?? ""
  );
  const [inqQty, setInqQty] = useState("40");
  const [inqMsg, setInqMsg] = useState(
    "Mohon penawaran harga terbaru, ketersediaan stok, dan estimasi jadwal pengiriman untuk kebutuhan restock minggu ini."
  );

  const filteredSuppliers = dataset.suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.city.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSupplier({
      name: name.trim(),
      contactPerson: contactPerson.trim() || "-",
      email: email.trim() || "-",
      phone: phone.trim() || "-",
      channelType,
      city: city.trim() || "Indonesia",
      paymentTerms,
      deliveryLeadDays: Math.max(1, Number(leadDays) || 2),
      onTimeRate: 95,
      fillRate: 97,
      isVerified: true,
    });
    setName("");
    setContactPerson("");
    setEmail("");
    setPhone("");
    setCity("");
    setAddOpen(false);
  };

  const handleSendInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inqSupplierId || !inqProductId) return;
    sendSupplierInquiry(
      inqSupplierId,
      inqProductId,
      Math.max(1, Number(inqQty) || 1),
      inqMsg.trim()
    );
    setInqSupplierId(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {!embedded && (
            <h2 className="font-display text-[20px] font-bold">
              Manajemen Supplier & Komunikasi
            </h2>
          )}
          <p className="text-[13px] text-[var(--on-surface-variant)]">
            {dataset.suppliers.length} supplier terdaftar • Katalog harga, MOQ, performa pengiriman, dan riwayat inquiry.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus />
          Tambah Supplier
        </Button>
      </div>

      <Tabs defaultValue="directory">
        <TabsList>
          <TabsTrigger value="directory">Direktori Supplier</TabsTrigger>
          <TabsTrigger value="catalog">
            Katalog Harga ({dataset.supplierProducts.length})
          </TabsTrigger>
          <TabsTrigger value="messages">
            <MessageSquare className="size-3.5" />
            Log Komunikasi ({dataset.supplierMessages.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="directory">
          <div className="flex flex-col gap-4">
            <div className="relative max-w-sm">
              <Search className="size-4 text-[var(--outline)] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Cari nama supplier atau kota..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredSuppliers.map((sup) => (
                <Card key={sup.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle>{sup.name}</CardTitle>
                        <CardDescription>
                          {sup.contactPerson} • {sup.city}
                        </CardDescription>
                      </div>
                      <Badge variant={sup.isVerified ? "success" : "neutral"}>
                        <CheckCircle2 />
                        Terverifikasi
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="grid grid-cols-3 gap-2 rounded-[10px] bg-[var(--surface)] border border-[var(--outline-variant)] p-2.5 text-center">
                      <div>
                        <p className="text-[11px] text-[var(--on-surface-variant)]">
                          Lead Time
                        </p>
                        <p className="font-mono-data text-[13px] font-bold">
                          {sup.deliveryLeadDays} hr
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--on-surface-variant)]">
                          On-Time
                        </p>
                        <p className="font-mono-data text-[13px] font-bold text-[var(--secondary)]">
                          {sup.onTimeRate}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--on-surface-variant)]">
                          Fill Rate
                        </p>
                        <p className="font-mono-data text-[13px] font-bold">
                          {sup.fillRate}%
                        </p>
                      </div>
                    </div>

                    <div className="text-[12px] text-[var(--on-surface-variant)] flex flex-col gap-1">
                      <span className="flex items-center gap-1.5">
                        <Mail className="size-3.5" />
                        {sup.email}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Truck className="size-3.5" />
                        Termin: {sup.paymentTerms} • Kanal: {sup.channelType}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setInqSupplierId(sup.id)}
                    >
                      <Send />
                      Kirim Permintaan Penawaran
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="catalog">
          <Card>
            <CardHeader>
              <CardTitle>Katalog Produk & Harga Supplier</CardTitle>
              <CardDescription>
                Relasi produk, harga kontrak, MOQ, dan estimasi kirim per pemasok.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Produk</TableHead>
                    <TableHead className="text-right">Harga Satuan</TableHead>
                    <TableHead className="text-right">MOQ</TableHead>
                    <TableHead className="text-right">Lead Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.supplierProducts.map((sp) => {
                    const sup = dataset.suppliers.find(
                      (s) => s.id === sp.supplierId
                    );
                    const prod = dataset.products.find(
                      (p) => p.id === sp.productId
                    );
                    return (
                      <TableRow key={sp.id}>
                        <TableCell className="font-semibold">
                          {sup?.name ?? sp.supplierId}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">
                            {prod?.name ?? sp.productId}
                          </p>
                          <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                            {prod?.sku}
                          </p>
                        </TableCell>
                        <TableCell className="text-right font-mono-data font-bold">
                          {formatIDR(sp.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {sp.minOrderQty} {prod?.unit}
                        </TableCell>
                        <TableCell className="text-right font-mono-data">
                          {sp.leadTimeDays} hari
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="messages">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Komunikasi Supplier</CardTitle>
              <CardDescription>
                Seluruh pesan inquiry keluar (outbound) dan balasan penawaran (inbound) tersimpan otomatis.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {dataset.supplierMessages.map((m) => {
                const sup = dataset.suppliers.find((s) => s.id === m.supplierId);
                return (
                  <div
                    key={m.id}
                    className="rounded-[10px] border border-[var(--outline-variant)] p-4 flex flex-col gap-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            m.direction === "inbound" ? "success" : "default"
                          }
                        >
                          {m.direction === "inbound" ? "Masuk" : "Keluar"}
                        </Badge>
                        <span className="font-semibold text-[13px]">
                          {sup?.name ?? m.supplierId}
                        </span>
                        <Badge variant="neutral">{m.channel}</Badge>
                      </div>
                      <span className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                        {formatDateTime(m.createdAt)} • {m.deliveryStatus}
                      </span>
                    </div>
                    <p className="font-semibold text-[13px]">{m.subject}</p>
                    <p className="text-[13px] text-[var(--on-surface-variant)]">
                      {m.body}
                    </p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog Tambah Supplier */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Daftarkan Supplier Baru</DialogTitle>
            <DialogDescription>
              Tambahkan profil pemasok untuk pencarian dan otomatisasi pengadaan AI Agent.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddSupplier} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label>Nama Perusahaan Supplier</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Kontak PIC</Label>
                <Input
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Kota</Label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Telepon</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Kanal Integrasi</Label>
                <SelectNative
                  value={channelType}
                  onChange={(e) =>
                    setChannelType(
                      e.target.value as "email" | "webhook" | "whatsapp_bridge"
                    )
                  }
                >
                  <option value="email">Email</option>
                  <option value="webhook">Webhook API</option>
                  <option value="whatsapp_bridge">WhatsApp Bridge</option>
                </SelectNative>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Termin</Label>
                <Input
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Lead Time (hr)</Label>
                <Input
                  type="number"
                  min={1}
                  value={leadDays}
                  onChange={(e) => setLeadDays(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Supplier</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Kirim Inquiry */}
      <Dialog
        open={Boolean(inqSupplierId)}
        onOpenChange={(open) => !open && setInqSupplierId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kirim Permintaan Penawaran</DialogTitle>
            <DialogDescription>
              Pesan dicatat ke log komunikasi dan membuat entri penawaran (quotation) baru.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendInquiry} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label>Produk yang Diminta</Label>
              <SelectNative
                value={inqProductId}
                onChange={(e) => setInqProductId(e.target.value)}
              >
                {dataset.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </SelectNative>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Kuantitas</Label>
              <Input
                type="number"
                min={1}
                value={inqQty}
                onChange={(e) => setInqQty(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Pesan ke Supplier</Label>
              <Textarea
                rows={3}
                value={inqMsg}
                onChange={(e) => setInqMsg(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setInqSupplierId(null)}
              >
                Batal
              </Button>
              <Button type="submit">
                <Send />
                Kirim Inquiry
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
