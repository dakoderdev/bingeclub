import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "@/utils/i18n/server";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("Page not found") };
}

/** Any address with nothing behind it, and shows, profiles or reviews that don't exist: a channel off the air. */
export default async function NotFound() {
  const t = await getTranslations();
  return (
    // Starts behind the nav.
    <main className="film-still relative -mt-14 flex min-h-svh flex-col justify-end overflow-hidden">
      {/* Stretched, not cropped, so every strip of the card stays in view. */}
      <Image src="/test-card.png" alt="" fill preload sizes="100vw" className="object-fill" />
      {/* TWEAK: the last stop is how dark the bars are behind the nav. */}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/95 via-black/45 to-black/60" />
      <div className="subtitle relative z-10 flex flex-col items-center gap-3 px-6 pb-16 text-center text-white sm:pb-20">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          {t("Oops! Nothing on this channel")} <Image src="/emoticons/shocked.png" alt="" width={48} height={48} className="inline-block size-8 align-[-0.2em] sm:size-12 sm:align-[-0.15em]" />
        </h1>
        <p className="text-lg text-balance sm:text-2xl">{t("This page doesn't exist, or it was taken off the air.")}</p>
        <Link href="/" className="mt-3 rounded-full bg-solid px-6 py-3 font-medium text-black transition-colors [text-shadow:none] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {t("Back to home")}
        </Link>
      </div>
    </main>
  );
}
