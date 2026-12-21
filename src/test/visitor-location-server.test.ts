import { describe, expect, it, vi } from "vitest";
import { lookupLocationByIp } from "@/lib/visitor-location.server";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("IP location providers", () => {
  it("returns city, region, country and postal code from the primary provider", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse({
        success: true,
        city: "San Jose",
        region: "California",
        country: "United States",
        postal: "95025",
      }),
    );
    const result = await lookupLocationByIp("8.8.8.8", fetcher as unknown as typeof fetch);
    expect(result).toEqual({
      city: "San Jose",
      region: "California",
      country: "United States",
      postalCode: "95025",
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("retries the primary once and then uses the alternate provider", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("connection failed"))
      .mockResolvedValueOnce(jsonResponse({ message: "unavailable" }, 503))
      .mockResolvedValueOnce(
        jsonResponse({
          city: "Mountain View",
          region: "California",
          country_name: "United States",
          postal: "94043",
        }),
      );
    const result = await lookupLocationByIp("8.8.8.8", fetcher as unknown as typeof fetch);
    expect(result.city).toBe("Mountain View");
    expect(result.postalCode).toBe("94043");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("does not invent a postal code when the provider omits it", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse({ success: true, city: "Córdoba", region: "Córdoba", country: "Argentina" }),
    );
    const result = await lookupLocationByIp("8.8.8.8", fetcher as unknown as typeof fetch);
    expect(result.city).toBe("Córdoba");
    expect(result.postalCode).toBeNull();
  });

  it("does not send private visitor addresses to an external provider", async () => {
    const fetcher = vi.fn();
    const result = await lookupLocationByIp("192.168.1.20", fetcher as unknown as typeof fetch);
    expect(result.city).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("returns an empty location when both providers are unavailable", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
    const result = await lookupLocationByIp("8.8.8.8", fetcher as unknown as typeof fetch);
    expect(result).toEqual({ city: null, postalCode: null, region: null, country: null });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
});
