// Supabase Edge Function: opsmate-agent
// Server-side Google Gemini Function-Calling Orchestrator with strict business scoping,
// deterministic backend tools, step-by-step plan_steps persistence, audit logging,
// and Human-in-the-Loop approval binding.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface AgentRequest {
  business_id: string;
  instruction: string;
  horizon_days?: number;
  parent_task_id?: string;
  conversation_history?: Array<{
    role: "user" | "model";
    text: string;
  }>;
}

interface PlanStepRecord {
  id: string;
  entryType?: "step" | "user_message" | "assistant_message";
  title: string;
  toolName?: string;
  toolLogId?: string;
  status: "completed" | "awaiting_approval" | "failed";
  durationMs: number;
  detail: string;
  reasoning?: string;
  createdAt?: string;
}

const TOOL_LABELS: Record<string, string> = {
  get_inventory: "Membaca posisi stok aktual & batas aman tiap SKU",
  get_sales_history: "Menarik riwayat transaksi penjualan terverifikasi",
  calculate_demand: "Menghitung proyeksi permintaan deterministik",
  get_suppliers: "Mengambil direktori & katalog supplier terverifikasi",
  search_suppliers: "Mencocokkan pemasok untuk SKU kekurangan stok",
  send_supplier_message: "Mengirim permintaan penawaran / cek kanal supplier",
  get_quotations: "Mengambil daftar penawaran harga supplier aktif",
  compare_quotations:
    "Membandingkan skor supplier (Harga 50%, Kecepatan 25%, Reliabilitas 25%)",
  create_purchase_order: "Menyusun draft PO & menjeda eksekusi di Gerbang HITL",
  get_order_status: "Memeriksa status seluruh Purchase Order aktif",
  generate_financial_report: "Menghitung laporan Laba Rugi (P&L) & Arus Kas",
};

const TOOL_DECLARATIONS = [
  {
    name: "get_inventory",
    description:
      "Retrieve all products, current stock quantities on hand, min stock thresholds, purchase/selling prices, and expiry dates for the business.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "get_sales_history",
    description:
      "Retrieve recent historical sales transactions and revenue/COGS totals.",
    parameters: {
      type: "OBJECT",
      properties: {
        days: {
          type: "NUMBER",
          description: "Number of past days to query (default 30).",
        },
      },
    },
  },
  {
    name: "calculate_demand",
    description:
      "Deterministically calculate projected demand, days of cover, shortages, and recommended reorder quantities for target horizon days. Also flags SKUs already covered by active POs.",
    parameters: {
      type: "OBJECT",
      properties: {
        horizon_days: {
          type: "NUMBER",
          description: "Operational horizon in days (e.g., 7, 10, 14).",
        },
      },
      required: ["horizon_days"],
    },
  },
  {
    name: "get_suppliers",
    description:
      "Retrieve registered verified suppliers, payment terms, delivery lead days, reliability metrics, and product catalogs.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "search_suppliers",
    description:
      "Discover matching suppliers and prices for specific shortage product IDs.",
    parameters: {
      type: "OBJECT",
      properties: {
        product_ids: {
          type: "ARRAY",
          items: { type: "STRING" },
          description: "List of product UUIDs needing replenishment.",
        },
      },
    },
  },
  {
    name: "compare_quotations",
    description:
      "Deterministically score and rank available suppliers for shortage products using 50% price, 25% delivery speed, and 25% reliability.",
    parameters: {
      type: "OBJECT",
      properties: {
        product_ids: {
          type: "ARRAY",
          items: { type: "STRING" },
          description: "Optional list of product UUIDs to compare.",
        },
      },
    },
  },
  {
    name: "create_purchase_order",
    description:
      "Create a draft Purchase Order (status pending_approval) for ONE supplier and pause at the Human-in-the-Loop approval gate. Never claim the PO has been sent before Owner approval.",
    parameters: {
      type: "OBJECT",
      properties: {
        supplier_id: {
          type: "STRING",
          description: "UUID of the winning supplier.",
        },
        items: {
          type: "ARRAY",
          description: "Line items to order from this supplier.",
          items: {
            type: "OBJECT",
            properties: {
              product_id: { type: "STRING" },
              quantity: { type: "NUMBER" },
              unit_price: { type: "NUMBER" },
            },
            required: ["product_id", "quantity", "unit_price"],
          },
        },
        notes: { type: "STRING" },
      },
      required: ["supplier_id", "items"],
    },
  },
  {
    name: "get_order_status",
    description:
      "Retrieve status, tracking codes, and delivery dates of all Purchase Orders.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "generate_financial_report",
    description:
      "Deterministically calculate Revenue, COGS, Gross Profit, Operating Expenses, Net Profit, Net Cash Flow, Inventory Valuation, and Accounts Payable.",
    parameters: { type: "OBJECT", properties: {} },
  },
];

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return (
    "SHA-" +
    Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .slice(0, 12)
      .toUpperCase()
  );
}

