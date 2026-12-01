"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import {
  COOKIE_CONSENT_KEY,
  readCookieConsent,
  type CookieConsentValue,
} from "@/components/CookieConsentBanner";
import { GRIN_SCRIPT_SRC, trackGrinPageView } from "@/lib/grinAffiliate";

/**
 * GRIN Affiliate SDK — loads only after marketing cookie consent.
 * trackOnLoad is false for Next.js; we call pageView() on route changes.
 */
export function DeferredGrin() {
  const pathname = usePathname();
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    const syncConsent = (value: CookieConsentValue | null = readCookieConsent()) => {
      // Attribution cookies/storage: only when user accepts (not "essential"/reject-all).
      setConsentAccepted(value === "accepted");
    };
    syncConsent();

    const onStorage = (e: StorageEvent) => {
      if (e.key === COOKIE_CONSENT_KEY) syncConsent();
    };
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<CookieConsentValue>).detail;
      syncConsent(detail ?? readCookieConsent());
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("syndicate-cookie-consent", onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("syndicate-cookie-consent", onCustom);
    };
  }, []);

  useEffect(() => {
    if (!consentAccepted || !scriptReady) return;
    trackGrinPageView();
  }, [consentAccepted, scriptReady, pathname]);

  if (!consentAccepted) return null;

  return (
    <>
      <Script id="grin-affiliate-options" strategy="afterInteractive">{`
        window.GrinOptions = {
          debug: ${process.env.NODE_ENV !== "production"},
          attributionWindow: 90,
          trackOnLoad: false,
          useLocalStorage: true,
          useCookies: true,
        };
      `}</Script>
      <Script
        id="grin-affiliate-sdk"
        src={GRIN_SCRIPT_SRC}
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onLoad={() => setScriptReady(true)}
      />
    </>
  );
}
