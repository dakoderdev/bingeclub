import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Avatar from "@/components/avatar";
import { getReviewById, getReviewLikes } from "@/utils/data/reviews";
import { StarDisplay } from "@/components/stars";
import Poster from "@/components/poster";
import ReviewBody from "@/components/reviewBody";
import ReviewLike from "@/components/reviewLike";
import { getCurrentUser } from "@/utils/data/db";
import { parseId } from "@/utils/show";

type PageProps = {
  params: Promise<{
    slug: string;
    reviewId: string;
  }>;
};

export default async function ReviewPage({ params }: PageProps) {
  const t = await getTranslations();
  const { slug, reviewId } = await params;

  const [review, viewer] = await Promise.all([getReviewById(parseId(reviewId) ?? 0), getCurrentUser()]);

  if (!review) {
    return <div className="min-h-dvh bg-neutral-950 text-white flex items-center justify-center">{t("Review not found")}</div>;
  }

  const user = review.users;
  const likes = await getReviewLikes(review.id, viewer?.id ?? null);
  const show = review.shows;

  const reviewDate = new Date(review.created_at).toLocaleDateString(t.locale);

  return (
    <div className="min-h-dvh bg-neutral-950">
      <header className="sticky top-0 z-10 bg-neutral-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href={`/shows/${slug}`} className="flex items-center gap-2 text-white/60 hover:text-white transition-colors group">
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-sm font-medium">{t("Back to show")}</span>
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex gap-4 pl-1 transition-colors mb-3 group">
          <div className="relative w-10 aspect-2/3 rounded-md overflow-hidden shrink-0">
            <Poster src={show.img_vertical} name={show.name} fill sizes="40px" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center">
            <h2 className="text-white font-semibold text-lg transition-colors">{show.name}</h2>
            <p className="text-white/40 text-sm">{show.release_year}</p>
          </div>
        </div>
        <article className="bg-neutral-900/70 rounded-2xl border border-white/10 overflow-hidden">
          <div className="p-5 border-b border-white/5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex gap-3 items-center">
                <Avatar src={user.profile_picture} alt={user.username} width={44} height={44} className="size-11 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <Link href={`/profile/${encodeURIComponent(review.user_id)}`} className="text-white font-medium">@{user.username}</Link>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <StarDisplay rating={review.rating} />
                    <span className="text-white/30 text-xs">{reviewDate}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <ReviewBody reviewId={review.id} text={review.comment ?? ""} rating={review.rating} own={viewer?.id === review.user_id} containsSpoilers={review.contains_spoilers} />
          <ReviewLike reviewId={review.id} initialLiked={likes.liked} initialCount={likes.count} />
        </article>
      </main>
    </div>
  );
}
