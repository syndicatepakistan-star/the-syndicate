"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { GRIN_SCRIPT_SRC, trackGrinPageView } from "@/lib/grinAffiliate";

/**
 * GRIN Affiliate SDK.
 *
 * Verify installation opens ?grin-verify=... and the SDK confirms only inside
 * start(), which runs when trackOnLoad is true (SDK default).
 * Do not set trackOnLoad:false or gate the script behind consent — verify fails.
 */
export function DeferredGrin() {
  const pathname = usePathname();
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    if (!scriptReady) return;
    // Extra pageView on client navigations (first load is handled by trackOnLoad).
    trackGrinPageView();
  }, [scriptReady, pathname]);

  return (
    <Script
      id="grin-affiliate-sdk"
      src={GRIN_SCRIPT_SRC}
      strategy="afterInteractive"
      onReady={() => setScriptReady(true)}
      onLoad={() => setScriptReady(true)}
    />
  );
}
