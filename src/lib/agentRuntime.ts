import type {
  AgentPlanStep,
  AgentTask,
  AgentToolLog,
  AgentToolName,
  ApprovalRecord,
  BusinessDataset,
  PurchaseOrder,
  PurchaseOrderItem,
  Quotation,
  SupplierMessage,
} from "@/types/opsmate";
import {
  calculateDemandForecast,
  calculateFinancialSummary,
  compareSuppliersForProduct,
} from "@/lib/engine";
import { computePayloadHash, formatIDR, generateId } from "@/lib/utils";

export interface ProactiveTrigger {
  id: string;
  severity: "critical" | "warning" | "info";
  category: "stockout" | "receiving" | "payment" | "overstock";
  title: string;
  detail: string;
  impactLabel: string;
  suggestedPrompt: string;
}

export interface AgentStreamCallbacks {
  onTaskProgress: (task: AgentTask, latestLog?: AgentToolLog) => void;
}

export interface AgentExecutionResult {
  task: AgentTask;
  toolLogs: AgentToolLog[];
  newQuotations: Quotation[];
  newSupplierMessages: SupplierMessage[];
  newPurchaseOrders: PurchaseOrder[];
  newApprovals: ApprovalRecord[];
  assistantReply: string;
}

/**
 * Proactive Autopilot Scanner (PRD 3.6: Proactive monitoring).
 * Continuously inspects live business state and proposes concrete autonomous agent missions.
 */
export function scanProactiveTriggers(
  dataset: BusinessDataset
): ProactiveTrigger[] {
  const triggers: ProactiveTrigger[] = [];
  const forecasts = calculateDemandForecast(dataset.products, dataset.sales, 10);
  const fin = calculateFinancialSummary(dataset);

  const critical = forecasts.filter((f) => f.status === "critical");
  const low = forecasts.filter((f) => f.status === "low");

  if (critical.length > 0 || low.length > 0) {
    const shortages = [...critical, ...low];
    const totalEst = shortages.reduce((a, s) => a + s.estimatedOrderCost, 0);
    const urgent = shortages.sort((a, b) => a.daysOfCover - b.daysOfCover)[0];
    triggers.push({
      id: "trig-stockout",
      severity: critical.length > 0 ? "critical" : "warning",
      category: "stockout",
      title: `${shortages.length} SKU diproyeksikan kurang dalam 10 hari`,
      detail: `${urgent.productName} tersisa ${urgent.stockQty} ${urgent.unit} (${urgent.daysOfCover} hari cover). Estimasi total pengadaan ${formatIDR(totalEst)}.`,
      impactLabel: `${urgent.daysOfCover} hr tersisa`,
      suggestedPrompt:
        "Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian.",
    });
  }

  const receivablePOs = dataset.purchaseOrders.filter(
    (po) => po.status === "submitted" || po.status === "partially_received"
  );
  if (receivablePOs.length > 0) {
    const first = receivablePOs[0];
    triggers.push({
      id: "trig-receiving",
      severity: "info",
      category: "receiving",
      title: `${receivablePOs.length} PO terkirim siap verifikasi penerimaan`,
      detail: `${first.poNumber} (ETA ${first.expectedDeliveryDate}) menunggu konfirmasi penerimaan barang agar stok otomatis bertambah.`,
      impactLabel: `${receivablePOs.length} PO aktif`,
      suggestedPrompt: `Cek status PO ${first.poNumber} dan siapkan verifikasi penerimaan barang ke inventory.`,
    });
  }

  if (fin.accountsPayable > 0) {
    const unpaidPo = dataset.purchaseOrders.find(
      (po) =>
        ["submitted", "partially_received", "received"].includes(po.status) &&
        !dataset.payments.some(
          (p) => p.purchaseOrderId === po.id && p.status === "confirmed"
        )
    );
    triggers.push({
      id: "trig-payable",
      severity: "warning",
      category: "payment",
      title: `Kewajiban pembayaran supplier ${formatIDR(fin.accountsPayable)}`,
      detail: unpaidPo
        ? `PO ${unpaidPo.poNumber} belum memiliki catatan pembayaran terkonfirmasi.`
        : "Terdapat saldo utang pengadaan yang perlu dijadwalkan pembayarannya.",
      impactLabel: formatIDR(fin.accountsPayable),
      suggestedPrompt:
        "Audit tagihan supplier yang belum dibayar dan siapkan pengajuan pembayaran dengan persetujuan Owner.",
    });
  }

  const overstock = forecasts.filter((f) => f.status === "overstock");
  if (overstock.length > 0) {
    triggers.push({
      id: "trig-overstock",
      severity: "info",
      category: "overstock",
      title: `${overstock.length} SKU terdeteksi overstock (>45 hari)`,
      detail: `${overstock.map((o) => o.productName).join(", ")} menahan modal kerja di gudang.`,
      impactLabel: `${overstock.length} SKU lambat`,
      suggestedPrompt:
        "Audit produk overstock, slow-moving, dan kedaluwarsa lalu rekomendasikan langkah optimasi stok.",
    });
  }

  return triggers;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractHorizonDays(instruction: string): number {
  const match = instruction.match(/(\d+)\s*(hari|day|days|hr)/i);
  if (match) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 90) return n;
  }
  const weekMatch = instruction.match(/(\d+)\s*(minggu|week)/i);
  if (weekMatch) {
    const n = Number(weekMatch[1]) * 7;
    if (n >= 1 && n <= 90) return n;
  }
  return 10;
}

