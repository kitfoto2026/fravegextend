import { z } from "zod";

export type PaymentStatus = "approved" | "pending" | "refused" | "cancelled" | "refunded" | "other";
const identifier = z.union([z.string().min(1).max(200), z.number().int().nonnegative()]).transform(String);
const decimal = z.union([z.number(), z.string().regex(/^\d+(\.\d{1,2})?$/)]).transform(Number).pipe(z.number().finite().nonnegative().max(999_999_999_999.99));
const time = z.string().min(1).max(80).nullish();
const productSchema = z.object({ name: z.string().max(500).optional(), sku: z.string().max(200).optional() }).passthrough();
export const appmaxEnvelopeSchema = z.object({
  event: z.string().min(1).max(100),
  event_type: z.string().max(50).optional(),
  site_id: identifier.optional(),
  data: z.object({
    order_id: identifier.optional(), id: identifier.optional(), customer_id: identifier.optional(),
    total: decimal.optional(), order_total: decimal.optional(), status: z.string().max(100).optional(), order_status: z.string().max(100).optional(),
    currency: z.string().regex(/^[A-Za-z]{3}$/).optional(), paid_at: time,
    products: z.array(productSchema).max(200).optional(),
    shopify_order_id: identifier.optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  }).passthrough(),
}).passthrough();
const normalize = (s: string) => s.replace(/[_\s]/g, "").toLowerCase();
const paid = new Set(["orderpaid", "orderapproved", "orderpaidbypix", "orderupsold"]);
const pending = new Set(["orderauthorized", "orderbilletcreated", "orderpixcreated", "orderpendingintegration", "orderauthorizedwithdelay"]);
const refused = new Set(["orderrefusedbyrisk", "paymentnotauthorized"]);
const cancelled = new Set(["orderbilletoverdue", "orderpixexpired", "ordercancelled", "ordercanceled"]);
const refunded = new Set(["orderrefund", "orderpartialrefund", "orderchargebackintreatment"]);
export function classify(event: string, status: string): PaymentStatus {
  const key = normalize(event);
  if (refunded.has(key)) return "refunded";
  if (cancelled.has(key)) return "cancelled";
  if (refused.has(key)) return "refused";
  if (pending.has(key)) return "pending";
  if (paid.has(key) && !/cancel|recus|estorn|chargeback|pending|pendente|expir|negad|autorizad/i.test(status)) return "approved";
  return "other";
}
/** Confirm a timestamp only when the provider includes an explicit offset; never assume its timezone. */
export function providerTimestamp(value: string | null | undefined) {
  if (!value || !/(Z|[+-]\d{2}:?\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) return null;
  return new Date(value).toISOString();
}
export function parseAppmaxEvent(payload: unknown) {
  const result = appmaxEnvelopeSchema.safeParse(payload);
  if (!result.success) throw new Error("Invalid AppMax payload");
  const { event, event_type, site_id: siteId, data } = result.data;
  if (!normalize(event).startsWith("order")) return null;
  // An id in a payment/customer notification is not necessarily an order id.
  const orderId = data.order_id ?? (data.customer_id !== undefined && event_type !== "customer" ? data.id : undefined);
  if (!orderId) return null;
  const status = classify(event, data.status ?? data.order_status ?? "");
  const metadata = data.metadata ?? {};
  const campaign: Record<string, string> = {};
  // No personal data/click identifiers are copied until order-linked consent exists.
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const value = metadata[key];
    if (typeof value === "string") campaign[key] = value.slice(0, 300);
  }
  const shopifyId = data.shopify_order_id ?? (typeof metadata["shopify_order_id"] === "string" ? metadata["shopify_order_id"].slice(0, 200) : null);
  return {
    orderId, siteId: siteId ?? null, event, status,
    value: data.total ?? data.order_total ?? null,
    // Official Appstore order totals are BRL decimals; never use catalog prices.
    currency: data.currency?.toUpperCase() ?? "BRL",
    product: data.products?.map((p) => p.name ?? p.sku).filter(Boolean).join(", ").slice(0, 2000) || null,
    shopifyOrderId: shopifyId,
    campaign,
    approvedAt: status === "approved" ? providerTimestamp(data.paid_at) : null,
    approvalSourceTime: status === "approved" ? data.paid_at ?? null : null,
  };
}
export type AppmaxOrder = NonNullable<ReturnType<typeof parseAppmaxEvent>>;
export function purchaseBlocker(order: { payment_status: string; value: number | null; currency: string; approved_at: string | null }) {
  if (order.payment_status !== "approved") return "payment_not_approved";
  if (order.value === null || order.value <= 0 || !/^[A-Z]{3}$/.test(order.currency) || !order.approved_at) return "missing_payment_data";
  // No verified order-linked consent or provider connections exist yet. Never bypass this for a retry.
  return "awaiting_connections_and_consent";
}
