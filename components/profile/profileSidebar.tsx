import type { ReactNode } from "react";
import Link from "next/link";
import { diaryScope } from "@/components/profile/diaryScope";
import Poster from "@/components/posters/poster";
import type { getUserDiary } from "@/utils/data/diary";
import type { ShowCard } from "@/utils/data/shows";
import { getTranslations } from "@/utils/i18n/server";

/** A titled block of the profile's side column. */
export async function SideSection({ title, count, href, children }: { title: string; count?: number; href?: string; children: ReactNode }) {
  const t = await getTranslations();
  return (
    <section className="min-w-0">
      <div className="mb-3 flex min-h-9 items-center gap-2.5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground/90">{title}</h2>
        {count !== undefined && <span className="text-sm tabular-nums text-white/55">{count}</span>}
        {href !== undefined && <Link href={href} aria-label={t("See all: {0}", title)} className="ml-auto shrink-0 text-sm text-accent underline-offset-4 hover:underline">[{t("See all")}]</Link>}
      </div>
      {children}
    </section>
  );
}

const PREVIEW_ROWS = 6;

/** The last few dated diary rows. A day's date is only written once. */
export async function DiaryPreview({ days }: { days: Awaited<ReturnType<typeof getUserDiary>> }) {
  const t = await getTranslations();
  const rows = days
    .flatMap(({ date, rows: logged }) => (date === null ? [] : logged.map((row, i) => ({ date, row, first: i === 0 }))))
    .slice(0, PREVIEW_ROWS);
  return (
    <ul className="space-y-2 text-sm">
      {rows.map(({ date, row, first }) => (
        <li key={`${date}:${row.show.show_id.toString()}`} className="flex items-baseline gap-3">
          <time dateTime={date} className={`w-14 shrink-0 tabular-nums text-white/55 ${first ? "" : "sr-only"}`}>{new Date(date).toLocaleDateString(t.locale, { month: "short", day: "numeric", timeZone: "UTC" })}</time>
          {!first && <span aria-hidden="true" className="w-14 shrink-0" />}
          <Link prefetch={false} href={`/shows/${row.show.show_id.toString()}`} className="min-w-0 flex-1 truncate text-white/85 underline-offset-4 hover:text-white hover:underline">{row.show.name}</Link>
          <span className="shrink-0 tabular-nums text-white/55">{diaryScope(row, t)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The first few posters of a list, small; together they open all of it. */
export async function PosterStrip({ shows, href, label }: { shows: ShowCard[]; href: string; label: string }) {
  const t = await getTranslations();
  return (
    <Link href={href} aria-label={t("See all: {0}", label)} className="group isolate flex rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      {shows.slice(0, 5).map((show, i) => (
        // The first lies on top; the gap in the page colour keeps each poster's own corners visible.
        <div key={show.show_id} style={{ zIndex: 5 - i }} className="relative aspect-2/3 w-[26%] shrink-0 overflow-hidden rounded-lg ring-3 ring-background not-first:-ml-[7.5%] after:absolute after:inset-0 after:rounded-lg after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow group-hover:after:ring-white/20">
          <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 92px, 26vw" className="object-cover" />
        </div>
      ))}
    </Link>
  );
}

/** How many shows got each rating, from half a star to five. */
export async function RatingsChart({ ratings }: { ratings: number[] }) {
  const t = await getTranslations();
  const counts = Array.from({ length: 10 }, (_, i) => ratings.filter((rating) => rating === i + 1).length);
  // At least 4, so one or two ratings don't look like a mountain.
  const most = Math.max(4, ...counts);
  return (
    <div>
      <ul className="flex h-24 items-end gap-0.5 border-b border-white/15">
        {counts.map((count, i) => {
          const label = `${((i + 1) / 2).toString()} ★: ${count === 1 ? t("1 show") : t("{0} shows", count)}`;
          return (
            <li key={label} className="group relative flex h-full flex-1 items-end">
              <span className="sr-only">{label}</span>
              <span aria-hidden="true" className="w-full rounded-t-sm bg-white/30 transition-colors group-hover:bg-accent" style={{ height: count === 0 ? 0 : `${(count / most * 100).toString()}%` }} />
              <span aria-hidden="true" className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md bg-neutral-800 px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block ${i < 5 ? "left-0" : "right-0"}`}>{label}</span>
            </li>
          );
        })}
      </ul>
      <div aria-hidden="true" className="mt-1.5 flex justify-between text-xs tabular-nums text-white/55"><span>0.5 ★</span><span>5 ★</span></div>
    </div>
  );
}
