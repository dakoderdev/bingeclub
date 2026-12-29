import { notFound } from "next/navigation";
import { getTranslations } from "@/utils/i18n/server";
import { parseId } from "@/utils/show";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import EpisodeRatings from "@/components/reviews/episodeRatings";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import ReviewTabs from "@/components/reviews/reviewTabs";
import { ReviewCard, ReviewRow } from "@/components/reviews/showReviews";
import { AverageRating } from "@/components/ui/stars";
import { getShowDiary } from "@/utils/data/diary";
import { getSeasonWithAverages } from "@/utils/data/episodeRatings";
import { getFollowList } from "@/utils/data/follows";
import { getCurrentUser } from "@/utils/data/db";
import { getShowReviews, getReviewsLikes, type Review } from "@/utils/data/reviews";
import { getShowActivity, getShowById } from "@/utils/data/shows";
import { getSeasonStills, getShowStill } from "@/utils/data/stills";
import { linkPreview, showImage } from "@/utils/linkPreview";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const show = await getShowById(parseId(slug) ?? 0);

  if (!show) return { title: t("Reviews") };
  const title = t("{0} Reviews", show.name);
  return { title, ...linkPreview({ title, image: showImage(show.show_id, await getShowStill(show.show_id), show.img_vertical) }) };
}

const CARD_GRID = "grid gap-2 sm:gap-3 md:grid-cols-2 xl:grid-cols-3";
const ROW_GRID = "grid gap-x-8 gap-y-6 border-t border-white/25 pt-5 md:grid-cols-2 xl:grid-cols-3";