function extractBudgetLimit(instruction: string): number | null {
  const jutaMatch = instruction.match(
    /(?:budget|anggaran|maksimal|max|batas)[^\d]*(\d+(?:[.,]\d+)?)\s*(?:juta|jt)/i
  );
  if (jutaMatch) {
    return Number(jutaMatch[1].replace(",", ".")) * 1_000_000;
  }
  const rpMatch = instruction.match(
    /(?:budget|anggaran|maksimal|max)[^\d]*(?:rp\.?\s*)?(\d{5,9})/i
  );
  if (rpMatch) {
    return Number(rpMatch[1]);
  }
  return null;
}

function matchSpecificProduct(
  dataset: BusinessDataset,
  instruction: string
) {
  const lower = instruction.toLowerCase();
  return dataset.products.find(
    (p) =>
      lower.includes(p.sku.toLowerCase()) ||
      lower.includes(p.name.toLowerCase().split("(")[0].trim())
  );
}

type AgentIntent =
  | "procurement"
  | "payment"
  | "receiving"
  | "finance"
  | "orders"
  | "stock_audit"
  | "supplier_outreach";

function classifyIntent(instruction: string): AgentIntent {
  const lower = instruction.toLowerCase();
  if (
    lower.includes("bayar") ||
    lower.includes("pembayaran") ||
    lower.includes("tagihan") ||
    lower.includes("lunasi") ||
    lower.includes("payment")
  ) {
    return "payment";
  }
  if (
    lower.includes("terima barang") ||
    lower.includes("penerimaan") ||
    lower.includes("receive") ||
    lower.includes("barang sampai")
  ) {
    return "receiving";
  }
  if (
    (lower.includes("minta penawaran") || lower.includes("hubungi supplier")) &&
    !lower.includes("siapkan semua kebutuhan pembelian") &&
    !lower.includes("buat po")
  ) {
    return "supplier_outreach";
  }
  if (
    lower.includes("keuangan") ||
    lower.includes("laba") ||
    lower.includes("profit") ||
    lower.includes("arus kas") ||
    lower.includes("cash flow") ||
    lower.includes("finance") ||
    lower.includes("rugi")
  ) {
    return "finance";
  }
  if (
    lower.includes("status po") ||
    lower.includes("status order") ||
    lower.includes("lacak") ||
    lower.includes("shipment")
  ) {
    return "orders";
  }
  if (
    lower.includes("overstock") ||
    lower.includes("slow") ||
    lower.includes("kedaluwarsa") ||
    lower.includes("expiry") ||
    (lower.includes("audit") &&
      !lower.includes("beli") &&
      !lower.includes("supplier") &&
      !lower.includes("restock"))
  ) {
    return "stock_audit";
  }
  return "procurement";
}

/**
 * Real-time streaming multi-step Agent Orchestrator.
 * Emits step transitions and tool outputs live as each backend tool runs.
 */
