import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getIntegrationSettings, saveIntegrationSettings, saveIntegrationCredential, getTrackedOrders, retryTrackedOrder } from "@/lib/integrations.functions";
import { emptyIntegrationSettings, secretKeys, type IntegrationSettings } from "@/lib/integration-schema";
const settingsKey = ["admin-integrations"];
const webhookUrl = "https://fravga-friday.lovable.app/api/public/appmax-webhook";

export function Integrations() {
  const getSettings = useServerFn(getIntegrationSettings), save = useServerFn(saveIntegrationSettings);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: settingsKey, queryFn: () => getSettings() });
  const [form, setForm] = useState<IntegrationSettings>(emptyIntegrationSettings);
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (q.data) setForm(q.data.settings); }, [q.data]);
  const m = useMutation({ mutationFn: () => save({ data: form }), onSuccess: () => qc.invalidateQueries({ queryKey: settingsKey }) });
  const input = (key: "shopify_domain" | "appmax_site_id" | "meta_test_event_code", label: string) => <div className="space-y-1"><Label htmlFor={key}>{label}</Label><Input id={key} value={form[key]} onChange={(e) => { setForm({ ...form, [key]: e.target.value }); m.reset(); }} /></div>;
  const toggle = (key: "appmax_enabled" | "meta_capi_enabled", label: string) => <div className="flex items-center gap-2"><Switch id={key} checked={form[key]} onCheckedChange={(v) => { setForm({ ...form, [key]: v }); m.reset(); }} /><Label htmlFor={key}>{label}</Label></div>;
  if (q.isPending) return <p>Cargando integraciones…</p>;
  if (q.isError) return <p role="alert">No se pudieron cargar las integraciones.</p>;
  return <section className="space-y-6">
    <div className="border-l-4 border-primary bg-muted p-4 text-sm space-y-1"><strong>Purchase: pendiente de conexión y validación real</strong><p>Las credenciales guardadas no significan que la integración esté conectada. No se envían compras sin pago confirmado y consentimiento asociado al pedido.</p></div>
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <fieldset className="border-t pt-4 space-y-3"><legend className="font-semibold">Meta — API de Conversiones</legend>
        {input("meta_test_event_code", "Test Event Code")}{toggle("meta_capi_enabled", "Habilitar CAPI cuando la conexión esté validada")}
        <p className="text-sm text-muted-foreground">Pixel e ID de conversión: pestaña Campañas. CAPI requiere conectar la cuenta Meta y verificar el consentimiento del comprador.</p>
      </fieldset>
      <fieldset className="border-t pt-4 space-y-3"><legend className="font-semibold">Shopify + AppMax</legend>
        {input("shopify_domain", "Dominio Shopify (nombre.myshopify.com)")}{input("appmax_site_id", "Site ID de AppMax")}
        <div className="space-y-1"><Label htmlFor="webhook-url">URL de webhook — Appstore con firma HMAC</Label><div className="flex min-w-0 gap-2"><Input id="webhook-url" readOnly value={webhookUrl} className="min-w-0"/><Button type="button" variant="outline" size="icon" title="Copiar URL" aria-label="Copiar URL del webhook" onClick={async () => { try { await navigator.clipboard.writeText(webhookUrl); setCopied(true); } catch { setCopied(false); } }}><Copy size={16}/></Button></div>{copied && <p role="status" className="text-xs text-muted-foreground">URL copiada.</p>}</div>
        {toggle("appmax_enabled", "Recibir notificaciones firmadas de AppMax")}
        <p className="text-sm text-muted-foreground">El endpoint debe publicarse antes de registrarlo en AppMax. Apphooks sin firma permanece desconectado. La aprobación proviene de AppMax, nunca de una página de agradecimiento.</p>
      </fieldset>
      <Button type="submit" disabled={m.isPending}>{m.isPending ? "Guardando…" : "Guardar integraciones"}</Button>
      {m.isError && <p role="alert" className="text-sm text-destructive">{m.error instanceof Error ? m.error.message : "No se pudo guardar."}</p>}{m.isSuccess && <p role="status" className="text-sm text-success">Configuración guardada. Comunicación real aún pendiente.</p>}
    </form>
    <section className="border-t pt-4 space-y-4"><h2 className="font-semibold">Credenciales protegidas</h2>
      {secretKeys.map((key) => <Credential key={key} name={key} saved={q.data?.credentials.includes(key) ?? false}/>)}
    </section>
    <div className="border-t pt-4 text-sm space-y-2"><h2 className="font-semibold">Conexiones pendientes</h2><p>Meta: conectar cuenta y verificar Pixel/Test Events. Google Ads: conectar cuenta y verificar la acción Purchase; ID y etiqueta por sí solos no permiten enviar compras desde el servidor.</p><p>Shopify: confirmar acceso a la tienda, vínculo del pedido AppMax y autorización de publicidad del comprador. Purchase del Pixel requiere una página de confirmación conectada al pedido aprobado.</p><p>AddToCart no se envía: esta tienda compra por enlace individual y no tiene carrito.</p></div>
  </section>;
}
const labels = { meta_capi_token: "Token de acceso CAPI", appmax_webhook_secret: "Secret de firma webhook AppMax", appmax_client_id: "Client ID AppMax", appmax_client_secret: "Client Secret AppMax" };
function Credential({ name, saved }: { name: typeof secretKeys[number]; saved: boolean }) {
  const save = useServerFn(saveIntegrationCredential), qc = useQueryClient();
  const [value, setValue] = useState("");
  const m = useMutation({ mutationFn: () => save({ data: { key: name, value } }), onSuccess: () => { setValue(""); qc.invalidateQueries({ queryKey: settingsKey }); } });
  return <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}><Label htmlFor={name}>{labels[name]} — {saved ? "Guardado" : "Sin configurar"}</Label><div className="flex flex-col sm:flex-row gap-2"><Input id={name} type="password" autoComplete="new-password" value={value} onChange={(e) => { setValue(e.target.value); m.reset(); }} className="min-w-0"/><Button type="submit" variant="outline" disabled={!value || m.isPending}>{saved ? "Reemplazar" : "Guardar credencial"}</Button></div>{m.isError && <p role="alert" className="text-sm text-destructive">{m.error instanceof Error ? m.error.message : "No se pudo guardar"}</p>}{m.isSuccess && <p role="status" className="text-sm text-success">Credencial guardada sin revelar su valor.</p>}</form>;
}
const statusLabels: Record<string, string> = { approved: "Aprobado", pending: "Pendiente", refused: "Rechazado", cancelled: "Cancelado", refunded: "Reembolsado", other: "Otro", not_applicable: "No aplica", not_configured: "Sin conexión", blocked: "Bloqueado", sent: "Enviado", failed: "Error", sending: "En proceso" };
export function TrackedSales() {
  const read = useServerFn(getTrackedOrders), retry = useServerFn(retryTrackedOrder);
  const qc = useQueryClient();
  const [filters, setFilters] = useState<{ from: string; to: string; status: "all" | "approved" | "pending" | "refused" | "cancelled" | "refunded" | "other"; origin: string; page: number }>({ from: "", to: "", status: "all", origin: "", page: 0 });
  const q = useQuery({ queryKey: ["tracked-orders", filters], queryFn: () => read({ data: filters }) });
  const m = useMutation({ mutationFn: (orderId: string) => retry({ data: { orderId } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["tracked-orders"] }) });
  const update = (data: Partial<typeof filters>) => setFilters((v) => ({ ...v, ...data, page: 0 }));
  return <section className="space-y-4">
    <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Ventas rastreadas</h2><Button variant="outline" size="icon" aria-label="Actualizar ventas" title="Actualizar ventas" onClick={() => qc.invalidateQueries({ queryKey: ["tracked-orders"] })}><RefreshCw size={16}/></Button></div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="space-y-1"><Label htmlFor="sales-from">Desde (UTC)</Label><Input type="date" id="sales-from" value={filters.from} onChange={(e) => update({ from: e.target.value })}/></div>
      <div className="space-y-1"><Label htmlFor="sales-to">Hasta (UTC)</Label><Input type="date" id="sales-to" value={filters.to} onChange={(e) => update({ to: e.target.value })}/></div>
      <div className="space-y-1"><Label>Estado del pago</Label><Select value={filters.status} onValueChange={(v) => { if (v === "all" || v === "approved" || v === "pending" || v === "refused" || v === "cancelled" || v === "refunded" || v === "other") update({ status: v }); }}><SelectTrigger aria-label="Estado del pago"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todos</SelectItem>{["approved", "pending", "refused", "cancelled", "refunded", "other"].map((v) => <SelectItem key={v} value={v}>{statusLabels[v]}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-1"><Label htmlFor="sales-origin">Origen de campaña (utm_source)</Label><Input id="sales-origin" value={filters.origin} onChange={(e) => update({ origin: e.target.value })}/></div>
    </div>
    {q.isPending && <p>Cargando ventas…</p>}{q.isError && <p role="alert" className="text-destructive">No se pudieron cargar las ventas.</p>}
    {q.data && <><p className="text-sm text-muted-foreground">{q.data.total} pedidos registrados</p><div className="overflow-x-auto border rounded-lg"><table className="w-full text-sm"><thead className="bg-muted text-left"><tr>{["Pedido", "Producto", "Valor", "Origen", "Pago", "Meta", "Google", "Fecha / aprobación", "Acciones"].map((h) => <th key={h} className="p-3 whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{q.data.orders.map((o) => <tr key={o.order_id} className="border-t"><td className="p-3"><strong>{o.provider_order_id ?? o.order_id}</strong><p className="text-xs text-muted-foreground">Shopify: {o.shopify_order_id ?? "Sin vincular"}</p></td><td className="p-3 min-w-40">{o.product ?? "No informado"}</td><td className="p-3 whitespace-nowrap">{o.value === null ? "No informado" : `${o.value.toLocaleString("es-AR", { minimumFractionDigits: 2 })} ${o.currency}`}</td><td className="p-3">{o.platform}<p className="text-xs text-muted-foreground">{typeof o.campaign === "object" && o.campaign && !Array.isArray(o.campaign) ? String(o.campaign["utm_source"] ?? "Sin origen") : "Sin origen"}</p></td><td className="p-3">{statusLabels[o.payment_status] ?? o.payment_status}</td><td className="p-3"><span>{statusLabels[o.meta_status] ?? o.meta_status}</span>{o.meta_error && <p className="text-xs text-destructive max-w-48">{o.meta_error}</p>}</td><td className="p-3"><span>{statusLabels[o.google_status] ?? o.google_status}</span>{o.google_error && <p className="text-xs text-destructive max-w-48">{o.google_error}</p>}</td><td className="p-3 min-w-44"><p>{new Date(o.created_at).toLocaleString("es-AR", { timeZone: "UTC" })} UTC</p><p className="text-xs text-muted-foreground">Aprobación: {o.approval_source_time ?? "No informada"}</p></td><td className="p-3"><Button variant="outline" size="icon" title="Reprocesar envío" aria-label={`Reprocesar pedido ${o.provider_order_id ?? o.order_id}`} disabled={o.payment_status !== "approved" || m.isPending || (o.meta_status === "sent" && o.google_status === "sent")} onClick={() => m.mutate(o.order_id)}><RefreshCw size={16}/></Button></td></tr>)}</tbody></table>{!q.data.orders.length && <p className="p-8 text-center text-sm text-muted-foreground">No hay pedidos para estos filtros.</p>}</div>
    <div className="flex items-center justify-end gap-3"><span className="text-sm">Página {filters.page + 1}</span><Button variant="outline" size="icon" aria-label="Página anterior" disabled={filters.page === 0} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}><ChevronLeft size={16}/></Button><Button variant="outline" size="icon" aria-label="Página siguiente" disabled={(filters.page + 1) * 25 >= q.data.total} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}><ChevronRight size={16}/></Button></div></>}
    {m.isError && <p role="alert" className="text-sm text-destructive">{m.error instanceof Error ? m.error.message : "No se pudo reprocesar"}</p>}{m.data && <p role="status" className="text-sm text-muted-foreground">{m.data.message} No se envió Purchase.</p>}
  </section>;
}