export default async function ShowReviewsPage({ params, searchParams }: PageProps) {
  const t = await getTranslations();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const showId = parseId(slug) ?? 0;
  const [show, reviews, viewer, diary] = await Promise.all([getShowById(showId), getShowReviews(showId), getCurrentUser(), getShowDiary(showId)]);

  if (!show) {
    notFound();
  }

  // Tabs follow the show: its aired seasons, plus any other season someone has reviewed.
  const seasonNumbers = [...new Set([
    ...show.seasonList.filter((s) => s.number > 0 && s.aired > 0).map((s) => s.number),
    ...reviews.flatMap((r) => r.season ?? []),
  ])].sort((a, b) => a - b);
  const season = seasonNumbers.find((n) => n.toString() === query.season) ?? null;
  const scope = season !== null ? season.toString() : query.season === "show" ? "show" : null;
  const newest = query.sort === "new";

  const [likes, activity, following, seasonRatings] = await Promise.all([
    getReviewsLikes(reviews.map((r) => r.id), viewer?.id ?? null),
    getShowActivity(showId, show.airedEpisodes),
    viewer ? getFollowList(viewer.id, "following") : [],
    season === null ? null : getSeasonWithAverages(showId, season),
  ]);
  const followed = new Set(following.map((person) => person.userId));

  const inScope = reviews.filter((r) => scope === null || (scope === "show" ? r.season === null : r.season === season));
  // Already newest first, which also breaks ties between equally liked reviews.
  const sorted = newest ? inScope : inScope.toSorted((a, b) => (likes.get(b.id)?.count ?? 0) - (likes.get(a.id)?.count ?? 0));

  // The furthest season the viewer has logged. Reviews and episodes of later ones are covered. Signed out, only marked spoilers are.
  const reached = Math.max(0, ...diary.map((entry) => entry.season ?? 0));
  const ahead = (n: number | null) => viewer != null && n !== null && n > reached;
  const covered = (r: Review) => r.user_id !== viewer?.id && ahead(r.season);
  // The viewer's own review comes first, then the people they follow. With neither, everyone gets a card.
  const mine = sorted.filter((r) => r.user_id === viewer?.id);
  const friends = sorted.filter((r) => followed.has(r.user_id));
  const close = [...mine, ...friends];
  const cards = close.length > 0 ? close : sorted;
  const rows = close.length > 0 ? sorted.filter((r) => !close.includes(r)) : [];
  const canWrite = viewer != null && mine.length === 0;
  const watched = diary.length > 0 && !ahead(season);

  const href = (nextScope: string | null, nextNewest: boolean) => {
    const search = new URLSearchParams();
    if (nextScope !== null) search.set("season", nextScope);
    if (nextNewest) search.set("sort", "new");
    return `/shows/${slug}/reviews${search.size ? `?${search.toString()}` : ""}`;
  };
  const counts = new Map<string, number>();
  for (const r of reviews) {
    const key = r.season?.toString() ?? "show";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  // Each quote gets a still from the season it's about.
  const stillSeason = (r: Review) => (r.season === null || r.season === 0 ? 1 : r.season);
  const stillSeasons = [...new Set(cards.map(stillSeason))];
  const stills = new Map(await Promise.all(stillSeasons.map(async (n) => [n, await getSeasonStills(showId, n)] as const)));
  const stillFor = (r: Review) => {
    const frames = stills.get(stillSeason(r)) ?? [];
    return frames.length > 0 ? frames[cards.indexOf(r) % frames.length] : null;
  };
  const heading = "pb-3 text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl";

  return (
    <main className="flex min-h-dvh w-full flex-col gap-6 pt-6 pb-16 sm:gap-8 sm:pt-8">
      <header className={ROW_GUTTER}>
        <Link href={`/shows/${slug}${season === null ? "" : `?season=${season.toString()}`}`} className="flex w-fit items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
          <ArrowLeft size={16} aria-hidden />
          {t("Back to show")}
        </Link>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="min-w-0 text-3xl font-semibold tracking-tight text-foreground wrap-anywhere sm:text-4xl">{show.name}</h1>
          {activity.averageRating > 0 && <span className="text-xl"><AverageRating rating={activity.averageRating} starClassName="size-5" /></span>}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          <ReviewTabs seasons={seasonNumbers} scope={scope} counts={counts} total={reviews.length} hrefFor={(next) => href(next, newest)} />
          {sorted.length > 1 && (
            <div role="group" aria-label={t("Sort")} className="flex shrink-0 gap-5 text-sm leading-6">
              {[{ value: false, label: t("Most liked") }, { value: true, label: t("Newest") }].map((option) => (
                <Link prefetch={false} key={option.label} href={href(scope, option.value)} scroll={false} aria-current={option.value === newest ? "true" : undefined} className={`transition-colors ${option.value === newest ? "text-white" : "text-white/45 hover:text-white"}`}>
                  {option.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </header>

      {seasonRatings && <EpisodeRatings key={season} showId={showId} view={seasonRatings.view} averages={seasonRatings.averages} covered={ahead(season)} />}

      <section aria-labelledby="reviews-title" className={ROW_GUTTER}>
          <h2 id="reviews-title" className={heading}>{close.length === 0 ? t("Reviews") : mine.length === 0 ? t("People you follow") : friends.length === 0 ? t("Your review") : t("You and people you follow")}</h2>
          {cards.length === 0 && !canWrite && <p className="text-white/60">{t("No reviews yet.")}</p>}
          <ul className={CARD_GRID}>
            {cards.map((review) => <ReviewCard key={review.id} review={review} slug={slug} likes={likes} still={stillFor(review)} covered={covered(review)} />)}
            {canWrite && (
              <li className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/10 px-6 py-6 text-center">
                <p className="text-lg font-medium text-balance text-white/85">
                  {watched
                    ? season === null ? t("What did you think of {0}?", show.name) : t("What did you think of season {0}?", season)
                    : season === null ? t("Have you watched {0}?", show.name) : t("Have you watched season {0}?", season)}
                </p>
                <Link href={`/shows/${slug}?log=1`} prefetch={false} className="py-1 text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">[{watched ? t("Write a review") : t("Log")}]</Link>
              </li>
            )}
          </ul>
      </section>

      {rows.length > 0 && (
        <section aria-labelledby="other-reviews" className={ROW_GUTTER}>
          <h2 id="other-reviews" className="pb-3 text-lg font-medium text-foreground/90">{t("More reviews")}</h2>
          <ul className={ROW_GRID}>{rows.map((review) => <ReviewRow key={review.id} review={review} slug={slug} likes={likes} covered={covered(review)} />)}</ul>
        </section>
      )}
    </main>
  );
}
