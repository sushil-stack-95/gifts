import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AffiliateTracker } from "@/components/AffiliateTracker";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { getSiteUrl } from "@/lib/seo-data";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Vibears Gifts — Custom Gifts & 300 DPI Personalized Gifting India",
    template: "%s",
  },
  description:
    "Design personalized 300 DPI mugs, 100% cotton apparel, and laser-engraved keepsakes with live canvas preview, pan-India courier quotes, and automated Merch Factory fulfillment.",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
  openGraph: {
    type: "website",
    siteName: "Vibears Gifts",
    title: "Vibears Gifts — Custom Gifts & 300 DPI Personalized Gifting India",
    description:
      "Design personalized 300 DPI mugs, 100% cotton apparel, and laser-engraved keepsakes delivered across India.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vibears Gifts — Custom Gifts India",
    description:
      "Live canvas gift customizer with 300 DPI print verification and pan-India courier tracking.",
  },
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Vibears Gifts",
      url: siteUrl,
      email: "support@vibears.in",
    },
    {
      "@type": "WebSite",
      name: "Vibears Gifts",
      url: siteUrl,
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteUrl}/catalog`,
      },
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF7F2] text-[#1C1917] font-sans selection:bg-[#C2410C]/15 selection:text-[#C2410C]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <CartProvider>
          <Suspense fallback={null}>
            <AffiliateTracker />
          </Suspense>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </CartProvider>
        <AnalyticsScripts />
      </body>
    </html>
  );
}
