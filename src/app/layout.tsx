import { LanguageProvider } from "@/components/Homepages/LanguageProvider";
import PwaProvider from "@/components/pwa/PwaProvider";
import { getWebsite } from "@/lib/website";
import Providers from "@/providers/Providers";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#2384c6",
  width: "device-width",
  initialScale: 1,
};

// SEO comes from Dashboard → Website → SEO
export async function generateMetadata(): Promise<Metadata> {
  const { settings, locale } = await getWebsite();

  const name = settings.companyName || "Kipe Logistics";
  const title = settings.metaTitle || `${name} | Integrated Logistics Business`;
  const description =
    settings.metaDescription ||
    (locale === "EN"
      ? `${name}: air cargo, sea groupage, road transport, customs and purchasing between Africa and India.`
      : `${name} : air cargo, groupage maritime, transport routier, transit-douane et centrale d'achat entre l'Afrique et l'Inde.`);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  return {
    title: { default: title, template: `%s | ${name}` },
    description,
    applicationName: name,
    keywords: settings.metaKeywords
      ? settings.metaKeywords
          .split(",")
          .map((word) => word.trim())
          .filter(Boolean)
      : [
          "Kipe Logistics",
          "logistique Cameroun",
          "fret Inde Cameroun",
          "groupage maritime",
          "transit douane Douala",
        ],
    authors: [{ name }],
    creator: name,
    publisher: name,
    ...(siteUrl && {
      metadataBase: new URL(siteUrl),
      alternates: { canonical: "/" },
    }),
    icons: {
      icon: settings.faviconUrl || "/icons/icon-192.png",
      apple: "/icons/apple-touch-icon.png",
    },
    appleWebApp: { capable: true, title: "COTEX", statusBarStyle: "default" },
    formatDetection: { telephone: true },
    openGraph: {
      title,
      description,
      siteName: name,
      ...(siteUrl && { url: siteUrl }),
      images: settings.ogImageUrl
        ? [{ url: settings.ogImageUrl, width: 1200, height: 630, alt: name }]
        : undefined,
      locale: locale === "EN" ? "en_US" : "fr_FR",
      alternateLocale: locale === "EN" ? ["fr_FR"] : ["en_US"],
      type: "website",
    },
    twitter: {
      card: settings.ogImageUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: settings.ogImageUrl ? [settings.ogImageUrl] : undefined,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { settings, locale } = await getWebsite();

  // brand colors as CSS variables: bg-[var(--brand)], text-[var(--brand)] ...
  const brandStyle = {
    "--brand": settings.primaryColor || "#2384c6",
    "--brand-2": settings.secondaryColor || "#1e4774",
  } as React.CSSProperties;

  return (
    <html lang={locale === "EN" ? "en" : "fr"}>
      <body
        style={brandStyle}
        className={`${geistSans.className} ${geistMono.variable} antialiased`}
      >
        <Providers>
          <LanguageProvider initialLang={locale === "EN" ? "en" : "fr"}>
            {children}
            <PwaProvider />
          </LanguageProvider>
        </Providers>

        {settings.googleAnalyticsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${settings.googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${settings.googleAnalyticsId}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
