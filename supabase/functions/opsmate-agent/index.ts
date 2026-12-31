// Supabase Edge Function: opsmate-agent
// Server-side Google Gemini Function-Calling Orchestrator with strict business scoping,
// deterministic backend tools, audit logging, and Human-in-the-Loop approval binding.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AgentRequest {
  business_id: string;
  instruction: string;
  horizon_days?: number;
}

const TOOL_DECLARATIONS = [
  { name: "get_inventory", description: "Retrieve current inventory levels, min thresholds, and valuation for the business.", parameters: { type: "OBJECT", properties: {} } },
  { name: "get_sales_history", description: "Retrieve recent historical sales transactions and product velocities.", parameters: { type: "OBJECT", properties: { days: { type: "NUMBER" } } } },
  { name: "calculate_demand", description: "Deterministically calculate projected demand, stockouts, and replenishment quantities for target horizon days.", parameters: { type: "OBJECT", properties: { horizon_days: { type: "NUMBER" } }, required: ["horizon_days"] } },
  { name: "get_suppliers", description: "Retrieve registered suppliers and their product catalogs.", parameters: { type: "OBJECT", properties: {} } },
  { name: "search_suppliers", description: "Discover matching suppliers for specific shortage product IDs.", parameters: { type: "OBJECT", properties: { product_ids: { type: "ARRAY", items: { type: "STRING" } } } } },
  { name: "get_quotations", description: "Retrieve active supplier quotations.", parameters: { type: "OBJECT", properties: {} } },
  { name: "compare_quotations", description: "Compare quotations by unit price, MOQ, delivery days, and reliability score.", parameters: { type: "OBJECT", properties: { product_id: { type: "STRING" } } } },
  { name: "create_purchase_order", description: "Create a draft purchase order and prepare a Human-in-the-Loop approval request.", parameters: { type: "OBJECT", properties: { supplier_id: { type: "STRING" }, items: { type: "ARRAY", items: { type: "OBJECT", properties: { product_id: { type: "STRING" }, quantity: { type: "NUMBER" }, unit_price: { type: "NUMBER" } } } }, notes: { type: "STRING" } }, required: ["supplier_id", "items"] } },
  { name: "get_order_status", description: "Retrieve status of active purchase orders.", parameters: { type: "OBJECT", properties: {} } },
  { name: "generate_financial_report", description: "Deterministically calculate revenue, COGS, gross profit, operating expenses, net profit, and cash flow.", parameters: { type: "OBJECT", properties: {} } },
];

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16).toUpperCase();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), { status: 401, headers: corsHeaders });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const geminiModel = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Invalid session token" }), { status: 401, headers: corsHeaders });
    }

    const body: AgentRequest = await req.json();
    if (!body.business_id || !body.instruction) {
      return new Response(JSON.stringify({ error: "business_id and instruction are required" }), { status: 400, headers: corsHeaders });
    }

    // Verify membership via RLS-enforced query
    const { data: membership, error: memberErr } = await supabase
      .from("business_members")
      .select("role")
      .eq("business_id", body.business_id)
      .eq("user_id", user.id)
      .single();

    if (memberErr || !membership) {
      return new Response(JSON.stringify({ error: "Forbidden: not a member of this business" }), { status: 403, headers: corsHeaders });
    }

    // Create task record
    const { data: task, error: taskErr } = await supabase
      .from("agent_tasks")
      .insert({
        business_id: body.business_id,
        created_by: user.id,
        instruction: body.instruction,
        status: "running",
        model_used: geminiApiKey ? geminiModel : "deterministic-fallback",
      })
      .select()
      .single();

    if (taskErr || !task) {
      throw new Error(taskErr?.message ?? "Failed to initialize agent task");
    }

    // Controlled tool executor scoped strictly to body.business_id
    async function executeTool(toolName: string, args: Record<string, unknown>) {
      const start = performance.now();
      let output: unknown = {};
      let status: "success" | "error" | "blocked_for_approval" = "success";
      let errorMessage: string | null = null;

      try {
        if (toolName === "get_inventory") {
          const { data, error } = await supabase
            .from("products")
            .select("id, sku, name, unit, min_stock_threshold, purchase_price, selling_price, inventory(quantity_on_hand)")
            .eq("business_id", body.business_id);
          if (error) throw error;
          output = { count: data?.length ?? 0, items: data ?? [] };
        } else if (toolName === "get_sales_history") {
          const days = Number(args.days ?? 30);
          const since = new Date(Date.now() - days * 86400000).toISOString();
          const { data, error } = await supabase
            .from("sales")
            .select("id, invoice_number, total_revenue, total_cogs, sold_at, sale_items(product_id, quantity, subtotal)")
            .eq("business_id", body.business_id)
            .gte("sold_at", since);
          if (error) throw error;
          output = { window_days: days, transactions: data?.length ?? 0, sales: data ?? [] };
        } else if (toolName === "calculate_demand") {
          const horizon = Number(args.horizon_days ?? body.horizon_days ?? 10);
          const { data: products } = await supabase
            .from("products")
            .select("id, sku, name, unit, min_stock_threshold, purchase_price, inventory(quantity_on_hand)")
            .eq("business_id", body.business_id);
          const since = new Date(Date.now() - 30 * 86400000).toISOString();
          const { data: saleItems } = await supabase
            .from("sale_items")
            .select("product_id, quantity, sales!inner(sold_at, status)")
            .eq("business_id", body.business_id)
            .gte("sales.sold_at", since);

          const soldMap = new Map<string, number>();
          for (const row of saleItems ?? []) {
            soldMap.set(row.product_id, (soldMap.get(row.product_id) ?? 0) + Number(row.quantity));
          }

          const forecasts = (products ?? []).map((p: Record<string, unknown>) => {
            const invArr = (p.inventory as Array<{ quantity_on_hand: number }>) ?? [];
            const stock = Number(invArr[0]?.quantity_on_hand ?? 0);
            const total30d = soldMap.get(String(p.id)) ?? 0;
            const avgDaily = Number((total30d / 30).toFixed(2));
            const projected = Math.ceil(avgDaily * horizon);
            const safety = Math.ceil(Number(p.min_stock_threshold ?? 0));
            const shortage = Math.max(0, projected + safety - stock);
            return {
              product_id: p.id,
              sku: p.sku,
              name: p.name,
              stock_on_hand: stock,
              avg_daily_sales: avgDaily,
              projected_demand: projected,
              safety_buffer: safety,
              recommended_order_qty: shortage,
            };
          });
          output = { horizon_days: horizon, shortages: forecasts.filter((f) => f.recommended_order_qty > 0), all: forecasts };
        } else if (toolName === "get_suppliers" || toolName === "search_suppliers") {
          const { data, error } = await supabase
            .from("suppliers")
            .select("*, supplier_products(*)")
            .eq("business_id", body.business_id);
          if (error) throw error;
          output = { suppliers: data ?? [] };
        } else if (toolName === "get_quotations" || toolName === "compare_quotations") {
          const { data, error } = await supabase
            .from("quotations")
            .select("*, suppliers(name, delivery_lead_days, on_time_rate)")
            .eq("business_id", body.business_id);
          if (error) throw error;
          output = { quotations: data ?? [] };
        } else if (toolName === "create_purchase_order") {
          const supplierId = String(args.supplier_id);
          const items = (args.items as Array<{ product_id: string; quantity: number; unit_price: number }>) ?? [];
          const totalAmount = items.reduce((acc, it) => acc + Number(it.quantity) * Number(it.unit_price), 0);
          const poNumber = `PO-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

          const { data: supplier } = await supabase
            .from("suppliers")
            .select("name, delivery_lead_days")
            .eq("id", supplierId)
            .eq("business_id", body.business_id)
            .single();

          const { data: po, error: poErr } = await supabase
            .from("purchase_orders")
            .insert({
              business_id: body.business_id,
              po_number: poNumber,
              supplier_id: supplierId,
              status: "pending_approval",
              total_amount: totalAmount,
              created_by_agent_task_id: task.id,
              notes: String(args.notes ?? "Disiapkan otomatis oleh Keloola AI Agent"),
            })
            .select()
            .single();
          if (poErr) throw poErr;

          if (items.length > 0) {
            await supabase.from("purchase_order_items").insert(
              items.map((it) => ({
                business_id: body.business_id,
                purchase_order_id: po.id,
                product_id: it.product_id,
                quantity_ordered: it.quantity,
                unit_price: it.unit_price,
                subtotal: Number(it.quantity) * Number(it.unit_price),
              }))
            );
          }

          const snapshot = { po_id: po.id, po_number: poNumber, supplier_id: supplierId, supplier_name: supplier?.name ?? "Supplier", total_amount: totalAmount, items };
          const payloadHash = await sha256Hex(JSON.stringify(snapshot));
          const expiresAt = new Date(Date.now() + 120 * 60 * 1000).toISOString();

          const { data: approval } = await supabase
            .from("approvals")
            .insert({
              business_id: body.business_id,
              task_id: task.id,
              action_type: "submit_purchase_order",
              title: `Persetujuan Kirim ${poNumber}`,
              summary: `Draft PO untuk ${supplier?.name ?? "Supplier"} senilai Rp ${totalAmount.toLocaleString("id-ID")} menunggu otorisasi Owner.`,
              target_entity_id: po.id,
              supplier_name: supplier?.name ?? "Supplier",
              amount: totalAmount,
              payload_snapshot: snapshot,
              payload_hash: payloadHash,
              status: "pending",
              expires_at: expiresAt,
            })
            .select()
            .single();

          status = "blocked_for_approval";
          output = { purchase_order: po, approval };
        } else if (toolName === "get_order_status") {
          const { data, error } = await supabase
            .from("purchase_orders")
            .select("id, po_number, status, total_amount, expected_delivery_date, suppliers(name)")
            .eq("business_id", body.business_id)
            .order("created_at", { ascending: false })
            .limit(15);
          if (error) throw error;
          output = { orders: data ?? [] };
        } else if (toolName === "generate_financial_report") {
          const [{ data: sales }, { data: expenses }] = await Promise.all([
            supabase.from("sales").select("total_revenue, total_cogs, status").eq("business_id", body.business_id),
            supabase.from("expenses").select("amount").eq("business_id", body.business_id),
          ]);
          const revenue = (sales ?? []).filter((s) => s.status === "completed").reduce((a, s) => a + Number(s.total_revenue), 0);
          const cogs = (sales ?? []).filter((s) => s.status === "completed").reduce((a, s) => a + Number(s.total_cogs), 0);
          const opex = (expenses ?? []).reduce((a, e) => a + Number(e.amount), 0);
          output = { revenue, cogs, gross_profit: revenue - cogs, operating_expenses: opex, net_profit: revenue - cogs - opex };
        } else {
          throw new Error(`Unsupported tool: ${toolName}`);
        }
      } catch (err) {
        status = "error";
        errorMessage = err instanceof Error ? err.message : String(err);
        output = { error: errorMessage };
      }

      const durationMs = Math.round(performance.now() - start);
      await supabase.from("agent_tool_logs").insert({
        business_id: body.business_id,
        task_id: task.id,
        tool_name: toolName,
        input_payload: args,
        output_payload: output,
        status,
        duration_ms: durationMs,
        error_message: errorMessage,
      });

      return { status, output };
    }

    // If GEMINI_API_KEY is configured, invoke Gemini Function Calling loop (max 6 turns)
    let finalSummary = "";
    let awaitingApproval = false;

    if (geminiApiKey) {
      try {
        const contents: Array<Record<string, unknown>> = [
          { role: "user", parts: [{ text: `Kamu adalah Keloola AI Agent operasional bisnis UMKM Indonesia. Gunakan tools yang tersedia untuk menganalisis data nyata. Jangan pernah mengklaim PO sudah terkirim sebelum disetujui manusia. Instruksi pengguna: ${body.instruction}` }] },
        ];

        for (let turn = 0; turn < 6; turn++) {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents,
                tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
              }),
            }
          );

          if (!res.ok) {
            throw new Error(`Gemini API HTTP ${res.status}: ${await res.text()}`);
          }

          const json = await res.json();
          const parts = json?.candidates?.[0]?.content?.parts ?? [];
          const functionCalls = parts.filter((p: Record<string, unknown>) => p.functionCall);

          if (functionCalls.length === 0) {
            finalSummary = parts.map((p: Record<string, unknown>) => p.text ?? "").join("\n").trim();
            break;
          }

          contents.push({ role: "model", parts });
          const toolResponseParts: Array<Record<string, unknown>> = [];

          for (const fcPart of functionCalls) {
            const fc = fcPart.functionCall as { name: string; args?: Record<string, unknown> };
            const result = await executeTool(fc.name, fc.args ?? {});
            if (result.status === "blocked_for_approval") awaitingApproval = true;
            toolResponseParts.push({
              functionResponse: { name: fc.name, response: result.output },
            });
          }
          contents.push({ role: "user", parts: toolResponseParts });
        }
      } catch (_geminiErr) {
        // Resilient deterministic fallback if Gemini model/quota temporarily unavailable
        await executeTool("get_inventory", {});
        await executeTool("get_sales_history", { days: 30 });
        const demand = await executeTool("calculate_demand", { horizon_days: body.horizon_days ?? 10 });
        await executeTool("get_suppliers", {});
        finalSummary = `Analisis deterministik selesai untuk horizon ${body.horizon_days ?? 10} hari. Ditemukan ${((demand.output as { shortages?: unknown[] }).shortages ?? []).length} produk memerlukan restock.`;
      }
    } else {
      // Deterministic tool pipeline fallback when GEMINI_API_KEY secret is not yet set
      await executeTool("get_inventory", {});
      await executeTool("get_sales_history", { days: 30 });
      const demand = await executeTool("calculate_demand", { horizon_days: body.horizon_days ?? 10 });
      await executeTool("get_suppliers", {});
      finalSummary = `Analisis selesai untuk horizon ${body.horizon_days ?? 10} hari. Ditemukan ${((demand.output as { shortages?: unknown[] }).shortages ?? []).length} produk memerlukan restock.`;
    }

    const finalStatus = awaitingApproval ? "awaiting_approval" : "completed";
    await supabase
      .from("agent_tasks")
      .update({
        status: finalStatus,
        summary: finalSummary || "Tugas operasional selesai diproses.",
        completed_at: awaitingApproval ? null : new Date().toISOString(),
      })
      .eq("id", task.id);

    return new Response(
      JSON.stringify({ task_id: task.id, status: finalStatus, summary: finalSummary }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Internal Server Error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
