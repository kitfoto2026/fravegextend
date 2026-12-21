import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { products, money } from "@/lib/store-data";
import { checkoutLinksQuery, trackingQuery, productPricesQuery, type TrackingSettings } from "@/lib/store-config";
import { productPriceSchema } from "@/lib/product-prices";
import { Integrations, TrackedSales } from "./integrations";
import { usePricedProducts } from "@/lib/use-product-prices";
import type { Product } from "@/lib/store-types";
import {
  adminLogin,
  adminLogout,
  adminStatus,
  saveCheckoutLink,
  saveTracking,
  saveProductPrice,
} from "@/lib/admin.functions";

export function AdminPage() {
  const status = useServerFn(adminStatus);
  const q = useQuery({ queryKey: ["admin-status"], queryFn: () => status() });
  if (q.isPending) return <p className="p-8">Cargando…</p>;
  return q.data?.signedIn ? <Dashboard /> : <Login />;
}

function Login() {
  const login = useServerFn(adminLogin);
  const qc = useQueryClient();
  const [password, setPassword] = useState("");
  const m = useMutation({
    mutationFn: () => login({ data: { password } }),
    onSuccess: (r) => r.ok && qc.invalidateQueries({ queryKey: ["admin-status"] }),
  });
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted p-4">
      <form
        className="w-full max-w-sm space-y-4 rounded-lg border bg-background p-6"
        onSubmit={(e) => {
          e.preventDefault();
          m.mutate();
        }}
      >
        <h1 className="text-xl font-bold">Panel administrativo</h1>
        <div className="space-y-2">
          <Label htmlFor="admin-pw">Contraseña</Label>
          <Input
            id="admin-pw"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {(m.data && !m.data.ok) || m.isError ? (
          <p className="text-sm text-destructive">Contraseña incorrecta.</p>
        ) : null}
        <Button type="submit" className="w-full" disabled={!password || m.isPending}>
          Ingresar
        </Button>
      </form>
    </main>
  );
}

function Dashboard() {
  const logout = useServerFn(adminLogout);
  const qc = useQueryClient();
  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Panel administrativo</h1>
        <Button
          variant="outline"
          onClick={async () => {
            await logout();
            qc.invalidateQueries({ queryKey: ["admin-status"] });
          }}
        >
          Salir
        </Button>
      </div>
      <Tabs defaultValue="links">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="links">Links de checkout</TabsTrigger>
          <TabsTrigger value="prices">Precios</TabsTrigger>
          <TabsTrigger value="campaigns">Campañas</TabsTrigger>
          <TabsTrigger value="integrations">Integraciones y rastreo</TabsTrigger>
          <TabsTrigger value="sales">Ventas rastreadas</TabsTrigger>
        </TabsList>
        <TabsContent value="links">
          <Links />
        </TabsContent>
        <TabsContent value="campaigns">
          <Campaigns />
        </TabsContent>
        <TabsContent value="prices">
          <Prices />
        </TabsContent>
        <TabsContent value="integrations">
          <Integrations />
        </TabsContent>
        <TabsContent value="sales">
          <TrackedSales />
        </TabsContent>
      </Tabs>
    </main>
  );
}

function Prices() {
  const items = usePricedProducts(products);
  const [filter, setFilter] = useState("");
  const { isError, isFetching } = useQuery(productPricesQuery);
  const list = items.filter((p) => (p.name + " " + p.id).toLowerCase().includes(filter.toLowerCase()));
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Precios en pesos argentinos (ARS)</p>
        <Input aria-label="Filtrar precios" placeholder="Filtrar productos…" className="sm:max-w-xs"
          value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      {isError && <p role="alert" className="text-sm text-destructive">No se pudieron actualizar los precios. Recargá la página antes de editar.</p>}
      {list.map((p) => <PriceRow key={p.id} product={p} disabled={isError || isFetching} />)}
      {!list.length && <p className="text-sm text-muted-foreground">No encontramos productos.</p>}
    </section>
  );
}

function PriceRow({ product, disabled }: { product: Product; disabled: boolean }) {
  const save = useServerFn(saveProductPrice);
  const qc = useQueryClient();
  const [value, setValue] = useState(String(product.price));
  useEffect(() => setValue(String(product.price)), [product.price]);
  const price = Number(value);
  const valid = value.trim() !== "" && productPriceSchema.safeParse({ productId: product.id, price }).success;
  const dirty = price !== product.price;
  const m = useMutation({
    mutationFn: () => save({ data: { productId: product.id, price } }),
    onSuccess: async (result) => {
      qc.setQueryData(productPricesQuery.queryKey, (previous) => ({ ...previous, [product.id]: result.price }));
      await qc.invalidateQueries({ queryKey: productPricesQuery.queryKey });
    },
  });
  return (
    <div className="grid grid-cols-[48px_minmax(0,1fr)] gap-3 rounded-lg border p-3" data-testid={"price-row-" + product.id}>
      <img src={product.image} alt="" className="h-12 w-12 rounded object-contain" />
      <div className="min-w-0 space-y-2">
        <strong className="block text-sm">{product.name}</strong>
        <p className="text-xs text-muted-foreground">Precio actual: {money(product.price)}</p>
        <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); if (valid && dirty && !disabled) m.mutate(); }}>
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor={"price-" + product.id}>Precio (ARS)</Label>
            <Input id={"price-" + product.id} aria-label={"Precio de " + product.name} type="number" min="0.01" step="0.01"
              value={value} disabled={m.isPending} onChange={(e) => { setValue(e.target.value); m.reset(); }} />
          </div>
          <Button type="submit" className="shrink-0" disabled={disabled || !valid || !dirty || m.isPending}>
            {m.isPending ? "Guardando…" : "Guardar precio"}
          </Button>
        </form>
        {!valid && <p className="text-xs text-destructive">Ingresá un precio mayor que cero, con hasta dos decimales.</p>}
        {m.isError && <p role="alert" className="text-xs text-destructive">No se pudo guardar el precio. Intentá nuevamente.</p>}
        {m.isSuccess && !dirty && <p role="status" className="text-xs text-success">Precio guardado.</p>}
      </div>
    </div>
  );
}

