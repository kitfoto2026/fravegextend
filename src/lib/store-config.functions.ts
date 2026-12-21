import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import type { ProductPrices } from "./product-prices";

export const getPublicProductPrices = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("product_prices").select("product_id,price");
  if (error) throw new Error("No se pudieron cargar los precios");
  return Object.fromEntries((data ?? []).map((row) => [row.product_id, Number(row.price)])) as ProductPrices;
});

export const getCheckoutLinks = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("checkout_links").select("product_id,url");
  if (error) throw new Error("No se pudieron cargar los enlaces");
  return Object.fromEntries((data ?? []).map((r) => [r.product_id, r.url])) as Record<string, string>;
});

export const getPublicTracking = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("tracking_settings")
    .select(
      "meta_pixel_id,meta_enabled,google_tag_id,google_ads_conversion_id,google_ads_conversion_label,google_enabled",
    )
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar la configuración");
  return data;
});
