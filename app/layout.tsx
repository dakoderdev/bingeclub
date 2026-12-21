import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/nav";
import ServiceWorker from "@/components/serviceWorker";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bingeclub",
  description: "Track, rate and review the shows you watch.",
  appleWebApp: { title: "Bingeclub", statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} font-sans h-full antialiased scroll-smooth`} data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col pt-14">
        <Nav />
        {children}
        <footer className="border-t border-white/10 bg-neutral-900/20 py-12 text-center text-white/40 text-sm">
          <p>&copy; 2026 Bingeclub. All rights reserved. Some of the features are still in beta.</p>
        </footer>
        <ServiceWorker />
      </body>
    </html>
  );
}
