import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import Image from "next/image";
import SpoilerText from "@/components/ui/spoilerText";
import { StarDisplay } from "@/components/ui/stars";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import type { QuotedReview } from "@/utils/data/home";

/** Reviews quoted the way a trailer quotes critics: stars, the words in quote marks, then who said it, over a still of the show. */
export default async function QuotedReviews({ title, reviews }: { title: string; reviews: QuotedReview[] }) {
  const t = await getTranslations();
  return (
    <section aria-labelledby="quoted-reviews" className={`py-5 ${ROW_GUTTER}`}>
      <h2 id="quoted-reviews" className="pb-3 text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{title}</h2>
      <ul className="grid gap-x-2 gap-y-3 sm:gap-x-3 lg:grid-cols-3">
        {reviews.map((review) => (
          <li key={review.id} className="group relative isolate grid min-h-60 place-items-center overflow-hidden rounded-xl bg-neutral-900 px-6 py-8 after:pointer-events-none after:absolute after:inset-0 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow hover:after:ring-white/20 lg:aspect-video lg:min-h-0 lg:py-4">
            {review.still && <div className="film-still absolute inset-0 -z-10"><Image src={review.still} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover object-[50%_25%] brightness-[0.38] saturate-[0.85]" /></div>}
            <Link prefetch={false} href={`/shows/${review.show_id.toString()}/reviews/${review.id.toString()}`} aria-label={t("Read {0}'s review of {1}", review.users.username, review.shows.name)} className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent" />
            <figure className="flex min-w-0 max-w-full flex-col items-center gap-3 text-center">
              {review.rating > 0 && <StarDisplay rating={review.rating} starClassName="size-4" />}
              <blockquote className="quote max-w-full">
                <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers} className="line-clamp-4 text-xl leading-7 font-medium text-balance text-white wrap-anywhere lg:line-clamp-3 xl:text-2xl xl:leading-8" />
              </blockquote>
              <figcaption className="text-sm text-white/70">
                <Link prefetch={false} href={`/profile/${encodeURIComponent(review.user_id)}`} className="relative z-10 -my-1 inline-block py-1 text-white/90 underline-offset-4 hover:underline">{review.users.username}</Link>
                <span className="block">{review.shows.name}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
