/** Accepts only absolute http(s) URLs as checkout links. */
export function normalizeCheckoutUrl(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
export const trackingIdPatterns = {
  meta_pixel_id: /^\d{5,20}$/,
  google_tag_id: /^(G|GT|AW|GTM)-[A-Z0-9]{4,20}$/,
  google_ads_conversion_id: /^AW-\d{5,15}$/,
  google_ads_conversion_label: /^[A-Za-z0-9_-]{3,40}$/,
} as const;
