import { getTranslations } from "@/utils/i18n/server";
import { parseId } from "@/utils/show";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Avatar from "@/components/avatar";
import { getShowReviews, getReviewsLikes } from "@/utils/data/reviews";
import { getCurrentUser } from "@/utils/data/db";
import ReviewLike from "@/components/reviewLike";
import SpoilerText from "@/components/spoilerText";
import { getShowById } from "@/utils/data/shows";
import { StarDisplay } from "@/components/stars";

type PageProps = {
  params: Promise<{ slug: string }>;
};

type ReviewUser = {
  username: string;
  profile_picture: string | null;
};

type ReviewItem = {
  id: number;
  user_id: string;
  rating: number;
  comment: string | null;
  contains_spoilers: boolean;
  created_at: string;
  users: ReviewUser | ReviewUser[] | null;
};

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

async function ReviewCard({ review, showId, likes }: { review: ReviewItem; showId: string; likes: { liked: boolean; count: number } }) {
  const t = await getTranslations();
  const user = firstRelation(review.users) ?? { username: t("Unknown User"), profile_picture: null };
  const reviewDate = new Date(review.created_at).toLocaleDateString(t.locale);

  return (
    <article className="relative flex flex-col border border-white/10 bg-neutral-900/30 hover:bg-neutral-900/50 rounded-2xl min-h-56 shadow-sm p-4 shadow-black/80 transition-colors">
      <Link href={`/shows/${showId}/reviews/${review.id}`} aria-label={t("Read {0}'s review", user.username)} className="absolute inset-0 rounded-2xl" />
      <div className="flex gap-4 items-center justify-between border-b border-white/5 pb-3 mb-3">
        <div className="flex gap-3.5 items-center min-w-0">
          <Avatar src={user.profile_picture} alt={t("User Avatar")} width={36} height={36} sizes="36px" className="w-9 h-9" />
          <div className="min-w-0">
            <Link href={`/profile/${encodeURIComponent(review.user_id)}`} className="relative z-10 block font-medium text-white/80 truncate">@{user.username}</Link>
            <div className="text-xs text-white/35">{reviewDate}</div>
          </div>
        </div>
        <StarDisplay rating={review.rating} />
      </div>
      <div className="grow"><SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers} className="wrap-anywhere min-w-0 text-white/70 leading-relaxed" /></div>
      <div className="relative z-10 w-fit"><ReviewLike reviewId={review.id} initialLiked={likes.liked} initialCount={likes.count} className="pt-3" /></div>
    </article>
  );
}

export async function generateMetadata({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const show = await getShowById(parseId(slug) ?? 0);

  return {
    title: show?.name ? t("{0} Reviews", show.name) : t("Reviews"),
  };
}

export default async function ShowReviewsPage({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const showId = parseId(slug) ?? 0;
  const [show, data, viewer] = await Promise.all([getShowById(showId), getShowReviews(showId), getCurrentUser()]);
  const likes = await getReviewsLikes(data.map((review) => review.id), viewer?.id ?? null);

  if (!show) {
    return <div className="min-h-dvh bg-neutral-950 text-white flex items-center justify-center">{t("Show not found")}</div>;
  }

  const reviews: ReviewItem[] = data;

  return (
    <main className="min-h-dvh bg-neutral-950 text-white px-5 sm:px-10 py-6">
      <div className="mx-auto max-w-5xl">
        <Link href={`/shows/${slug}`} className="inline-flex items-center gap-2 text-white/55 hover:text-white transition-colors mb-8">
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">{t("Back to show")}</span>
        </Link>

        <header className="flex flex-wrap justify-between items-end gap-4 pb-4 mb-5 border-b border-white/10">
          <div>
            <h1 className="text-5xl sm:text-6xl font-semibold tracking-tighter">{show.name}</h1>
            <p className="text-white/45 mt-2">{reviews.length} {t("community reviews")}</p>
          </div>
        </header>

        {reviews.length > 0 ? (
          <section className="grid grid-cols-[repeat(auto-fill,minmax(375px,1fr))] gap-3">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} showId={slug} likes={likes.get(review.id) ?? { liked: false, count: 0 }} />
            ))}
          </section>
        ) : (
          <div className="text-center text-white/60 py-16 border border-white/10 rounded-2xl bg-neutral-900/20">{t("No reviews yet.")}</div>
        )}
      </div>
    </main>
  );
}
