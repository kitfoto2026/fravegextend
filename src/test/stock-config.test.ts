import { describe, expect, it } from "vitest";
import { getProduct, products } from "@/lib/store-data";
import { stockMessage, stockQuantities } from "@/lib/stock-config";

describe("Fixed product stock", () => {
  it("keeps the Hudson quantity fixed at 9", () => {
    const id = "bateria-cocina-hudson-ceramica-antiadherente-granito-9-pz";
    expect(getProduct(id)?.stockQuantity).toBe(9);
    expect(getProduct(id)?.stockQuantity).toBe(9);
  });

  it("assigns 7 and 11 to other products", () => {
    expect(getProduct("freidora-de-aire-novohome-doble-cesto-digital")?.stockQuantity).toBe(7);
    expect(
      getProduct("juego-vajilla-x18-playo-hondo-postre-flat-baunilha-oxford")?.stockQuantity,
    ).toBe(11);
  });

  it("configures every product individually using only the confirmed quantities", () => {
    expect(Object.keys(stockQuantities)).toHaveLength(products.length);
    expect(
      products.every(
        (product) =>
          product.stockQuantity !== undefined &&
          product.stockQuantity === stockQuantities[product.id] &&
          [7, 9, 11].includes(product.stockQuantity),
      ),
    ).toBe(true);
    expect(new Set(products.map((product) => product.stockQuantity))).toEqual(new Set([7, 9, 11]));
  });

  it("formats the fixed quantity in the stock notice", () => {
    expect(stockMessage(7)).toBe("¡Solo quedan 7 unidades!");
    expect(stockMessage(9)).toBe("¡Solo quedan 9 unidades!");
    expect(stockMessage(11)).toBe("¡Solo quedan 11 unidades!");
  });
});
