import { getTranslations } from "@/utils/i18n/server";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LocaleProvider } from "@/utils/i18n/client";
import Nav from "@/components/nav";
import { InstagramIcon } from "@/components/icons";
import ServiceWorker from "@/components/serviceWorker";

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
          <footer className="grid grid-cols-[1.25rem_1fr_1.25rem] items-center gap-4 border-t border-white/10 bg-neutral-900/20 px-5 py-12 text-center text-white/40 text-sm sm:px-10">
            <p className="col-start-2">{t("© 2026 Bingeclub. All rights reserved. Some of the features are still in beta.")}</p>
            <a href="https://www.instagram.com/_thebingeclub" target="_blank" rel="noopener noreferrer" aria-label={t("Bingeclub on Instagram")} className="transition-colors hover:text-white">
              <InstagramIcon size={20} />
            </a>
          </footer>
          <ServiceWorker />
        </LocaleProvider>
        <Analytics />
      </body>
    </html>
  );
}
