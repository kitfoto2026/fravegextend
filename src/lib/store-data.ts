import catalog from "./catalog.json";
import originalAssets from "./original-assets.json";
import mediaIndex from "./media-index.json";
import recoveredSections from "./sections.json";
import recoveredBestSellers from "./bestsellers.json";
import type { Product } from "./store-types";
import { stockQuantities } from "./stock-config";
import bannerArbolesAdornos from "../assets/banners/banner-arboles-adornos.jpg";
import bannerFindeXxlCupones from "../assets/banners/banner-finde-xxl-cupones.jpg";
import bannerBlackXxl from "../assets/banners/banner-black-xxl.jpg";
const index: Record<string, string> = mediaIndex;
function media(url: string) {
  const file = index[url];
  return file ? "/media/" + file.replace(/\.asset\.json$/, "") : "";
}
function recover(value: unknown): unknown {
  if (typeof value === "string" && index[value]) return media(value);
  if (Array.isArray(value)) return value.map(recover);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, recover(v)]));
  return value;
}
const recoveredProducts = recover(catalog) as Product[];
export const products = recoveredProducts.map((product) => {
  const stockQuantity = stockQuantities[product.id];
  return stockQuantity === undefined ? { ...product } : { ...product, stockQuantity };
});
const customBannerAssets: Record<string, string> = {
  "banner-arboles-adornos": bannerArbolesAdornos,
  "banner-finde-xxl-cupones": bannerFindeXxlCupones,
  "banner-black-xxl": bannerBlackXxl,
};
export const assets: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(originalAssets).map(([key, value]) => [key, media(value)]),
  ),
  ...customBannerAssets,
};
export const sections = recoveredSections;
export const bestSellers = recoveredBestSellers
  .map((id) => products.find((p) => p.id === id))
  .filter((p): p is Product => Boolean(p));
export const categories = [
  { name: "Bazar", slug: "ollas", img: "chatgpt-image-14-de-set-de-2026-21-00-55-106b36" },
  { name: "Celulares", slug: "celular", img: "chatgpt-image-14-de-set-de-2026-20-41-37-a736fd" },
  {
    name: "Cocinas y Hornos",
    slug: "cocinas-y-hornos",
    img: "chatgpt-image-14-de-set-de-2026-20-53-39-540127",
  },
  {
    name: "Colchones Y Sommiers",
    slug: "colchones-y-sommiers",
    img: "chatgpt-image-14-de-set-de-2026-21-01-40-7d12d0",
  },
  {
    name: "Heladeras Freezers",
    slug: "heladeras-freezers",
    img: "chatgpt-image-14-de-set-de-2026-20-43-15-765ebc",
  },
  { name: "Lavado", slug: "lavado", img: "chatgpt-image-14-de-set-de-2026-20-44-10-3819ed" },
  {
    name: "Pequeños Electro",
    slug: "pequenos-electro",
    img: "chatgpt-image-14-de-set-de-2026-20-52-09-2e2ea2",
  },
  {
    name: "Televisores",
    slug: "televisores",
    img: "chatgpt-image-14-de-set-de-2026-20-49-28-b47059",
  },
];
export const banners = [
  "banner-arboles-adornos",
  "banner-finde-xxl-cupones",
  "banner-black-xxl",
];
export const money = (value: number) =>
  "$" + value.toLocaleString("es-AR", { maximumFractionDigits: 2 });
export const getProduct = (id: string) => products.find((p) => p.id === id);
export function collectionProducts(slug: string) {
  const section = sections.find((s) => s.slug === slug);
  if (section) return section.ids.map(getProduct).filter((p): p is Product => Boolean(p));
  if (slug === "mas-vendidos") return products;
  const matchers: Record<string, RegExp> = {
    celular: /celular|smartphone/i,
    televisores: /televisor|smart tv/i,
    "heladeras-freezers": /heladera|freezer/i,
    "colchones-y-sommiers": /colch[oó]n|sommier/i,
    "pequenos-electro": /freidora|cafetera|licuadora|microondas|calentador/i,
  };
  const matcher = matchers[slug];
  return matcher ? products.filter((p) => matcher.test(p.name)) : [];
}
export function collectionTitle(slug: string) {
  return (
    sections.find((s) => s.slug === slug)?.title ??
    categories.find((c) => c.slug === slug)?.name ??
    (slug === "mas-vendidos" ? "Más Vendidos" : "Productos")
  );
}
