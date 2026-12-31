import { compareSuppliersForProduct } from "@/lib/engine";
import { supabase } from "@/lib/supabase";
import type {
  AgentPlanStep,
  AgentTask,
  AgentToolLog,
  ApprovalRecord,
  BusinessDataset,
  Category,
  Expense,
  GoodsReceipt,
  NotificationItem,
  Payment,
  Product,
  ProductComparisonEvidence,
  PurchaseOrder,
  Quotation,
  Sale,
  StockMovement,
  Supplier,
  SupplierProduct,
  UserRole,
} from "@/types/opsmate";

export interface LiveSessionPayload {
  userId: string;
  role: UserRole;
  dataset: BusinessDataset;
}

export interface LiveSessionResult {
  payload: LiveSessionPayload | null;
  error?: string;
}

/**
 * Loads the complete business dataset for an authenticated Supabase user
 * strictly respecting PostgreSQL Row Level Security (RLS).
 */
export async function fetchLiveBusinessDataset(
  userId: string
): Promise<LiveSessionResult> {
  if (!supabase) return { payload: null, error: "Supabase client belum dikonfigurasi." };

  const { data: memberRows, error: memErr } = await supabase
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", userId)
    .limit(1);

  if (memErr) {
    console.error("[Keloola Supabase] business_members error:", memErr);
    return { payload: null, error: `Error business_members: ${memErr.message}` };
  }

  const memberRow = memberRows?.[0];
  if (!memberRow) {
    return {
      payload: null,
      error: `Belum ada baris di business_members untuk UID ${userId}. Pastikan seed_demo.sql dijalankan dengan UID tersebut.`,
    };
  }

  const bizId = String(memberRow.business_id);
  const { data: rawBiz, error: bizErr } = await supabase
    .from("businesses")
    .select("*")
    .eq("id", bizId)
    .maybeSingle();

  if (bizErr || !rawBiz) {
    console.error("[Keloola Supabase] businesses error:", bizErr);
    return {
      payload: null,
      error: bizErr
        ? `Error businesses: ${bizErr.message}`
        : `Data bisnis ${bizId} tidak ditemukan atau terblokir RLS.`,
    };
  }

  const [
    membersRes,
    categoriesRes,
    productsRes,
    inventoryRes,
    movementsRes,
    salesRes,
    suppliersRes,
    supplierProductsRes,
    quotationsRes,
    posRes,
    receiptsRes,
    expensesRes,
    paymentsRes,
    tasksRes,
    logsRes,
    approvalsRes,
    notifsRes,
  ] = await Promise.all([
    supabase
      .from("business_members")
      .select("id, business_id, user_id, role, created_at, profiles(full_name, email)")
      .eq("business_id", bizId),
    supabase.from("categories").select("*").eq("business_id", bizId),
    supabase.from("products").select("*").eq("business_id", bizId).order("created_at", { ascending: false }),
    supabase.from("inventory").select("*").eq("business_id", bizId),
    supabase.from("stock_movements").select("*").eq("business_id", bizId).order("created_at", { ascending: false }).limit(100),
    supabase.from("sales").select("*, sale_items(*)").eq("business_id", bizId).order("sold_at", { ascending: false }).limit(100),
    supabase.from("suppliers").select("*").eq("business_id", bizId),
    supabase.from("supplier_products").select("*").eq("business_id", bizId),
    supabase.from("quotations").select("*").eq("business_id", bizId).order("created_at", { ascending: false }),
    supabase.from("purchase_orders").select("*, purchase_order_items(*)").eq("business_id", bizId).order("created_at", { ascending: false }),
    supabase.from("goods_receipts").select("*").eq("business_id", bizId).order("received_at", { ascending: false }),
    supabase.from("expenses").select("*").eq("business_id", bizId).order("expense_date", { ascending: false }),
    supabase.from("payments").select("*").eq("business_id", bizId).order("created_at", { ascending: false }),
    supabase.from("agent_tasks").select("*").eq("business_id", bizId).order("started_at", { ascending: false }).limit(30),
    supabase.from("agent_tool_logs").select("*").eq("business_id", bizId).order("created_at", { ascending: false }).limit(120),
    supabase.from("approvals").select("*").eq("business_id", bizId).order("created_at", { ascending: false }).limit(50),
    supabase.from("notifications").select("*").eq("business_id", bizId).order("created_at", { ascending: false }).limit(30),
  ]);

  const invMap = new Map<string, number>();
  for (const row of inventoryRes.data ?? []) {
    invMap.set(String(row.product_id), Number(row.quantity_on_hand ?? 0));
  }

  const products: Product[] = (productsRes.data ?? []).map((p) => ({
    id: String(p.id),
    businessId: bizId,
    categoryId: String(p.category_id ?? ""),
    sku: String(p.sku),
    name: String(p.name),
    description: String(p.description ?? ""),
    unit: String(p.unit ?? "pcs"),
    stockQty: invMap.get(String(p.id)) ?? 0,
    minStockThreshold: Number(p.min_stock_threshold ?? 0),
    purchasePrice: Number(p.purchase_price ?? 0),
    sellingPrice: Number(p.selling_price ?? 0),
    expiryDate: p.expiry_date ? String(p.expiry_date) : undefined,
    updatedAt: String(p.updated_at ?? p.created_at),
  }));

  const prodMap = new Map(products.map((p) => [p.id, p]));

  const categories: Category[] = (categoriesRes.data ?? []).map((c) => ({
    id: String(c.id),
    businessId: bizId,
    name: String(c.name),
    description: String(c.description ?? ""),
  }));

  const suppliers: Supplier[] = (suppliersRes.data ?? []).map((s) => ({
    id: String(s.id),
    businessId: bizId,
    name: String(s.name),
    contactPerson: String(s.contact_person ?? "-"),
    email: String(s.email ?? "-"),
    phone: String(s.phone ?? "-"),
    channelType: (s.channel_type as Supplier["channelType"]) ?? "email",
    webhookUrl: s.webhook_url ? String(s.webhook_url) : undefined,
    city: String(s.city ?? "Indonesia"),
    paymentTerms: String(s.payment_terms ?? "Net 14"),
    deliveryLeadDays: Number(s.delivery_lead_days ?? 2),
    onTimeRate: Number(s.on_time_rate ?? 95),
    fillRate: Number(s.fill_rate ?? 98),
    isVerified: Boolean(s.is_verified ?? true),
    notes: s.notes ? String(s.notes) : undefined,
  }));

  const supMap = new Map(suppliers.map((s) => [s.id, s]));

  const supplierProducts: SupplierProduct[] = (supplierProductsRes.data ?? []).map(
    (sp) => ({
      id: String(sp.id),
      businessId: bizId,
      supplierId: String(sp.supplier_id),
      productId: String(sp.product_id),
      unitPrice: Number(sp.unit_price ?? 0),
      minOrderQty: Number(sp.min_order_qty ?? 1),
      leadTimeDays: Number(sp.lead_time_days ?? 2),
      isAvailable: Boolean(sp.is_available ?? true),
    })
  );

  const quotations: Quotation[] = (quotationsRes.data ?? []).map((q) => ({
    id: String(q.id),
    businessId: bizId,
    supplierId: String(q.supplier_id),
    productId: String(q.product_id),
    requestedQty: Number(q.requested_qty ?? 1),
    quotedUnitPrice: Number(q.quoted_unit_price ?? 0),
    deliveryDays: Number(q.delivery_days ?? 2),
    validUntil: String(q.valid_until ?? new Date().toISOString().slice(0, 10)),
    status: (q.status as Quotation["status"]) ?? "received",
    channelReference: String(q.channel_reference ?? "EMAIL"),
    notes: q.notes ? String(q.notes) : undefined,
    createdAt: String(q.created_at),
  }));

  const sales: Sale[] = (salesRes.data ?? []).map((s) => {
    const rawItems = (s.sale_items as Array<Record<string, unknown>>) ?? [];
    return {
      id: String(s.id),
      businessId: bizId,
      invoiceNumber: String(s.invoice_number),
      customerName: String(s.customer_name ?? "Pelanggan Umum"),
      channel: (s.channel as Sale["channel"]) ?? "manual",
      status: (s.status as Sale["status"]) ?? "completed",
      totalRevenue: Number(s.total_revenue ?? 0),
      totalCogs: Number(s.total_cogs ?? 0),
      soldAt: String(s.sold_at),
      notes: s.notes ? String(s.notes) : undefined,
      items: rawItems.map((it) => {
        const prod = prodMap.get(String(it.product_id));
        return {
          id: String(it.id),
          productId: String(it.product_id),
          productName: prod?.name ?? "Produk",
          sku: prod?.sku ?? "-",
          quantity: Number(it.quantity ?? 0),
          unitPrice: Number(it.unit_price ?? 0),
          unitCost: Number(it.unit_cost ?? 0),
          subtotal: Number(it.subtotal ?? 0),
        };
      }),
    };
  });

  const purchaseOrders: PurchaseOrder[] = (posRes.data ?? []).map((po) => {
    const rawItems =
      (po.purchase_order_items as Array<Record<string, unknown>>) ?? [];
    return {
      id: String(po.id),
      businessId: bizId,
      poNumber: String(po.po_number),
      supplierId: String(po.supplier_id),
      status: (po.status as PurchaseOrder["status"]) ?? "draft",
      totalAmount: Number(po.total_amount ?? 0),
      expectedDeliveryDate: String(
        po.expected_delivery_date ?? new Date().toISOString().slice(0, 10)
      ),
      shipmentTrackingCode: po.shipment_tracking_code
        ? String(po.shipment_tracking_code)
        : undefined,
      externalDispatchStatus: po.external_dispatch_status
        ? String(po.external_dispatch_status)
        : undefined,
      externalDispatchId: po.external_dispatch_id
        ? String(po.external_dispatch_id)
        : undefined,
      idempotencyKey: String(po.idempotency_key ?? po.id),
      createdByAgentTaskId: po.created_by_agent_task_id
        ? String(po.created_by_agent_task_id)
        : undefined,
      approvedAt: po.approved_at ? String(po.approved_at) : undefined,
      submittedAt: po.submitted_at ? String(po.submitted_at) : undefined,
      notes: po.notes ? String(po.notes) : undefined,
      createdAt: String(po.created_at),
      items: rawItems.map((it) => {
        const prod = prodMap.get(String(it.product_id));
        return {
          id: String(it.id),
          productId: String(it.product_id),
          productName: prod?.name ?? "Produk",
          sku: prod?.sku ?? "-",
          unit: prod?.unit ?? "pcs",
          quantityOrdered: Number(it.quantity_ordered ?? 0),
          quantityReceived: Number(it.quantity_received ?? 0),
          unitPrice: Number(it.unit_price ?? 0),
          subtotal: Number(it.subtotal ?? 0),
        };
      }),
    };
  });

  const poMap = new Map(purchaseOrders.map((p) => [p.id, p]));

  const goodsReceipts: GoodsReceipt[] = (receiptsRes.data ?? []).map((gr) => {
    const prod = prodMap.get(String(gr.product_id));
    const po = poMap.get(String(gr.purchase_order_id));
    return {
      id: String(gr.id),
      businessId: bizId,
      purchaseOrderId: String(gr.purchase_order_id),
      poNumber: po?.poNumber ?? "-",
      productId: String(gr.product_id),
      productName: prod?.name ?? "Produk",
      quantityExpected: Number(gr.quantity_expected ?? 0),
      quantityReceived: Number(gr.quantity_received ?? 0),
      discrepancyQty: Number(gr.discrepancy_qty ?? 0),
      conditionNotes: String(gr.condition_notes ?? "Kondisi baik"),
      receivedBy: "Tim Gudang",
      receivedAt: String(gr.received_at),
    };
  });

  const stockMovements: StockMovement[] = (movementsRes.data ?? []).map((m) => ({
    id: String(m.id),
    businessId: bizId,
    productId: String(m.product_id),
    movementType: (m.movement_type as StockMovement["movementType"]) ?? "adjustment",
    quantityDelta: Number(m.quantity_delta ?? 0),
    quantityAfter: Number(m.quantity_after ?? 0),
    referenceType: m.reference_type ? String(m.reference_type) : undefined,
    referenceId: m.reference_id ? String(m.reference_id) : undefined,
    notes: String(m.notes ?? ""),
    actorName: "Supabase RLS",
    createdAt: String(m.created_at),
  }));

  const expenses: Expense[] = (expensesRes.data ?? []).map((e) => ({
    id: String(e.id),
    businessId: bizId,
    category: String(e.category),
    description: String(e.description),
    amount: Number(e.amount ?? 0),
    expenseDate: String(e.expense_date),
    referencePoId: e.reference_po_id ? String(e.reference_po_id) : undefined,
  }));

  const payments: Payment[] = (paymentsRes.data ?? []).map((p) => {
    const po = p.purchase_order_id ? poMap.get(String(p.purchase_order_id)) : undefined;
    const sup = p.supplier_id ? supMap.get(String(p.supplier_id)) : undefined;
    return {
      id: String(p.id),
      businessId: bizId,
      purchaseOrderId: p.purchase_order_id ? String(p.purchase_order_id) : undefined,
      poNumber: po?.poNumber,
      supplierId: p.supplier_id ? String(p.supplier_id) : undefined,
      supplierName: sup?.name ?? "Supplier",
      amount: Number(p.amount ?? 0),
      paymentMethod: (p.payment_method as Payment["paymentMethod"]) ?? "bank_transfer",
      status: (p.status as Payment["status"]) ?? "confirmed",
      paidAt: p.paid_at ? String(p.paid_at) : undefined,
      referenceNumber: String(p.reference_number ?? "-"),
      createdAt: String(p.created_at),
    };
  });

  const members = (membersRes.data ?? []).map((m) => {
    const prof = m.profiles as unknown as { full_name?: string; email?: string } | null;
    return {
      id: String(m.id),
      businessId: bizId,
      userId: String(m.user_id),
      fullName: prof?.full_name ?? "Anggota Tim",
      email: prof?.email ?? "-",
      role: (m.role as UserRole) ?? "staff",
      createdAt: String(m.created_at),
    };
  });

  const memberNameByUserId = new Map(members.map((m) => [m.userId, m.fullName]));

  const agentToolLogs: AgentToolLog[] = (logsRes.data ?? []).map((l) => ({
    id: String(l.id),
    businessId: bizId,
    taskId: String(l.task_id),
    toolName: l.tool_name as AgentToolLog["toolName"],
    inputPayload: (l.input_payload as Record<string, unknown>) ?? {},
    outputPayload: (l.output_payload as Record<string, unknown>) ?? {},
    status: (l.status as AgentToolLog["status"]) ?? "success",
    durationMs: Number(l.duration_ms ?? 0),
    errorMessage: l.error_message ? String(l.error_message) : undefined,
    createdAt: String(l.created_at),
  }));

  const approvals: ApprovalRecord[] = (approvalsRes.data ?? []).map((a) => {
    const execRes = a.execution_result as Record<string, unknown> | null;
    const channelNote = execRes?.channel
      ? `Dieksekusi server via kanal ${String(execRes.channel)}${execRes.tracking_code ? ` (Resi ${String(execRes.tracking_code)})` : ""}.`
      : undefined;
    return {
      id: String(a.id),
      businessId: bizId,
      taskId: a.task_id ? String(a.task_id) : undefined,
      actionType: a.action_type as ApprovalRecord["actionType"],
      title: String(a.title),
      summary: String(a.summary),
      targetEntityId: a.target_entity_id ? String(a.target_entity_id) : undefined,
      supplierName: a.supplier_name ? String(a.supplier_name) : undefined,
      amount: Number(a.amount ?? 0),
      payloadSnapshot: (a.payload_snapshot as Record<string, unknown>) ?? {},
      payloadHash: String(a.payload_hash),
      status: (a.status as ApprovalRecord["status"]) ?? "pending",
      expiresAt: String(a.expires_at),
      decidedBy: a.decided_by
        ? memberNameByUserId.get(String(a.decided_by)) ?? "Business Owner"
        : undefined,
      decidedAt: a.decided_at ? String(a.decided_at) : undefined,
      decisionNotes: a.decision_notes ? String(a.decision_notes) : undefined,
      executionChannelNote: channelNote,
      createdAt: String(a.created_at),
    };
  });

  const agentTasks: AgentTask[] = (tasksRes.data ?? []).map((t) => {
    const taskId = String(t.id);
    const taskLogs = agentToolLogs.filter((l) => l.taskId === taskId);
    const rawSteps = Array.isArray(t.plan_steps)
      ? (t.plan_steps as AgentPlanStep[])
      : [];

    const hydratedSteps: AgentPlanStep[] = rawSteps.map((st) => {
      if (st.toolLogId) return st;
      const fallbackLog = taskLogs.find((l) => l.toolName === st.toolName);
      return fallbackLog ? { ...st, toolLogId: fallbackLog.id } : st;
    });

    // Attach deterministic supplier comparison evidence for POs linked to this task
    const linkedPos = purchaseOrders.filter(
      (po) =>
        po.createdByAgentTaskId === taskId ||
        approvals.some((a) => a.taskId === taskId && a.targetEntityId === po.id)
    );
    const comparisonEvidence: ProductComparisonEvidence[] = [];
    const seenProductIds = new Set<string>();
    for (const po of linkedPos) {
      for (const item of po.items) {
        if (seenProductIds.has(item.productId)) continue;
        seenProductIds.add(item.productId);
        const opts = compareSuppliersForProduct(
          item.productId,
          item.quantityOrdered,
          suppliers,
          supplierProducts,
          quotations
        );
        if (opts.length > 0) {
          comparisonEvidence.push({
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            unit: item.unit,
            requiredQty: item.quantityOrdered,
            selectedSupplierId: po.supplierId,
            options: opts,
          });
        }
      }
    }

    return {
      id: taskId,
      businessId: bizId,
      instruction: String(t.instruction),
      status: (t.status as AgentTask["status"]) ?? "completed",
      planSteps: hydratedSteps,
      summary: String(t.summary ?? ""),
      assistantReply: t.summary ? String(t.summary) : undefined,
      comparisonEvidence:
        comparisonEvidence.length > 0 ? comparisonEvidence : undefined,
      errorMessage: t.error_message ? String(t.error_message) : undefined,
      modelUsed: String(
        t.model_used ?? rawBiz.gemini_model ?? "gemini-3.5-flash-lite"
      ),
      startedAt: String(t.started_at),
      completedAt: t.completed_at ? String(t.completed_at) : undefined,
    };
  });

  const notifications: NotificationItem[] = (notifsRes.data ?? []).map((n) => ({
    id: String(n.id),
    businessId: bizId,
    type: n.type as NotificationItem["type"],
    title: String(n.title),
    message: String(n.message),
    severity: (n.severity as NotificationItem["severity"]) ?? "info",
    isRead: Boolean(n.is_read),
    createdAt: String(n.created_at),
  }));

  const dataset: BusinessDataset = {
    business: {
      id: bizId,
      name: String(rawBiz.name ?? "Bisnis Keloola"),
      segment: (rawBiz.segment as BusinessDataset["business"]["segment"]) ?? "fnb",
      currency: String(rawBiz.currency ?? "IDR"),
      address: String(rawBiz.address ?? ""),
      phone: String(rawBiz.phone ?? ""),
      email: String(rawBiz.email ?? ""),
      agentAutoQuoteLimit: Number(rawBiz.agent_auto_quote_limit ?? 15000000),
      approvalExpiryMinutes: Number(rawBiz.approval_expiry_minutes ?? 120),
      geminiModel: String(rawBiz.gemini_model ?? "gemini-3.5-flash-lite"),
      createdAt: String(rawBiz.created_at ?? new Date().toISOString()),
    },
    members,
    categories,
    products,
    stockMovements,
    sales,
    suppliers,
    supplierProducts,
    supplierMessages: [],
    quotations,
    purchaseOrders,
    goodsReceipts,
    expenses,
    payments,
    agentTasks,
    agentToolLogs,
    approvals,
    notifications,
    chatMessages: [],
  };

  return {
    payload: {
      userId,
      role: (memberRow.role as UserRole) ?? "owner",
      dataset,
    },
  };
}
