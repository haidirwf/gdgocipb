import type {
  AgentPlanStep,
  AgentTask,
  AgentToolLog,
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

export interface AgentExecutionResult {
  task: AgentTask;
  toolLogs: AgentToolLog[];
  newQuotations: Quotation[];
  newSupplierMessages: SupplierMessage[];
  newPurchaseOrders: PurchaseOrder[];
  newApprovals: ApprovalRecord[];
  assistantReply: string;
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

function classifyIntent(
  instruction: string
): "procurement" | "finance" | "orders" | "stock_audit" {
  const lower = instruction.toLowerCase();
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
    lower.includes("pengiriman") ||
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
    (lower.includes("audit") && !lower.includes("beli") && !lower.includes("supplier") && !lower.includes("restock"))
  ) {
    return "stock_audit";
  }
  return "procurement";
}

/**
 * Executes an auditable multi-step AI Agent workflow against real business state.
 * Mirrors the exact 15-tool specification in PRD Section 4.2 and Human-in-the-Loop rules in Section 4.3.
 */
export function runDeterministicAgentWorkflow(
  dataset: BusinessDataset,
  instruction: string
): AgentExecutionResult {
  const businessId = dataset.business.id;
  const taskId = generateId("TASK");
  const nowIso = new Date().toISOString();
  const intent = classifyIntent(instruction);
  const horizonDays = extractHorizonDays(instruction);

  const toolLogs: AgentToolLog[] = [];
  const planSteps: AgentPlanStep[] = [];
  const newQuotations: Quotation[] = [];
  const newSupplierMessages: SupplierMessage[] = [];
  const newPurchaseOrders: PurchaseOrder[] = [];
  const newApprovals: ApprovalRecord[] = [];

  const logTool = (
    toolName: AgentToolLog["toolName"],
    inputPayload: Record<string, unknown>,
    outputPayload: Record<string, unknown>,
    status: AgentToolLog["status"] = "success",
    durationMs = 28 + Math.floor(Math.random() * 45)
  ) => {
    toolLogs.push({
      id: generateId("LOG"),
      businessId,
      taskId,
      toolName,
      inputPayload,
      outputPayload,
      status,
      durationMs,
      createdAt: new Date().toISOString(),
    });
  };

  if (intent === "finance") {
    const fin = calculateFinancialSummary(dataset);
    const activeOrders = dataset.purchaseOrders.filter(
      (p) => !["received", "cancelled"].includes(p.status)
    );

    planSteps.push(
      {
        id: "step-1",
        title: "Mengambil riwayat transaksi penjualan",
        toolName: "get_sales_history",
        status: "completed",
        detail: `${dataset.sales.length} transaksi terverifikasi diambil.`,
      },
      {
        id: "step-2",
        title: "Menghitung laporan keuangan deterministik (P&L & Arus Kas)",
        toolName: "generate_financial_report",
        status: "completed",
        detail: `Revenue ${formatIDR(fin.totalRevenue)}, Gross Profit ${formatIDR(fin.grossProfit)}, Net Profit ${formatIDR(fin.estimatedNetProfit)}.`,
      },
      {
        id: "step-3",
        title: "Memeriksa kewajiban PO & status pembayaran supplier",
        toolName: "get_order_status",
        status: "completed",
        detail: `${activeOrders.length} PO aktif, Accounts Payable ${formatIDR(fin.accountsPayable)}.`,
      }
    );

    logTool("get_sales_history", { business_id: businessId, days: 30 }, {
      transaction_count: dataset.sales.length,
      completed_sales: dataset.sales.filter((s) => s.status === "completed").length,
    });
    logTool("generate_financial_report", { business_id: businessId }, {
      revenue: fin.totalRevenue,
      cogs: fin.totalCogs,
      gross_profit: fin.grossProfit,
      operating_expenses: fin.operatingExpenses,
      estimated_net_profit: fin.estimatedNetProfit,
      net_cash_flow: fin.netCashFlow,
      inventory_value: fin.inventoryValue,
    });
    logTool("get_order_status", { business_id: businessId }, {
      active_po_count: activeOrders.length,
      accounts_payable: fin.accountsPayable,
    });

    const assistantReply = [
      `Ringkasan Keuangan Deterministik — ${dataset.business.name}:`,
      `• Total Pendapatan (Revenue): ${formatIDR(fin.totalRevenue)}`,
      `• Harga Pokok Penjualan (COGS): ${formatIDR(fin.totalCogs)}`,
      `• Laba Kotor (Gross Profit): ${formatIDR(fin.grossProfit)} (${fin.grossMarginPct.toFixed(1)}%)`,
      `• Biaya Operasional: ${formatIDR(fin.operatingExpenses)}`,
      `• Estimasi Laba Bersih (Net Profit): ${formatIDR(fin.estimatedNetProfit)} (${fin.netMarginPct.toFixed(1)}%)`,
      `• Arus Kas Bersih (Net Cash Flow): ${formatIDR(fin.netCashFlow)} (Masuk ${formatIDR(fin.cashInflow)} | Keluar ${formatIDR(fin.cashOutflow)})`,
      `• Valuasi Persediaan: ${formatIDR(fin.inventoryValue)} | Kewajiban Supplier (AP): ${formatIDR(fin.accountsPayable)}`,
      "",
      fin.accountsPayable > 0
        ? `Rekomendasi: Terdapat kewajiban supplier ${formatIDR(fin.accountsPayable)} dari ${activeOrders.length} PO aktif. Pastikan pencatatan pembayaran dilakukan di modul Finance setelah transfer terverifikasi.`
        : "Rekomendasi: Seluruh kewajiban supplier saat ini dalam kondisi terkelola baik dengan margin operasional sehat.",
    ].join("\n");

    return {
      task: {
        id: taskId,
        businessId,
        instruction,
        status: "completed",
        planSteps,
        summary: `Laporan keuangan lengkap disusun: Revenue ${formatIDR(fin.totalRevenue)}, Net Profit ${formatIDR(fin.estimatedNetProfit)}.`,
        modelUsed: dataset.business.geminiModel,
        startedAt: nowIso,
        completedAt: new Date().toISOString(),
      },
      toolLogs,
      newQuotations,
      newSupplierMessages,
      newPurchaseOrders,
      newApprovals,
      assistantReply,
    };
  }

  if (intent === "orders") {
    const orders = dataset.purchaseOrders;
    planSteps.push(
      {
        id: "step-1",
        title: "Mengambil daftar Purchase Order aktif",
        toolName: "get_order_status",
        status: "completed",
        detail: `${orders.length} PO ditemukan di database bisnis.`,
      },
      {
        id: "step-2",
        title: "Mencocokkan data supplier & estimasi pengiriman",
        toolName: "get_suppliers",
        status: "completed",
        detail: `${dataset.suppliers.length} profil supplier terhubung.`,
      }
    );

    logTool("get_order_status", { business_id: businessId }, {
      total_orders: orders.length,
      orders: orders.map((o) => ({ po_number: o.poNumber, status: o.status, total: o.totalAmount })),
    });
    logTool("get_suppliers", { business_id: businessId }, { count: dataset.suppliers.length });

    const lines = orders.map((po) => {
      const sup = dataset.suppliers.find((s) => s.id === po.supplierId);
      return `• ${po.poNumber} (${sup?.name ?? "Supplier"}) — Status: ${po.status} | Total: ${formatIDR(po.totalAmount)} | Resi: ${po.shipmentTrackingCode ?? "Belum diterbitkan"}`;
    });

    const assistantReply =
      orders.length > 0
        ? `Status Purchase Order (${orders.length} transaksi):\n${lines.join("\n")}\n\nUntuk PO berstatus "submitted" atau "partially_received", staf dapat mencatat penerimaan barang aktual di modul Procurement agar stok otomatis tersinkronisasi.`
        : "Belum ada Purchase Order aktif di workspace bisnis ini.";

    return {
      task: {
        id: taskId,
        businessId,
        instruction,
        status: "completed",
        planSteps,
        summary: `Pemantauan ${orders.length} Purchase Order selesai.`,
        modelUsed: dataset.business.geminiModel,
        startedAt: nowIso,
        completedAt: new Date().toISOString(),
      },
      toolLogs,
      newQuotations,
      newSupplierMessages,
      newPurchaseOrders,
      newApprovals,
      assistantReply,
    };
  }

  if (intent === "stock_audit") {
    const forecasts = calculateDemandForecast(dataset.products, dataset.sales, horizonDays);
    const critical = forecasts.filter((f) => f.status === "critical");
    const overstock = forecasts.filter((f) => f.status === "overstock");
    const soonExpiring = dataset.products.filter((p) => {
      if (!p.expiryDate) return false;
      const diffDays = (new Date(p.expiryDate).getTime() - Date.now()) / 86400000;
      return diffDays <= 60;
    });

    planSteps.push(
      { id: "step-1", title: "Membaca seluruh katalog & stok aktual", toolName: "get_inventory", status: "completed", detail: `${dataset.products.length} SKU diperiksa.` },
      { id: "step-2", title: "Menarik data kecepatan penjualan 30 hari", toolName: "get_sales_history", status: "completed", detail: `${dataset.sales.length} transaksi dianalisis.` },
      { id: "step-3", title: "Menghitung days-of-cover, risiko stockout & overstock", toolName: "calculate_demand", status: "completed", detail: `${critical.length} kritis, ${overstock.length} overstock, ${soonExpiring.length} mendekati kedaluwarsa.` }
    );

    logTool("get_inventory", { business_id: businessId }, { sku_count: dataset.products.length });
    logTool("get_sales_history", { days: 30 }, { transactions: dataset.sales.length });
    logTool("calculate_demand", { horizon_days: horizonDays }, {
      critical_skus: critical.map((c) => c.sku),
      overstock_skus: overstock.map((o) => o.sku),
      expiring_within_60d: soonExpiring.map((e) => e.sku),
    });

    const assistantReply = [
      `Hasil Audit Kesehatan Inventory (${dataset.products.length} SKU):`,
      `• Risiko Stockout Kritis (${critical.length} SKU): ${critical.map((c) => `${c.productName} (${c.daysOfCover} hari)`).join(", ") || "Tidak ada"}`,
      `• Terdeteksi Overstock >45 hari (${overstock.length} SKU): ${overstock.map((o) => `${o.productName} (${o.stockQty} ${o.unit})`).join(", ") || "Tidak ada"}`,
      `• Kedaluwarsa ≤60 hari (${soonExpiring.length} SKU): ${soonExpiring.map((e) => `${e.name} (exp ${e.expiryDate})`).join(", ") || "Tidak ada"}`,
      "",
      "Anda dapat menginstruksikan saya untuk menyusun draft PO otomatis bagi SKU kritis kapan saja.",
    ].join("\n");

    return {
      task: {
        id: taskId,
        businessId,
        instruction,
        status: "completed",
        planSteps,
        summary: `Audit inventory selesai: ${critical.length} SKU kritis, ${overstock.length} SKU overstock.`,
        modelUsed: dataset.business.geminiModel,
        startedAt: nowIso,
        completedAt: new Date().toISOString(),
      },
      toolLogs,
      newQuotations,
      newSupplierMessages,
      newPurchaseOrders,
      newApprovals,
      assistantReply,
    };
  }

  // =========================================================================
  // PRIMARY AUTONOMOUS PROCUREMENT JOURNEY (PRD Section 5.2)
  // =========================================================================
  const forecasts = calculateDemandForecast(dataset.products, dataset.sales, horizonDays);
  const shortages = forecasts.filter((f) => f.recommendedOrderQty > 0);

  logTool("get_inventory", { business_id: businessId }, {
    total_products: dataset.products.length,
    low_stock_count: dataset.products.filter((p) => p.stockQty <= p.minStockThreshold).length,
  });
  logTool("get_sales_history", { business_id: businessId, window_days: 30 }, {
    sales_analyzed: dataset.sales.length,
    total_revenue: dataset.sales.reduce((a, s) => a + s.totalRevenue, 0),
  });
  logTool("calculate_demand", { horizon_days: horizonDays, method: "weighted_7d_30d_moving_avg" }, {
    horizon_days: horizonDays,
    shortage_count: shortages.length,
    shortages: shortages.map((s) => ({
      sku: s.sku,
      stock: s.stockQty,
      projected: s.projectedDemand,
      recommended_qty: s.recommendedOrderQty,
    })),
  });

  if (shortages.length === 0) {
    planSteps.push(
      { id: "st-1", title: "Membaca inventory aktual", toolName: "get_inventory", status: "completed", detail: `${dataset.products.length} SKU diperiksa.` },
      { id: "st-2", title: "Menganalisis riwayat penjualan 30 hari", toolName: "get_sales_history", status: "completed", detail: `${dataset.sales.length} transaksi dianalisis.` },
      { id: "st-3", title: `Menghitung proyeksi kebutuhan ${horizonDays} hari`, toolName: "calculate_demand", status: "completed", detail: `Seluruh SKU mencukupi kebutuhan operasional ${horizonDays} hari ke depan.` }
    );

    return {
      task: {
        id: taskId,
        businessId,
        instruction,
        status: "completed",
        planSteps,
        summary: `Seluruh stok mencukupi untuk operasional ${horizonDays} hari ke depan. Tidak ada PO baru yang diperlukan.`,
        modelUsed: dataset.business.geminiModel,
        startedAt: nowIso,
        completedAt: new Date().toISOString(),
      },
      toolLogs,
      newQuotations,
      newSupplierMessages,
      newPurchaseOrders,
      newApprovals,
      assistantReply: `Analisis selesai untuk horizon ${horizonDays} hari. Seluruh ${dataset.products.length} SKU memiliki persediaan di atas proyeksi permintaan dan safety buffer. Tidak ada Purchase Order baru yang perlu dibuat.`,
    };
  }

  // Filter out products that already have a pending_approval PO to protect against duplicates
  const pendingProductIds = new Set(
    dataset.purchaseOrders
      .filter((po) => po.status === "pending_approval" || po.status === "draft")
      .flatMap((po) => po.items.map((it) => it.productId))
  );

  const actionableShortages = shortages.filter((s) => !pendingProductIds.has(s.productId));
  const targetShortages = actionableShortages.length > 0 ? actionableShortages : shortages;

  logTool("search_suppliers", { product_ids: targetShortages.map((s) => s.productId) }, {
    matched_suppliers: dataset.suppliers.length,
    catalog_entries: dataset.supplierProducts.length,
  });

  // Group optimal selections per winning supplier
  const supplierBuckets = new Map<
    string,
    {
      supplierName: string;
      deliveryDays: number;
      items: PurchaseOrderItem[];
      comparisonSummary: string[];
    }
  >();

  const comparisonSummaryLines: string[] = [];

  for (const item of targetShortages) {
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

    // If winner came from catalog without an active quotation, agent automatically requests & logs a quotation within auto-quote limits
    if (winner.source === "catalog") {
      const sup = dataset.suppliers.find((s) => s.id === winner.supplierId)!;
      const msgId = generateId("MSG");
      newSupplierMessages.push({
        id: msgId,
        businessId,
        supplierId: sup.id,
        direction: "outbound",
        channel: sup.channelType,
        subject: `Permintaan Penawaran ${product.name} (${winner.orderQty} ${product.unit})`,
        body: `Permintaan penawaran otomatis dari OpsMate untuk ${winner.orderQty} ${product.unit} ${product.name} (${product.sku}). Mohon konfirmasi harga dan jadwal kirim.`,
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
        notes: "Penawaran terverifikasi dari katalog kontrak aktif.",
        createdAt: new Date().toISOString(),
      });
    }

    const bucket = supplierBuckets.get(winner.supplierId) ?? {
      supplierName: winner.supplierName,
      deliveryDays: winner.deliveryDays,
      items: [],
      comparisonSummary: [],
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

    const runnerUpText =
      options.length > 1
        ? ` (unggul skor ${winner.score} vs ${options[1].supplierName} skor ${options[1].score})`
        : ` (skor ${winner.score}/100)`;
    comparisonSummaryLines.push(
      `• ${product.name}: kekurangan ${item.shortageQty} ${product.unit} -> Pesan ${winner.orderQty} ${product.unit} via ${winner.supplierName} @ ${formatIDR(winner.unitPrice)}${runnerUpText}`
    );

    supplierBuckets.set(winner.supplierId, bucket);
  }

  if (newSupplierMessages.length > 0) {
    logTool("send_supplier_message", { inquiries_count: newSupplierMessages.length }, {
      sent_to: newSupplierMessages.map((m) => m.supplierId),
      channel_mode: "sandbox_simulated",
    });
  }

  logTool("get_quotations", { business_id: businessId }, {
    active_quotations: dataset.quotations.length + newQuotations.length,
  });

  logTool("compare_quotations", { items_evaluated: targetShortages.length }, {
    winning_suppliers: Array.from(supplierBuckets.keys()),
    selected_items: comparisonSummaryLines.length,
  });

  // Create draft POs & Human-in-the-Loop approval records bound to exact payload hash
  const poDateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  let poSeq = dataset.purchaseOrders.length + 1;

  for (const [supplierId, bucket] of supplierBuckets.entries()) {
    const totalAmount = bucket.items.reduce((acc, it) => acc + it.subtotal, 0);
    const poId = generateId("PO");
    const poNumber = `PO-${poDateTag}-${String(poSeq++).padStart(3, "0")}`;
    const expectedDeliveryDate = new Date(
      Date.now() + bucket.deliveryDays * 86400000
    )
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
      notes: `Disiapkan oleh OpsMate AI Agent untuk kebutuhan operasional ${horizonDays} hari.`,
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

    const approval: ApprovalRecord = {
      id: generateId("APR"),
      businessId,
      taskId,
      actionType: "submit_purchase_order",
      title: `Kirim Purchase Order ${poNumber}`,
      summary: `${bucket.items.length} item (${bucket.items.map((i) => `${i.quantityOrdered} ${i.unit} ${i.productName}`).join(", ")}) ke ${bucket.supplierName}. Estimasi tiba ${bucket.deliveryDays} hari.`,
      targetEntityId: po.id,
      supplierName: bucket.supplierName,
      amount: totalAmount,
      payloadSnapshot: snapshot,
      payloadHash: computePayloadHash(snapshot),
      status: "pending",
      expiresAt: new Date(
        Date.now() + dataset.business.approvalExpiryMinutes * 60000
      ).toISOString(),
      createdAt: new Date().toISOString(),
    };
    newApprovals.push(approval);

    logTool(
      "create_purchase_order",
      {
        supplier_id: supplierId,
        items_count: bucket.items.length,
        total_amount: totalAmount,
      },
      {
        po_number: poNumber,
        approval_id: approval.id,
        payload_hash: approval.payloadHash,
        requires_human_approval: true,
      },
      "blocked_for_approval"
    );
  }

  planSteps.push(
    {
      id: "st-1",
      title: "Membaca seluruh data inventory & minimum stok",
      toolName: "get_inventory",
      status: "completed",
      detail: `${dataset.products.length} SKU diperiksa.`,
    },
    {
      id: "st-2",
      title: "Mengambil histori penjualan 30 hari terakhir",
      toolName: "get_sales_history",
      status: "completed",
      detail: `${dataset.sales.length} transaksi dianalisis untuk tren permintaan.`,
    },
    {
      id: "st-3",
      title: `Menghitung proyeksi kebutuhan stok ${horizonDays} hari (deterministik)`,
      toolName: "calculate_demand",
      status: "completed",
      detail: `${shortages.length} SKU terdeteksi membutuhkan pengisian ulang.`,
    },
    {
      id: "st-4",
      title: "Mencari supplier cocok & memperbarui penawaran harga",
      toolName: "search_suppliers",
      status: "completed",
      detail: `${supplierBuckets.size} supplier terbaik dicocokkan (${newSupplierMessages.length} inquiry baru dikirim).`,
    },
    {
      id: "st-5",
      title: "Membandingkan harga, MOQ, lead time, dan keandalan supplier",
      toolName: "compare_quotations",
      status: "completed",
      detail: `${comparisonSummaryLines.length} item diseleksi dengan skor optimal.`,
    },
    {
      id: "st-6",
      title: "Menyiapkan draft Purchase Order & meminta persetujuan Owner",
      toolName: "create_purchase_order",
      status: "awaiting_approval",
      detail: `${newPurchaseOrders.length} draft PO siap ditinjau (total ${formatIDR(newPurchaseOrders.reduce((a, p) => a + p.totalAmount, 0))}).`,
    }
  );

  const grandTotal = newPurchaseOrders.reduce((a, p) => a + p.totalAmount, 0);
  const assistantReply = [
    `Analisis kebutuhan operasional ${horizonDays} hari selesai untuk ${dataset.business.name}. Ditemukan ${targetShortages.length} SKU yang perlu diisi ulang:`,
    "",
    ...comparisonSummaryLines,
    "",
    `Saya telah menyiapkan ${newPurchaseOrders.length} draft Purchase Order dengan total estimasi ${formatIDR(grandTotal)}.`,
    `Sesuai kebijakan Human-in-the-Loop, PO belum dikirim ke supplier. Tinjau rincian dan klik "Setujui & Kirim PO" pada kartu persetujuan di bawah untuk mengeksekusi.`,
  ].join("\n");

  return {
    task: {
      id: taskId,
      businessId,
      instruction,
      status: "awaiting_approval",
      planSteps,
      summary: `${newPurchaseOrders.length} draft PO senilai ${formatIDR(grandTotal)} menunggu persetujuan Owner.`,
      modelUsed: dataset.business.geminiModel,
      startedAt: nowIso,
    },
    toolLogs,
    newQuotations,
    newSupplierMessages,
    newPurchaseOrders,
    newApprovals,
    assistantReply,
  };
}
