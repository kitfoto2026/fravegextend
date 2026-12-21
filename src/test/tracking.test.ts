import { beforeEach, describe, expect, it, vi } from "vitest";

const settings = {
  meta_pixel_id: "123456789",
  meta_enabled: true,
  google_tag_id: "",
  google_ads_conversion_id: "",
  google_ads_conversion_label: "",
  google_enabled: false,
};

describe("tracking events", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    delete (window as unknown as Record<string, unknown>)["fbq"];
  });
  async function setup(consent: string | null) {
    if (consent) localStorage.setItem("fv_tracking_consent", consent);
    const t = await import("@/lib/tracking");
    t.initTracking(settings);
    const fbq = vi.fn();
    (window as unknown as Record<string, unknown>)["fbq"] = fbq;
    return { t, fbq };
  }
  it("sends nothing without consent", async () => {
    const { t, fbq } = await setup(null);
    t.trackPageView("/");
    expect(fbq).not.toHaveBeenCalled();
  });
  it("sends ViewContent only once per product page", async () => {
    const { t, fbq } = await setup("granted");
    const p = { id: "x", name: "X", price: 10 };
    t.trackViewContent(p);
    t.trackViewContent(p);
    expect(fbq.mock.calls.filter((c) => c[1] === "ViewContent")).toHaveLength(1);
  });
  it("buy click sends InitiateCheckout, never Purchase", async () => {
    const { t, fbq } = await setup("granted");
    t.trackInitiateCheckout({ id: "x", name: "X", price: 10 });
    expect(fbq.mock.calls.map((c) => c[1])).toEqual(["InitiateCheckout"]);
  });
});
