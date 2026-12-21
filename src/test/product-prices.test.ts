import { describe, expect, it } from "vitest";
import { applyProductPrice, productPriceSchema } from "@/lib/product-prices";
import { getProduct, money } from "@/lib/store-data";
import type { Product } from "@/lib/store-types";

const original: Product = { id: "one", brand: "Test", name: "Test", image: "", price: 100, oldPrice: 200, discount: 50 };

describe("Individual product prices", () => {
  it("edits one product without changing another or mutating the original", () => {
    const prices = { one: 75.5 };
    expect(applyProductPrice(original, prices).price).toBe(75.5);
    expect(applyProductPrice({ ...original, id: "two" }, prices).price).toBe(100);
    expect(original.price).toBe(100);
  });
  it("keeps the recovered price when no override exists", () => {
    const product = getProduct("bateria-cocina-hudson-ceramica-antiadherente-granito-9-pz");
    if (!product) throw new Error("Missing source product");
    expect(applyProductPrice(product, {}).price).toBe(39990);
  });
  it("recalculates discount against the original comparison price", () => {
    expect(applyProductPrice(original, { one: 150 }).discount).toBe(25);
  });
  it("does not advertise an invalid discount when the edited price reaches the comparison price", () => {
    expect(applyProductPrice(original, { one: 200 }).discount).toBeUndefined();
    expect(applyProductPrice(original, { one: 250 }).oldPrice).toBeUndefined();
  });
  it("accepts positive prices with centavos", () => {
    expect(productPriceSchema.safeParse({ productId: "one", price: 39990.25 }).success).toBe(true);
    expect(money(39990.25)).toBe("$39.990,25");
  });
  it("rejects zero, negative, infinite and overprecise values", () => {
    for (const price of [0, -1, Infinity, NaN, 10.123, 10.00001]) {
      expect(productPriceSchema.safeParse({ productId: "one", price }).success).toBe(false);
    }
  });
});