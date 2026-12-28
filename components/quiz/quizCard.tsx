import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "@/utils/i18n/server";
import { ROUND_LENGTH } from "@/utils/quiz/round";

/** The way into a show's quiz from its page: a still with the question. */
export default async function QuizCard({ href, showName, cover }: { href: string; showName: string; cover: string }) {
  const t = await getTranslations();
  return (
    <Link href={href} className="group relative isolate mt-6 flex min-h-52 flex-col justify-end overflow-hidden rounded-xl bg-neutral-900 p-5 after:pointer-events-none after:absolute after:inset-0 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow hover:after:ring-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <span className="film-still absolute inset-0 -z-10">
        <Image src={cover} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_25%]" />
        <span className="absolute inset-0 z-2 bg-linear-to-t from-black/85 via-black/40 to-transparent" />
      </span>
      <span className="flex items-end justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-2xl font-semibold tracking-tight text-balance text-white sm:text-3xl">{t("How well do you know {0}?", showName)}</span>
          <span className="mt-1 block text-sm text-white/85">{t("{0} questions", ROUND_LENGTH)}</span>
        </span>
        <span className="shrink-0 rounded-lg bg-solid px-4 py-2 text-sm font-medium text-black transition-colors group-hover:bg-white">{t("Play")}</span>
      </span>
    </Link>
  );
}