function Links() {
  const { data: links = {} } = useQuery(checkoutLinksQuery);
  const [filter, setFilter] = useState("");
  const list = useMemo(
    () =>
      products.filter((p) =>
        (p.name + " " + p.id).toLowerCase().includes(filter.toLowerCase()),
      ),
    [filter],
  );
  const total = products.filter((p) => links[p.id]).length;
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {total} de {products.length} productos con checkout
        </p>
        <Input
          aria-label="Filtrar productos"
          placeholder="Filtrar productos…"
          className="sm:max-w-xs"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      {list.map((p) => (
        <LinkRow key={p.id} id={p.id} name={p.name} image={p.image} current={links[p.id]} />
      ))}
    </section>
  );
}

function LinkRow(props: { id: string; name: string; image: string; current?: string | undefined }) {
  const save = useServerFn(saveCheckoutLink);
  const qc = useQueryClient();
  const [url, setUrl] = useState(props.current ?? "");
  useEffect(() => setUrl(props.current ?? ""), [props.current]);
  const m = useMutation({
    mutationFn: () => save({ data: { productId: props.id, url } }),
    onSuccess: (r) => r.ok && qc.invalidateQueries({ queryKey: checkoutLinksQuery.queryKey }),
  });
  const dirty = url !== (props.current ?? "");
  return (
    <div className="grid grid-cols-[48px_minmax(0,1fr)] gap-3 rounded-lg border p-3" data-testid={"row-" + props.id}>
      <img src={props.image} alt="" className="h-12 w-12 rounded object-contain" />
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="min-w-0 truncate text-sm">{props.name}</strong>
          <span
            className={
              "shrink-0 rounded px-2 py-0.5 text-xs " +
              (props.current ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800")
            }
          >
            {props.current ? "Checkout cadastrado" : "Sem checkout"}
          </span>
        </div>
        <p className="truncate text-xs text-muted-foreground">ID: {props.id}</p>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            m.mutate();
          }}
        >
          <Input
            aria-label={"URL de checkout de " + props.name}
            type="url"
            placeholder="https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <Button type="submit" disabled={!dirty || m.isPending} className="shrink-0">
            {props.current ? (url ? "Substituir" : "Remover") : "Salvar"}
          </Button>
        </form>
        {m.data && !m.data.ok && <p className="text-xs text-destructive">{m.data.error}</p>}
        {m.isError && <p className="text-xs text-destructive">Não foi possível salvar.</p>}
        {m.data?.ok && !dirty && <p className="text-xs text-green-700">Salvo.</p>}
      </div>
    </div>
  );
}

const empty: TrackingSettings = {
  meta_pixel_id: "",
  meta_enabled: false,
  google_tag_id: "",
  google_ads_conversion_id: "",
  google_ads_conversion_label: "",
  google_enabled: false,
};

function Campaigns() {
  const { data } = useQuery(trackingQuery);
  const save = useServerFn(saveTracking);
  const qc = useQueryClient();
  const [form, setForm] = useState<TrackingSettings>(empty);
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);
  const m = useMutation({
    mutationFn: () => save({ data: form }),
    onSuccess: (r) => r.ok && qc.invalidateQueries({ queryKey: trackingQuery.queryKey }),
  });
  const text = (key: keyof TrackingSettings, label: string, hint: string) => (
    <div className="space-y-1">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        placeholder={hint}
        value={String(form[key])}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
      />
    </div>
  );
  const toggle = (key: "meta_enabled" | "google_enabled", label: string) => (
    <div className="flex items-center gap-2">
      <Switch
        id={key}
        checked={form[key]}
        onCheckedChange={(v) => setForm((f) => ({ ...f, [key]: v }))}
      />
      <Label htmlFor={key}>{label}</Label>
    </div>
  );
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate();
      }}
    >
      <fieldset className="space-y-3 rounded-lg border p-4">
        <legend className="px-1 font-semibold">Meta Ads (Facebook/Instagram)</legend>
        {text("meta_pixel_id", "ID do Pixel Meta", "123456789012345")}
        {toggle("meta_enabled", "Ativar Pixel Meta")}
      </fieldset>
      <fieldset className="space-y-3 rounded-lg border p-4">
        <legend className="px-1 font-semibold">Google</legend>
        {text("google_tag_id", "Google Tag ID (G-, AW- ou GTM-)", "G-XXXXXXX")}
        {text("google_ads_conversion_id", "ID de conversão Google Ads (opcional)", "AW-123456789")}
        {text("google_ads_conversion_label", "Label de conversão (opcional)", "AbCdEf123")}
        {toggle("google_enabled", "Ativar Google")}
      </fieldset>
      <p className="text-sm text-muted-foreground">
        Eventos enviados (somente com consentimento do visitante): PageView, ViewContent na
        página do produto e InitiateCheckout ao clicar em comprar. Purchase fica preparado, mas
        não é enviado: o pagamento acontece no checkout externo, sem confirmação integrada.
      </p>
      {m.data && !m.data.ok && <p className="text-sm text-destructive">{m.data.error}</p>}
      {m.isError && <p className="text-sm text-destructive">Não foi possível salvar.</p>}
      {m.data?.ok && <p className="text-sm text-green-700">Configurações salvas.</p>}
      <Button type="submit" disabled={m.isPending}>
        Salvar configurações
      </Button>
    </form>
  );
}
