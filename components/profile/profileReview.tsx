import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import Poster from "@/components/posters/poster";
import SpoilerText from "@/components/ui/spoilerText";
import { StarDisplay } from "@/components/ui/stars";
import type { Review } from "@/utils/data/reviews";

/** One of a person's reviews, on their own profile: the show leads, since the author is already known. */
export default async function ProfileReview({ review }: { review: Review }) {
  const t = await getTranslations();
  const show = review.shows;
  return (
    <li className="group relative flex min-w-0 gap-4">
      <Link prefetch={false} href={`/shows/${show.show_id.toString()}/reviews/${review.id.toString()}`} aria-label={t("Read review of {0}", show.name)} className="absolute inset-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent" />
      <div className="relative aspect-2/3 w-16 shrink-0 self-start overflow-hidden rounded-lg after:pointer-events-none after:absolute after:inset-0 after:rounded-lg after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow group-hover:after:ring-white/20">
        <Poster src={show.img_vertical} name={show.name} fill sizes="64px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1 space-y-1 text-sm text-white/55">
        <h3 className="truncate font-medium text-white/85 transition-colors group-hover:text-white">{show.name}</h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {review.rating > 0 && <StarDisplay rating={review.rating} starClassName="size-3.5" />}
          <span>{review.season === null ? t("Whole show") : t("Season {0}", review.season)}</span>
          <time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</time>
        </div>
        <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers} className="line-clamp-2 text-white/75 wrap-anywhere" />
      </div>
    </li>
  );
}
