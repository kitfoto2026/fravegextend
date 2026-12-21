import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { checkPassword, endSession, isAdmin, requireAdmin, startSession } from "./admin.server";
import { normalizeCheckoutUrl, trackingIdPatterns } from "./checkout-url";
import { products } from "./store-data";
import { productPriceSchema } from "./product-prices";

export const saveProductPrice = createServerFn({ method: "POST" })
  .inputValidator((data) => productPriceSchema.parse(data))
  .handler(async ({ data }) => {
    requireAdmin();
    if (!products.some((product) => product.id === data.productId)) throw new Error("Producto inexistente");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("product_prices").upsert({
      product_id: data.productId,
      price: data.price,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("No se pudo guardar el precio");
    return { ok: true as const, price: data.price };
  });

export const adminStatus = createServerFn({ method: "GET" }).handler(async () => ({
  signedIn: isAdmin(),
}));

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    if (!checkPassword(data.password)) return { ok: false as const };
    startSession();
    return { ok: true as const };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  endSession();
  return { ok: true };
});

export const saveCheckoutLink = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ productId: z.string().min(1).max(200), url: z.string().max(2000) }).parse(d),
  )
  .handler(async ({ data }) => {
    requireAdmin();
    if (!products.some((p) => p.id === data.productId)) throw new Error("Producto inexistente");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!data.url.trim()) {
      const { error } = await supabaseAdmin
        .from("checkout_links")
        .delete()
        .eq("product_id", data.productId);
      if (error) throw new Error("No se pudo guardar");
      return { ok: true as const, url: null };
    }
    const url = normalizeCheckoutUrl(data.url);
    if (!url) return { ok: false as const, error: "URL inválida (use https://...)" };
    const { error } = await supabaseAdmin
      .from("checkout_links")
      .upsert({ product_id: data.productId, url, updated_at: new Date().toISOString() });
    if (error) throw new Error("No se pudo guardar");
    return { ok: true as const, url };
  });

const trackingSchema = z.object({
  meta_pixel_id: z.string().trim().max(40),
  meta_enabled: z.boolean(),
  google_tag_id: z.string().trim().max(40),
  google_ads_conversion_id: z.string().trim().max(40),
  google_ads_conversion_label: z.string().trim().max(60),
  google_enabled: z.boolean(),
});

export const saveTracking = createServerFn({ method: "POST" })
  .inputValidator((d) => trackingSchema.parse(d))
  .handler(async ({ data }) => {
    requireAdmin();
    for (const key of Object.keys(trackingIdPatterns) as (keyof typeof trackingIdPatterns)[]) {
      if (data[key] && !trackingIdPatterns[key].test(data[key]))
        return { ok: false as const, error: "Formato inválido: " + key };
    }
    if (data.meta_enabled && !data.meta_pixel_id)
      return { ok: false as const, error: "Informe o ID do Pixel Meta para ativar." };
    if (data.google_enabled && !data.google_tag_id && !data.google_ads_conversion_id)
      return { ok: false as const, error: "Informe o Google Tag ID para ativar." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("tracking_settings")
      .upsert({ id: 1, ...data, updated_at: new Date().toISOString() });
    if (error) throw new Error("No se pudo guardar");
    return { ok: true as const };
  });
