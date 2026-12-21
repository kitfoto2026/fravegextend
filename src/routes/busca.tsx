import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CatalogPage } from "@/components/store/catalog";
import { products } from "@/lib/store-data";
import { searchProducts } from "@/lib/search-logic";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/busca")({
  validateSearch: z.object({ q: z.string().catch("").default("") }),
  head: () =>
    storeHead(
      "Buscar productos",
      "Buscá productos, marcas, tecnología y artículos para tu hogar en Frávega.",
    ),
  component: Search,
});
function Search() {
  const { q } = Route.useSearch();
  return (
    <CatalogPage
      key={q}
      title={q ? "Resultados para “" + q + "”" : "Todos los productos"}
      items={searchProducts(products, q)}
      query={q}
    />
  );
}
