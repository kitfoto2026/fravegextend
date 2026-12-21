import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Menu,
  Search,
  X,
  Tag,
  Clock,
  CreditCard,
  Truck,
  PackageCheck,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { assets, categories } from "@/lib/store-data";
import { supabase } from "@/integrations/supabase/client";
import { getVisitorLocation } from "@/lib/visitor-location.functions";
import { formatVisitorLocation, lookupLocationFromBrowser } from "@/lib/visitor-location";
export const mainLinks = [
  { label: "Sale", slug: "sale" },
  { label: "Más Vendidos", slug: "mas-vendidos" },
  { label: "Más Vendidos Oxford", slug: "ollas" },
  { label: "Ofertas", slug: "ofertas" },
];
function Plain({ className = "", ...props }: React.ComponentProps<typeof Button>) {
  return <Button variant="ghost" className={"fv-plain " + className} {...props} />;
}
export { Plain };
export function Countdown() {
  const [seconds, setSeconds] = useState(900);
  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(
      () => setSeconds(Math.max(0, 900 - Math.floor((Date.now() - start) / 1000))),
      1000,
    );
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="bf-clock">
      <small>
        <Clock size={11} className="inline" /> Termina en
      </small>
      {[
        ["00", "HORAS"],
        [String(Math.floor(seconds / 60)).padStart(2, "0"), "MIN"],
        [String(seconds % 60).padStart(2, "0"), "SEG"],
      ].map(([v, label], i) => (
        <div key={label} className="flex items-center gap-1">
          {i > 0 && <span className="text-primary">:</span>}
          <div className="bf-unit">
            <b>{v}</b>
            <small>{label}</small>
          </div>
        </div>
      ))}
    </div>
  );
}
export function BlackFriday() {
  return (
    <div className="black-friday">
      <div className="bf-title">
        <Tag />
        <div>
          <small>BLACK FRIDAY</small>
          <strong>EXTENDIDA</strong>
        </div>
      </div>
      <div className="bf-description">Ofertas por tiempo limitado</div>
      <Countdown />
    </div>
  );
}
function SearchBox({ alternate = false }: { alternate?: boolean }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  return (
    <form
      className="fv-busca"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({ to: "/busca", search: { q: query } });
      }}
    >
      <Search size={18} className="fv-busca__lupa" />
      <input
        type="search"
        placeholder={alternate ? "Fijate en Frávena" : "Buscá en Frávega"}
        aria-label="Buscar productos"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Plain type="submit" className="fv-busca__go" aria-label="Buscar">
        <Search size={18} />
      </Plain>
    </form>
  );
}
let visitorLocationRequest: ReturnType<typeof getVisitorLocation> | null = null;
function requestVisitorLocation() {
  if (!visitorLocationRequest) {
    visitorLocationRequest = getVisitorLocation()
      .catch(() => null)
      .then((location) => (location?.city ? location : lookupLocationFromBrowser()))
      .then((location) => {
        if (!location.city) visitorLocationRequest = null;
        return location;
      });
  }
  return visitorLocationRequest;
}
function ProductLocation() {
  const [text, setText] = useState("Detectando tu ubicación…");
  useEffect(() => {
    let active = true;
    requestVisitorLocation()
      .then((location) => {
        if (active) setText(formatVisitorLocation(location));
      })
      .catch(() => {
        if (active) setText("Ubicación no disponible");
      });
    return () => {
      active = false;
    };
  }, []);
  return <span>{text}</span>;
}
export function StoreHeader({ alternate = false }: { alternate?: boolean }) {
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  return (
    <>
      <header className={alternate ? "product-head" : "fv-head"}>
        <div className={alternate ? "product-head-top" : "fv-topo"}>
          {alternate ? (
            <span className="fv-topo__menu fv-topo__menu--static" aria-hidden="true">
              <Menu size={24} />
            </span>
          ) : (
            <Plain className="fv-topo__menu" aria-label="Menú" onClick={() => setMenu(true)}>
              <Menu size={24} />
            </Plain>
          )}
          {alternate ? (
            <span className="fv-topo__logo">
              <img src={assets["www-fravega-com-favicon-da4bb9ad-d8f5a4"]} alt="Frávega" />
            </span>
          ) : (
            <Link to="/" className="fv-topo__logo" aria-label="Frávega">
              <img src={assets["www-fravega-com-favicon-da4bb9ad-d8f5a4"]} alt="Frávega" />
            </Link>
          )}
          <SearchBox alternate={alternate} />
        </div>
        {alternate ? (
          <>
            <div className="product-location">
              <MapPin size={16} />
              <ProductLocation />
              <ChevronRight size={16} className="ml-auto" />
            </div>
            <div className="product-links">
              {[
                "Más Vendidos",
                "Ofertas",
                "Promo MODO",
                "Especial Smart",
                "Beneficio S26",
                "Hasta 24 cuotas",
              ].map((name) => (
                <span key={name} className={name === "Promo MODO" ? "product-links__modo" : ""}>
                  {name}
                </span>
              ))}
            </div>
          </>
        ) : (
          <>
            <nav className="fv-nav">
              <ul>
                {mainLinks.map((l) => (
                  <li key={l.label}>
                    <Link to="/colecao/$slug" params={{ slug: l.slug }}>
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/contacto">Atención al cliente</Link>
                </li>
                <li>
                  <Link to="/faq">Preguntas Frecuentes</Link>
                </li>
              </ul>
            </nav>
            <nav className="fv-atalhos" aria-label="Atajos">
              <div className="fv-atalhos__trilha">
                {[
                  { label: "Más Vendidos", slug: "mas-vendidos", on: true },
                  { label: "Ofertas", slug: "ofertas" },
                  { label: "Sale", slug: "sale", on: true },
                  { label: "Especial 12 Cuotas", slug: "principais" },
                  { label: "Promoción", slug: "ofertas", on: true },
                ].map((l) => (
                  <Link
                    key={l.label}
                    to="/colecao/$slug"
                    params={{ slug: l.slug }}
                    className={l.on ? "on" : ""}
                  >
                    {l.label}
                  </Link>
                ))}
                <Link to="/faq">Preguntas Frecuentes</Link>
              </div>
            </nav>
          </>
        )}
      </header>
      {menu && (
        <>
          <div className="fv-ov" onClick={() => setMenu(false)} />
          <aside
            className="fv-drawer fv-drawer--left"
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
          >
            <div className="fv-drawer__top">
              <p>Menú Frávega</p>
              <Plain aria-label="Cerrar menú" onClick={() => setMenu(false)}>
                <X />
              </Plain>
            </div>
            <div className="fv-drawer__body">
              <ul className="fv-menu-list">
                {mainLinks.map((l) => (
                  <li key={l.label}>
                    <Link
                      to="/colecao/$slug"
                      params={{ slug: l.slug }}
                      onClick={() => setMenu(false)}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/contacto" onClick={() => setMenu(false)}>
                    Atención al cliente
                  </Link>
                </li>
                <li>
                  <Link to="/faq" onClick={() => setMenu(false)}>
                    Preguntas Frecuentes
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      to="/colecao/$slug"
                      params={{ slug: c.slug }}
                      onClick={() => setMenu(false)}
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
export function Benefits() {
  return (
    <section className="fv-benef">
      <div className="fv-benef__trilha">
        {[
          { icon: CreditCard, title: "Pagá con tarjeta de crédito", sub: "Hasta 12 cuotas" },
          { icon: Truck, title: "Envío gratis a todo el país", sub: "Ver condiciones" },
          { icon: PackageCheck, title: "10 días para cambios y devoluciones", sub: "Conocé más" },
        ].map(({ icon: Icon, title, sub }) => (
          <div className="fv-benef__item" key={title}>
            <span className="fv-benef__ic">
              <Icon size={18} />
            </span>
            <div>
              <p>{title}</p>
              <Link to="/faq">{sub}</Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
export function StoreFooter({ alternate = false }: { alternate?: boolean }) {
  const [email, setEmail] = useState(""),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <footer className="fv-foot">
      <div className="fv-foot__marca">
        {alternate ? (
          <img src={assets["fravega2-140x-2x-c8fe8c"]} alt="Frávega" />
        ) : (
          <Link to="/">
            <img src={assets["fravega2-140x-2x-c8fe8c"]} alt="Frávega" />
          </Link>
        )}
      </div>
      <div className="fv-width">
        <section className="fv-foot__aten">
          <div>
            <p className="fv-foot__rot">Atención al cliente:</p>
            <a className="fv-foot__dest" href="tel:5411953172118">
              +54 11 95317-2118
            </a>
            <span className="fv-foot__hora">LU-VI de 09:00 a 18:00</span>
            <span className="fv-foot__hora">SA de 09:00 a 13:00</span>
          </div>
          <div>
            <p className="fv-foot__rot">Cobranza de créditos:</p>
            <a className="fv-foot__dest" href="mailto:cobranzas@fravega.com">
              cobranzas@fravega.com
            </a>
          </div>
          <div>
            <p className="fv-foot__rot">Servicios a empresas:</p>
            <Link to="/contacto" className="fv-foot__dest">
              Ventas corporativas
            </Link>
          </div>
          <div>
            <p className="fv-foot__rot">Venta telefónica:</p>
            <a href="tel:08103338700" className="fv-foot__dest">
              0810 333 8700
            </a>
            <span className="fv-foot__hora">JUE-VIE de 08:00 a 20:00</span>
            <span className="fv-foot__hora">SA de 09:00 a 13:00</span>
          </div>
        </section>
        <hr />
        <div className="fv-news">
          <p>Recibí ofertas y promociones</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setStatus("");
              try {
                const { error } = await supabase
                  .from("newsletter_subscriptions")
                  .insert({ email: email.trim().toLowerCase() });
                if (error && error.code !== "23505") throw error;
                setStatus("Tu email quedó registrado para recibir ofertas.");
                setEmail("");
              } catch {
                setStatus("No pudimos registrar tu email. Volvé a intentar.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <input
              type="email"
              required
              maxLength={254}
              placeholder="Ingresá tu email"
              autoComplete="email"
              aria-label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" disabled={busy}>
              {busy ? "Registrando…" : "Suscribirme"}
            </Button>
          </form>
          {status && (
            <div className="fv-form-status" role="status">
              {status}
            </div>
          )}
        </div>
        <hr />
        <p className="fv-copy">Copyright 2026 | Todos los derechos reservados | Frávega.com</p>
      </div>
    </footer>
  );
}
export function StoreLayout({
  children,
  alternate = false,
}: {
  children: ReactNode;
  alternate?: boolean;
}) {
  return (
    <div className="fv">
      <StoreHeader alternate={alternate} />
      <main>{children}</main>
      <StoreFooter alternate={alternate} />
    </div>
  );
}
