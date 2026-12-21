import {
  cleanLocationPart,
  emptyVisitorLocation,
  normalizePublicIp,
  type VisitorLocation,
} from "./visitor-location";

type Fetcher = typeof fetch;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown, maxLength: number) {
  return cleanLocationPart(typeof value === "string" ? value : null, maxLength);
}

function locationFrom(record: Record<string, unknown>): VisitorLocation {
  return {
    city: text(record["city"], 100),
    postalCode: text(record["postal"], 20),
    region: text(record["region"], 100),
    country: text(record["country"] ?? record["country_name"], 100),
  };
}

async function requestJson(url: string, fetcher: Fetcher): Promise<unknown> {
  const response = await fetcher(url, {
    headers: { Accept: "application/json", "User-Agent": "FravegaLocation/1.0" },
    redirect: "manual",
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error(`Location service returned ${response.status}`);
  return response.json();
}

async function lookupPrimary(ip: string, fetcher: Fetcher) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const data = asRecord(
        await requestJson(`https://ipwho.is/${encodeURIComponent(ip)}`, fetcher),
      );
      return data?.["success"] === true ? locationFrom(data) : null;
    } catch {
      // One controlled retry, then the alternate provider is used.
    }
  }
  return null;
}

async function lookupAlternate(ip: string, fetcher: Fetcher) {
  try {
    const data = asRecord(
      await requestJson(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, fetcher),
    );
    return data && data["error"] !== true ? locationFrom(data) : null;
  } catch {
    return null;
  }
}

export async function lookupLocationByIp(
  value: string | null | undefined,
  fetcher: Fetcher = fetch,
): Promise<VisitorLocation> {
  const ip = normalizePublicIp(value);
  if (!ip) return emptyVisitorLocation();

  const primary = await lookupPrimary(ip, fetcher);
  if (primary?.city) return primary;

  const alternate = await lookupAlternate(ip, fetcher);
  return alternate?.city ? alternate : emptyVisitorLocation();
}