function summarizeStepDetail(
  toolName: string,
  output: Record<string, unknown>
): string {
  switch (toolName) {
    case "get_inventory":
      return `${output.count ?? 0} SKU aktif dibaca (${output.low_stock_count ?? 0} di bawah batas minimum).`;
    case "get_sales_history":
      return `${output.transactions ?? 0} transaksi terverifikasi ditarik (${output.window_days ?? 30} hari terakhir).`;
    case "calculate_demand": {
      const actionable = Array.isArray(output.actionable_shortages)
        ? output.actionable_shortages.length
        : 0;
      const skipped = Array.isArray(output.skipped_covered_skus)
        ? output.skipped_covered_skus.length
        : 0;
      return `${actionable} SKU perlu pengadaan baru${skipped > 0 ? ` (${skipped} SKU sudah tercakup PO aktif)` : ""}.`;
    }
    case "get_suppliers":
    case "search_suppliers":
      return `${Array.isArray(output.suppliers) ? output.suppliers.length : 0} supplier terverifikasi ditemukan.`;
    case "compare_quotations":
      return `${Array.isArray(output.comparisons) ? output.comparisons.length : 0} SKU dibandingkan berdasarkan skor harga, kecepatan, dan reliabilitas.`;
    case "create_purchase_order": {
      const po = output.purchase_order as
        | { po_number?: string; total_amount?: number }
        | undefined;
      return po?.po_number
        ? `Draft ${po.po_number} senilai Rp ${Number(po.total_amount ?? 0).toLocaleString("id-ID")} menunggu otorisasi Owner.`
        : "Draft PO disiapkan & menunggu persetujuan Owner.";
    }
    case "get_order_status":
      return `${Array.isArray(output.orders) ? output.orders.length : 0} Purchase Order diperiksa.`;
    case "generate_financial_report":
      return `Revenue Rp ${Number(output.revenue ?? 0).toLocaleString("id-ID")}, Laba Bersih Rp ${Number(output.net_profit ?? 0).toLocaleString("id-ID")}.`;
    default:
      return "Tool berhasil dieksekusi.";
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing Authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const geminiModel = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid session token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: AgentRequest = await req.json();
    if (!body.business_id || !body.instruction) {
      return new Response(
        JSON.stringify({ error: "business_id and instruction are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify membership via RLS-enforced query
    const { data: membership, error: memberErr } = await supabase
      .from("business_members")
      .select("role")
      .eq("business_id", body.business_id)
      .eq("user_id", user.id)
      .single();

    if (memberErr || !membership) {
      return new Response(
        JSON.stringify({ error: "Forbidden: not a member of this business" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: biz } = await supabase
      .from("businesses")
      .select("name, approval_expiry_minutes, gemini_model")
      .eq("id", body.business_id)
      .single();

    const activeModel = geminiModel || biz?.gemini_model || "gemini-3.5-flash-lite";

    // Reuse existing task row when continuing an active mission thread (no duplicate chat item)
    let task: Record<string, unknown> | null = null;
    let isContinuation = false;
    let existingSteps: PlanStepRecord[] = [];

    if (body.parent_task_id) {
      const { data: existingTask } = await supabase
        .from("agent_tasks")
        .select("*")
        .eq("id", body.parent_task_id)
        .eq("business_id", body.business_id)
        .single();

      if (existingTask) {
        task = existingTask as Record<string, unknown>;
        isContinuation = true;
        existingSteps = Array.isArray(existingTask.plan_steps)
          ? ([...existingTask.plan_steps] as PlanStepRecord[])
          : [];

        // Ensure the original assistant summary is preserved as a thread entry before appending follow-up
        const hasAssistantMarker = existingSteps.some(
          (s) => s.entryType === "assistant_message"
        );
        if (!hasAssistantMarker && typeof existingTask.summary === "string" && existingTask.summary.trim()) {
          existingSteps.push({
            id: `msg-a-init-${Date.now()}`,
            entryType: "assistant_message",
            title: "Balasan Keloola AI Agent",
            status: "completed",
            durationMs: 0,
            detail: existingTask.summary.trim(),
            createdAt: String(existingTask.completed_at ?? existingTask.started_at ?? new Date().toISOString()),
          });
        }

        // Append the new user follow-up message
        existingSteps.push({
          id: `msg-u-${Date.now()}`,
          entryType: "user_message",
          title: body.instruction,
          status: "completed",
          durationMs: 0,
          detail: body.instruction,
          createdAt: new Date().toISOString(),
        });

        await supabase
          .from("agent_tasks")
          .update({ status: "running", plan_steps: existingSteps })
          .eq("id", existingTask.id);
      }
    }

    if (!task) {
      const { data: createdTask, error: taskErr } = await supabase
        .from("agent_tasks")
        .insert({
          business_id: body.business_id,
          created_by: user.id,
          instruction: body.instruction,
          status: "running",
          model_used: geminiApiKey ? activeModel : "deterministic-fallback",
        })
        .select()
        .single();

      if (taskErr || !createdTask) {
        throw new Error(taskErr?.message ?? "Failed to initialize agent task");
      }
      task = createdTask as Record<string, unknown>;
    }

    const planSteps: PlanStepRecord[] = [];
    const createdApprovalIds: string[] = [];

    // Controlled tool executor scoped strictly to body.business_id
    async function executeTool(
      toolName: string,
      args: Record<string, unknown>
    ): Promise<{ status: "success" | "error" | "blocked_for_approval"; output: Record<string, unknown> }> {
      const start = performance.now();
      let output: Record<string, unknown> = {};
      let status: "success" | "error" | "blocked_for_approval" = "success";
      let errorMessage: string | null = null;

      try {
        if (toolName === "get_inventory") {
          const { data, error } = await supabase
            .from("products")
            .select(
              "id, sku, name, unit, min_stock_threshold, purchase_price, selling_price, expiry_date, inventory(quantity_on_hand)"
            )
            .eq("business_id", body.business_id);
          if (error) throw error;
          const items = (data ?? []).map((p: Record<string, unknown>) => {
            const invArr =
              (p.inventory as Array<{ quantity_on_hand: number }>) ?? [];
            const qty = Number(invArr[0]?.quantity_on_hand ?? 0);
            return {
              id: p.id,
              sku: p.sku,
              name: p.name,
              unit: p.unit,
              stock_on_hand: qty,
              min_stock_threshold: Number(p.min_stock_threshold ?? 0),
              purchase_price: Number(p.purchase_price ?? 0),
              selling_price: Number(p.selling_price ?? 0),
              expiry_date: p.expiry_date,
              is_low: qty <= Number(p.min_stock_threshold ?? 0),
            };
          });
          output = {
            count: items.length,
            low_stock_count: items.filter((i) => i.is_low).length,
            items,
          };
        } else if (toolName === "get_sales_history") {
          const days = Number(args.days ?? 30);
          const since = new Date(Date.now() - days * 86400000).toISOString();
          const { data, error } = await supabase
            .from("sales")
            .select("id, invoice_number, total_revenue, total_cogs, status, sold_at")
            .eq("business_id", body.business_id)
            .gte("sold_at", since)
            .order("sold_at", { ascending: false });
          if (error) throw error;
          const completed = (data ?? []).filter((s) => s.status !== "refunded");
          output = {
            window_days: days,
            transactions: completed.length,
            total_revenue: completed.reduce(
              (a, s) => a + Number(s.total_revenue ?? 0),
              0
            ),
            total_cogs: completed.reduce(
              (a, s) => a + Number(s.total_cogs ?? 0),
              0
            ),
          };
        } else if (toolName === "calculate_demand") {
          const horizon = Number(args.horizon_days ?? body.horizon_days ?? 10);
          const [{ data: products }, { data: saleItems }, { data: openPos }] =
            await Promise.all([
              supabase
                .from("products")
                .select(
                  "id, sku, name, unit, min_stock_threshold, purchase_price, inventory(quantity_on_hand)"
                )
                .eq("business_id", body.business_id),
              supabase
                .from("sale_items")
                .select("product_id, quantity, sales!inner(sold_at, status)")
                .eq("business_id", body.business_id)
                .gte(
                  "sales.sold_at",
                  new Date(Date.now() - 30 * 86400000).toISOString()
                ),
              supabase
                .from("purchase_orders")
                .select("id, po_number, status, purchase_order_items(product_id)")
                .eq("business_id", body.business_id)
                .in("status", ["draft", "pending_approval", "submitted"]),
            ]);

          const nowMs = Date.now();
          const sold7d = new Map<string, number>();
          const sold30d = new Map<string, number>();
          for (const row of (saleItems ?? []) as Array<Record<string, unknown>>) {
            const saleMeta = row.sales as { sold_at?: string; status?: string } | null;
            if (saleMeta?.status === "refunded") continue;
            const pid = String(row.product_id);
            const qty = Number(row.quantity ?? 0);
            sold30d.set(pid, (sold30d.get(pid) ?? 0) + qty);
            if (
              saleMeta?.sold_at &&
              nowMs - new Date(saleMeta.sold_at).getTime() <= 7 * 86400000
            ) {
              sold7d.set(pid, (sold7d.get(pid) ?? 0) + qty);
            }
          }

          const coveredProductIds = new Set<string>();
          for (const po of (openPos ?? []) as Array<Record<string, unknown>>) {
            const poItems =
              (po.purchase_order_items as Array<{ product_id: string }>) ?? [];
            for (const it of poItems) coveredProductIds.add(String(it.product_id));
          }

          const forecasts = (products ?? []).map((p: Record<string, unknown>) => {
            const invArr =
              (p.inventory as Array<{ quantity_on_hand: number }>) ?? [];
            const stock = Number(invArr[0]?.quantity_on_hand ?? 0);
            const avg7 = (sold7d.get(String(p.id)) ?? 0) / 7;
            const avg30 = (sold30d.get(String(p.id)) ?? 0) / 30;
            const avgDaily = Number((avg7 * 0.6 + avg30 * 0.4).toFixed(2));
            const projected = Math.ceil(avgDaily * horizon);
            const safety = Math.ceil(Number(p.min_stock_threshold ?? 0));
            const shortage = Math.max(0, projected + safety - stock);
            const daysOfCover =
              avgDaily > 0 ? Number((stock / avgDaily).toFixed(1)) : 99;
            return {
              product_id: p.id,
              sku: p.sku,
              name: p.name,
              unit: p.unit,
              stock_on_hand: stock,
              avg_daily_demand: avgDaily,
              days_of_cover: daysOfCover,
              projected_demand: projected,
              safety_buffer: safety,
              recommended_order_qty: shortage,
              already_covered_by_open_po: coveredProductIds.has(String(p.id)),
            };
          });

          const allShortages = forecasts.filter((f) => f.recommended_order_qty > 0);
          const actionable = allShortages.filter((f) => !f.already_covered_by_open_po);
          const skipped = allShortages.filter((f) => f.already_covered_by_open_po);

          output = {
            horizon_days: horizon,
            method: "weighted_60pct_7d_40pct_30d",
            actionable_shortages: actionable,
            skipped_covered_skus: skipped.map((s) => s.sku),
            overstock_skus: forecasts
              .filter((f) => f.days_of_cover > 45)
              .map((f) => ({ sku: f.sku, name: f.name, stock: f.stock_on_hand })),
          };
        } else if (toolName === "get_suppliers" || toolName === "search_suppliers") {
          const { data, error } = await supabase
            .from("suppliers")
            .select(
              "id, name, city, payment_terms, delivery_lead_days, on_time_rate, fill_rate, channel_type, supplier_products(product_id, unit_price, min_order_qty, lead_time_days)"
            )
            .eq("business_id", body.business_id);
          if (error) throw error;
          output = { suppliers: data ?? [] };
        } else if (toolName === "compare_quotations") {
          const [{ data: suppliers }, { data: catalog }, { data: quotes }, { data: products }] =
            await Promise.all([
              supabase.from("suppliers").select("*").eq("business_id", body.business_id),
              supabase
                .from("supplier_products")
                .select("*")
                .eq("business_id", body.business_id)
                .eq("is_available", true),
              supabase
                .from("quotations")
                .select("*")
                .eq("business_id", body.business_id)
                .in("status", ["received", "selected"]),
              supabase
                .from("products")
                .select("id, sku, name, unit")
                .eq("business_id", body.business_id),
            ]);

          const reqIds = Array.isArray(args.product_ids)
            ? new Set(args.product_ids.map(String))
            : null;
          const targetProds = (products ?? []).filter(
            (p) => !reqIds || reqIds.has(String(p.id))
          );

          const comparisons = targetProds
            .map((prod) => {
              const opts = (suppliers ?? [])
                .map((sup) => {
                  const q = (quotes ?? []).find(
                    (x) => x.product_id === prod.id && x.supplier_id === sup.id
                  );
                  const c = (catalog ?? []).find(
                    (x) => x.product_id === prod.id && x.supplier_id === sup.id
                  );
                  if (!q && !c) return null;
                  return {
                    supplier_id: sup.id,
                    supplier_name: sup.name,
                    unit_price: Number(q ? q.quoted_unit_price : c.unit_price),
                    min_order_qty: Number(c?.min_order_qty ?? 1),
                    delivery_days: Number(
                      q ? q.delivery_days : c?.lead_time_days ?? sup.delivery_lead_days
                    ),
                    on_time_rate: Number(sup.on_time_rate ?? 95),
                    fill_rate: Number(sup.fill_rate ?? 97),
                    source: q ? "quotation" : "catalog",
                    score: 0,
                  };
                })
                .filter(Boolean) as Array<{
                supplier_id: string;
                supplier_name: string;
                unit_price: number;
                min_order_qty: number;
                delivery_days: number;
                on_time_rate: number;
                fill_rate: number;
                source: string;
                score: number;
              }>;

              if (opts.length === 0) return null;
              const minPrice = Math.min(...opts.map((o) => o.unit_price));
              const minLead = Math.min(...opts.map((o) => Math.max(1, o.delivery_days)));
              for (const o of opts) {
                const pScore = (minPrice / Math.max(1, o.unit_price)) * 50;
                const sScore = (minLead / Math.max(1, o.delivery_days)) * 25;
                const rScore = ((o.on_time_rate * 0.6 + o.fill_rate * 0.4) / 100) * 25;
                o.score = Number((pScore + sScore + rScore).toFixed(1));
              }
              opts.sort((a, b) => b.score - a.score);
              return {
                product_id: prod.id,
                sku: prod.sku,
                product_name: prod.name,
                winner: opts[0],
                alternatives: opts.slice(1),
              };
            })
            .filter(Boolean);

          output = {
            weights: { price: 0.5, speed: 0.25, reliability: 0.25 },
            comparisons,
          };
        } else if (toolName === "create_purchase_order") {
          const supplierId = String(args.supplier_id);
          const items =
            (args.items as Array<{
              product_id: string;
              quantity: number;
              unit_price: number;
            }>) ?? [];

          if (!supplierId || items.length === 0) {
            throw new Error("supplier_id and non-empty items array are required");
          }

          const { data: supplier } = await supabase
            .from("suppliers")
            .select("id, name, delivery_lead_days")
            .eq("id", supplierId)
            .eq("business_id", body.business_id)
            .single();

          if (!supplier) {
            throw new Error(`Supplier ${supplierId} not found in business`);
          }

          // Server-side duplicate PO guard: filter out SKUs already covered by an open PO
          const { data: openPos } = await supabase
            .from("purchase_orders")
            .select("po_number, purchase_order_items(product_id)")
            .eq("business_id", body.business_id)
            .in("status", ["draft", "pending_approval", "submitted"]);

          const coveredIds = new Set<string>();
          for (const op of (openPos ?? []) as Array<Record<string, unknown>>) {
            const lines = (op.purchase_order_items as Array<{ product_id: string }>) ?? [];
            for (const l of lines) coveredIds.add(String(l.product_id));
          }

          const filteredItems = items.filter((it) => !coveredIds.has(String(it.product_id)));
          const skippedCount = items.length - filteredItems.length;
          if (filteredItems.length === 0) {
            output = {
              skipped: true,
              reason: "Seluruh produk pada permintaan ini sudah tercakup dalam Purchase Order aktif atau menunggu persetujuan Owner (proteksi idempotensi).",
            };
          } else {
          const totalAmount = filteredItems.reduce(
            (acc, it) => acc + Number(it.quantity) * Number(it.unit_price),
            0
          );
          const poNumber = `PO-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          const expectedDate = new Date(
            Date.now() + Number(supplier.delivery_lead_days ?? 2) * 86400000
          )
            .toISOString()
            .slice(0, 10);

          const { data: po, error: poErr } = await supabase
            .from("purchase_orders")
            .insert({
              business_id: body.business_id,
              po_number: poNumber,
              supplier_id: supplierId,
              status: "pending_approval",
              total_amount: totalAmount,
              expected_delivery_date: expectedDate,
              idempotency_key: `IDEM-${task.id}-${supplierId}-${crypto.randomUUID().slice(0, 6)}`,
              created_by_agent_task_id: task.id,
              notes: String(
                args.notes ??
                  "Disiapkan otomatis oleh Keloola AI Agent (Gemini 3.5 Flash-Lite)"
              ),
            })
            .select()
            .single();
          if (poErr) throw poErr;

          await supabase.from("purchase_order_items").insert(
            filteredItems.map((it) => ({
              business_id: body.business_id,
              purchase_order_id: po.id,
              product_id: it.product_id,
              quantity_ordered: Number(it.quantity),
              unit_price: Number(it.unit_price),
              subtotal: Number(it.quantity) * Number(it.unit_price),
            }))
          );

          const snapshot = {
            poId: po.id,
            poNumber,
            supplierId,
            supplierName: supplier.name,
            totalAmount,
            expectedDeliveryDate: expectedDate,
            items: filteredItems,
          };
          const payloadHash = await sha256Hex(JSON.stringify(snapshot));
          const expiryMin = Number(biz?.approval_expiry_minutes ?? 120);
          const expiresAt = new Date(Date.now() + expiryMin * 60000).toISOString();

          const { data: approval } = await supabase
            .from("approvals")
            .insert({
              business_id: body.business_id,
              task_id: task.id,
              action_type: "submit_purchase_order",
              title: `Kirim Purchase Order ${poNumber}`,
              summary: `Draft PO (${filteredItems.length} item) ke ${supplier.name} senilai Rp ${totalAmount.toLocaleString("id-ID")}. Estimasi tiba ${supplier.delivery_lead_days} hari.`,
              target_entity_id: po.id,
              supplier_name: supplier.name,
              amount: totalAmount,
              payload_snapshot: snapshot,
              payload_hash: payloadHash,
              status: "pending",
              expires_at: expiresAt,
            })
            .select()
            .single();

          if (approval?.id) createdApprovalIds.push(String(approval.id));

          status = "blocked_for_approval";
          output = {
            purchase_order: {
              id: po.id,
              po_number: poNumber,
              total_amount: totalAmount,
              supplier_name: supplier.name,
            },
            skipped_duplicate_items: skippedCount,
            approval_id: approval?.id ?? null,
            payload_hash: payloadHash,
            requires_human_approval: true,
          };
          }
        } else if (toolName === "get_order_status") {
          const { data, error } = await supabase
            .from("purchase_orders")
            .select(
              "id, po_number, status, total_amount, expected_delivery_date, shipment_tracking_code, suppliers(name)"
            )
            .eq("business_id", body.business_id)
            .order("created_at", { ascending: false })
            .limit(15);
          if (error) throw error;
          output = { orders: data ?? [] };
        } else if (toolName === "generate_financial_report") {
          const [
            { data: sales },
            { data: expenses },
            { data: payments },
            { data: pos },
            { data: inv },
          ] = await Promise.all([
            supabase
              .from("sales")
              .select("total_revenue, total_cogs, status")
              .eq("business_id", body.business_id),
            supabase
              .from("expenses")
              .select("amount, reference_po_id")
              .eq("business_id", body.business_id),
            supabase
              .from("payments")
              .select("amount, status")
              .eq("business_id", body.business_id),
            supabase
              .from("purchase_orders")
              .select("total_amount, status")
              .eq("business_id", body.business_id),
            supabase
              .from("products")
              .select("purchase_price, inventory(quantity_on_hand)")
              .eq("business_id", body.business_id),
          ]);

          const completedSales = (sales ?? []).filter((s) => s.status !== "refunded");
          const revenue = completedSales.reduce(
            (a, s) => a + Number(s.total_revenue ?? 0),
            0
          );
          const cogs = completedSales.reduce(
            (a, s) => a + Number(s.total_cogs ?? 0),
            0
          );
          const grossProfit = revenue - cogs;
          const opex = (expenses ?? [])
            .filter((e) => !e.reference_po_id)
            .reduce((a, e) => a + Number(e.amount ?? 0), 0);
          const netProfit = grossProfit - opex;
          const paidSupplier = (payments ?? [])
            .filter((p) => p.status === "confirmed")
            .reduce((a, p) => a + Number(p.amount ?? 0), 0);
          const committedPo = (pos ?? [])
            .filter((p) =>
              ["submitted", "partially_received", "received"].includes(String(p.status))
            )
            .reduce((a, p) => a + Number(p.total_amount ?? 0), 0);
          const inventoryValue = (inv ?? []).reduce(
            (acc: number, row: Record<string, unknown>) => {
              const arr =
                (row.inventory as Array<{ quantity_on_hand: number }>) ?? [];
              return (
                acc +
                Number(row.purchase_price ?? 0) *
                  Number(arr[0]?.quantity_on_hand ?? 0)
              );
            },
            0
          );

          output = {
            revenue,
            cogs,
            gross_profit: grossProfit,
            operating_expenses: opex,
            net_profit: netProfit,
            net_cash_flow: revenue - (opex + paidSupplier),
            inventory_value: inventoryValue,
            accounts_payable: Math.max(0, committedPo - paidSupplier),
          };
        } else {
          throw new Error(`Unsupported tool: ${toolName}`);
        }
      } catch (err) {
        status = "error";
        errorMessage = err instanceof Error ? err.message : String(err);
        output = { error: errorMessage };
      }

      const durationMs = Math.max(1, Math.round(performance.now() - start));
      const { data: logRow } = await supabase
        .from("agent_tool_logs")
        .insert({
          business_id: body.business_id,
          task_id: task.id,
          tool_name: toolName,
          input_payload: args,
          output_payload: output,
          status,
          duration_ms: durationMs,
          error_message: errorMessage,
        })
        .select("id")
        .single();

      planSteps.push({
        id: `st-${planSteps.length + 1}`,
        title: TOOL_LABELS[toolName] ?? `Menjalankan tool ${toolName}`,
        toolName,
        toolLogId: logRow?.id ? String(logRow.id) : undefined,
        status:
          status === "blocked_for_approval"
            ? "awaiting_approval"
            : status === "error"
              ? "failed"
              : "completed",
        durationMs,
        detail: errorMessage ?? summarizeStepDetail(toolName, output),
      });

      return { status, output };
    }

    let finalSummary = "";
    let awaitingApproval = false;
    let usedGemini = false;
    let geminiErrorNote: string | null = null;

    if (geminiApiKey) {
      try {
const systemInstruction = `Kamu adalah Keloola AI Agent untuk operasional bisnis UMKM "${biz?.name ?? "UMKM"}" (mata uang IDR).
Aturan ketat:
1. Jika pengguna hanya menyapa pertama kali (mis. "halo", "selamat siang") tanpa konteks sebelumnya, jawab ramah, singkat, dan sebutkan 3-4 aksi operasional nyata yang bisa kamu bantu (cek stok kritis, restock & bandingkan supplier, laporan laba rugi, lacak PO) tanpa memanggil tool yang tidak perlu.
2. Jika pengguna memberi balasan singkat lanjutan seperti "iya", "ya", "oke", "boleh", "lanjut", "gas", atau "setuju", WAJIB baca riwayat percakapan sebelumnya, pahami tawaran terakhir yang kamu berikan, dan LANGSUNG eksekusi tools yang relevan (mis. jika sebelumnya menawarkan hitung restock & bandingkan supplier, langsung jalankan calculate_demand -> compare_quotations -> create_purchase_order). DILARANG mengulang salam pembuka.
3. Jika pengguna menanyakan data bisnis atau memberi tugas operasional, SELALU gunakan tools yang tersedia untuk membaca data nyata dari database. Dilarang mengarang angka stok, harga, atau keuangan.
4. Untuk tugas pengadaan/restock: panggil get_inventory -> calculate_demand -> compare_quotations -> lalu panggil create_purchase_order untuk setiap supplier pemenang (hanya untuk actionable_shortages yang belum tercakup PO aktif).
5. Gunakan product_id, supplier_id, dan unit_price PERSIS seperti yang dikembalikan tools, dan pastikan quantity >= min_order_qty supplier.
6. Jangan pernah mengklaim Purchase Order sudah terkirim — selalu jelaskan bahwa draft PO berhenti menunggu persetujuan pemilik.
7. Jawab dalam Bahasa Indonesia yang ringkas, rapi, berbasis angka nyata, dengan hierarki visual Markdown terstruktur:
   - Gunakan "1. **Nama Produk / Supplier**" sebagai judul tiap entri utama.
   - Gunakan sub-bullet "- Label: **Nilai**" di bawahnya untuk rincian (mis. "- Lead time: **2 hari**"). DILARANG mencampur judul dan detail dalam satu daftar bullet datar.
   - Gunakan "### Judul Bagian" hanya jika memisahkan bagian besar (mis. Ringkasan PO).
   - Gunakan "> **Catatan:** ..." untuk peringatan penting atau status persetujuan pemilik.`;

        const priorHistory = Array.isArray(body.conversation_history)
          ? body.conversation_history
              .filter(
                (m) =>
                  m &&
                  (m.role === "user" || m.role === "model") &&
                  typeof m.text === "string" &&
                  m.text.trim().length > 0
              )
              .slice(-6)
              .map((m) => ({
                role: m.role,
                parts: [{ text: m.text.trim().slice(0, 2000) }],
              }))
          : [];

        const contents: Array<Record<string, unknown>> = [
          ...priorHistory,
          {
            role: "user",
            parts: [{ text: body.instruction }],
          },
        ];

        for (let turn = 0; turn < 8; turn++) {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent?key=${geminiApiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents,
                tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
              }),
            }
          );

          if (!res.ok) {
            throw new Error(
              `Gemini API HTTP ${res.status}: ${(await res.text()).slice(0, 220)}`
            );
          }

          usedGemini = true;
          const json = await res.json();
          const parts = (json?.candidates?.[0]?.content?.parts ?? []) as Array<
            Record<string, unknown>
          >;
          const functionCalls = parts.filter((p) => p.functionCall);

          if (functionCalls.length === 0) {
            finalSummary = parts
              .map((p) => (typeof p.text === "string" ? p.text : ""))
              .join("\n")
              .trim();
            break;
          }

          // Pass exact model parts verbatim (preserves Gemini 3.x thoughtSignature!)
          contents.push({ role: "model", parts });
          const toolResponseParts: Array<Record<string, unknown>> = [];

          for (const fcPart of functionCalls) {
            const fc = fcPart.functionCall as {
              id?: string;
              name: string;
              args?: Record<string, unknown>;
            };
            const result = await executeTool(fc.name, fc.args ?? {});
            if (result.status === "blocked_for_approval") {
              awaitingApproval = true;
            }
            toolResponseParts.push({
              functionResponse: {
                ...(fc.id ? { id: fc.id } : {}),
                name: fc.name,
                response: result.output,
              },
            });
          }

          contents.push({ role: "user", parts: toolResponseParts });
        }
      } catch (err) {
        geminiErrorNote = err instanceof Error ? err.message : String(err);
      }
    }

    // Deterministic fallback ONLY if Gemini was not used or failed without producing a response
    if (!usedGemini || (!finalSummary && planSteps.length === 0)) {
      await executeTool("get_inventory", {});
      await executeTool("get_sales_history", { days: 30 });
      const demand = await executeTool("calculate_demand", {
        horizon_days: body.horizon_days ?? 10,
      });
      await executeTool("compare_quotations", {});
      const actionable = (demand.output.actionable_shortages as unknown[]) ?? [];
      finalSummary = `Analisis deterministik selesai untuk horizon ${body.horizon_days ?? 10} hari. Ditemukan ${actionable.length} SKU memerlukan restock.${geminiErrorNote ? ` (Fallback aktif: ${geminiErrorNote})` : ""}`;
    }

    const finalStatus = awaitingApproval ? "awaiting_approval" : "completed";
    const summaryText =
      finalSummary ||
      (awaitingApproval
        ? `${createdApprovalIds.length} draft PO siap ditinjau dan disetujui Owner.`
        : "Misi operasional berhasil diselesaikan oleh Keloola AI Agent.");

    const mergedPlanSteps: PlanStepRecord[] = isContinuation
      ? [
          ...existingSteps,
          ...planSteps,
          {
            id: `msg-a-${Date.now()}`,
            entryType: "assistant_message",
            title: "Balasan Keloola AI Agent",
            status: "completed",
            durationMs: 0,
            detail: summaryText,
            createdAt: new Date().toISOString(),
          },
        ]
      : planSteps;

    await supabase
      .from("agent_tasks")
      .update({
        status: finalStatus,
        plan_steps: mergedPlanSteps,
        summary: summaryText,
        error_message: geminiErrorNote,
        completed_at: awaitingApproval ? null : new Date().toISOString(),
      })
      .eq("id", String(task.id));

    await supabase.from("notifications").insert({
      business_id: body.business_id,
      type: awaitingApproval ? "approval_required" : "agent_completed",
      title: awaitingApproval
        ? `${createdApprovalIds.length} Persetujuan Baru dari AI Agent`
        : "Misi AI Agent Selesai",
      message: summaryText.slice(0, 200),
      severity: awaitingApproval ? "warning" : "success",
      is_read: false,
    });

    return new Response(
      JSON.stringify({
        task_id: task.id,
        status: finalStatus,
        model_used: usedGemini ? activeModel : "deterministic-fallback",
        used_gemini: usedGemini,
        steps_count: planSteps.length,
        approvals_created: createdApprovalIds.length,
        summary: summaryText,
        warning: geminiErrorNote,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Internal Server Error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
