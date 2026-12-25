import { getTranslations } from "@/utils/i18n/server";
// import { MessageSquare, Heart } from "lucide-react";
import Link from "next/link";
import Avatar from "@/components/avatar";
import { StarDisplay } from "@/components/stars";
import Poster from "@/components/poster";
import SpoilerText from "@/components/spoilerText";

type ReviewRaw = {
  id: number;
  show_id: number;
  user_id: string;
  rating: number;
  comment: string | null;
  contains_spoilers: boolean;
  users: { username: string; profile_picture: string | null } | { username: string; profile_picture: string | null }[] | null;
  shows: { name: string; img_vertical: string | null } | { name: string; img_vertical: string | null }[] | null;
};

type ReviewItem = ReviewRaw;

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function ReviewCard({ review }: { review: ReviewItem }) {
  const t = await getTranslations();
  const user = firstRelation(review.users) ?? { username: t("Unknown User"), profile_picture: null };
  const show = firstRelation(review.shows) ?? { name: t("Unknown Show"), img_vertical: null };

  return (
    // The right padding is the room the cover peeks into from behind the card.
    <article className="group relative isolate flex w-full max-w-md pr-7">
      <Link href={`/shows/${review.show_id}/reviews/${review.id}`} aria-label={t("Read review of {0}", show.name)} className="absolute inset-0 z-0 rounded-2xl" />
      <div aria-hidden="true" className="absolute right-0 top-1/2 -z-10 w-20 -translate-y-1/2 rotate-6 transition-transform duration-300 group-hover:translate-x-1.5 group-hover:rotate-9">
        <Poster className="aspect-2/3 w-full rounded-lg object-cover ring-1 ring-white/10" src={show.img_vertical} name="" width={80} height={120} sizes="80px" />
      </div>
      <div className="flex min-h-54 w-full flex-col rounded-2xl border border-white/10 bg-neutral-950 p-4 shadow-sm shadow-black/80 transition-colors group-hover:bg-neutral-900">
      <div className="flex gap-4 items-center justify-between border-b border-white/5 pb-3 mb-2.5">
        <div className="flex min-w-0 gap-3.5 items-center">
          <div className="w-8 h-8 shrink-0">
            <Avatar src={user?.profile_picture} alt={t("User Avatar")} width={32} height={32} sizes="32px" className="w-full h-full" />
          </div>
          <Link href={`/profile/${encodeURIComponent(review.user_id)}`} className="relative z-10 truncate font-medium text-white/80 text-base">@{user?.username}</Link>
        </div>
        <div className="shrink-0"><StarDisplay rating={review.rating} /></div>
      </div>
      <div className="flex flex-col justify-between grow">
        <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers} className="wrap-anywhere min-w-0 text-white/70 pb-4 text-base" />
        <span className="flex w-full justify-center gap-2 text-white/40 text-sm italic">- {show.name} -</span>
      </div>
      </div>
    </article>
  );
}

export default async function ReviewSection({ reviews }: { reviews: ReviewItem[] }) {
  const t = await getTranslations();
  return (
    <section className="relative z-30 w-full py-16 overflow-hidden flex flex-col bg-background">
      <h2 className="text-6xl tracking-tighter opacity-90 font-semibold text-center pb-8">
        <strong className="gradient-text bg-clip-text text-white/70 font-semibold">{t("Reviews")} </strong>
        {t("by Community")}
      </h2>
      <div className="gap-1 pb-4">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 place-items-center gap-4 px-6 sm:px-10 lg:grid-cols-3">
          {reviews
            ?.filter((r) => r.comment)
            .slice(0, 3)
            .map((review) => {
              return <ReviewCard key={review.id} review={review} />;
            })}
        </div>
      </div>
    </section>
  );
}
