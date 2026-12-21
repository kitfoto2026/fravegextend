import { z } from "zod";
export const integrationSettingsSchema = z.object({
  shopify_domain: z.string().trim().max(200).refine((v) => !v || /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(v), "Use o domínio nome.myshopify.com"),
  appmax_site_id: z.string().trim().max(200),
  appmax_enabled: z.boolean(),
  meta_test_event_code: z.string().trim().max(100),
  meta_capi_enabled: z.boolean(),
});
export const secretKeys = ["meta_capi_token", "appmax_webhook_secret", "appmax_client_id", "appmax_client_secret"] as const;
export const credentialSchema = z.object({ key: z.enum(secretKeys), value: z.string().min(1).max(10000) });
export const orderFiltersSchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
  status: z.enum(["all", "approved", "pending", "refused", "cancelled", "refunded", "other"]),
  origin: z.string().trim().max(300),
  page: z.number().int().min(0).max(100000),
});
export type IntegrationSettings = z.infer<typeof integrationSettingsSchema>;
export const emptyIntegrationSettings: IntegrationSettings = { shopify_domain: "", appmax_site_id: "", appmax_enabled: false, meta_test_event_code: "", meta_capi_enabled: false };
