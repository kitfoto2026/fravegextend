import type { Product } from "./store-types";
export const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function searchProducts(products: Product[], query: string) {
  const words = normalizeSearch(query).trim().split(/\s+/);
  return products.filter((p) =>
    words.every((word) => normalizeSearch(p.name + " " + p.brand).includes(word)),
  );
}
