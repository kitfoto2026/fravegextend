import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireAdmin } from "./admin.server";
import { credentialSchema, integrationSettingsSchema, emptyIntegrationSettings, orderFiltersSchema } from "./integration-schema";

export const getIntegrationSettings = createServerFn({ method: "GET" }).handler(async () => {
  requireAdmin();
  setResponseHeader("Cache-Control", "private, no-store");
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const [settings, credentials] = await Promise.all([
    db.from("tracking_settings").select("shopify_domain,appmax_site_id,appmax_enabled,meta_test_event_code,meta_capi_enabled").eq("id", 1).maybeSingle(),
    db.from("integration_secrets").select("key"),
  ]);
  if (settings.error || credentials.error) throw new Error("Não foi possível carregar as integrações");
  // Only boolean presence indicators cross the boundary; never return secret values.
  return { settings: settings.data ?? emptyIntegrationSettings, credentials: (credentials.data ?? []).map((row) => row.key) };
});

export const saveIntegrationSettings = createServerFn({ method: "POST" })
  .inputValidator((input) => integrationSettingsSchema.parse(input))
  .handler(async ({ data }) => {
    requireAdmin();
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    if (data.appmax_enabled) {
      if (!data.appmax_site_id) throw new Error("Informe o Site ID da AppMax");
      const { data: credential } = await db.from("integration_secrets").select("key").eq("key", "appmax_webhook_secret").maybeSingle();
      if (!credential) throw new Error("Cadastre o segredo de assinatura antes de ativar");
    }
    const { error } = await db.from("tracking_settings").upsert({ id: 1, ...data, updated_at: new Date().toISOString() });
    if (error) throw new Error("Não foi possível salvar as integrações");
    return { ok: true as const };
  });

export const saveIntegrationCredential = createServerFn({ method: "POST" })
  .inputValidator((input) => credentialSchema.parse(input))
  .handler(async ({ data }) => {
    requireAdmin();
    if (data.key === "appmax_webhook_secret" && !/^[\x21-\x7e]{32,64}$/.test(data.value)) throw new Error("Use um segredo de 32 a 64 caracteres, sem espaços");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { writeSecret } = await import("./integration-vault.server");
    await writeSecret(db, data.key, data.value);
    return { ok: true as const };
  });

export const getTrackedOrders = createServerFn({ method: "POST" })
  .inputValidator((input) => orderFiltersSchema.parse(input))
  .handler(async ({ data }) => {
    requireAdmin();
    setResponseHeader("Cache-Control", "private, no-store");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    let query = db.from("tracked_orders").select("order_id,provider_order_id,shopify_order_id,product,value,currency,platform,payment_status,last_event,meta_status,meta_error,google_status,google_error,approved_at,approval_source_time,created_at,campaign", { count: "exact" });
    if (data.from) query = query.gte("created_at", data.from + "T00:00:00Z");
    if (data.to) {
      const end = new Date(data.to + "T00:00:00Z");
      if (!Number.isFinite(end.getTime())) throw new Error("Data inválida");
      end.setUTCDate(end.getUTCDate() + 1);
      query = query.lt("created_at", end.toISOString());
    }
    if (data.status !== "all") query = query.eq("payment_status", data.status);
    if (data.origin) query = query.eq("campaign->>utm_source", data.origin);
    const { data: rows, count, error } = await query.order("created_at", { ascending: false }).range(data.page * 25, data.page * 25 + 24);
    if (error) throw new Error("Não foi possível carregar as vendas");
    return { orders: rows ?? [], total: count ?? 0 };
  });

export const retryTrackedOrder = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ orderId: z.string().min(1).max(500) }).parse(input))
  .handler(async ({ data }) => {
    requireAdmin();
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { reprocessOrder } = await import("./conversions.server");
    return reprocessOrder(db, data.orderId);
  });
