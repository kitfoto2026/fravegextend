import { useMemo } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { productPricesQuery } from "./store-config";
import { applyProductPrice } from "./product-prices";
import type { Product } from "./store-types";

export function usePricedProduct(product: Product) {
  const { data } = useSuspenseQuery(productPricesQuery);
  return useMemo(() => applyProductPrice(product, data), [product, data]);
}

export function usePricedProducts(products: Product[]) {
  const { data } = useSuspenseQuery(productPricesQuery);
  return useMemo(() => products.map((product) => applyProductPrice(product, data)), [products, data]);
}