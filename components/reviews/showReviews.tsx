import { getTranslations } from "@/utils/i18n/server";
import Image from "next/image";
import Link from "next/link";
import Avatar from "@/components/ui/avatar";
import ReviewLike from "@/components/reviews/reviewLike";
import SpoilerText from "@/components/ui/spoilerText";
import { StarDisplay } from "@/components/ui/stars";
import type { Review, getReviewsLikes } from "@/utils/data/reviews";

type Likes = Awaited<ReturnType<typeof getReviewsLikes>>;

type ReviewProps = {
  review: Review;
  slug: string;
  likes: Likes;
  /** The review is of a season the viewer hasn't reached, so its words and still are hidden until asked for. */
  covered: boolean;
};

/** One review quoted over a still, like on the home page. Long ones are cut off and open in full. */
export async function ReviewCard({ review, slug, likes, still, covered }: ReviewProps & { still: string | null }) {
  const t = await getTranslations();
  const like = likes.get(review.id);
  return (
    <li className="group relative isolate flex flex-col overflow-hidden rounded-xl bg-neutral-900 after:pointer-events-none after:absolute after:inset-0 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow hover:after:ring-white/20 min-h-64">
      {still && <div className="film-still absolute inset-0 -z-10"><Image src={still} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className={`object-cover object-[50%_25%] brightness-[0.38] saturate-[0.85] ${covered ? "scale-125 blur-xl" : ""}`} /></div>}
      <Link prefetch={false} href={`/shows/${slug}/reviews/${review.id.toString()}`} aria-label={t("Read {0}'s review", review.users.username)} className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent" />
      <div className="flex items-center justify-between gap-4 px-4 pt-4 text-sm text-white/75 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar src={review.users.profile_picture} seed={review.user_id} alt="" width={24} height={24} sizes="24px" className="size-6 shrink-0" />
          <Link prefetch={false} href={`/profile/${encodeURIComponent(review.user_id)}`} className="relative z-10 min-w-0 truncate text-white underline-offset-4 hover:underline">{review.users.username}</Link>
        </div>
        <span className="shrink-0">{review.season === null ? t("Whole show") : t("Season {0}", review.season)}</span>
      </div>
      <div className="flex grow flex-col items-center justify-center gap-3 px-6 py-6 text-center">
        {review.rating > 0 && <StarDisplay rating={review.rating} starClassName="size-4" />}
        <blockquote>
          <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers || covered} notice={covered && !review.contains_spoilers ? t("You haven't reached this season.") : undefined} className="line-clamp-5 text-xl leading-7 font-medium text-balance text-white wrap-anywhere before:content-[open-quote] after:content-[close-quote]" />
        </blockquote>
      </div>
      <div className="flex items-center justify-between gap-4 px-4 pb-4 text-sm text-white/65 sm:px-5">
        <div className="relative z-10"><ReviewLike reviewId={review.id} initialLiked={like?.liked ?? false} initialCount={like?.count ?? 0} className="" /></div>
        <time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric" })}</time>
      </div>
    </li>
  );
}

/** A review without a still, for people the viewer doesn't follow. */
export async function ReviewRow({ review, slug, likes, covered }: ReviewProps) {
  const t = await getTranslations();
  const like = likes.get(review.id);
  return (
    <li className="flex min-w-0 gap-3 text-sm">
      <Avatar src={review.users.profile_picture} seed={review.user_id} alt="" width={24} height={24} sizes="24px" className="size-6 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2 text-white/55">
          <Link prefetch={false} href={`/profile/${encodeURIComponent(review.user_id)}`} className="min-w-0 truncate text-accent underline-offset-4 hover:underline">{review.users.username}</Link>
          <span className="shrink-0">{review.season === null ? t("Whole show") : t("Season {0}", review.season)}</span>
          {review.rating > 0 && <div className="shrink-0"><StarDisplay rating={review.rating} starClassName="size-3.5" /></div>}
        </div>
        <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers || covered} notice={covered && !review.contains_spoilers ? t("You haven't reached this season.") : undefined} className="line-clamp-3 text-base text-white/85 wrap-anywhere" />
        <div className="flex items-center gap-4 text-white/55">
          <ReviewLike reviewId={review.id} initialLiked={like?.liked ?? false} initialCount={like?.count ?? 0} className="" />
          <Link prefetch={false} href={`/shows/${slug}/reviews/${review.id.toString()}`} aria-label={t("Read {0}'s review", review.users.username)} className="underline-offset-4 hover:text-white hover:underline">
            <time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric" })}</time>
          </Link>
        </div>
      </div>
    </li>
  );
}
