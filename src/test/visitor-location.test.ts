import { describe, expect, it } from "vitest";
import { cleanLocationPart, formatVisitorLocation } from "@/lib/visitor-location";

describe("Visitor location", () => {
  it("shows the identified city and postal code", () => {
    expect(formatVisitorLocation({ city: "Rosario", postalCode: "2000" })).toBe(
      "Estás en Rosario — CP 2000",
    );
  });

  it("shows only the city when the postal code is unavailable", () => {
    expect(formatVisitorLocation({ city: "Córdoba", postalCode: null })).toBe(
      "Estás en Córdoba",
    );
  });

  it("uses neutral text when no city is available", () => {
    expect(formatVisitorLocation({ city: null, postalCode: "2000" })).toBe(
      "Ubicación no disponible",
    );
  });

  it("does not turn blank location data into a place", () => {
    expect(cleanLocationPart("  ", 100)).toBeNull();
  });
});

import { vi } from "vitest";
import { lookupLocationFromBrowser } from "@/lib/visitor-location";

describe("Browser location fallback", () => {
  it("uses the next provider when the first fails", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("blocked"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ city: "Rosario", postal: "2000" })));
    const r = await lookupLocationFromBrowser(fetcher as unknown as typeof fetch);
    expect(formatVisitorLocation(r)).toBe("Estás en Rosario — CP 2000");
  });
});
