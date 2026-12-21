import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreLayout } from "./chrome";
import { ProductCard } from "./product-card";
import type { Product } from "@/lib/store-types";
import { usePricedProducts } from "@/lib/use-product-prices";
export function CatalogPage({
  title,
  items: sourceItems,
  query = "",
}: {
  title: string;
  items: Product[];
  query?: string;
}) {
  const items = usePricedProducts(sourceItems);
  const [filters, setFilters] = useState(false),
    [brand, setBrand] = useState(""),
    [min, setMin] = useState(""),
    [max, setMax] = useState(""),
    [sort, setSort] = useState("relevance");
  const filtered = useMemo(() => {
    let result = items.filter(
      (p) =>
        (!brand || p.brand === brand) &&
        (!min || p.price >= Number(min)) &&
        (!max || p.price <= Number(max)),
    );
    if (sort === "price-asc") result = [...result].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") result = [...result].sort((a, b) => b.price - a.price);
    if (sort === "discount")
      result = [...result].sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0));
    if (sort === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }, [items, brand, min, max, sort]);
  return (
    <StoreLayout>
      <section className="fv-sec fv-page">
        <div className="fv-width">
          <div className="fv-sec__head fv-filter-head">
            <h2>{title}</h2>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Filtros y ordenación"
                title="Filtros y ordenación"
                onClick={() => setFilters((f) => !f)}
              >
                <SlidersHorizontal />
              </Button>
              <span className="text-sm text-muted-foreground">{filtered.length} productos</span>
            </div>
          </div>
          {filters && (
            <div className="fv-filters">
              <label>
                Marca
                <select value={brand} onChange={(e) => setBrand(e.target.value)}>
                  <option value="">Todas las marcas</option>
                  {[...new Set(items.map((p) => p.brand))].sort().map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>
              <label>
                Precio desde
                <input
                  type="number"
                  min="0"
                  value={min}
                  onChange={(e) => setMin(e.target.value)}
                  aria-label="Precio desde"
                />
              </label>
              <label>
                Precio hasta
                <input
                  type="number"
                  min="0"
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                  aria-label="Precio hasta"
                />
              </label>
              <label>
                Ordenar por
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="relevance">Más relevantes</option>
                  <option value="price-asc">Menor precio</option>
                  <option value="price-desc">Mayor precio</option>
                  <option value="discount">Mayor descuento</option>
                  <option value="name">Nombre</option>
                </select>
              </label>
              <Button
                variant="link"
                onClick={() => {
                  setBrand("");
                  setMin("");
                  setMax("");
                  setSort("relevance");
                }}
              >
                Limpiar filtros
              </Button>
            </div>
          )}
          {filtered.length ? (
            <div className="fv-grid">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="fv-empty">
              <h3>No encontramos productos</h3>
              <p className="text-muted-foreground">
                {query
                  ? `No hay resultados para “${query}”.`
                  : "No hay productos que coincidan con los filtros."}
              </p>
            </div>
          )}
        </div>
      </section>
    </StoreLayout>
  );
}
