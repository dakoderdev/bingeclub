import { getTranslations } from "@/utils/i18n/server";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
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

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const t = await getTranslations();
  return (
    <html lang={t.locale} className={`${geistSans.variable} ${geistMono.variable} font-sans h-full antialiased scroll-smooth`} data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col pt-14">
        <LocaleProvider value={t.locale}>
          <Nav />
          {children}
          <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 border-t border-white/10 bg-neutral-900/20 px-5 py-6 text-center text-white/40 text-sm max-sm:pb-28 sm:px-10">
            <p className="basis-full sm:mr-auto sm:basis-auto">{t("© 2026 Bingeclub. All rights reserved. Some of the features are still in beta.")}</p>
            <SiteButtons />
          </footer>
          <ServiceWorker />
        </LocaleProvider>
        <Analytics />
      </body>
    </html>
  );
}
