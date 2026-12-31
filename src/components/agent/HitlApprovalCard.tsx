import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Fingerprint,
  Loader2,
  Lock,
  Minus,
  PackageCheck,
  Plus,
  Scale,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  ApprovalRecord,
  ProductComparisonEvidence,
  PurchaseOrder,
  UserRole,
} from "@/types/opsmate";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatDateTime, formatIDR } from "@/lib/utils";

interface HitlApprovalCardProps {
  approval: ApprovalRecord;
  linkedPo?: PurchaseOrder;
  comparisonEvidence?: ProductComparisonEvidence[];
  activeRole: UserRole;
  currentNetCashFlow: number;
  isExecuting: boolean;
  onUpdateItem: (
    approvalId: string,
    productId: string,
    patch: { quantityOrdered?: number; supplierId?: string; unitPrice?: number }
  ) => void;
  onDecide: (
    approvalId: string,
    decision: "approve" | "reject",
    notes?: string
  ) => Promise<void>;
  onGoToReceive: () => void;
}

export function HitlApprovalCard({
  approval,
  linkedPo,
  comparisonEvidence,
  activeRole,
  currentNetCashFlow,
  isExecuting,
  onUpdateItem,
  onDecide,
  onGoToReceive,
}: HitlApprovalCardProps) {
  const [decisionNote, setDecisionNote] = useState("");
  const isStaff = activeRole === "staff";
  const isPending = approval.status === "pending";
  const isExecuted = approval.status === "executed" || approval.status === "approved";
  const isRejected = approval.status === "rejected" || approval.status === "expired";

  // Match comparison evidence specifically to items inside this PO
  const relevantEvidence = (comparisonEvidence ?? []).filter((ev) =>
    linkedPo?.items.some((it) => it.productId === ev.productId)
  );

  const projectedCashAfter = currentNetCashFlow - approval.amount;

  const borderTone = isPending
    ? "border-[#F59E0B]/60 bg-[#FFFFFF]"
    : isExecuted
      ? "border-[#0D9488]/40 bg-[#FFFFFF]"
      : "border-[var(--outline-variant)] bg-[#FFFFFF]";

  const headerBg = isPending
    ? "bg-[#FFFBEB] border-b border-[#F59E0B]/25"
    : isExecuted
      ? "bg-[#F0FDFA] border-b border-[#0D9488]/20"
      : "bg-[var(--surface-container)]/60 border-b border-[var(--outline-variant)]";

  return (
    <div className={`rounded-[12px] border overflow-hidden ${borderTone}`}>
      {/* Header Banner */}
      <div className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 ${headerBg}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`flex size-8 shrink-0 items-center justify-center rounded-[8px] ${
              isPending
                ? "bg-[#FEF3C7] text-[#855300]"
                : isExecuted
                  ? "bg-[#CCFBF1] text-[#0D9488]"
                  : "bg-[var(--error-container)] text-[var(--error)]"
            }`}
          >
            {isPending ? (
              <ShieldCheck className="size-4" />
            ) : isExecuted ? (
              <CheckCircle2 className="size-4" />
            ) : (
              <XCircle className="size-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-[15px] font-bold text-[var(--on-surface)]">
                {approval.title}
              </span>
              <Badge
                variant={
                  isPending
                    ? "warning"
                    : isExecuted
                      ? "success"
                      : "destructive"
                }
              >
                {isPending ? (
                  <>
                    <Clock />
                    Gerbang Persetujuan (HITL)
                  </>
                ) : isExecuted ? (
                  <>
                    <CheckCircle2 />
                    Tereksekusi & Terverifikasi
                  </>
                ) : (
                  <>
                    <XCircle />
                    {approval.status === "expired" ? "Kedaluwarsa" : "Ditolak"}
                  </>
                )}
              </Badge>
              {approval.humanModified && (
                <Badge variant="default">Direvisi Owner</Badge>
              )}
            </div>
            <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
              {approval.summary}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
            Nilai Komitmen
          </p>
          <p className="font-mono-data text-[19px] font-bold text-[var(--on-surface)]">
            {formatIDR(approval.amount)}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex flex-col gap-4">
        {/* 1. Explainable Supplier Comparison Matrix (if available) */}
        {relevantEvidence.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[var(--on-surface)] flex items-center gap-1.5">
                <Scale className="size-3.5 text-[var(--primary)]" />
                Dasar Seleksi Supplier (Harga 50% • Kecepatan 25% • Reliabilitas 25%)
              </span>
              {isPending && !isStaff && (
                <span className="text-[11px] text-[var(--on-surface-variant)]">
                  Klik alternatif untuk mengganti supplier sebelum menyetujui
                </span>
              )}
            </div>

            {relevantEvidence.map((ev) => (
              <div
                key={ev.productId}
                className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] overflow-hidden"
              >
                <div className="px-3.5 py-2 border-b border-[var(--outline-variant)] bg-[var(--surface-container)]/50 flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-semibold text-[var(--on-surface)]">
                    {ev.productName}
                  </span>
                  <span className="font-code text-[11px] text-[var(--on-surface-variant)]">
                    {ev.sku} • Target {ev.requiredQty} {ev.unit}
                  </span>
                </div>
                <div className="divide-y divide-[var(--outline-variant)]">
                  {ev.options.map((opt, idx) => {
                    const isSelected =
                      (linkedPo?.supplierId ?? ev.selectedSupplierId) ===
                      opt.supplierId;
                    const canSwitch =
                      isPending &&
                      !isStaff &&
                      !isSelected &&
                      linkedPo &&
                      linkedPo.items.length === 1;

                    return (
                      <div
                        key={opt.supplierId}
                        className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] ${
                          isSelected ? "bg-[#EEF0FF]/45" : "bg-white"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[var(--on-surface)]">
                              {opt.supplierName}
                            </span>
                            {idx === 0 && (
                              <Badge variant="success">Rekomendasi Agen</Badge>
                            )}
                            {isSelected && idx !== 0 && (
                              <Badge variant="default">Dipilih Owner</Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--on-surface-variant)] mt-0.5">
                            {opt.city} • Lead time {opt.deliveryDays} hari • On-time{" "}
                            <span className="font-mono-data font-semibold">
                              {opt.onTimeRate}%
                            </span>{" "}
                            • Termin {opt.paymentTerms}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <p className="font-mono-data font-bold text-[var(--on-surface)]">
                              {formatIDR(opt.unitPrice)}/{ev.unit}
                            </p>
                            <p className="font-mono-data text-[11px] text-[var(--on-surface-variant)]">
                              Skor {opt.score}/100
                            </p>
                          </div>
                          {canSwitch && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                onUpdateItem(approval.id, ev.productId, {
                                  supplierId: opt.supplierId,
                                  unitPrice: opt.unitPrice,
                                })
                              }
                            >
                              Ganti ke Ini
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 2. Itemized Action Breakdown with Human Quantity Override */}
        {linkedPo ? (
          <div className="rounded-[10px] border border-[var(--outline-variant)] overflow-hidden">
            <div className="bg-[var(--surface-container)]/60 px-3.5 py-2 border-b border-[var(--outline-variant)] flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
              <span>Rincian Item {linkedPo.poNumber}</span>
              <span>Estimasi Tiba: {formatDate(linkedPo.expectedDeliveryDate)}</span>
            </div>
            <div className="divide-y divide-[var(--outline-variant)]">
              {linkedPo.items.map((item) => (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[13px] bg-white"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--on-surface)]">
                      {item.productName}
                    </p>
                    <p className="text-[11px] text-[var(--on-surface-variant)]">
                      <span className="font-code">{item.sku}</span> •{" "}
                      <span className="font-mono-data">
                        {formatIDR(item.unitPrice)}/{item.unit}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {isPending && !isStaff ? (
                      <div className="inline-flex items-center rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)]">
                        <button
                          type="button"
                          aria-label="Kurangi jumlah"
                          onClick={() =>
                            onUpdateItem(approval.id, item.productId, {
                              quantityOrdered: Math.max(1, item.quantityOrdered - 5),
                            })
                          }
                          className="p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] cursor-pointer rounded-l-[7px]"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="px-2.5 font-mono-data text-[12px] font-bold min-w-[68px] text-center">
                          {item.quantityOrdered} {item.unit}
                        </span>
                        <button
                          type="button"
                          aria-label="Tambah jumlah"
                          onClick={() =>
                            onUpdateItem(approval.id, item.productId, {
                              quantityOrdered: item.quantityOrdered + 5,
                            })
                          }
                          className="p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] cursor-pointer rounded-r-[7px]"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono-data text-[12px] font-semibold text-[var(--on-surface-variant)]">
                        {item.quantityOrdered} {item.unit}
                      </span>
                    )}

                    <span className="font-mono-data font-bold text-[var(--on-surface)] min-w-[104px] text-right">
                      {formatIDR(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5 text-[12px]">
            <p className="font-semibold text-[var(--on-surface)] mb-1">
              Detail Payload Tindakan Sensitif
            </p>
            <pre className="font-code text-[11px] text-[var(--on-surface-variant)] whitespace-pre-wrap break-all">
              {JSON.stringify(approval.payloadSnapshot, null, 2)}
            </pre>
          </div>
        )}

        {/* 3. Liquidity Impact + Cryptographic Integrity Guard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
              Dampak Arus Kas
            </span>
            <div className="flex items-center justify-between">
              <span className="text-[var(--on-surface-variant)]">Kas Bersih Saat Ini</span>
              <span className="font-mono-data font-semibold">
                {formatIDR(currentNetCashFlow)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--on-surface-variant)]">Estimasi Setelah PO</span>
              <span
                className={`font-mono-data font-bold ${
                  projectedCashAfter >= 0
                    ? "text-[var(--secondary)]"
                    : "text-[var(--error)]"
                }`}
              >
                {formatIDR(projectedCashAfter)}
              </span>
            </div>
          </div>

          <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)] flex items-center gap-1">
              <Fingerprint className="size-3.5 text-[var(--primary)]" />
              Integritas Payload (Anti-Tamper)
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--on-surface-variant)]">Hash Aktif</span>
              <span className="font-code font-semibold text-[var(--primary)]">
                {approval.payloadHash}
              </span>
            </div>
            {approval.previousPayloadHash && (
              <p className="text-[11px] text-[var(--on-surface-variant)]">
                Sebelumnya:{" "}
                <span className="font-code line-through">
                  {approval.previousPayloadHash}
                </span>{" "}
                ({approval.modificationNote})
              </p>
            )}
            {!approval.previousPayloadHash && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--on-surface-variant)]">Batas Waktu</span>
                <span className="font-mono-data text-[11px]">
                  {formatDateTime(approval.expiresAt)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 4. Action / Verification Footer */}
        {isPending ? (
          isStaff ? (
            <Alert variant="warning">
              <Lock />
              <div>
                <AlertTitle>Otorisasi Dibatasi (Peran Staff)</AlertTitle>
                <AlertDescription>
                  Sesuai batas Human-in-the-Loop, hanya Business Owner / Admin yang dapat mengotorisasi pengiriman PO atau koreksi stok besar. Ganti peran ke <strong>Owner</strong> di sidebar kiri untuk menyetujui.
                </AlertDescription>
              </div>
            </Alert>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-[var(--outline-variant)]">
              <Input
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder="Catatan otorisasi opsional (mis. setujui kirim besok pagi)..."
                className="flex-1 h-9 text-[13px]"
                disabled={isExecuting}
              />
              <div className="flex items-center justify-end gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onDecide(approval.id, "reject", decisionNote)}
                  disabled={isExecuting}
                >
                  <XCircle />
                  Tolak Draft
                </Button>
                <Button
                  type="button"
                  variant="success"
                  onClick={() => onDecide(approval.id, "approve", decisionNote)}
                  disabled={isExecuting}
                >
                  {isExecuting ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Memverifikasi & Mengirim...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 />
                      Setujui & Eksekusi
                    </>
                  )}
                </Button>
              </div>
            </div>
          )
        ) : isExecuted ? (
          <div className="rounded-[10px] border border-[#0D9488]/30 bg-[#F0FDFA] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-[12px] flex flex-col gap-0.5">
              <p className="font-bold text-[#003732] flex items-center gap-1.5">
                <PackageCheck className="size-4 text-[#0D9488]" />
                Diotorisasi oleh {approval.decidedBy} •{" "}
                {formatDateTime(approval.decidedAt ?? approval.createdAt)}
              </p>
              {linkedPo?.shipmentTrackingCode && (
                <p className="text-[#003732]/90">
                  Nomor Resi Pengiriman:{" "}
                  <span className="font-code font-bold">
                    {linkedPo.shipmentTrackingCode}
                  </span>
                </p>
              )}
              {approval.executionChannelNote && (
                <p className="text-[11px] text-[#003732]/80">
                  {approval.executionChannelNote}
                </p>
              )}
            </div>

            {linkedPo && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onGoToReceive}
                className="shrink-0 border-[#0D9488]/40 bg-white text-[#003732] hover:bg-[#CCFBF1]/40"
              >
                Buka PO & Terima Barang
                <ArrowRight />
              </Button>
            )}
          </div>
        ) : isRejected ? (
          <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-container)]/60 p-3 text-[12px] text-[var(--on-surface-variant)]">
            <span className="font-semibold text-[var(--on-surface)]">
              Keputusan ({approval.decidedBy ?? "Sistem"}):
            </span>{" "}
            {approval.decisionNotes ?? "Tindakan dibatalkan dan tidak dieksekusi."}
          </div>
        ) : null}
      </div>
    </div>
  );
}
