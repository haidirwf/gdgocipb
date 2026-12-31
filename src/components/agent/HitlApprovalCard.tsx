import {
  ArrowRight,
  CheckCircle2,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const isStaff = activeRole === "staff";
  const isPending = approval.status === "pending";
  const isExecuted =
    approval.status === "executed" || approval.status === "approved";
  const isRejected =
    approval.status === "rejected" || approval.status === "expired";

  const relevantEvidence = (comparisonEvidence ?? []).filter((ev) =>
    linkedPo?.items.some((it) => it.productId === ev.productId)
  );

  const projectedCashAfter = currentNetCashFlow - approval.amount;

  return (
    <div
      className={`rounded-[12px] border bg-white overflow-hidden ${
        isPending
          ? "border-[#F59E0B]/55"
          : isExecuted
            ? "border-[#0D9488]/40"
            : "border-[var(--outline-variant)]"
      }`}
    >
      {/* Clean Single Header Row */}
      <div className="px-3.5 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--outline-variant)] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div
            className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[8px] ${
              isPending
                ? "bg-[var(--warning-container)] text-[#855300]"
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
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-[15px] font-bold text-[var(--on-surface)]">
                {approval.title}
              </h3>
              <Badge
                variant={
                  isPending ? "warning" : isExecuted ? "success" : "destructive"
                }
              >
                {isPending
                  ? "Menunggu Persetujuan"
                  : isExecuted
                    ? "Tereksekusi"
                    : approval.status === "expired"
                      ? "Kedaluwarsa"
                      : "Ditolak"}
              </Badge>
            </div>
            <p className="text-[12.5px] text-[var(--on-surface-variant)] mt-1">
              {approval.supplierName ?? approval.actionType}
              {linkedPo
                ? ` · Estimasi tiba ${formatDate(linkedPo.expectedDeliveryDate)}`
                : ""}
              {approval.humanModified ? " · Direvisi Owner" : ""}
            </p>
          </div>
        </div>

        <div className="sm:text-right shrink-0 pl-11 sm:pl-0">
          <p className="font-mono-data text-[16px] sm:text-[18px] font-bold text-[var(--on-surface)]">
            {formatIDR(approval.amount)}
          </p>
          <p className="text-[11px] text-[var(--on-surface-variant)]">
            Sisa kas estimasi{" "}
            <span
              className={`font-mono-data font-semibold ${
                projectedCashAfter >= 0
                  ? "text-[var(--secondary)]"
                  : "text-[var(--error)]"
              }`}
            >
              {formatIDR(projectedCashAfter)}
            </span>
          </p>
        </div>
      </div>

      {/* Item Lines (Flat Divider List — No Nested Boxes) */}
      {linkedPo ? (
        <div className="divide-y divide-[var(--outline-variant)] border-b border-[var(--outline-variant)]">
          {linkedPo.items.map((item) => (
            <div
              key={item.id}
              className="px-3.5 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 text-[13px]"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[var(--on-surface)]">
                  {item.productName}
                </p>
                <p className="text-[11.5px] text-[var(--on-surface-variant)]">
                  <span className="font-code">{item.sku}</span> ·{" "}
                  <span className="font-mono-data">
                    {formatIDR(item.unitPrice)}/{item.unit}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {isPending && !isStaff ? (
                  <div className="inline-flex items-center rounded-[7px] border border-[var(--outline-variant)] bg-[var(--surface)]">
                    <button
                      type="button"
                      aria-label="Kurangi jumlah"
                      onClick={() =>
                        onUpdateItem(approval.id, item.productId, {
                          quantityOrdered: Math.max(1, item.quantityOrdered - 5),
                        })
                      }
                      className="p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] cursor-pointer rounded-l-[6px]"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="px-2.5 font-mono-data text-[12px] font-semibold min-w-[64px] text-center">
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
                      className="p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] cursor-pointer rounded-r-[6px]"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="font-mono-data text-[12.5px] text-[var(--on-surface-variant)]">
                    {item.quantityOrdered} {item.unit}
                  </span>
                )}

                <span className="font-mono-data font-semibold text-[var(--on-surface)] min-w-[84px] sm:min-w-[96px] text-right">
                  {formatIDR(item.subtotal)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-5 py-3 border-b border-[var(--outline-variant)] text-[12px] text-[var(--on-surface-variant)]">
          {approval.summary}
        </div>
      )}

      {/* Compact Supplier Comparison (Flat Rows, Only When Multiple Options Exist) */}
      {relevantEvidence.some((ev) => ev.options.length > 1) && (
        <div className="px-5 py-3 border-b border-[var(--outline-variant)] bg-[var(--surface)]/60 flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--outline)] flex items-center gap-1.5">
            <Scale className="size-3.5 text-[var(--primary)]" />
            Komparasi Supplier
          </p>
          {relevantEvidence.map((ev) =>
            ev.options.length > 1 ? (
              <div key={ev.productId} className="flex flex-col gap-1.5">
                {ev.options.map((opt) => {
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
                      className="flex flex-wrap items-center justify-between gap-2 text-[12px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={
                            isSelected
                              ? "font-semibold text-[var(--on-surface)]"
                              : "text-[var(--on-surface-variant)]"
                          }
                        >
                          {opt.supplierName}
                        </span>
                        <span className="text-[11px] text-[var(--outline)]">
                          {opt.deliveryDays} hr · {opt.onTimeRate}% on-time · skor{" "}
                          {opt.score}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono-data font-medium text-[var(--on-surface)]">
                          {formatIDR(opt.unitPrice)}/{ev.unit}
                        </span>
                        {isSelected ? (
                          <span className="text-[11px] font-semibold text-[var(--primary)]">
                            Dipilih
                          </span>
                        ) : canSwitch ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateItem(approval.id, ev.productId, {
                                supplierId: opt.supplierId,
                                unitPrice: opt.unitPrice,
                              })
                            }
                            className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                          >
                            Ganti ke ini
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null
          )}
        </div>
      )}

      {/* Clean Footer: Integrity Indicator + Action Buttons */}
      <div className="px-3.5 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="text-[11.5px] text-[var(--on-surface-variant)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5"
          title={`Kode verifikasi: ${approval.payloadHash}`}
        >
          <Fingerprint className="size-3.5 text-[var(--secondary)] shrink-0" />
          <span>Rincian pesanan terkunci</span>
          {approval.humanModified && (
            <span className="text-[11px] font-medium text-[var(--primary)]">
              · Diperbarui pemilik
            </span>
          )}
        </div>

        {isPending ? (
          isStaff ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#855300]">
              <Lock className="size-3.5" />
              Hanya Owner yang dapat menyetujui (ganti peran di sidebar)
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDecide(approval.id, "reject")}
                disabled={isExecuting}
              >
                <XCircle />
                Tolak
              </Button>
              <Button
                type="button"
                variant="success"
                size="sm"
                onClick={() => onDecide(approval.id, "approve")}
                disabled={isExecuting}
              >
                {isExecuting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <CheckCircle2 />
                    Setujui & Eksekusi
                  </>
                )}
              </Button>
            </div>
          )
        ) : isExecuted ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[12px] text-[#003732] inline-flex items-center gap-1.5">
              <PackageCheck className="size-3.5 text-[#0D9488] shrink-0" />
              Disetujui {approval.decidedBy}
              {linkedPo?.shipmentTrackingCode ? (
                <>
                  {" "}
                  · Resi{" "}
                  <span className="font-code font-semibold">
                    {linkedPo.shipmentTrackingCode}
                  </span>
                </>
              ) : (
                ` · ${formatDateTime(approval.decidedAt ?? approval.createdAt)}`
              )}
            </span>
            {linkedPo && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onGoToReceive}
              >
                Terima Barang
                <ArrowRight />
              </Button>
            )}
          </div>
        ) : isRejected ? (
          <span className="text-[12px] text-[var(--on-surface-variant)]">
            {approval.decisionNotes ?? "Draft dibatalkan."}
          </span>
        ) : null}
      </div>
    </div>
  );
}
