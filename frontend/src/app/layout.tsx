// frontend/src/app/layout.tsx
import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { FavoritesProvider } from "@/app/context/FavoritesContext";
import { AdminProvider } from "@/app/context/AdminContext";
import MainLayoutClient from "@/app/components/MainLayoutClient";
import {
  BUSINESS_CITY,
  BUSINESS_COUNTRY,
  BUSINESS_PHONE,
  BUSINESS_REGION,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import { getProductTypes } from "@/lib/strapi";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AlpialCanada | Diecast Cars, Antiques & Collectibles in Ottawa",
    template: "%s | AlpialCanada",
  },
  description:
    "Discover a curated Ottawa collection of diecast model cars, vintage toys, antiques, and rare collectibles at AlpialCanada. Browse our online catalog today.",
  manifest: "/site.webmanifest",
  openGraph: {
    title: "AlpialCanada | Diecast Cars, Antiques & Collectibles in Ottawa",
    description:
      "A curated Ottawa catalog of diecast model cars, vintage toys, antiques, and rare collectibles.",
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [DEFAULT_OG_IMAGE],
    locale: "en_CA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AlpialCanada | Diecast Cars, Antiques & Collectibles in Ottawa",
    description:
      "A curated Ottawa catalog of diecast model cars, vintage toys, antiques, and rare collectibles.",
    images: [DEFAULT_OG_IMAGE.url],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Cached for 1 hour (ISR-safe — does NOT force dynamic rendering)
  const productTypes = await getProductTypes();

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        description:
          "Curated online catalog of diecast cars, antiques, vintage toys, and collectibles in Ottawa, Canada.",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
        publisher: {
          "@id": `${SITE_URL}/#store`,
        },
      },
      {
        "@type": "Store",
        "@id": `${SITE_URL}/#store`,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        description:
          "Ottawa collector catalog featuring diecast cars, Corgi & NASCAR models, vintage toys, antiques, and rare collectibles available for local pickup.",
        telephone: BUSINESS_PHONE,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/alpial-logo.png`,
        },
        image: `${SITE_URL}${DEFAULT_OG_IMAGE.url}`,
        priceRange: "$$",
        currenciesAccepted: "CAD",
        address: {
          "@type": "PostalAddress",
          addressLocality: BUSINESS_CITY,
          addressRegion: BUSINESS_REGION,
          addressCountry: BUSINESS_COUNTRY,
        },
        areaServed: {
          "@type": "City",
          name: "Ottawa",
        },
      },
    ],
  };

  return (
    <html lang="en" className={`${inter.variable} ${lora.variable}`}>
      <body className="flex flex-col min-h-screen font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />

        <AdminProvider>
          <FavoritesProvider>
            <Toaster position="bottom-right" />
            <MainLayoutClient productTypes={productTypes}>
              {children}
            </MainLayoutClient>
          </FavoritesProvider>
        </AdminProvider>
      </body>
    </html>
  );
}