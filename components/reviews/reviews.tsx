import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import Image from "next/image";
import { getFirstSeasonStills } from "@/utils/data/stills";
import { getShowReviewsPreview, getReviewsLikes } from "@/utils/data/reviews";
import { getCurrentUser } from "@/utils/data/db";
import ReviewLike from "@/components/reviews/reviewLike";
import SpoilerText from "@/components/ui/spoilerText";
import { StarDisplay } from "@/components/ui/stars";

/** `season` is the one picked on the show page, so the reviews page opens on it. */
export default async function Reviews({ showId, season }: { showId: number; season?: number }) {
  const t = await getTranslations();
  const [reviews, viewer] = await Promise.all([getShowReviewsPreview(showId), getCurrentUser()]);
  const quoted = reviews.filter((r) => r.comment);
  // Each quote sits over its own still from the first season; the page is fine without them.
  const [likes, stills] = await Promise.all([getReviewsLikes(quoted.map((review) => review.id), viewer?.id ?? null), quoted.length > 0 ? getFirstSeasonStills(showId) : []]);

  return (
    <div>
      <div className="flex justify-between items-end pb-3 mb-2 border-b border-white/10">
        <h3 className="text-3xl font-medium text-white/80">{t("Reviews")}</h3>
        <Link href={`/shows/${showId}/reviews${season === undefined ? "" : `?season=${season.toString()}`}`} className="bg-neutral-900/70 border border-white/10 text-sm rounded-full py-1 px-4 font-inter text-white/80 hover:bg-neutral-800/80 transition-colors">
          {t("See More")}
        </Link>
      </div>
      {quoted.length === 0 ? (
        <p className="py-8 text-center text-white/70">{t("No reviews yet.")}</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-2 sm:gap-3">
          {quoted.map((review, i) => {
            const still = stills.length > 0 ? stills[i % stills.length] : null;
            return (
              <li key={review.id} className="group relative isolate grid min-h-60 place-items-center overflow-hidden rounded-xl bg-neutral-900 px-6 py-8 after:pointer-events-none after:absolute after:inset-0 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow hover:after:ring-white/20">
                {still && <div className="film-still absolute inset-0 -z-10"><Image src={still} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover brightness-[0.35] saturate-[0.85]" /></div>}
                <Link prefetch={false} href={`/shows/${showId}/reviews/${review.id}`} aria-label={t("Read {0}'s review", review.users.username)} className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent" />
                <figure className="flex min-w-0 max-w-full flex-col items-center gap-3 text-center">
                  {review.rating > 0 && <StarDisplay rating={review.rating} starClassName="size-4" />}
                  <blockquote className="quote max-w-full">
                    <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers} className="line-clamp-4 text-xl leading-7 font-medium text-balance text-white wrap-anywhere" />
                  </blockquote>
                  <figcaption className="flex items-center gap-3 text-sm">
                    <Link prefetch={false} href={`/profile/${encodeURIComponent(review.user_id)}`} className="relative z-10 text-white/90 underline-offset-4 hover:underline">{review.users.username}</Link>
                    <span className="relative z-10"><ReviewLike reviewId={review.id} initialLiked={likes.get(review.id)?.liked ?? false} initialCount={likes.get(review.id)?.count ?? 0} className="" /></span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
