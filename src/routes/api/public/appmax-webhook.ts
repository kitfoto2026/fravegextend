import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/appmax-webhook")({
  server: { handlers: { POST: async ({ request }) => {
    if (!request.headers.get("content-type")?.includes("application/json")) return new Response("JSON required", { status: 415 });
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 200_000) return new Response("Too large", { status: 413 });
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { readSecret } = await import("@/lib/integration-vault.server");
    const { verifyAppmaxSignature } = await import("@/lib/appmax.server");
    const secret = await readSecret(db, "appmax_webhook_secret");
    const { data: config, error } = await db.from("tracking_settings").select("appmax_enabled,appmax_site_id").eq("id", 1).maybeSingle();
    if (error || !secret || !config?.appmax_enabled || !config.appmax_site_id) return new Response("Integration not configured", { status: 503 });
    if (!verifyAppmaxSignature(body, request.headers.get("signature") ?? "", secret)) return new Response("Invalid signature", { status: 401 });
    const { parseAppmaxEvent } = await import("@/lib/appmax");
    let order;
    try { order = parseAppmaxEvent(JSON.parse(body)); } catch { return new Response("Invalid payload", { status: 400 }); }
    if (!order) return Response.json({ received: true, ignored: true });
    if (order.siteId !== config.appmax_site_id) return new Response("Invalid site", { status: 401 });
    try {
      const { recordAppmaxOrder } = await import("@/lib/conversions.server");
      await recordAppmaxOrder(db, order, config.appmax_site_id);
    } catch {
      console.error("AppMax: failed to persist verified notification");
      return new Response("Processing error", { status: 500 });
    }
    return Response.json({ received: true });
  } } },
});
