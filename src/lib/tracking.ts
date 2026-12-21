import type { TrackingSettings } from "./store-config";

type Consent = "granted" | "denied" | null;
const KEY = "fv_tracking_consent";
type W = Window & {
  fbq?: ((...a: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[] };
  _fbq?: unknown;
  dataLayer?: unknown[];
  gtag?: (...a: unknown[]) => void;
};

export function readConsent(): Consent {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(KEY);
  return v === "granted" || v === "denied" ? v : null;
}
export function writeConsent(value: "granted" | "denied") {
  window.localStorage.setItem(KEY, value);
}

let active: TrackingSettings | null = null;
let loadedMeta = "";
let loadedGoogle = "";
const sent = new Set<string>();

/** Sends an event at most once per dedupe key (e.g. PageView per path). */
function once(key: string) {
  if (sent.has(key)) return false;
  sent.add(key);
  return true;
}

function loadScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

export function initTracking(settings: TrackingSettings | null) {
  const w = window as W;
  active = settings;
  if (!settings || readConsent() !== "granted") return;
  if (settings.meta_enabled && settings.meta_pixel_id && loadedMeta !== settings.meta_pixel_id) {
    if (!w.fbq) {
      const n = function (this: unknown, ...a: unknown[]) {
        const self = n as unknown as { callMethod?: (...x: unknown[]) => void; queue: unknown[] };
        if (self.callMethod) self.callMethod(...a);
        else self.queue.push(a);
      } as unknown as NonNullable<W["fbq"]> & Record<string, unknown>;
      n["push"] = n;
      n["loaded"] = true;
      n["version"] = "2.0";
      n.queue = [];
      w.fbq = n;
      w._fbq = n;
      loadScript("https://connect.facebook.net/en_US/fbevents.js");
    }
    w.fbq("init", settings.meta_pixel_id);
    loadedMeta = settings.meta_pixel_id;
  }
  const tagId = settings.google_tag_id || settings.google_ads_conversion_id;
  if (settings.google_enabled && tagId && loadedGoogle !== tagId) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    if (tagId.startsWith("GTM-")) {
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      loadScript("https://www.googletagmanager.com/gtm.js?id=" + tagId);
    } else {
      loadScript("https://www.googletagmanager.com/gtag/js?id=" + tagId);
      w.gtag("js", new Date());
      w.gtag("config", tagId, { send_page_view: false });
      if (settings.google_ads_conversion_id && settings.google_ads_conversion_id !== tagId)
        w.gtag("config", settings.google_ads_conversion_id);
    }
    loadedGoogle = tagId;
  }
}

function emit(
  meta: string,
  google: string,
  key: string,
  params: Record<string, unknown> = {},
) {
  const w = window as W;
  if (!active || readConsent() !== "granted" || !once(key)) return;
  if (active.meta_enabled && w.fbq) w.fbq("track", meta, params);
  if (active.google_enabled && w.gtag) w.gtag("event", google, params);
}

let pageViews = 0;
/** Call once per completed navigation; the counter keys each view so none repeat. */
export function trackPageView(path: string) {
  pageViews += 1;
  emit("PageView", "page_view", "pv:" + pageViews + ":" + path, {
    page_path: path,
  });
}
export function trackViewContent(p: { id: string; name: string; price: number }) {
  emit("ViewContent", "view_item", "vc:" + p.id + ":" + location.pathname, {
    content_ids: [p.id],
    content_name: p.name,
    content_type: "product",
    value: p.price,
    currency: "ARS",
  });
}
/** Click on the buy button. Never a Purchase: payment happens on the external checkout. */
export function trackInitiateCheckout(p: { id: string; name: string; price: number }) {
  emit("InitiateCheckout", "begin_checkout", "ic:" + p.id + ":" + Date.now(), {
    content_ids: [p.id],
    content_name: p.name,
    value: p.price,
    currency: "ARS",
  });
}
/**
 * Prepared for a future confirmed-payment integration only (e.g. a provider webhook or
 * a verified thank-you page). Not called anywhere in the store today.
 */
export function trackPurchase(order: { id: string; value: number }) {
  emit("Purchase", "purchase", "purchase:" + order.id, {
    value: order.value,
    currency: "ARS",
    transaction_id: order.id,
  });
}
