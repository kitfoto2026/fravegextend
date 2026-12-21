import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { assets, banners, bestSellers, categories, getProduct, sections } from "@/lib/store-data";
import type { Product } from "@/lib/store-types";
import { ProductCard } from "./product-card";
import { Benefits, Plain, StoreLayout } from "./chrome";
function Hero() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => setActive((a) => (a + 1) % banners.length), 5000);
    return () => clearInterval(interval);
  }, [playing]);
  return (
    <section className="fv-hero">
      <div className="fv-hero__trilha">
        {banners.map((banner, i) => (
          <Link
            key={banner}
            hidden={active !== i}
            className="fv-hero__slide"
            to="/colecao/$slug"
            params={{ slug: "mas-vendidos" }}
          >
            <img
              src={assets[banner]}
              alt="Ofertas Frávega"
              fetchPriority={i === 0 ? "high" : "low"}
              decoding="async"
            />
          </Link>
        ))}
      </div>
      <div className="fv-hero__pontos">
        {banners.map((banner, i) => (
          <Plain
            key={banner}
            className={active === i ? "on" : ""}
            onClick={() => { setActive(i); setPlaying(false); }}
            aria-label={"Banner " + (i + 1)}
            aria-pressed={active === i}
          />
        ))}
        <Plain onClick={() => setPlaying((value) => !value)}>
          {playing ? "Pausar banners" : "Reproducir banners"}
        </Plain>
      </div>
    </section>
  );
}
function ProductSection({
  title,
  slug,
  items,
  grid = false,
  alt = false,
}: {
  title: string;
  slug: string;
  items: Product[];
  grid?: boolean;
  alt?: boolean;
}) {
  return (
    <section className={"fv-sec " + (alt ? "fv-sec--alt" : "")}>
      <div className="fv-width">
        <div className="fv-sec__head">
          <h2>{title}</h2>
          <Link to="/colecao/$slug" params={{ slug }}>
            Ver Todo
          </Link>
        </div>
        <div className={grid ? "fv-grid" : "fv-carrossel"}>
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
function Promos({ pair, large }: { pair: string[]; large: string }) {
  return (
    <section className="fv-sec">
      <div className="fv-width">
        <div className="fv-promos">
          {pair.map((key) => (
            <Link key={key} to="/colecao/$slug" params={{ slug: "mas-vendidos" }}>
              <img src={assets[key]} alt="Promoción" loading="lazy" />
            </Link>
          ))}
        </div>
        <Link className="fv-promo-larga" to="/colecao/$slug" params={{ slug: "mas-vendidos" }}>
          <img src={assets[large]} alt="Promoción" loading="lazy" />
        </Link>
      </div>
    </section>
  );
}
export function HomePage() {
  const section = (slug: string, grid = false, alt = false) => {
    const s = sections.find((s) => s.slug === slug);
    if (!s) return null;
    return (
      <ProductSection
        title={s.title}
        slug={slug}
        grid={grid}
        alt={alt}
        items={s.ids.map(getProduct).filter((p): p is Product => Boolean(p))}
      />
    );
  };
  return (
    <StoreLayout>
      <Hero />
      <Benefits />
      {section("ofertas")}
      <section className="fv-sec">
        <div className="fv-width">
          <ul className="fv-cats">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link to="/colecao/$slug" params={{ slug: c.slug }}>
                  <img src={assets[c.img]} alt={c.name} loading="lazy" />
                  <span>{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {section("cocinas-y-hornos", false, true)}
      <Promos
        pair={["f3aa05522c868141bce86cc60ccf-698340", "81aa87db3f725c5038c1c3b75b78-6d57f7"]}
        large="479ed2b5789d11ee0a99dce9477e-197551"
      />
      {section("sale", true, true)}
      <Promos
        pair={["f863f89e6bdc96de3348f2131641-fd9522", "268b205802929c96a02f1cc7cbaa-d80142"]}
        large="0c59fa8b9b22b7a01e41814959b3-d0b830"
      />
      {section("lavado", false, true)}
      {section("ollas", true, true)}
      {section("principais", false, true)}
      <ProductSection title="Más Vendidos" slug="mas-vendidos" items={bestSellers} grid />
      <section className="fv-sec">
        <div className="fv-width">
          <Link to="/colecao/$slug" params={{ slug: "mas-vendidos" }}>
            <img
              className="w-full rounded-xl"
              src={assets["ef6d752e95ff3f21a7bedb040d18-6b4bd0"]}
              alt="Frávega"
              loading="lazy"
            />
          </Link>
        </div>
      </section>
    </StoreLayout>
  );
}
