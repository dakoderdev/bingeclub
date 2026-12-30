import { getTranslations } from "@/utils/i18n/server";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Script from "next/script";
import { LocaleProvider } from "@/utils/i18n/client";
import { SITE_PREVIEW, SITE_URL } from "@/utils/linkPreview";
import Nav from "@/components/layout/nav";
import SiteButtons from "@/components/layout/siteButton";
import ServiceWorker from "@/components/layout/serviceWorker";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// A phone opening the dev server by its network address isn't on HTTPS, so it has no crypto.randomUUID, which sign-in needs.
const RANDOM_UUID = `if (!crypto.randomUUID) crypto.randomUUID = () => "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    metadataBase: new URL(SITE_URL),
    openGraph: SITE_PREVIEW,
    title: "Bingeclub",
    description: t("Track, rate and review the shows you watch."),
    appleWebApp: { title: "Bingeclub", statusBarStyle: "black" },
  };
}

// Android shrinks the page for the keyboard, so what is pinned to the bottom stays above it. iPhones ignore this; the nav measures there.
export const viewport: Viewport = { themeColor: "#0a0a0a", interactiveWidget: "resizes-content" };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const t = await getTranslations();
  return (
    <html lang={t.locale} className={`${geistSans.variable} ${geistMono.variable} font-sans h-full antialiased scroll-smooth`} data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col pt-14">
        {process.env.NODE_ENV === "development" && <Script id="random-uuid" strategy="beforeInteractive">{RANDOM_UUID}</Script>}
        <LocaleProvider value={t.locale}>
          <Nav />
          {children}
          <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 border-t border-white/10 bg-neutral-900/20 px-5 py-6 text-center text-white/50 text-sm max-sm:pb-28 sm:px-10">
            <p className="basis-full sm:mr-auto sm:basis-auto">{t("© {0} Bingeclub. All rights reserved. Some of the features are still in beta.", new Date().getFullYear().toString())}</p>
            <SiteButtons />
          </footer>
          <ServiceWorker />
        </LocaleProvider>
        <Analytics />
      </body>
    </html>
  );
}
