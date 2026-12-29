import Link from "next/link";
import { redirect } from "next/navigation";
import { diaryScope } from "@/components/profile/diaryScope";
import Poster from "@/components/posters/poster";
import ProfileSubpage from "@/components/profile/profileSubpage";
import { StarDisplay } from "@/components/ui/stars";
import { getCurrentUser } from "@/utils/data/db";
import { getUserDiary, type DiaryRow } from "@/utils/data/diary";
import { getTranslations } from "@/utils/i18n/server";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("Your diary") };
}

/** One show on one day, however many of its episodes were logged. */
async function Row({ row }: { row: DiaryRow }) {
  const t = await getTranslations();
  const href = `/shows/${row.show.show_id.toString()}`;
  return (
    <li className="flex min-w-0 items-center gap-4">
      <Link prefetch={false} href={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-2/3 w-12 shrink-0 overflow-hidden rounded-md after:absolute after:inset-0 after:rounded-md after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow hover:after:ring-white/20">
        <Poster src={row.show.img_vertical} name={row.show.name} fill sizes="48px" className="object-cover" />
      </Link>
      <div className="min-w-0 flex-1 space-y-1 text-sm text-white/55">
        <Link prefetch={false} href={href} className="block truncate font-medium text-white/85 transition-colors hover:text-white">{row.show.name}</Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="tabular-nums">{diaryScope(row, t)}</span>
          {row.rating !== null && <StarDisplay rating={row.rating} starClassName="size-3.5" />}
          {row.rewatch && <span>{t("Rewatch")}</span>}
          {row.reviewId !== null && <Link prefetch={false} href={`${href}/reviews/${row.reviewId.toString()}`} aria-label={t("Read review of {0}", row.show.name)} className="text-accent underline-offset-4 hover:underline">[{t("Read review")}]</Link>}
        </div>
      </div>
    </li>
  );
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [t, { slug }, viewer] = await Promise.all([getTranslations(), params, getCurrentUser()]);
  if (viewer?.id !== slug) redirect(`/profile/${slug}`);

  const days = await getUserDiary(viewer.id);
  const formatDay = (date: string) => new Date(date).toLocaleDateString(t.locale, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

  return (
    <ProfileSubpage userId={slug} active="diary">
      {days.length === 0 ? <p className="text-white/60">{t("Nothing in your diary yet.")}</p> : (
        <div className="flex flex-col gap-8">
          {days.map(({ date, rows }) => (
            <section key={date ?? "undated"} className="grid gap-x-8 gap-y-3 lg:grid-cols-[12rem_minmax(0,1fr)]">
              <h2 className="font-medium text-foreground/90">{date === null ? t("No date") : <time dateTime={date}>{formatDay(date)}</time>}</h2>
              <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2">{rows.map((row) => <Row key={row.show.show_id} row={row} />)}</ul>
            </section>
          ))}
        </div>
      )}
    </ProfileSubpage>
  );
}
