import { z } from "zod";
import type { Product } from "./store-types";

export const productPriceSchema = z.object({
  productId: z.string().min(1).max(200),
  price: z.number().finite().positive().max(999_999_999_999.99)
    .multipleOf(0.01, "Use como máximo dos decimales."),
});

export type ProductPrices = Record<string, number>;

/** Keep source data intact; only replace the current selling price and derived discount. */
export function applyProductPrice(product: Product, prices: ProductPrices): Product {
  const price = prices[product.id];
  if (price === undefined || !Number.isFinite(price) || price <= 0) return product;
  const updated = { ...product, price };
  if (product.oldPrice && product.oldPrice > price) {
    updated.discount = Math.round((1 - price / product.oldPrice) * 100);
  } else {
    delete updated.oldPrice;
    delete updated.discount;
  }
  return updated;
}