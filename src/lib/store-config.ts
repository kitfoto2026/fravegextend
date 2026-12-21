import { queryOptions, useQuery } from "@tanstack/react-query";
import { getCheckoutLinks, getPublicTracking, getPublicProductPrices } from "./store-config.functions";

export const productPricesQuery = queryOptions({
  queryKey: ["product-prices"],
  queryFn: () => getPublicProductPrices(),
  staleTime: 0,
});

export interface TrackingSettings {
  meta_pixel_id: string;
  meta_enabled: boolean;
  google_tag_id: string;
  google_ads_conversion_id: string;
  google_ads_conversion_label: string;
  google_enabled: boolean;
}

export const checkoutLinksQuery = queryOptions({
  queryKey: ["checkout-links"],
  queryFn: () => getCheckoutLinks(),
  staleTime: 60_000,
});

export const trackingQuery = queryOptions({
  queryKey: ["tracking-settings"],
  queryFn: (): Promise<TrackingSettings | null> => getPublicTracking(),
  staleTime: 5 * 60_000,
});

/** Checkout URL for a product: undefined while loading, null when none is registered. */
export function useCheckoutUrl(productId: string) {
  const q = useQuery(checkoutLinksQuery);
  if (!q.data) return q.isError ? null : undefined;
  return q.data[productId] ?? null;
}