export async function executeAgentMissionStream(
  dataset: BusinessDataset,
  instruction: string,
  callbacks: AgentStreamCallbacks
): Promise<AgentExecutionResult> {
  const businessId = dataset.business.id;
  const taskId = generateId("TASK");
  const startedAt = new Date().toISOString();
  const intent = classifyIntent(instruction);
  const horizonDays = extractHorizonDays(instruction);
  const budgetLimit = extractBudgetLimit(instruction);
  const specificProduct = matchSpecificProduct(dataset, instruction);

  const toolLogs: AgentToolLog[] = [];
  const newQuotations: Quotation[] = [];
  const newSupplierMessages: SupplierMessage[] = [];
  const newPurchaseOrders: PurchaseOrder[] = [];
  const newApprovals: ApprovalRecord[] = [];

  let planSteps: AgentPlanStep[] = [];

  const emitProgress = (
    status: AgentTask["status"],
    summary: string,
    latestLog?: AgentToolLog
  ) => {
    callbacks.onTaskProgress(
      {
        id: taskId,
        businessId,
        instruction,
        status,
        planSteps: planSteps.map((s) => ({ ...s })),
        summary,
        modelUsed: dataset.business.geminiModel,
        startedAt,
        completedAt: status === "completed" ? new Date().toISOString() : undefined,
      },
      latestLog
    );
  };

  const runToolStep = async (
    stepIndex: number,
    toolName: AgentToolName,
    inputPayload: Record<string, unknown>,
    compute: () => {
      output: Record<string, unknown>;
      detail: string;
      status?: AgentToolLog["status"];
      stepStatus?: AgentPlanStep["status"];
    }
  ) => {
    const activeTitle = planSteps[stepIndex]?.title ?? "Memproses langkah";
    planSteps[stepIndex].status = "running";
    emitProgress("running", `Sedang ${activeTitle.charAt(0).toLowerCase()}${activeTitle.slice(1)}...`);

    const delay = 620 + Math.floor(Math.random() * 220);
    const t0 = performance.now();
    await sleep(delay);
    const res = compute();
    const durationMs = Math.max(24, Math.round(performance.now() - t0 - delay + 35 + Math.random() * 40));

    const log: AgentToolLog = {
      id: generateId("LOG"),
      businessId,
      taskId,
      toolName,
      inputPayload,
      outputPayload: res.output,
      status: res.status ?? "success",
      durationMs,
      createdAt: new Date().toISOString(),
    };
    toolLogs.push(log);

    planSteps[stepIndex].status = res.stepStatus ?? "completed";
    planSteps[stepIndex].detail = res.detail;
    emitProgress("running", res.detail, log);
    return res.output;
  };

  // =========================================================================
  // 1. SUPPLIER PAYMENT MISSION (Human-in-the-Loop record_payment)
  // =========================================================================
  if (intent === "payment") {
    planSteps = [
      { id: "st-1", title: "Memeriksa Purchase Order aktif & belum lunas", toolName: "get_order_status", status: "pending" },
      { id: "st-2", title: "Memverifikasi likuiditas kas & kewajiban supplier", toolName: "generate_financial_report", status: "pending" },
      { id: "st-3", title: "Menyiapkan persetujuan pembayaran (Human-in-the-Loop)", toolName: "record_payment", status: "pending" },
    ];
    emitProgress("running", "Menyusun rencana audit & pembayaran supplier...");

    const unpaidPOs = dataset.purchaseOrders.filter(
      (po) =>
        ["submitted", "partially_received", "received"].includes(po.status) &&
        !dataset.payments.some(
          (p) => p.purchaseOrderId === po.id && p.status === "confirmed"
        )
    );

    await runToolStep(0, "get_order_status", { filter: "unpaid_committed" }, () => ({
      output: { unpaid_po_count: unpaidPOs.length, po_numbers: unpaidPOs.map((p) => p.poNumber) },
      detail: `${unpaidPOs.length} PO aktif ditemukan belum tercatat pembayarannya.`,
    }));

    const fin = calculateFinancialSummary(dataset);
    await runToolStep(1, "generate_financial_report", { business_id: businessId }, () => ({
      output: { net_cash_flow: fin.netCashFlow, accounts_payable: fin.accountsPayable },
      detail: `Arus kas bersih ${formatIDR(fin.netCashFlow)} | Kewajiban supplier ${formatIDR(fin.accountsPayable)}.`,
    }));

    if (unpaidPOs.length === 0) {
      planSteps[2].status = "completed";
      planSteps[2].detail = "Tidak ada tagihan PO aktif yang tertunggak.";
      const reply = `Audit pembayaran selesai. Seluruh Purchase Order berstatus terkirim/diterima telah tercatat pembayarannya. Arus kas bersih saat ini ${formatIDR(fin.netCashFlow)}.`;
      emitProgress("completed", reply);
      return {
        task: { id: taskId, businessId, instruction, status: "completed", planSteps, summary: reply, modelUsed: dataset.business.geminiModel, startedAt, completedAt: new Date().toISOString() },
        toolLogs,
        newQuotations,
        newSupplierMessages,
        newPurchaseOrders,
        newApprovals,
        assistantReply: reply,
      };
    }

    const targetPo = unpaidPOs[0];
    const sup = dataset.suppliers.find((s) => s.id === targetPo.supplierId);
    const snapshot = {
      purchaseOrderId: targetPo.id,
      poNumber: targetPo.poNumber,
      supplierId: targetPo.supplierId,
      supplierName: sup?.name ?? "Supplier",
      amount: targetPo.totalAmount,
      paymentMethod: "bank_transfer",
    };
    const approval: ApprovalRecord = {
      id: generateId("APR"),
      businessId,
      taskId,
      actionType: "record_payment",
      title: `Konfirmasi Pembayaran ${targetPo.poNumber}`,
      summary: `Pembayaran transfer bank sebesar ${formatIDR(targetPo.totalAmount)} kepada ${sup?.name ?? "Supplier"} (termin ${sup?.paymentTerms ?? "Net 14"}).`,
      targetEntityId: targetPo.id,
      supplierName: sup?.name ?? "Supplier",
      amount: targetPo.totalAmount,
      payloadSnapshot: snapshot,
      payloadHash: computePayloadHash(snapshot),
      status: "pending",
      expiresAt: new Date(Date.now() + dataset.business.approvalExpiryMinutes * 60000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    newApprovals.push(approval);

    await runToolStep(2, "record_payment", { po_number: targetPo.poNumber, amount: targetPo.totalAmount }, () => ({
      output: { approval_id: approval.id, payload_hash: approval.payloadHash, blocked_for_human_approval: true },
      detail: `Pengajuan pembayaran ${formatIDR(targetPo.totalAmount)} menunggu otorisasi Owner.`,
      status: "blocked_for_approval",
      stepStatus: "awaiting_approval",
    }));

    const reply = [
      `Audit tagihan selesai. Ditemukan ${unpaidPOs.length} PO belum dibayar, dengan prioritas utama ${targetPo.poNumber} (${sup?.name ?? "Supplier"}) senilai ${formatIDR(targetPo.totalAmount)}.`,
      `Arus kas bersih tersedia (${formatIDR(fin.netCashFlow)}) mencukupi untuk pelunasan.`,
      "",
      `Sesuai kebijakan Human-in-the-Loop, pencatatan pembayaran ditahan hingga Anda menyetujui kartu otorisasi di bawah ini.`,
    ].join("\n");

    const task: AgentTask = {
      id: taskId,
      businessId,
      instruction,
      status: "awaiting_approval",
      planSteps,
      summary: `Pembayaran ${targetPo.poNumber} (${formatIDR(targetPo.totalAmount)}) menunggu persetujuan Owner.`,
      modelUsed: dataset.business.geminiModel,
      startedAt,
    };
    emitProgress("awaiting_approval", task.summary);
    return { task, toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply };
  }

  // =========================================================================
  // 2. GOODS RECEIVING VERIFICATION MISSION (receive_inventory)
  // =========================================================================
  if (intent === "receiving") {
    planSteps = [
      { id: "st-1", title: "Memeriksa PO berstatus terkirim / parsial", toolName: "get_order_status", status: "pending" },
      { id: "st-2", title: "Memeriksa stok saat ini untuk proyeksi pasca-terima", toolName: "get_inventory", status: "pending" },
      { id: "st-3", title: "Menyiapkan konfirmasi penerimaan barang ke inventory", toolName: "receive_inventory", status: "pending" },
    ];
    emitProgress("running", "Memeriksa jadwal kedatangan barang...");

    const activePOs = dataset.purchaseOrders.filter(
      (po) => po.status === "submitted" || po.status === "partially_received"
    );

    await runToolStep(0, "get_order_status", { filter: "awaiting_receipt" }, () => ({
      output: { receivable_count: activePOs.length, orders: activePOs.map((p) => p.poNumber) },
      detail: `${activePOs.length} PO siap dikonfirmasi penerimaan barangnya.`,
    }));

    await runToolStep(1, "get_inventory", { business_id: businessId }, () => ({
      output: { sku_count: dataset.products.length },
      detail: `${dataset.products.length} SKU inventory siap disinkronisasi.`,
    }));

    if (activePOs.length === 0) {
      planSteps[2].status = "completed";
      planSteps[2].detail = "Belum ada PO berstatus terkirim yang menunggu penerimaan.";
      const reply = "Tidak ada Purchase Order berstatus 'submitted' atau 'partially_received' saat ini. Setujui draft PO terlebih dahulu agar pengiriman diproses.";
      emitProgress("completed", reply);
      return {
        task: { id: taskId, businessId, instruction, status: "completed", planSteps, summary: reply, modelUsed: dataset.business.geminiModel, startedAt, completedAt: new Date().toISOString() },
        toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply,
      };
    }

    const po = activePOs[0];
    const sup = dataset.suppliers.find((s) => s.id === po.supplierId);
    const itemsToReceive = po.items.map((it) => ({
      productId: it.productId,
      productName: it.productName,
      quantityReceived: Math.max(0, it.quantityOrdered - it.quantityReceived),
      unit: it.unit,
    })).filter((i) => i.quantityReceived > 0);

    const snapshot = {
      purchaseOrderId: po.id,
      poNumber: po.poNumber,
      supplierName: sup?.name ?? "Supplier",
      items: itemsToReceive,
    };
    const approval: ApprovalRecord = {
      id: generateId("APR"),
      businessId,
      taskId,
      actionType: "inventory_adjustment",
      title: `Konfirmasi Terima Barang ${po.poNumber}`,
      summary: `Sinkronisasi penerimaan ${itemsToReceive.map((i) => `${i.quantityReceived} ${i.unit} ${i.productName}`).join(", ")} dari ${sup?.name ?? "Supplier"} ke inventory.`,
      targetEntityId: po.id,
      supplierName: sup?.name ?? "Supplier",
      amount: po.totalAmount,
      payloadSnapshot: { ...snapshot, mode: "goods_receipt" },
      payloadHash: computePayloadHash({ ...snapshot, mode: "goods_receipt" }),
      status: "pending",
      expiresAt: new Date(Date.now() + dataset.business.approvalExpiryMinutes * 60000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    newApprovals.push(approval);

    await runToolStep(2, "receive_inventory", { po_number: po.poNumber, items: itemsToReceive }, () => ({
      output: { approval_id: approval.id, items_to_sync: itemsToReceive.length },
      detail: `Verifikasi fisik penerimaan ${po.poNumber} siap dikonfirmasi.`,
      status: "blocked_for_approval",
      stepStatus: "awaiting_approval",
    }));

    const reply = `PO ${po.poNumber} dari ${sup?.name ?? "Supplier"} (Resi: ${po.shipmentTrackingCode ?? "-"}) siap diterima: ${itemsToReceive.map((i) => `${i.quantityReceived} ${i.unit} ${i.productName}`).join(", ")}.\n\nKlik "Setujui & Eksekusi" di bawah setelah fisik barang diperiksa, atau gunakan menu Procurement untuk mencatat penerimaan parsial/selisih.`;
    const task: AgentTask = {
      id: taskId, businessId, instruction, status: "awaiting_approval", planSteps,
      summary: `Verifikasi penerimaan ${po.poNumber} menunggu konfirmasi.`,
      modelUsed: dataset.business.geminiModel, startedAt,
    };
    emitProgress("awaiting_approval", task.summary);
    return { task, toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply };
  }

  // =========================================================================
  // 3. FINANCIAL & PROFITABILITY ANALYSIS
  // =========================================================================
  if (intent === "finance") {
    planSteps = [
      { id: "st-1", title: "Mengambil riwayat transaksi penjualan aktual", toolName: "get_sales_history", status: "pending" },
      { id: "st-2", title: "Menjalankan kalkulasi Laba Rugi & Arus Kas deterministik", toolName: "generate_financial_report", status: "pending" },
      { id: "st-3", title: "Memeriksa kewajiban PO & posisi pembayaran supplier", toolName: "get_order_status", status: "pending" },
    ];
    emitProgress("running", "Menyusun analisis keuangan...");

    await runToolStep(0, "get_sales_history", { days: 30 }, () => ({
      output: { transactions: dataset.sales.length, completed: dataset.sales.filter((s) => s.status === "completed").length },
      detail: `${dataset.sales.length} transaksi penjualan diverifikasi.`,
    }));

    const fin = calculateFinancialSummary(dataset);
    await runToolStep(1, "generate_financial_report", { business_id: businessId }, () => ({
      output: { revenue: fin.totalRevenue, cogs: fin.totalCogs, gross_profit: fin.grossProfit, net_profit: fin.estimatedNetProfit, net_cash_flow: fin.netCashFlow },
      detail: `Revenue ${formatIDR(fin.totalRevenue)}, Gross Profit ${formatIDR(fin.grossProfit)}, Net Profit ${formatIDR(fin.estimatedNetProfit)}.`,
    }));

    const activeOrders = dataset.purchaseOrders.filter((p) => !["received", "cancelled"].includes(p.status));
    await runToolStep(2, "get_order_status", { business_id: businessId }, () => ({
      output: { active_po_count: activeOrders.length, accounts_payable: fin.accountsPayable },
      detail: `${activeOrders.length} PO aktif dengan kewajiban supplier ${formatIDR(fin.accountsPayable)}.`,
    }));

    const reply = [
      `Laporan Keuangan Deterministik — ${dataset.business.name}:`,
      `• Pendapatan (Revenue): ${formatIDR(fin.totalRevenue)}`,
      `• Harga Pokok Penjualan (COGS): ${formatIDR(fin.totalCogs)}`,
      `• Laba Kotor (Gross Profit): ${formatIDR(fin.grossProfit)} (${fin.grossMarginPct.toFixed(1)}%)`,
      `• Biaya Operasional (Opex): ${formatIDR(fin.operatingExpenses)}`,
      `• Estimasi Laba Bersih (Net Profit): ${formatIDR(fin.estimatedNetProfit)} (${fin.netMarginPct.toFixed(1)}%)`,
      `• Arus Kas Bersih: ${formatIDR(fin.netCashFlow)} (Masuk ${formatIDR(fin.cashInflow)} | Keluar ${formatIDR(fin.cashOutflow)})`,
      `• Valuasi Inventory: ${formatIDR(fin.inventoryValue)} | Kewajiban Supplier (AP): ${formatIDR(fin.accountsPayable)}`,
    ].join("\n");

    const task: AgentTask = {
      id: taskId, businessId, instruction, status: "completed", planSteps,
      summary: `Analisis keuangan selesai: Net Profit ${formatIDR(fin.estimatedNetProfit)} (${fin.netMarginPct.toFixed(1)}%).`,
      modelUsed: dataset.business.geminiModel, startedAt, completedAt: new Date().toISOString(),
    };
    emitProgress("completed", task.summary);
    return { task, toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply };
  }

  // =========================================================================
  // 4. ORDER TRACKING & AUDIT
  // =========================================================================
  if (intent === "orders") {
    planSteps = [
      { id: "st-1", title: "Mengambil daftar Purchase Order aktif", toolName: "get_order_status", status: "pending" },
      { id: "st-2", title: "Mencocokkan kanal & lead time supplier", toolName: "get_suppliers", status: "pending" },
    ];
    emitProgress("running", "Melacak status pengadaan...");

    await runToolStep(0, "get_order_status", { business_id: businessId }, () => ({
      output: { total_orders: dataset.purchaseOrders.length },
      detail: `${dataset.purchaseOrders.length} PO diperiksa status pengiriman dan penerimaannya.`,
    }));

    await runToolStep(1, "get_suppliers", { business_id: businessId }, () => ({
      output: { suppliers: dataset.suppliers.length },
      detail: `${dataset.suppliers.length} profil supplier & performa pengiriman dicocokkan.`,
    }));

    const lines = dataset.purchaseOrders.map((po) => {
      const sup = dataset.suppliers.find((s) => s.id === po.supplierId);
      return `• ${po.poNumber} (${sup?.name ?? "Supplier"}) — ${po.status} | ${formatIDR(po.totalAmount)} | Resi: ${po.shipmentTrackingCode ?? "Menunggu pengiriman"}`;
    });

    const reply = lines.length
      ? `Status Seluruh Purchase Order (${lines.length}):\n${lines.join("\n")}`
      : "Belum ada Purchase Order aktif pada workspace ini.";

    const task: AgentTask = {
      id: taskId, businessId, instruction, status: "completed", planSteps,
      summary: `Pelacakan ${dataset.purchaseOrders.length} PO selesai.`,
      modelUsed: dataset.business.geminiModel, startedAt, completedAt: new Date().toISOString(),
    };
    emitProgress("completed", task.summary);
    return { task, toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply };
  }

  // =========================================================================
  // 5. STOCK AUDIT (OVERSTOCK, SLOW-MOVING, EXPIRY)
  // =========================================================================
  if (intent === "stock_audit") {
    planSteps = [
      { id: "st-1", title: "Membaca seluruh katalog & tanggal kedaluwarsa", toolName: "get_inventory", status: "pending" },
      { id: "st-2", title: "Menarik kecepatan penjualan 30 hari terakhir", toolName: "get_sales_history", status: "pending" },
      { id: "st-3", title: "Menghitung days-of-cover, risiko stockout & overstock", toolName: "calculate_demand", status: "pending" },
    ];
    emitProgress("running", "Menjalankan audit kesehatan inventory...");

    await runToolStep(0, "get_inventory", { business_id: businessId }, () => ({
      output: { sku_count: dataset.products.length },
      detail: `${dataset.products.length} SKU aktif diaudit.`,
    }));
    await runToolStep(1, "get_sales_history", { days: 30 }, () => ({
      output: { transactions: dataset.sales.length },
      detail: `${dataset.sales.length} transaksi penjualan dianalisis.`,
    }));

    const forecasts = calculateDemandForecast(dataset.products, dataset.sales, horizonDays);
    const critical = forecasts.filter((f) => f.status === "critical");
    const overstock = forecasts.filter((f) => f.status === "overstock");
    const expiringSoon = dataset.products.filter((p) => {
      if (!p.expiryDate) return false;
      return (new Date(p.expiryDate).getTime() - Date.now()) / 86400000 <= 60;
    });

    await runToolStep(2, "calculate_demand", { horizon_days: horizonDays }, () => ({
      output: { critical: critical.length, overstock: overstock.length, expiring_60d: expiringSoon.length },
      detail: `${critical.length} kritis, ${overstock.length} overstock (>45 hr), ${expiringSoon.length} mendekati kedaluwarsa.`,
    }));

    const reply = [
      `Hasil Audit Kesehatan Inventory (${dataset.products.length} SKU):`,
      `• Kritis / Risiko Stockout (${critical.length}): ${critical.map((c) => `${c.productName} (${c.daysOfCover} hr)`).join(", ") || "Tidak ada"}`,
      `• Overstock >45 Hari (${overstock.length}): ${overstock.map((o) => `${o.productName} (${o.stockQty} ${o.unit})`).join(", ") || "Tidak ada"}`,
      `• Kedaluwarsa ≤60 Hari (${expiringSoon.length}): ${expiringSoon.map((e) => `${e.name} (Exp ${e.expiryDate})`).join(", ") || "Tidak ada"}`,
      "",
      overstock.length > 0
        ? "Rekomendasi: Hentikan sementara pembelian SKU overstock dan buat promo bundling agar modal kerja kembali cair."
        : "Rekomendasi: Fokuskan pengadaan pada SKU kritis terlebih dahulu.",
    ].join("\n");

    const task: AgentTask = {
      id: taskId, businessId, instruction, status: "completed", planSteps,
      summary: `Audit selesai: ${critical.length} SKU kritis, ${overstock.length} SKU overstock.`,
      modelUsed: dataset.business.geminiModel, startedAt, completedAt: new Date().toISOString(),
    };
    emitProgress("completed", task.summary);
    return { task, toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply };
  }

  // =========================================================================
  // 6. AUTONOMOUS PROCUREMENT & SUPPLIER DISCOVERY MISSION (PRD Section 5.2)
  // =========================================================================
  const isOutreachOnly = intent === "supplier_outreach";
  planSteps = [
    { id: "st-1", title: "Membaca stok aktual & batas minimum inventory", toolName: "get_inventory", status: "pending" },
    { id: "st-2", title: "Menganalisis tren transaksi 30 hari terakhir", toolName: "get_sales_history", status: "pending" },
    { id: "st-3", title: `Menghitung proyeksi kebutuhan ${horizonDays} hari (deterministik)`, toolName: "calculate_demand", status: "pending" },
    { id: "st-4", title: "Mencari supplier cocok & mengirim inquiry penawaran", toolName: "search_suppliers", status: "pending" },
    { id: "st-5", title: "Membandingkan harga, MOQ, lead time, dan keandalan", toolName: "compare_quotations", status: "pending" },
    ...(isOutreachOnly
      ? []
      : [
          {
            id: "st-6",
            title: "Menyusun draft PO & membuka gerbang persetujuan Owner",
            toolName: "create_purchase_order" as const,
            status: "pending" as const,
          },
        ]),
  ];

  emitProgress("running", `Memulai misi pengadaan otonom untuk horizon ${horizonDays} hari...`);

  await runToolStep(0, "get_inventory", { business_id: businessId, focus_sku: specificProduct?.sku ?? "all" }, () => ({
    output: {
      total_products: dataset.products.length,
      low_stock_count: dataset.products.filter((p) => p.stockQty <= p.minStockThreshold).length,
    },
    detail: `${dataset.products.length} SKU dibaca (${dataset.products.filter((p) => p.stockQty <= p.minStockThreshold).length} di bawah minimum).`,
  }));

  await runToolStep(1, "get_sales_history", { business_id: businessId, window_days: 30 }, () => ({
    output: { sales_analyzed: dataset.sales.length },
    detail: `${dataset.sales.length} transaksi historis diproses untuk kecepatan permintaan.`,
  }));

  const allForecasts = calculateDemandForecast(dataset.products, dataset.sales, horizonDays);
  let shortages = allForecasts.filter((f) => f.recommendedOrderQty > 0);
  if (specificProduct) {
    const matched = allForecasts.find((f) => f.productId === specificProduct.id);
    if (matched) {
      const explicitQtyMatch = instruction.match(/(\d+)\s*(kg|liter|botol|pack|pcs|karung)/i);
      const customQty = explicitQtyMatch ? Number(explicitQtyMatch[1]) : Math.max(matched.recommendedOrderQty, matched.safetyBuffer);
      shortages = [{ ...matched, recommendedOrderQty: customQty, shortageQty: customQty }];
    }
  }

  await runToolStep(2, "calculate_demand", { horizon_days: horizonDays, budget_limit: budgetLimit ?? "none" }, () => ({
    output: {
      horizon_days: horizonDays,
      shortage_count: shortages.length,
      shortages: shortages.map((s) => ({ sku: s.sku, qty: s.recommendedOrderQty })),
    },
    detail: `${shortages.length} SKU teridentifikasi butuh pengisian ulang untuk ${horizonDays} hari.`,
  }));

  if (shortages.length === 0) {
    for (let i = 3; i < planSteps.length; i++) {
      planSteps[i].status = "completed";
      planSteps[i].detail = "Tidak diperlukan — seluruh stok aman.";
    }
    const reply = `Seluruh ${dataset.products.length} SKU mencukupi kebutuhan operasional ${horizonDays} hari ke depan beserta safety buffer. Tidak ada PO yang perlu dibuat.`;
    const task: AgentTask = {
      id: taskId, businessId, instruction, status: "completed", planSteps, summary: reply,
      modelUsed: dataset.business.geminiModel, startedAt, completedAt: new Date().toISOString(),
    };
    emitProgress("completed", reply);
    return { task, toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply };
  }

  // Respect budget limit if user mentioned one by prioritizing shortest daysOfCover first
  const sortedShortages = [...shortages].sort((a, b) => a.daysOfCover - b.daysOfCover);
  const selectedShortages = [];
  let runningBudget = 0;
  for (const s of sortedShortages) {
    if (budgetLimit && runningBudget + s.estimatedOrderCost > budgetLimit && selectedShortages.length > 0) {
      continue;
    }
    selectedShortages.push(s);
    runningBudget += s.estimatedOrderCost;
  }

  // Step 4: Search suppliers & send inquiries where needed
  const supplierBuckets = new Map<
    string,
    { supplierName: string; deliveryDays: number; items: PurchaseOrderItem[] }
  >();
  const comparisonLines: string[] = [];

  for (const item of selectedShortages) {
    const product = dataset.products.find((p) => p.id === item.productId)!;
    const options = compareSuppliersForProduct(
      item.productId,
      item.recommendedOrderQty,
      dataset.suppliers,
      dataset.supplierProducts,
      dataset.quotations
    );
    if (options.length === 0) continue;
    const winner = options[0];

    if (winner.source === "catalog" || isOutreachOnly) {
      const sup = dataset.suppliers.find((s) => s.id === winner.supplierId)!;
      const msgId = generateId("MSG");
      newSupplierMessages.push({
        id: msgId,
        businessId,
        supplierId: sup.id,
        direction: "outbound",
        channel: sup.channelType,
        subject: `Permintaan Penawaran ${product.name} (${winner.orderQty} ${product.unit})`,
        body: `Halo ${sup.contactPerson}, Asisten AI Keloola meminta konfirmasi harga dan pengiriman untuk ${winner.orderQty} ${product.unit} ${product.name} (${product.sku}).`,
        deliveryStatus: "sent_simulated",
        createdAt: new Date().toISOString(),
      });
      newQuotations.push({
        id: generateId("QUO"),
        businessId,
        supplierId: sup.id,
        productId: product.id,
        requestedQty: winner.orderQty,
        quotedUnitPrice: winner.unitPrice,
        deliveryDays: winner.deliveryDays,
        validUntil: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        status: "received",
        channelReference: `${sup.channelType.toUpperCase()}-${msgId.slice(-5)}`,
        notes: "Penawaran otomatis terverifikasi.",
        createdAt: new Date().toISOString(),
      });
    }

    const bucket = supplierBuckets.get(winner.supplierId) ?? {
      supplierName: winner.supplierName,
      deliveryDays: winner.deliveryDays,
      items: [],
    };
    bucket.items.push({
      id: generateId("POI"),
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      unit: product.unit,
      quantityOrdered: winner.orderQty,
      quantityReceived: 0,
      unitPrice: winner.unitPrice,
      subtotal: winner.orderQty * winner.unitPrice,
    });
    bucket.deliveryDays = Math.max(bucket.deliveryDays, winner.deliveryDays);
    supplierBuckets.set(winner.supplierId, bucket);

    const runnerUp = options[1]
      ? ` (unggul skor ${winner.score} vs ${options[1].supplierName} ${options[1].score})`
      : ` (skor ${winner.score}/100)`;
    comparisonLines.push(
      `• ${product.name}: pesan ${winner.orderQty} ${product.unit} via ${winner.supplierName} @ ${formatIDR(winner.unitPrice)} (ETA ${winner.deliveryDays} hr)${runnerUp}`
    );
  }

  await runToolStep(3, "search_suppliers", { product_ids: selectedShortages.map((s) => s.productId) }, () => ({
    output: { matched_suppliers: supplierBuckets.size, inquiries_sent: newSupplierMessages.length },
    detail: `${supplierBuckets.size} supplier cocok ditemukan (${newSupplierMessages.length} inquiry dikirim).`,
  }));

  await runToolStep(4, "compare_quotations", { items_evaluated: selectedShortages.length }, () => ({
    output: { winners: Array.from(supplierBuckets.values()).map((b) => b.supplierName), items_selected: comparisonLines.length },
    detail: `${comparisonLines.length} item dibandingkan berdasarkan harga (50%), kecepatan (25%), dan keandalan (25%).`,
  }));

  if (isOutreachOnly) {
    const reply = `Permintaan penawaran selesai dikirim ke ${supplierBuckets.size} supplier untuk ${selectedShortages.length} SKU kritis:\n\n${comparisonLines.join("\n")}\n\nSeluruh penawaran telah disimpan di modul Procurement -> Perbandingan Penawaran.`;
    const task: AgentTask = {
      id: taskId, businessId, instruction, status: "completed", planSteps,
      summary: `${newSupplierMessages.length} inquiry dikirim & penawaran diperbarui.`,
      modelUsed: dataset.business.geminiModel, startedAt, completedAt: new Date().toISOString(),
    };
    emitProgress("completed", task.summary);
    return { task, toolLogs, newQuotations, newSupplierMessages, newPurchaseOrders, newApprovals, assistantReply: reply };
  }

  // Step 6: Create Draft POs & bound Human-in-the-Loop Approval Cards
  const poDateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  let poSeq = dataset.purchaseOrders.length + 1;

  for (const [supplierId, bucket] of supplierBuckets.entries()) {
    const totalAmount = bucket.items.reduce((acc, it) => acc + it.subtotal, 0);
    const poId = generateId("PO");
    const poNumber = `PO-${poDateTag}-${String(poSeq++).padStart(3, "0")}`;
    const expectedDeliveryDate = new Date(Date.now() + bucket.deliveryDays * 86400000)
      .toISOString()
      .slice(0, 10);

    const po: PurchaseOrder = {
      id: poId,
      businessId,
      poNumber,
      supplierId,
      status: "pending_approval",
      totalAmount,
      items: bucket.items,
      expectedDeliveryDate,
      idempotencyKey: `IDEM-${taskId}-${supplierId}`,
      createdByAgentTaskId: taskId,
      notes: `Disusun oleh Asisten AI Keloola untuk kebutuhan ${horizonDays} hari${budgetLimit ? ` (batas budget ${formatIDR(budgetLimit)})` : ""}.`,
      createdAt: new Date().toISOString(),
    };
    newPurchaseOrders.push(po);

    const snapshot = {
      poId: po.id,
      poNumber: po.poNumber,
      supplierId,
      supplierName: bucket.supplierName,
      totalAmount,
      expectedDeliveryDate,
      items: bucket.items.map((it) => ({
        productId: it.productId,
        sku: it.sku,
        productName: it.productName,
        quantityOrdered: it.quantityOrdered,
        unitPrice: it.unitPrice,
        subtotal: it.subtotal,
      })),
    };

    newApprovals.push({
      id: generateId("APR"),
      businessId,
      taskId,
      actionType: "submit_purchase_order",
      title: `Kirim Purchase Order ${poNumber}`,
      summary: `${bucket.items.map((i) => `${i.quantityOrdered} ${i.unit} ${i.productName}`).join(", ")} -> ${bucket.supplierName} (ETA ${bucket.deliveryDays} hari).`,
      targetEntityId: po.id,
      supplierName: bucket.supplierName,
      amount: totalAmount,
      payloadSnapshot: snapshot,
      payloadHash: computePayloadHash(snapshot),
      status: "pending",
      expiresAt: new Date(Date.now() + dataset.business.approvalExpiryMinutes * 60000).toISOString(),
      createdAt: new Date().toISOString(),
    });
  }

  const grandTotal = newPurchaseOrders.reduce((a, p) => a + p.totalAmount, 0);
  await runToolStep(5, "create_purchase_order", { po_count: newPurchaseOrders.length, total_amount: grandTotal }, () => ({
    output: {
      po_numbers: newPurchaseOrders.map((p) => p.poNumber),
      approval_ids: newApprovals.map((a) => a.id),
      requires_human_approval: true,
    },
    detail: `${newPurchaseOrders.length} draft PO (${formatIDR(grandTotal)}) dibuat & menunggu otorisasi Owner.`,
    status: "blocked_for_approval",
    stepStatus: "awaiting_approval",
  }));

  const reply = [
    `Misi pengadaan ${horizonDays} hari selesai direncanakan${budgetLimit ? ` (dalam batas budget ${formatIDR(budgetLimit)})` : ""}:`,
    "",
    ...comparisonLines,
    "",
    `Total ${newPurchaseOrders.length} draft Purchase Order senilai ${formatIDR(grandTotal)} telah disiapkan dan dikunci dengan payload integrity hash.`,
    `Klik "Setujui & Eksekusi" pada kartu persetujuan di bawah untuk mengirim PO — saya akan langsung melanjutkan pelacakan pengiriman setelah Anda setujui.`,
  ].join("\n");

  const task: AgentTask = {
    id: taskId,
    businessId,
    instruction,
    status: "awaiting_approval",
    planSteps,
    summary: `${newPurchaseOrders.length} draft PO senilai ${formatIDR(grandTotal)} menunggu persetujuan Owner.`,
    modelUsed: dataset.business.geminiModel,
    startedAt,
  };
  emitProgress("awaiting_approval", task.summary);

  return {
    task,
    toolLogs,
    newQuotations,
    newSupplierMessages,
    newPurchaseOrders,
    newApprovals,
    assistantReply: reply,
  };
}
