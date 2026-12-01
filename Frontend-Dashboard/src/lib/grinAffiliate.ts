/**
 * Thin helpers around GRIN Affiliate SDK (https://sdks.grin.ai/affiliate.js).
 * Browser conversion is a claim; backend signed order.paid verifies it.
 */

export type GrinAttribution = Record<string, unknown>;

export type GrinConversionInput = {
  total: number;
  currency?: string;
  orderId: string;
  customerId?: string;
  checkoutToken?: string;
  discountCodesUsed?: string[];
  attribution?: GrinAttribution;
};

type GrinAffiliateApi = {
  pageView?: () => void;
  conversion?: (input: GrinConversionInput) => void;
  getAttribution?: () => GrinAttribution | null;
};

declare global {
  interface Window {
    GrinOptions?: {
      debug?: boolean;
      attributionWindow?: number;
      trackOnLoad?: boolean;
      useLocalStorage?: boolean;
      useCookies?: boolean;
    };
    GrinAffiliate?: GrinAffiliateApi;
  }
}

const GRIN_SCRIPT_SRC = "https://sdks.grin.ai/affiliate.js";
const FIRED_ORDER_KEY = "grin_conversion_orders";

function readFiredOrders(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.sessionStorage.getItem(FIRED_ORDER_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === "string" && v.trim().length > 0));
  } catch {
    return new Set();
  }
}

function markOrderFired(orderId: string): void {
  if (typeof window === "undefined") return;
  const next = readFiredOrders();
  next.add(orderId);
  try {
    window.sessionStorage.setItem(FIRED_ORDER_KEY, JSON.stringify([...next]));
  } catch {
    // Ignore storage errors.
  }
}

export function getGrinAffiliate(): GrinAffiliateApi | null {
  if (typeof window === "undefined") return null;
  return window.GrinAffiliate ?? null;
}

function ensureGrinOptions(): void {
  if (typeof window === "undefined") return;
  // Keep SDK defaults (trackOnLoad: true) so GRIN install verify works.
  window.GrinOptions = {
    debug: false,
    attributionWindow: 90,
    trackOnLoad: true,
    useLocalStorage: true,
    useCookies: true,
    ...(window.GrinOptions || {}),
  };
}

/** Inject CDN script if DeferredGrin has not mounted yet (e.g. success page race). */
function ensureGrinScriptTag(): void {
  if (typeof document === "undefined") return;
  ensureGrinOptions();
  if (document.querySelector(`script[src="${GRIN_SCRIPT_SRC}"]`)) return;
  const el = document.createElement("script");
  el.src = GRIN_SCRIPT_SRC;
  el.async = true;
  el.id = "grin-affiliate-sdk-fallback";
  document.body.appendChild(el);
}

/** Wait until SDK is ready (loaded event or polling). */
export function waitForGrinReady(timeoutMs = 4000): Promise<GrinAffiliateApi | null> {
  if (typeof window === "undefined") return Promise.resolve(null);

  const existing = getGrinAffiliate();
  if (existing?.conversion || existing?.pageView) return Promise.resolve(existing);

  ensureGrinScriptTag();

  return new Promise((resolve) => {
    let settled = false;
    const finish = (api: GrinAffiliateApi | null) => {
      if (settled) return;
      settled = true;
      window.clearInterval(poll);
      window.clearTimeout(timer);
      window.removeEventListener("grin-affiliate:loaded", onLoaded);
      resolve(api);
    };

    const onLoaded = () => finish(getGrinAffiliate());
    window.addEventListener("grin-affiliate:loaded", onLoaded);

    const poll = window.setInterval(() => {
      const api = getGrinAffiliate();
      if (api?.conversion || api?.pageView) finish(api);
    }, 150);

    const timer = window.setTimeout(() => finish(getGrinAffiliate()), timeoutMs);
  });
}

export function trackGrinPageView(): void {
  try {
    getGrinAffiliate()?.pageView?.();
  } catch {
    // Optional tracking.
  }
}

/**
 * Fire once per orderId in this browser session.
 * orderId should be the Stripe Checkout Session id (cs_live_... / cs_test_...).
 */
export async function trackGrinConversion(input: {
  total: number;
  currency?: string;
  orderId: string;
  customerId?: string;
}): Promise<boolean> {
  const orderId = (input.orderId || "").trim();
  if (!orderId) return false;
  if (!(input.total > 0) || !Number.isFinite(input.total)) return false;
  if (readFiredOrders().has(orderId)) return false;

  const api = await waitForGrinReady(4000);
  if (!api?.conversion) return false;

  const currency = (input.currency || "USD").trim().toUpperCase() || "USD";
  const payload: GrinConversionInput = {
    total: Number(input.total.toFixed(2)),
    currency,
    orderId,
  };
  const customerId = (input.customerId || "").trim();
  if (customerId) payload.customerId = customerId;

  try {
    api.conversion(payload);
    markOrderFired(orderId);
    return true;
  } catch {
    return false;
  }
}

export { GRIN_SCRIPT_SRC };
