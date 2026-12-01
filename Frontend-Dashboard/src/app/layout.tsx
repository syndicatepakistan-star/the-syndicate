import type { Metadata, Viewport } from "next";
import { Providers } from "./providers";
import RouteWarmup from "@/components/RouteWarmup";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { DeferredCookieConsent } from "@/components/DeferredCookieConsent";
import { DeferredGtm } from "@/components/DeferredGtm";
import { DeferredGrin } from "@/components/DeferredGrin";
import { DeferredGlobalsCss } from "@/components/DeferredGlobalsCss";
import { DesktopBandStyles } from "@/components/DesktopBandStyles";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, DEFAULT_OG_IMAGE_PATH, getSiteUrl, SITE_NAME } from "@/lib/seo";
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_TITLE,
} from "@/lib/structuredData";
/** Tiny non-blocking-first paint shell; full Tailwind/globals via DeferredGlobalsCss. */
import "./critical-shell.css";
/* syndicate-otp.css is loaded only in OTP / checkout / affiliate-login layouts — not on marketing pages. */

const googleVerification = (process.env.GOOGLE_SITE_VERIFICATION ?? "").trim();

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: DEFAULT_SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "The Syndicate",
    "The Syndicate vault",
    "Syndicate Money Mastery",
    "Syndicate Trading",
    "Syndicate business models",
    "Syndicate behaviour psychology",
    "Syndicate faceless YouTube pack",
    "business education",
    "AI Content Automation",
    "Agentic AI",
    "The Knight membership",
    "n8n automation",
    "technical analysis trading",
  ],
  authors: [{ name: SITE_NAME, url: getSiteUrl() }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  alternates: { canonical: getSiteUrl() },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: getSiteUrl(),
    siteName: SITE_NAME,
    title: DEFAULT_SITE_TITLE,
    description: DEFAULT_SITE_DESCRIPTION,
    images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE_PATH), width: 400, height: 400, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary",
    title: DEFAULT_SITE_TITLE,
    description: DEFAULT_SITE_DESCRIPTION,
    images: [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-48.png", type: "image/png", sizes: "48x48" },
      { url: "/favicon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* No font preload here — logo LCP must win Slow 4G bandwidth (Thryon/CS Daine via deferred CSS). */}
        <JsonLd data={[buildOrganizationJsonLd(), buildWebSiteJsonLd()]} />
      </head>
      <body className="min-h-screen min-w-0 overflow-x-hidden bg-black text-white antialiased" suppressHydrationWarning>
        <DeferredGlobalsCss />
        <DesktopBandStyles />
        <DeferredGtm />
        <DeferredGrin />
        <Providers>
          <ServiceWorkerRegister />
          <RouteWarmup />
          {children}
          <DeferredCookieConsent />
        </Providers>
      </body>
    </html>
  );
}
