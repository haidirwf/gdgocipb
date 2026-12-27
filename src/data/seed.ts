import type { AppState, BusinessDataset, Sale } from "@/types/opsmate";
import { computePayloadHash } from "@/lib/utils";

function daysAgo(days: number, hourOffset = 10): string {
  const d = new Date(Date.now() - days * 86400000);
  d.setHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

function daysFromNow(days: number): string {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

function createKopiNusantaraSeed(): BusinessDataset {
  const businessId = "biz-kopi-nusantara";

  const categories = [
    { id: "cat-1", businessId, name: "Biji & Bubuk Minuman", description: "Bahan baku utama kopi dan teh premium" },
    { id: "cat-2", businessId, name: "Dairy & Plant Milk", description: "Susu UHT, oat milk, dan krimer" },
    { id: "cat-3", businessId, name: "Sirup & Pemanis", description: "Gula aren cair, sirup rasa, dan madu" },
    { id: "cat-4", businessId, name: "Kemasan & Cup", description: "Gelas PET, tutup, dan sedotan ramah lingkungan" },
  ];

  const products = [
    {
      id: "prod-1",
      businessId,
      categoryId: "cat-1",
      sku: "KOP-ARB-01",
      name: "Biji Kopi Arabika Gayo (1 kg)",
      description: "Medium roast single origin Aceh Gayo untuk espresso base.",
      unit: "kg",
      stockQty: 12,
      minStockThreshold: 15,
      purchasePrice: 145000,
      sellingPrice: 245000,
      expiryDate: daysFromNow(140),
      primarySupplierId: "sup-1",
      updatedAt: daysAgo(0),
    },
    {
      id: "prod-2",
      businessId,
      categoryId: "cat-2",
      sku: "DRY-UHT-02",
      name: "Susu UHT Full Cream Barista (1 L)",
      description: "Susu UHT lemak penuh khusus microfoam latte art.",
      unit: "liter",
      stockQty: 28,
      minStockThreshold: 30,
      purchasePrice: 18500,
      sellingPrice: 32000,
      expiryDate: daysFromNow(45),
      primarySupplierId: "sup-2",
      updatedAt: daysAgo(0),
    },
    {
      id: "prod-3",
      businessId,
      categoryId: "cat-3",
      sku: "SYR-ARN-03",
      name: "Sirup Gula Aren Organik (1 L)",
      description: "Gula aren cair murni untuk kopi susu gula aren.",
      unit: "botol",
      stockQty: 9,
      minStockThreshold: 12,
      purchasePrice: 36000,
      sellingPrice: 68000,
      expiryDate: daysFromNow(90),
      primarySupplierId: "sup-3",
      updatedAt: daysAgo(0),
    },
    {
      id: "prod-4",
      businessId,
      categoryId: "cat-2",
      sku: "DRY-OAT-04",
      name: "Oat Milk Barista Edition (1 L)",
      description: "Susu nabati oat rendah gula untuk minuman spesialti.",
      unit: "liter",
      stockQty: 14,
      minStockThreshold: 15,
      purchasePrice: 34000,
      sellingPrice: 58000,
      expiryDate: daysFromNow(75),
      primarySupplierId: "sup-2",
      updatedAt: daysAgo(0),
    },
    {
      id: "prod-5",
      businessId,
      categoryId: "cat-4",
      sku: "PKG-CUP-05",
      name: "Cup PET 16oz + Flat Lid (Pack 50)",
      description: "Kemasan gelas minuman dingin tebal food-grade.",
      unit: "pack",
      stockQty: 42,
      minStockThreshold: 20,
      purchasePrice: 28000,
      sellingPrice: 45000,
      primarySupplierId: "sup-4",
      updatedAt: daysAgo(1),
    },
    {
      id: "prod-6",
      businessId,
      categoryId: "cat-1",
      sku: "TEA-MTC-06",
      name: "Bubuk Matcha Uji Ceremonial (500 g)",
      description: "Bubuk matcha impor grade kafe tanpa gula tambahan.",
      unit: "pack",
      stockQty: 18,
      minStockThreshold: 6,
      purchasePrice: 185000,
      sellingPrice: 310000,
      expiryDate: daysFromNow(180),
      primarySupplierId: "sup-1",
      updatedAt: daysAgo(2),
    },
    {
      id: "prod-7",
      businessId,
      categoryId: "cat-3",
      sku: "SYR-VAN-07",
      name: "Sirup Vanilla Bourbon (750 ml)",
      description: "Sirup vanilla aromatik untuk flavoured latte.",
      unit: "botol",
      stockQty: 36,
      minStockThreshold: 6,
      purchasePrice: 92000,
      sellingPrice: 155000,
      expiryDate: daysFromNow(220),
      primarySupplierId: "sup-3",
      updatedAt: daysAgo(3),
    },
    {
      id: "prod-8",
      businessId,
      categoryId: "cat-1",
      sku: "KOP-ROB-08",
      name: "Biji Kopi Robusta Temanggung (1 kg)",
      description: "Dark roast robusta body tebal untuk house blend.",
      unit: "kg",
      stockQty: 26,
      minStockThreshold: 10,
      purchasePrice: 88000,
      sellingPrice: 152000,
      expiryDate: daysFromNow(160),
      primarySupplierId: "sup-1",
      updatedAt: daysAgo(1),
    },
  ];

  // Generate 21 days of realistic deterministic sales history
  const sales: Sale[] = [];
  const dailyPatterns = [
    [
      { pid: "prod-1", qty: 4 },
      { pid: "prod-2", qty: 12 },
      { pid: "prod-3", qty: 3 },
      { pid: "prod-4", qty: 4 },
      { pid: "prod-5", qty: 4 },
    ],
    [
      { pid: "prod-1", qty: 5 },
      { pid: "prod-2", qty: 14 },
      { pid: "prod-3", qty: 4 },
      { pid: "prod-4", qty: 5 },
      { pid: "prod-6", qty: 1 },
      { pid: "prod-8", qty: 2 },
    ],
    [
      { pid: "prod-1", qty: 3 },
      { pid: "prod-2", qty: 10 },
      { pid: "prod-3", qty: 3 },
      { pid: "prod-4", qty: 3 },
      { pid: "prod-5", qty: 3 },
      { pid: "prod-7", qty: 1 },
    ],
  ];

  for (let d = 20; d >= 0; d--) {
    const pattern = dailyPatterns[d % dailyPatterns.length];
    const items = pattern.map((entry, idx) => {
      const p = products.find((x) => x.id === entry.pid)!;
      return {
        id: `si-${d}-${idx}`,
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        quantity: entry.qty,
        unitPrice: p.sellingPrice,
        unitCost: p.purchasePrice,
        subtotal: entry.qty * p.sellingPrice,
      };
    });
    const totalRevenue = items.reduce((a, i) => a + i.subtotal, 0);
    const totalCogs = items.reduce((a, i) => a + i.quantity * i.unitCost, 0);
    const invDate = new Date(Date.now() - d * 86400000)
      .toISOString()
      .slice(0, 10)
      .replace(/-/g, "");
    sales.push({
      id: `sale-${21 - d}`,
      businessId,
      invoiceNumber: `INV-${invDate}-${String(21 - d).padStart(3, "0")}`,
      customerName: d % 2 === 0 ? "Penjualan Harian Outlet Utama" : "Pesanan B2B Kafe Mitra",
      channel: d % 4 === 0 ? "csv_import" : "manual",
      status: "completed",
      totalRevenue,
      totalCogs,
      items,
      soldAt: daysAgo(d, 17),
    });
  }

  const suppliers = [
    {
      id: "sup-1",
      businessId,
      name: "PT Roastery Gayo Mandiri",
      contactPerson: "Hendra Wijaya",
      email: "sales@gayomandiri.co.id",
      phone: "+62 812-3456-7890",
      channelType: "email" as const,
      city: "Bandung",
      paymentTerms: "Net 14",
      deliveryLeadDays: 2,
      onTimeRate: 97.5,
      fillRate: 99.0,
      isVerified: true,
      notes: "Supplier utama biji kopi single origin & bubuk matcha.",
    },
    {
      id: "sup-2",
      businessId,
      name: "CV Sumber Dairy Nusantara",
      contactPerson: "Siti Rahmawati",
      email: "order@sumberdairy.id",
      phone: "+62 811-2233-4455",
      channelType: "email" as const,
      city: "Bogor",
      paymentTerms: "Net 7",
      deliveryLeadDays: 1,
      onTimeRate: 96.0,
      fillRate: 97.5,
      isVerified: true,
      notes: "Pengiriman cold-chain wilayah Jabodetabek.",
    },
    {
      id: "sup-3",
      businessId,
      name: "Koperasi Aren Organik Banten",
      contactPerson: "Budi Santoso",
      email: "procurement@arenbanten.id",
      phone: "+62 813-9988-7766",
      channelType: "whatsapp_bridge" as const,
      city: "Serang",
      paymentTerms: "COD / Net 7",
      deliveryLeadDays: 2,
      onTimeRate: 94.0,
      fillRate: 98.0,
      isVerified: true,
      notes: "Sirup gula aren organik & pemanis alami.",
    },
    {
      id: "sup-4",
      businessId,
      name: "PT Kemasan Prima Indonesia",
      contactPerson: "Dewi Lestari",
      email: "b2b@kemasanprima.co.id",
      phone: "+62 815-6677-8899",
      channelType: "webhook" as const,
      webhookUrl: "https://hooks.kemasanprima.example/po",
      city: "Tangerang",
      paymentTerms: "Net 30",
      deliveryLeadDays: 3,
      onTimeRate: 92.5,
      fillRate: 96.0,
      isVerified: true,
      notes: "Diskon grosir untuk pesanan kemasan di atas 50 pack.",
    },
    {
      id: "sup-5",
      businessId,
      name: "UD Grosir Bahan Kafe Jakarta",
      contactPerson: "Arif Pratama",
      email: "cs@grosirkafejkt.id",
      phone: "+62 819-4455-2211",
      channelType: "email" as const,
      city: "Jakarta Selatan",
      paymentTerms: "Net 7",
      deliveryLeadDays: 1,
      onTimeRate: 91.0,
      fillRate: 94.5,
      isVerified: true,
      notes: "Distributor multi-kategori (kopi, dairy, sirup) pengiriman cepat.",
    },
  ];

  const supplierProducts = [
    { id: "sp-1", businessId, supplierId: "sup-1", productId: "prod-1", unitPrice: 142000, minOrderQty: 15, leadTimeDays: 2, isAvailable: true },
    { id: "sp-2", businessId, supplierId: "sup-5", productId: "prod-1", unitPrice: 149000, minOrderQty: 10, leadTimeDays: 1, isAvailable: true },
    { id: "sp-3", businessId, supplierId: "sup-2", productId: "prod-2", unitPrice: 18000, minOrderQty: 48, leadTimeDays: 1, isAvailable: true },
    { id: "sp-4", businessId, supplierId: "sup-5", productId: "prod-2", unitPrice: 19200, minOrderQty: 24, leadTimeDays: 1, isAvailable: true },
    { id: "sp-5", businessId, supplierId: "sup-2", productId: "prod-4", unitPrice: 33000, minOrderQty: 24, leadTimeDays: 1, isAvailable: true },
    { id: "sp-6", businessId, supplierId: "sup-5", productId: "prod-4", unitPrice: 35500, minOrderQty: 12, leadTimeDays: 1, isAvailable: true },
    { id: "sp-7", businessId, supplierId: "sup-3", productId: "prod-3", unitPrice: 34500, minOrderQty: 20, leadTimeDays: 2, isAvailable: true },
    { id: "sp-8", businessId, supplierId: "sup-5", productId: "prod-3", unitPrice: 38000, minOrderQty: 10, leadTimeDays: 1, isAvailable: true },
    { id: "sp-9", businessId, supplierId: "sup-4", productId: "prod-5", unitPrice: 26500, minOrderQty: 30, leadTimeDays: 3, isAvailable: true },
    { id: "sp-10", businessId, supplierId: "sup-1", productId: "prod-6", unitPrice: 180000, minOrderQty: 5, leadTimeDays: 2, isAvailable: true },
    { id: "sp-11", businessId, supplierId: "sup-3", productId: "prod-7", unitPrice: 89000, minOrderQty: 10, leadTimeDays: 2, isAvailable: true },
    { id: "sp-12", businessId, supplierId: "sup-1", productId: "prod-8", unitPrice: 85000, minOrderQty: 15, leadTimeDays: 2, isAvailable: true },
  ];

  const quotations = [
    {
      id: "quo-1",
      businessId,
      supplierId: "sup-1",
      productId: "prod-1",
      requestedQty: 50,
      quotedUnitPrice: 140000,
      deliveryDays: 2,
      validUntil: daysFromNow(14),
      status: "received" as const,
      channelReference: "EMAIL-QT-8821",
      notes: "Harga promo kontrak bulanan, gratis ongkir Bandung-Bogor.",
      createdAt: daysAgo(1),
    },
    {
      id: "quo-2",
      businessId,
      supplierId: "sup-5",
      productId: "prod-1",
      requestedQty: 50,
      quotedUnitPrice: 148500,
      deliveryDays: 1,
      validUntil: daysFromNow(10),
      status: "received" as const,
      channelReference: "EMAIL-QT-8822",
      notes: "Siap kirim same-day jika konfirmasi sebelum 14.00.",
      createdAt: daysAgo(1),
    },
    {
      id: "quo-3",
      businessId,
      supplierId: "sup-2",
      productId: "prod-2",
      requestedQty: 120,
      quotedUnitPrice: 17800,
      deliveryDays: 1,
      validUntil: daysFromNow(12),
      status: "received" as const,
      channelReference: "EMAIL-QT-8825",
      notes: "Batch produksi baru, masa simpan minimal 6 bulan.",
      createdAt: daysAgo(1),
    },
    {
      id: "quo-4",
      businessId,
      supplierId: "sup-3",
      productId: "prod-3",
      requestedQty: 40,
      quotedUnitPrice: 34000,
      deliveryDays: 2,
      validUntil: daysFromNow(14),
      status: "received" as const,
      channelReference: "WA-QT-9014",
      notes: "Kualitas organik tersertifikasi, kemasan jerigen/botol 1L.",
      createdAt: daysAgo(2),
    },
  ];

  const po1Snapshot = {
    poId: "po-2",
    poNumber: "PO-20261226-002",
    supplierId: "sup-2",
    supplierName: "CV Sumber Dairy Nusantara",
    totalAmount: 2136000,
    items: [
      {
        productId: "prod-2",
        productName: "Susu UHT Full Cream Barista (1 L)",
        quantityOrdered: 120,
        unitPrice: 17800,
      },
    ],
  };

  const purchaseOrders = [
    {
      id: "po-1",
      businessId,
      poNumber: "PO-20261221-001",
      supplierId: "sup-4",
      status: "submitted" as const,
      totalAmount: 1325000,
      items: [
        {
          id: "poi-1",
          productId: "prod-5",
          productName: "Cup PET 16oz + Flat Lid (Pack 50)",
          sku: "PKG-CUP-05",
          unit: "pack",
          quantityOrdered: 50,
          quantityReceived: 0,
          unitPrice: 26500,
          subtotal: 1325000,
        },
      ],
      expectedDeliveryDate: daysFromNow(1),
      shipmentTrackingCode: "KPI-LOG-77482",
      externalDispatchStatus: "confirmed:webhook",
      externalDispatchId: "WH-KPI-001",
      idempotencyKey: "IDEM-PO-001",
      approvedBy: "Raka Pratama",
      approvedAt: daysAgo(3),
      submittedAt: daysAgo(3),
      notes: "Pengiriman tahap 1 ke gudang Bogor.",
      createdAt: daysAgo(3),
    },
    {
      id: "po-2",
      businessId,
      poNumber: "PO-20261226-002",
      supplierId: "sup-2",
      status: "pending_approval" as const,
      totalAmount: 2136000,
      items: [
        {
          id: "poi-2",
          productId: "prod-2",
          productName: "Susu UHT Full Cream Barista (1 L)",
          sku: "DRY-UHT-02",
          unit: "liter",
          quantityOrdered: 120,
          quantityReceived: 0,
          unitPrice: 17800,
          subtotal: 2136000,
        },
      ],
      expectedDeliveryDate: daysFromNow(2),
      idempotencyKey: "IDEM-PO-002",
      createdByAgentTaskId: "task-seed-1",
      notes: "Restock otomatis untuk menjaga stok Susu UHT aman 10 hari.",
      createdAt: daysAgo(0, 8),
    },
  ];

  const stockMovements = [
    {
      id: "sm-1",
      businessId,
      productId: "prod-1",
      movementType: "sale" as const,
      quantityDelta: -4,
      quantityAfter: 12,
      referenceType: "sale",
      referenceId: "sale-21",
      notes: "Pengurangan stok otomatis dari penjualan harian",
      actorName: "Sistem Keloola",
      createdAt: daysAgo(0, 17),
    },
    {
      id: "sm-2",
      businessId,
      productId: "prod-2",
      movementType: "sale" as const,
      quantityDelta: -12,
      quantityAfter: 28,
      referenceType: "sale",
      referenceId: "sale-21",
      notes: "Pengurangan stok otomatis dari penjualan harian",
      actorName: "Sistem Keloola",
      createdAt: daysAgo(0, 17),
    },
    {
      id: "sm-3",
      businessId,
      productId: "prod-5",
      movementType: "purchase_receipt" as const,
      quantityDelta: 30,
      quantityAfter: 42,
      referenceType: "purchase_order",
      referenceId: "po-prev",
      notes: "Penerimaan barang PO sebelumnya terverifikasi",
      actorName: "Nadia Kusuma",
      createdAt: daysAgo(4, 11),
    },
  ];

  const expenses = [
    { id: "exp-1", businessId, category: "Sewa & Utilitas", description: "Listrik, air, dan internet outlet bulanan", amount: 3850000, expenseDate: daysAgo(12).slice(0, 10) },
    { id: "exp-2", businessId, category: "Gaji Operasional", description: "Payroll barista dan staf gudang", amount: 11400000, expenseDate: daysAgo(6).slice(0, 10) },
    { id: "exp-3", businessId, category: "Logistik & Kemasan", description: "Pengiriman B2B & pemeliharaan chiller", amount: 1450000, expenseDate: daysAgo(3).slice(0, 10) },
  ];

  const payments = [
    {
      id: "pay-1",
      businessId,
      purchaseOrderId: "po-1",
      poNumber: "PO-20261221-001",
      supplierId: "sup-4",
      supplierName: "PT Kemasan Prima Indonesia",
      amount: 1325000,
      paymentMethod: "bank_transfer" as const,
      status: "confirmed" as const,
      paidAt: daysAgo(2),
      referenceNumber: "TRF-BCA-882910",
      createdAt: daysAgo(2),
    },
  ];

  const agentTasks = [
    {
      id: "task-seed-1",
      businessId,
      instruction: "Pantau stok Susu UHT dan siapkan draft PO dari supplier tercepat.",
      status: "awaiting_approval" as const,
      planSteps: [
        { id: "st-1", title: "Membaca data inventory & minimum threshold", toolName: "get_inventory" as const, status: "completed" as const, detail: "8 SKU aktif dibaca; 4 SKU mendekati batas minimum." },
        { id: "st-2", title: "Menghitung proyeksi kebutuhan 10 hari (deterministik)", toolName: "calculate_demand" as const, status: "completed" as const, detail: "Susu UHT butuh 120 liter (rata-rata 12 L/hari)." },
        { id: "st-3", title: "Membandingkan penawaran supplier", toolName: "compare_quotations" as const, status: "completed" as const, detail: "CV Sumber Dairy Nusantara terpilih (Rp 17.800/L, lead time 1 hari)." },
        { id: "st-4", title: "Membuat draft PO & meminta persetujuan Owner", toolName: "create_purchase_order" as const, status: "awaiting_approval" as const, detail: "PO-20261226-002 senilai Rp 2.136.000 menunggu otorisasi." },
      ],
      summary: "Draft PO-20261226-002 untuk 120 liter Susu UHT Full Cream Barista dari CV Sumber Dairy Nusantara (Rp 2.136.000) siap ditinjau dan disetujui.",
      modelUsed: "gemini-2.5-flash",
      startedAt: daysAgo(0, 8),
    },
  ];

  const agentToolLogs = [
    {
      id: "log-1",
      businessId,
      taskId: "task-seed-1",
      toolName: "get_inventory" as const,
      inputPayload: { business_id: businessId },
      outputPayload: { total_skus: 8, low_stock_skus: 4 },
      status: "success" as const,
      durationMs: 42,
      createdAt: daysAgo(0, 8),
    },
    {
      id: "log-2",
      businessId,
      taskId: "task-seed-1",
      toolName: "calculate_demand" as const,
      inputPayload: { horizon_days: 10, product_id: "prod-2" },
      outputPayload: { avg_daily_demand: 12.0, projected_10d: 120, recommended_order_qty: 120 },
      status: "success" as const,
      durationMs: 31,
      createdAt: daysAgo(0, 8),
    },
    {
      id: "log-3",
      businessId,
      taskId: "task-seed-1",
      toolName: "create_purchase_order" as const,
      inputPayload: { supplier_id: "sup-2", total_amount: 2136000 },
      outputPayload: { po_number: "PO-20261226-002", approval_required: true },
      status: "blocked_for_approval" as const,
      durationMs: 68,
      createdAt: daysAgo(0, 8),
    },
  ];

  const approvals = [
    {
      id: "apr-seed-1",
      businessId,
      taskId: "task-seed-1",
      actionType: "submit_purchase_order" as const,
      title: "Kirim Purchase Order PO-20261226-002",
      summary: "Pengadaan 120 liter Susu UHT Full Cream Barista ke CV Sumber Dairy Nusantara (Estimasi tiba 1 hari, Net 7).",
      targetEntityId: "po-2",
      supplierName: "CV Sumber Dairy Nusantara",
      amount: 2136000,
      payloadSnapshot: po1Snapshot,
      payloadHash: computePayloadHash(po1Snapshot),
      status: "pending" as const,
      expiresAt: new Date(Date.now() + 120 * 60000).toISOString(),
      createdAt: daysAgo(0, 8),
    },
  ];

  const notifications = [
    {
      id: "not-1",
      businessId,
      type: "approval_required" as const,
      title: "Persetujuan PO Dibutuhkan",
      message: "PO-20261226-002 (CV Sumber Dairy Nusantara — Rp 2.136.000) menunggu konfirmasi Owner.",
      severity: "warning" as const,
      isRead: false,
      createdAt: daysAgo(0, 8),
    },
    {
      id: "not-2",
      businessId,
      type: "low_stock" as const,
      title: "4 SKU di Bawah Batas Aman",
      message: "Biji Kopi Arabika Gayo, Susu UHT, Sirup Gula Aren, dan Oat Milk membutuhkan restock segera.",
      severity: "critical" as const,
      isRead: false,
      createdAt: daysAgo(0, 9),
    },
  ];

  const supplierMessages = [
    {
      id: "msg-1",
      businessId,
      supplierId: "sup-2",
      direction: "outbound" as const,
      channel: "email" as const,
      subject: "Permintaan Penawaran Susu UHT Barista — 120 L",
      body: "Halo tim CV Sumber Dairy Nusantara, mohon penawaran terbaru dan estimasi pengiriman untuk 120 L Susu UHT Full Cream Barista.",
      deliveryStatus: "sent_simulated" as const,
      createdAt: daysAgo(1, 10),
    },
    {
      id: "msg-2",
      businessId,
      supplierId: "sup-2",
      direction: "inbound" as const,
      channel: "email" as const,
      subject: "Re: Penawaran Susu UHT Barista — Rp 17.800/L",
      body: "Stok tersedia. Harga Rp 17.800/L untuk pengambilan 120 L, pengiriman H+1 dengan termin Net 7.",
      deliveryStatus: "received" as const,
      createdAt: daysAgo(1, 13),
    },
  ];

  const chatMessages = [
    {
      id: "chat-1",
      businessId,
      role: "assistant" as const,
      content:
        "Asisten AI Keloola siap membantu operasional Kopi & Roastery Nusantara. Saat ini terdeteksi 4 SKU kritis mendekati batas minimum dan 1 draft PO (PO-20261226-002) yang menunggu persetujuan Anda. Ketik instruksi operasional atau gunakan skenario cepat di bawah.",
      taskId: "task-seed-1",
      approvalIds: ["apr-seed-1"],
      createdAt: daysAgo(0, 8),
    },
  ];

  return {
    business: {
      id: businessId,
      name: "Kopi & Roastery Nusantara",
      segment: "fnb",
      currency: "IDR",
      address: "Jl. Pajajaran No. 88, Bogor Tengah, Jawa Barat",
      phone: "+62 251-8321-900",
      email: "ops@kopinusantara.id",
      agentAutoQuoteLimit: 15000000,
      approvalExpiryMinutes: 120,
      geminiModel: "gemini-2.5-flash",
      createdAt: daysAgo(60),
    },
    members: [
      { id: "mem-1", businessId, userId: "usr-owner", fullName: "Raka Pratama", email: "raka@kopinusantara.id", role: "owner", createdAt: daysAgo(60) },
      { id: "mem-2", businessId, userId: "usr-staff", fullName: "Nadia Kusuma", email: "nadia@kopinusantara.id", role: "staff", createdAt: daysAgo(45) },
    ],
    categories,
    products,
    stockMovements,
    sales,
    suppliers,
    supplierProducts,
    supplierMessages,
    quotations,
    purchaseOrders,
    goodsReceipts: [],
    expenses,
    payments,
    agentTasks,
    agentToolLogs,
    approvals,
    notifications,
    chatMessages,
  };
}

function createSembakoMajuSeed(): BusinessDataset {
  const businessId = "biz-sembako-maju";
  const categories = [
    { id: "cat-sb-1", businessId, name: "Bahan Pokok", description: "Beras, gula, dan minyak goreng" },
    { id: "cat-sb-2", businessId, name: "Bahan Kue", description: "Tepung terigu, mentega, dan cokelat" },
  ];
  const products = [
    {
      id: "prod-sb-1",
      businessId,
      categoryId: "cat-sb-1",
      sku: "SMB-BRS-01",
      name: "Beras Pandan Wangi (5 kg)",
      description: "Beras premium wangi kemasan karung 5 kg.",
      unit: "karung",
      stockQty: 18,
      minStockThreshold: 20,
      purchasePrice: 68000,
      sellingPrice: 82000,
      primarySupplierId: "sup-sb-1",
      updatedAt: daysAgo(0),
    },
    {
      id: "prod-sb-2",
      businessId,
      categoryId: "cat-sb-2",
      sku: "SMB-TPG-02",
      name: "Tepung Terigu Protein Tinggi (1 kg)",
      description: "Tepung roti dan pastry kemasan 1 kg.",
      unit: "kg",
      stockQty: 65,
      minStockThreshold: 25,
      purchasePrice: 12500,
      sellingPrice: 16500,
      primarySupplierId: "sup-sb-1",
      updatedAt: daysAgo(0),
    },
  ];
  const suppliers = [
    {
      id: "sup-sb-1",
      businessId,
      name: "UD Pangan Sejahtera Karawang",
      contactPerson: "Slamet Riyadi",
      email: "order@pangansejahtera.id",
      phone: "+62 812-7700-1122",
      channelType: "email" as const,
      city: "Karawang",
      paymentTerms: "Net 14",
      deliveryLeadDays: 2,
      onTimeRate: 95.0,
      fillRate: 97.0,
      isVerified: true,
    },
  ];
  const supplierProducts = [
    { id: "sp-sb-1", businessId, supplierId: "sup-sb-1", productId: "prod-sb-1", unitPrice: 67000, minOrderQty: 20, leadTimeDays: 2, isAvailable: true },
    { id: "sp-sb-2", businessId, supplierId: "sup-sb-1", productId: "prod-sb-2", unitPrice: 12200, minOrderQty: 50, leadTimeDays: 2, isAvailable: true },
  ];
  const sales: Sale[] = [
    {
      id: "sale-sb-1",
      businessId,
      invoiceNumber: "INV-SB-001",
      customerName: "Toko Roti Melati",
      channel: "manual",
      status: "completed",
      totalRevenue: 1150000,
      totalCogs: 930000,
      items: [
        { id: "sisb-1", productId: "prod-sb-1", productName: "Beras Pandan Wangi (5 kg)", sku: "SMB-BRS-01", quantity: 10, unitPrice: 82000, unitCost: 68000, subtotal: 820000 },
        { id: "sisb-2", productId: "prod-sb-2", productName: "Tepung Terigu Protein Tinggi (1 kg)", sku: "SMB-TPG-02", quantity: 20, unitPrice: 16500, unitCost: 12500, subtotal: 330000 },
      ],
      soldAt: daysAgo(1),
    },
  ];

  return {
    business: {
      id: businessId,
      name: "Toko Bahan Kue & Sembako Maju",
      segment: "retail",
      currency: "IDR",
      address: "Jl. Raya Dramaga KM 7, Kabupaten Bogor",
      phone: "+62 251-8620-411",
      email: "admin@sembakomaju.id",
      agentAutoQuoteLimit: 10000000,
      approvalExpiryMinutes: 120,
      geminiModel: "gemini-2.5-flash",
      createdAt: daysAgo(30),
    },
    members: [
      { id: "mem-sb-1", businessId, userId: "usr-owner", fullName: "Raka Pratama", email: "raka@kopinusantara.id", role: "owner", createdAt: daysAgo(30) },
    ],
    categories,
    products,
    stockMovements: [],
    sales,
    suppliers,
    supplierProducts,
    supplierMessages: [],
    quotations: [],
    purchaseOrders: [],
    goodsReceipts: [],
    expenses: [
      { id: "exp-sb-1", businessId, category: "Utilitas", description: "Listrik & sewa kios", amount: 1800000, expenseDate: daysAgo(5).slice(0, 10) },
    ],
    payments: [],
    agentTasks: [],
    agentToolLogs: [],
    approvals: [],
    notifications: [],
    chatMessages: [
      {
        id: "chat-sb-1",
        businessId,
        role: "assistant",
        content: "Workspace Toko Bahan Kue & Sembako Maju terisolasi penuh (multi-tenant). Berikan instruksi operasional untuk memulai analisis.",
        createdAt: daysAgo(0, 7),
      },
    ],
  };
}

export function createInitialAppState(): AppState {
  const kopi = createKopiNusantaraSeed();
  const sembako = createSembakoMajuSeed();

  return {
    currentUser: {
      id: "usr-owner",
      fullName: "Raka Pratama",
      email: "raka@kopinusantara.id",
      phone: "+62 812-8899-0011",
    },
    activeRole: "owner",
    activeBusinessId: kopi.business.id,
    businesses: {
      [kopi.business.id]: kopi,
      [sembako.business.id]: sembako,
    },
  };
}
