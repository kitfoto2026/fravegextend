export interface VisitorLocation {
  city: string | null;
  postalCode: string | null;
  region: string | null;
  country: string | null;
}

export function emptyVisitorLocation(): VisitorLocation {
  return { city: null, postalCode: null, region: null, country: null };
}

export function cleanLocationPart(value: string | null | undefined, maxLength: number) {
  const cleaned = value
    ?.replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, maxLength);
  return cleaned || null;
}

export function normalizePublicIp(value: string | null | undefined) {
  let ip = value?.split(",")[0]?.trim() ?? "";
  if (ip.startsWith("[") && ip.endsWith("]")) ip = ip.slice(1, -1);
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  if (!ip || ip.length > 64 || !/^[0-9a-fA-F:.]+$/.test(ip)) return null;

  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (
      parts.length !== 4 ||
      parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)
    )
      return null;
    const numbers = parts.map(Number);
    const a = numbers[0] ?? 0;
    const b = numbers[1] ?? 0;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19))
    )
      return null;
    return numbers.join(".");
  }

  if (!ip.includes(":")) return null;
  const normalized = ip.toLowerCase();
  if (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    /^fe[89ab]/.test(normalized)
  )
    return null;
  return ip;
}

export function formatVisitorLocation(
  location: Pick<VisitorLocation, "city" | "postalCode">,
) {
  if (!location.city) return "Ubicación no disponible";
  return `Estás en ${location.city}${location.postalCode ? ` — CP ${location.postalCode}` : ""}`;
}

type BrowserFetcher = typeof fetch;

function pick(value: unknown, maxLength: number) {
  return cleanLocationPart(typeof value === "string" ? value : null, maxLength);
}

const browserProviders: Array<{
  url: string;
  parse: (d: Record<string, unknown>) => VisitorLocation | null;
}> = [
  {
    url: "https://ipwho.is/",
    parse: (d) =>
      d["success"] === true
        ? { city: pick(d["city"], 100), postalCode: pick(d["postal"], 20), region: pick(d["region"], 100), country: pick(d["country"], 100) }
        : null,
  },
  {
    url: "https://ipapi.co/json/",
    parse: (d) =>
      d["error"] === true
        ? null
        : { city: pick(d["city"], 100), postalCode: pick(d["postal"], 20), region: pick(d["region"], 100), country: pick(d["country_name"], 100) },
  },
  {
    url: "https://get.geojs.io/v1/ip/geo.json",
    parse: (d) => ({ city: pick(d["city"], 100), postalCode: null, region: pick(d["region"], 100), country: pick(d["country"], 100) }),
  },
];

/** Looks up the visitor's own public IP location from the browser (no GPS). */
export async function lookupLocationFromBrowser(
  fetcher: BrowserFetcher = fetch,
): Promise<VisitorLocation> {
  for (const provider of browserProviders) {
    try {
      const response = await fetcher(provider.url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) continue;
      const data: unknown = await response.json();
      if (!data || typeof data !== "object" || Array.isArray(data)) continue;
      const location = provider.parse(data as Record<string, unknown>);
      if (location?.city) return location;
    } catch {
      // try the next provider
    }
  }
  return emptyVisitorLocation();
}
