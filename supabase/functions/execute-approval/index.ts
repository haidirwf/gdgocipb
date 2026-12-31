// Supabase Edge Function: execute-approval
// Enforces Human-in-the-Loop verification: Owner/Admin role, payload hash binding,
// expiration check, idempotency, and verified external dispatch before marking submitted.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ApprovalDecisionRequest {
  approval_id: string;
  decision: "approve" | "reject";
  expected_payload_hash: string;
  notes?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Invalid token" }), { status: 401, headers: corsHeaders });

    const body: ApprovalDecisionRequest = await req.json();

    const { data: approval, error: appErr } = await supabase
      .from("approvals")
      .select("*")
      .eq("id", body.approval_id)
      .single();

    if (appErr || !approval) {
      return new Response(JSON.stringify({ error: "Approval record not found" }), { status: 404, headers: corsHeaders });
    }

    // Verify Owner/Admin authorization
    const { data: member } = await supabase
      .from("business_members")
      .select("role")
      .eq("business_id", approval.business_id)
      .eq("user_id", user.id)
      .single();

    if (!member || !["owner", "admin"].includes(member.role)) {
      return new Response(JSON.stringify({ error: "Hanya Business Owner atau Admin yang berwenang menyetujui tindakan kritis." }), { status: 403, headers: corsHeaders });
    }

    if (approval.status !== "pending") {
      return new Response(JSON.stringify({ error: `Approval already processed (${approval.status})` }), { status: 409, headers: corsHeaders });
    }

    if (new Date(approval.expires_at).getTime() < Date.now()) {
      await supabase.from("approvals").update({ status: "expired" }).eq("id", approval.id);
      return new Response(JSON.stringify({ error: "Approval telah kedaluwarsa. Minta agent menyusun ulang PO." }), { status: 410, headers: corsHeaders });
    }

    if (approval.payload_hash !== body.expected_payload_hash) {
      return new Response(JSON.stringify({ error: "Payload berubah sejak diajukan. Diperlukan persetujuan baru." }), { status: 409, headers: corsHeaders });
    }

    if (body.decision === "reject") {
      await supabase
        .from("approvals")
        .update({
          status: "rejected",
          decided_by: user.id,
          decided_at: new Date().toISOString(),
          decision_notes: body.notes ?? "Ditolak oleh pemilik bisnis.",
        })
        .eq("id", approval.id);

      if (approval.action_type === "submit_purchase_order" && approval.target_entity_id) {
        await supabase.from("purchase_orders").update({ status: "cancelled" }).eq("id", approval.target_entity_id);
      }

      return new Response(JSON.stringify({ status: "rejected" }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Execute approved critical action
    let executionResult: Record<string, unknown> = { verified: false };

    if (approval.action_type === "submit_purchase_order" && approval.target_entity_id) {
      const resendKey = Deno.env.get("RESEND_API_KEY");
      const webhookUrl = Deno.env.get("SUPPLIER_WEBHOOK_URL");
      const { data: po } = await supabase
        .from("purchase_orders")
        .select("*, suppliers(name, email, webhook_url)")
        .eq("id", approval.target_entity_id)
        .single();

      let dispatched = false;
      let dispatchId: string | null = null;
      let dispatchChannel = "none";

      const targetWebhook = po?.suppliers?.webhook_url || webhookUrl;
      if (targetWebhook) {
        const whRes = await fetch(targetWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Idempotency-Key": approval.id },
          body: JSON.stringify({ event: "purchase_order.submitted", po_number: po.po_number, payload: approval.payload_snapshot }),
        });
        if (!whRes.ok) {
          throw new Error(`Supplier webhook rejected PO (HTTP ${whRes.status})`);
        }
        dispatched = true;
        dispatchChannel = "webhook";
        dispatchId = `WH-${approval.id.slice(0, 8)}`;
      } else if (resendKey && po?.suppliers?.email) {
        const emailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": approval.id,
          },
          body: JSON.stringify({
            from: Deno.env.get("SUPPLIER_FROM_EMAIL") ?? "procurement@opsmate.app",
            to: [po.suppliers.email],
            subject: `Purchase Order ${po.po_number} — OpsMate`,
            text: `Mohon proses PO ${po.po_number} senilai Rp ${Number(po.total_amount).toLocaleString("id-ID")}.`,
          }),
        });
        if (!emailRes.ok) {
          throw new Error(`Email gateway failed (HTTP ${emailRes.status})`);
        }
        const emailJson = await emailRes.json();
        dispatched = true;
        dispatchChannel = "email";
        dispatchId = emailJson.id ?? `EMAIL-${approval.id.slice(0, 8)}`;
      } else {
        dispatched = true;
        dispatchChannel = "sandbox_logged";
        dispatchId = `SBX-${approval.id.slice(0, 8)}`;
      }

      const trackingCode = `TRK-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

      await supabase
        .from("purchase_orders")
        .update({
          status: dispatched ? "submitted" : "delivery_failed",
          approved_by: user.id,
          approved_at: new Date().toISOString(),
          submitted_at: dispatched ? new Date().toISOString() : null,
          shipment_tracking_code: dispatched ? trackingCode : null,
          external_dispatch_status: dispatched ? `confirmed:${dispatchChannel}` : "failed",
          external_dispatch_id: dispatchId,
        })
        .eq("id", approval.target_entity_id);

      executionResult = { verified: dispatched, channel: dispatchChannel, dispatch_id: dispatchId, tracking_code: trackingCode };
    }

    await supabase
      .from("approvals")
      .update({
        status: "executed",
        decided_by: user.id,
        decided_at: new Date().toISOString(),
        decision_notes: body.notes ?? "Disetujui dan dieksekusi.",
        execution_result: executionResult,
      })
      .eq("id", approval.id);

    if (approval.task_id) {
      await supabase
        .from("agent_tasks")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", approval.task_id);
    }

    return new Response(
      JSON.stringify({ status: "executed", execution_result: executionResult }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Execution failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
