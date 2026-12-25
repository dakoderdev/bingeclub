import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import { getShowReviewsPreview, getReviewsLikes } from "@/utils/data/reviews";
import { getCurrentUser } from "@/utils/data/db";
import ReviewLike from "./reviewLike";
import SpoilerText from "./spoilerText";
import Avatar from "@/components/avatar";
import { StarDisplay } from "@/components/stars";

export default async function Reviews({ showId }: { showId: number }) {
  const t = await getTranslations();
  const [reviews, viewer] = await Promise.all([getShowReviewsPreview(showId), getCurrentUser()]);
  const likes = await getReviewsLikes(reviews.map((review) => review.id), viewer?.id ?? null);

  return (
    <div>
      <div className="flex justify-between items-end pb-3 mb-2 border-b border-white/10">
        <h3 className="text-3xl font-medium text-white/80">{t("Reviews")}</h3>
        <Link href={`/shows/${showId}/reviews`} className="bg-neutral-900/70 border border-white/10 text-sm rounded-full py-1 px-4 font-inter text-white/80 hover:bg-neutral-800/80 transition-colors">
          {t("See More")}
        </Link>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-2">
        {(() => {
          const filteredReviews = reviews.filter((r) => r.comment);
          return filteredReviews.length > 0 ? (
            filteredReviews.map((review) => {
              const user = review.users;
              return (
                <article key={review.id} className="relative flex flex-col border border-white/10 bg-neutral-900/20 hover:bg-neutral-900/30 rounded-2xl w-full min-h-54 shadow-sm p-4 shadow-black/80 transition-colors">
                  <Link href={`/shows/${showId}/reviews/${review.id}`} aria-label={t("Read {0}'s review", user.username)} className="absolute inset-0 rounded-2xl" />
                  <div className="flex gap-4 items-center justify-between border-b border-white/5 pb-3 mb-2.5">
                    <div className="flex min-w-0 gap-3.5 items-center">
                      <div className="w-8 h-8 shrink-0">
                        <Avatar src={user.profile_picture} alt={t("User Avatar")} width={32} height={32} sizes="32px" className="w-full h-full" />
                      </div>
                      <Link href={`/profile/${encodeURIComponent(review.user_id)}`} className="relative z-10 truncate font-medium text-white/80">@{user.username}</Link>
                    </div>
                    <div className="shrink-0"><StarDisplay rating={review.rating} /></div>
                  </div>
                  <div className="flex flex-col justify-between grow">
                    <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers} className="wrap-anywhere min-w-0 text-white/70 pb-4" />
                  </div>
                  <div className="relative z-10 w-fit"><ReviewLike reviewId={review.id} initialLiked={likes.get(review.id)?.liked ?? false} initialCount={likes.get(review.id)?.count ?? 0} className="pt-3" /></div>
                </article>
              );
            })
          ) : (
            <div className="text-center text-white/70 py-8">{t("No reviews yet.")}</div>
          );
        })()}
      </div>
    </div>
  );
}
