// Supabase Edge Function: supplier-webhook
// Receives asynchronous supplier quotation updates or shipment notifications.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-supplier-secret, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const expectedSecret = Deno.env.get("SUPPLIER_WEBHOOK_SECRET");
    const providedSecret = req.headers.get("x-supplier-secret");
    if (expectedSecret && providedSecret !== expectedSecret) {
      return new Response(JSON.stringify({ error: "Invalid webhook signature" }), { status: 401, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const payload = await req.json();

    if (payload.event === "quotation.received") {
      const { error } = await supabase.from("quotations").insert({
        business_id: payload.business_id,
        supplier_id: payload.supplier_id,
        product_id: payload.product_id,
        requested_qty: payload.requested_qty,
        quoted_unit_price: payload.quoted_unit_price,
        delivery_days: payload.delivery_days ?? 3,
        status: "received",
        channel_reference: payload.channel_reference ?? "webhook",
      });
      if (error) throw error;
    } else if (payload.event === "shipment.updated" && payload.purchase_order_id) {
      const { error } = await supabase
        .from("purchase_orders")
        .update({
          shipment_tracking_code: payload.tracking_code,
          expected_delivery_date: payload.expected_delivery_date,
        })
        .eq("id", payload.purchase_order_id)
        .eq("business_id", payload.business_id);
      if (error) throw error;
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Webhook processing error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
