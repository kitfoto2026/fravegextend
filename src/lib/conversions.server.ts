import { purchaseBlocker, type AppmaxOrder } from "./appmax";
type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

/** One atomic database write preserves the initial approval across concurrent/replayed deliveries. */
export async function recordAppmaxOrder(db: Admin, order: AppmaxOrder, siteId: string) {
  const { error } = await db.rpc("record_appmax_confirmation", { p_order: { ...order, key: "appmax:" + siteId + ":" + order.orderId } });
  if (error) throw new Error("Não foi possível registrar o pedido");
}
/** Intentionally disconnected until credentials AND order-linked advertising consent are verified.
 * Reprocessing can inspect an approved outcome; it never sends or changes payment confirmation. */
export async function reprocessOrder(db: Admin, orderId: string) {
  const { data, error } = await db.from("tracked_orders").select("payment_status,value,currency,approved_at,meta_status,google_status").eq("order_id", orderId).maybeSingle();
  if (error || !data) throw new Error("Pedido não encontrado");
  const blocker = purchaseBlocker(data);
  if (blocker === "payment_not_approved") throw new Error("Somente pagamentos aprovados podem ser reprocessados");
  const message = blocker === "missing_payment_data" ? "Faltam valor ou data com fuso horário confirmados pela AppMax." : "Faltam conexão das contas e consentimento de publicidade ligado ao pedido.";
  const update = {
    ...(data.meta_status !== "sent" && { meta_status: "blocked", meta_error: message }),
    ...(data.google_status !== "sent" && { google_status: "blocked", google_error: message }),
    updated_at: new Date().toISOString(),
  };
  const { error: writeError } = await db.from("tracked_orders").update(update).eq("order_id", orderId);
  if (writeError) throw new Error("Não foi possível registrar o reprocessamento");
  return { sent: false as const, message };
}
