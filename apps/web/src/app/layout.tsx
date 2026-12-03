import { SessionProvider } from "@/components/SessionProvider";
import { CartHydrationProvider } from "@/components/CartHydrationProvider";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StorefrontNavigation } from "@/components/navigation/StorefrontNavigation";
import { CommandPalette } from "@/components/navigation/CommandPalette";
import { Footer } from "@/components/footer/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { AuthPortal } from "@/components/AuthPortal";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeBootstrapScript } from "@/components/theme/ThemeBootstrapScript";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gorkhakart.com";

export const viewport: Viewport = {
  themeColor: "#0284c7",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Gorkhacart — Online Shopping in Nepal | Made in Nepal 🇳🇵",
    template: "%s | Gorkhacart Nepal",
  },
  description: "Nepal's trusted shopping marketplace for electronics, fashion, groceries, and genuine Made in Nepal handicrafts with Cash on Delivery across 77 districts.",
  applicationName: "Gorkhacart",
  authors: [{ name: "Gorkhacart Team", url: `${SITE_URL}/about` }],
  creator: "Gorkhacart Nepal Pvt. Ltd.",
  publisher: "Gorkhacart Nepal",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_NP",
    url: SITE_URL,
    siteName: "Gorkhacart Nepal",
    title: "Gorkhacart — Online Shopping in Nepal | Best Deals 🇳🇵",
    description: "Shop electronics, authentic handicrafts, organic foods, and fashion across all 77 districts of Nepal. Fast Cash on Delivery, eSewa & Khalti support.",
    images: [
      {
        url: "/logo.png",
        width: 1200,
        height: 630,
        alt: "Gorkhacart — Nepal Multi-Vendor E-Commerce Marketplace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorkhacart — Online Shopping in Nepal | Best Deals 🇳🇵",
    description: "Shop electronics, genuine Made in Nepal goods, and home essentials with fast nationwide delivery.",
    images: ["/logo.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Global Structured Data: Organization & WebSite (Google Rich Result Eligible)
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Gorkhacart Nepal Pvt. Ltd.",
    alternateName: "Gorkhacart",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description: "Premier online shopping destination empowering Nepali artisans and businesses nationwide.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Putalisadak, Ward No. 28",
      addressLocality: "Kathmandu",
      addressRegion: "Bagmati",
      postalCode: "44600",
      addressCountry: "NP",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: "+977-1-4455667",
        contactType: "customer service",
        areaServed: "NP",
        availableLanguage: ["Nepali", "English"],
      },
    ],
    sameAs: [
      "https://facebook.com/gorkhakart",
      "https://instagram.com/gorkhakart",
      "https://twitter.com/gorkhakart",
    ],
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Gorkhacart",
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/catalog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeBootstrapScript />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
      </head>
      <body className="antialiased theme-surface min-h-screen flex flex-col font-sans">
        <ThemeProvider>
        <noscript>
          <div className="bg-surface-warning-soft border-b border-border-default px-4 py-3 text-center text-sm text-text-warning">
            JavaScript is required for sign-in, cart updates, and checkout. You can still browse the catalog.
          </div>
        </noscript>
        <SessionProvider />
        <CartHydrationProvider />
        <StorefrontNavigation />

        <main className="flex-1 w-full">
          {children}
        </main>

        <Footer />

        <CartDrawer />
        <AuthPortal />
        <CookieConsentBanner />
        <CommandPalette />
        </ThemeProvider>
      </body>
    </html>
  );
}
