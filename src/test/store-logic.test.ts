import { describe, expect, it } from "vitest";
import { searchProducts } from "@/lib/search-logic";
import { normalizeCheckoutUrl } from "@/lib/checkout-url";
import { products, collectionProducts, getProduct } from "@/lib/store-data";
describe("Recovered store rules", () => {
  it("preserves the recovered Hudson price of ARS 39990", () =>
    expect(getProduct("bateria-cocina-hudson-ceramica-antiadherente-granito-9-pz")?.price).toBe(
      39990,
    ));
  it("preserves the recovered Oxford price of ARS 27990", () =>
    expect(getProduct("juego-vajilla-x18-playo-hondo-postre-flat-baunilha-oxford")?.price).toBe(
      27990,
    ));
  it("keeps the original nine offers in their original order", () => {
    const offers = collectionProducts("ofertas");
    expect(offers).toHaveLength(9);
    expect(offers[0]?.id).toBe("silla-ejecutiva-reclinable-apoyapies");
  });
  it("searches by product name without case or accent sensitivity", () =>
    expect(
      searchProducts(products, "BATERÍA hudson").some(
        (p) => p.id === "bateria-cocina-hudson-ceramica-antiadherente-granito-9-pz",
      ),
    ).toBe(true));
  it("returns no products for a non-matching search", () =>
    expect(searchProducts(products, "zzzz-no-such-product")).toEqual([]));
  it("accepts an https checkout link", () =>
    expect(normalizeCheckoutUrl(" https://pay.example.com/p/1 ")).toBe("https://pay.example.com/p/1"));
  it("rejects a non-http checkout link", () =>
    expect(normalizeCheckoutUrl("javascript:alert(1)")).toBeNull());
  it("treats an empty checkout link as none", () => expect(normalizeCheckoutUrl("  ")).toBeNull());
});
