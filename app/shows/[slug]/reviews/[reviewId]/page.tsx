import { notFound } from "next/navigation";
import { getTranslations } from "@/utils/i18n/server";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Avatar from "@/components/ui/avatar";
import Poster from "@/components/posters/poster";
import ReviewBody from "@/components/reviews/reviewBody";
import ReviewLike from "@/components/reviews/reviewLike";
import ShareButton from "@/components/ui/shareButton";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import { StarDisplay } from "@/components/ui/stars";
import { getCurrentUser } from "@/utils/data/db";
import { getReviewById, getReviewLikes } from "@/utils/data/reviews";
import { getShowDiary } from "@/utils/data/diary";
import { getSeasonStills, getShowStill } from "@/utils/data/stills";
import { linkPreview } from "@/utils/linkPreview";
import { parseId } from "@/utils/show";

type PageProps = {
  params: Promise<{
    slug: string;
    reviewId: string;
  }>;
};

const PREVIEW_LENGTH = 200;

/** The preview has the review's text, unless it's marked as having spoilers. */
export async function generateMetadata({ params }: PageProps) {
  const t = await getTranslations();
  const review = await getReviewById(parseId((await params).reviewId) ?? 0);
  if (!review) return { title: t("Review") };
  const title = `${review.users.username} · ${review.shows.name}`;
  const stars = "★".repeat(Math.floor(review.rating / 2)) + (review.rating % 2 === 1 ? "½" : "");
  const text = review.contains_spoilers ? "" : (review.comment ?? "");
  return {
    title,
    ...linkPreview({
      title: `${title} ${stars}`.trim(),
      description: text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH).trimEnd()}…` : text || undefined,
      image: (await getShowStill(review.show_id)) ?? review.shows.img_vertical,
    }),
  };
}

export default async function ReviewPage({ params }: PageProps) {
  const t = await getTranslations();
  const { slug, reviewId } = await params;

  const [review, viewer] = await Promise.all([getReviewById(parseId(reviewId) ?? 0), getCurrentUser()]);

  if (!review) {
    notFound();
  }

  const { users: user, shows: show, season } = review;
  const [likes, diary, frames] = await Promise.all([
    getReviewLikes(review.id, viewer?.id ?? null),
    getShowDiary(review.show_id),
    getSeasonStills(review.show_id, season === null || season === 0 ? 1 : season),
  ]);
  const still = frames.length > 0 ? frames[review.id % frames.length] : null;
  const own = viewer?.id === review.user_id;
  // As on the reviews page: a season the viewer hasn't reached stays covered until asked for.
  const covered = !own && viewer != null && season !== null && season > Math.max(0, ...diary.map((entry) => entry.season ?? 0));

  return (
    <main className={`flex min-h-dvh w-full flex-col gap-4 pt-6 pb-16 sm:pt-8 ${ROW_GUTTER}`}>
      <Link href={`/shows/${slug}/reviews${season === null ? "" : `?season=${season.toString()}`}`} className="flex w-fit items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
        <ArrowLeft size={16} aria-hidden />
        {t("All reviews")}
      </Link>

      <Link href={`/shows/${slug}`} className="group flex w-fit items-center gap-3">
        <div className="relative aspect-2/3 w-12 shrink-0 overflow-hidden rounded-md">
          <Poster src={show.img_vertical} name={show.name} fill sizes="48px" className="object-cover" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground underline-offset-4 wrap-anywhere group-hover:underline sm:text-3xl">{show.name}</h1>
          <p className="text-sm text-white/55">{season === null ? t("Whole show") : t("Season {0}", season)}</p>
        </div>
      </Link>

      <article className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/55">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar src={user.profile_picture} seed={review.user_id} alt="" width={32} height={32} sizes="32px" className="size-8 shrink-0" />
            <Link href={`/profile/${encodeURIComponent(review.user_id)}`} className="min-w-0 truncate text-accent underline-offset-4 hover:underline">{user.username}</Link>
          </div>
          <time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric" })}</time>
        </div>
        <div className="relative isolate flex max-w-full w-full sm:w-fit flex-col items-center justify-center gap-4 overflow-hidden rounded-xl bg-neutral-900 px-2 py-12 sm:px-32 sm:py-24">
          {still && <div className="film-still absolute inset-0 -z-10"><Image src={still} alt="" fill priority sizes="100vw" className={`object-cover object-[50%_25%] brightness-[0.38] saturate-[0.85] ${covered ? "scale-125 blur-xl" : ""}`} /></div>}
          {review.rating > 0 && <StarDisplay rating={review.rating} />}
          <ReviewBody reviewId={review.id} text={review.comment ?? ""} rating={review.rating} own={own} containsSpoilers={review.contains_spoilers} covered={covered} />
        </div>

        <div className="flex items-start gap-6">
          <ReviewLike reviewId={review.id} initialLiked={likes.liked} initialCount={likes.count} className="" />
          <ShareButton label path={`/shows/${review.show_id.toString()}/reviews/${review.id.toString()}`} className="text-white/60 hover:text-white focus-visible:outline-offset-2" />
        </div>
      </article>
    </main>
  );
}
