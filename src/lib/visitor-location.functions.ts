import { createServerFn } from "@tanstack/react-start";
import {
  getRequest,
  getRequestHeader,
  getRequestIP,
  setResponseHeader,
} from "@tanstack/react-start/server";
import {
  cleanLocationPart,
  normalizePublicIp,
  type VisitorLocation,
} from "./visitor-location";

type CloudflareRequest = Request & {
  cf?: { city?: string; postalCode?: string; region?: string; country?: string };
};

export const getVisitorLocation = createServerFn({ method: "GET" }).handler(
  async (): Promise<VisitorLocation> => {
    const request = getRequest() as CloudflareRequest;
    setResponseHeader("cache-control", "private, no-store");

    const cloudflareLocation: VisitorLocation = {
      city: cleanLocationPart(getRequestHeader("cf-ipcity") ?? request.cf?.city, 100),
      postalCode: cleanLocationPart(
        getRequestHeader("cf-postal-code") ?? request.cf?.postalCode,
        20,
      ),
      region: cleanLocationPart(getRequestHeader("cf-region") ?? request.cf?.region, 100),
      country: cleanLocationPart(getRequestHeader("cf-ipcountry") ?? request.cf?.country, 100),
    };
    if (cloudflareLocation.city) return cloudflareLocation;

    const ip =
      normalizePublicIp(getRequestHeader("cf-connecting-ip")) ??
      normalizePublicIp(getRequestIP({ xForwardedFor: true }));
    const { lookupLocationByIp } = await import("./visitor-location.server");
    return lookupLocationByIp(ip);
  },
);
