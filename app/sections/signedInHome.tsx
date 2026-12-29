import Image from "next/image";
import type { ReactNode } from "react";
import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import Avatar from "@/components/ui/avatar";
import FollowButton from "@/components/profile/followButton";
import Poster from "@/components/posters/poster";
import HomeStage from "@/components/home/homeStage";
import QuotedReviews from "@/components/reviews/quotedReviews";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import { StarDisplay } from "@/components/ui/stars";
import type { ContinueItem, FriendActivity, QuotedReview } from "@/utils/data/home";
import type { Review } from "@/utils/data/reviews";

/** "S2 E5", or "S2" for a whole season. */
const scopeCode = ({ season, episode }: { season: number; episode: number | null }) => (episode === null ? `S${season.toString()}` : `S${season.toString()} E${episode.toString()}`);

/** One line of the friends' log: who, which show, and what they made of it. */
async function FriendEntry({ item }: { item: FriendActivity }) {
  const t = await getTranslations();
  const scopeWords = ({ season, episode }: { season: number; episode: number | null }) => (episode === null ? t("season {0}", season.toString()) : t("season {0}, episode {1}", season.toString(), episode.toString()));

  /** What a friend did, in a few words, for when there's no rating to show. */
  function activityWords() {
    if (item.episodes > 0) return item.episodes === 1 ? t("1 episode") : t("{0} episodes", item.episodes.toString());
    return item.review ? t("Reviewed") : t("Watched");
  }
  const { user, show, rating, review } = item;
  const ratedPart = rating?.scope.season != null ? { season: rating.scope.season, episode: rating.scope.episode } : null;
  const tag = ratedPart ?? (item.furthest ? { season: item.furthest.season, episode: item.furthest.episode } : null);
  const showHref = `/shows/${show.show_id.toString()}`;
  return (
    <li className="flex min-w-0 items-center gap-4">
      <Link prefetch={false} href={showHref} tabIndex={-1} aria-hidden="true" className="relative block aspect-2/3 w-16 shrink-0 overflow-hidden rounded-lg after:absolute after:inset-0 after:rounded-lg after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow hover:after:ring-white/20">
        <Poster src={show.img_vertical} name={show.name} fill sizes="64px" className="object-cover" />
      </Link>
      <div className="min-w-0 flex-1 space-y-1 text-sm text-white/55">
        <div className="flex items-center gap-1.5">
          <Avatar src={user.avatar} seed={user.id} alt="" width={20} height={20} sizes="20px" className="size-5 shrink-0" />
          <Link prefetch={false} href={`/profile/${encodeURIComponent(user.id)}`} className="min-w-0 truncate text-accent underline-offset-4 hover:underline">{user.username}</Link>
          <time dateTime={item.at} className="shrink-0 tabular-nums">{item.ago}</time>
        </div>
        <Link prefetch={false} href={showHref} className="block truncate font-medium text-white/85 transition-colors hover:text-white">{show.name}</Link>
        <div className="flex flex-wrap items-center gap-x-2">
          {tag && <><span aria-hidden="true">{scopeCode(tag)}</span><span className="sr-only">{rating ? t("Rated") : t("up to")} {scopeWords(tag)}</span></>}
          {rating ? <StarDisplay rating={rating.value} starClassName="size-3.5" /> : <span>{activityWords()}</span>}
          {review && <Link prefetch={false} href={`${showHref}/reviews/${review.id.toString()}`} aria-label={t("Read {0}'s review of {1}", user.username, show.name)} className="text-accent underline-offset-4 hover:underline">[{t("Read review")}]</Link>}
        </div>
      </div>
    </li>
  );
}

type Suggested = Pick<Review, "id" | "user_id" | "users" | "shows">;

async function FindPeople({ people }: { people: Suggested[] }) {
  const t = await getTranslations();
  return (
    <div>
      <p className="max-w-prose text-white/60">{t("Follow a few people and this is where you’ll see what they’re watching, how far they’ve got and what they thought.")}</p>
      {people.length > 0 && (
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {people.map((person) => (
            <li key={person.user_id} className="flex min-w-0 items-center gap-3 rounded-2xl bg-neutral-900/60 p-3 ring-1 ring-inset ring-white/10">
              <Avatar src={person.users.profile_picture} seed={person.user_id} alt="" width={44} height={44} sizes="44px" className="size-11 shrink-0" />
              <div className="min-w-0 flex-1">
                <Link prefetch={false} href={`/profile/${encodeURIComponent(person.user_id)}`} className="block truncate font-medium text-white/90 hover:text-white">{person.users.username}</Link>
                <p className="truncate text-sm text-white/50">{t("Reviewed")} {person.shows.name}</p>
              </div>
              <FollowButton userId={person.user_id} following={false} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function SignedInHome({ username, continueWatching, fallbackStill, friends, friendReviews, following, suggested, children }: {
  username: string | null;
  continueWatching: ContinueItem[];
  /** Fills the top of the page when none of the user's shows has a still. */
  fallbackStill: { src: string; name: string } | null;
  friends: FriendActivity[];
  friendReviews: QuotedReview[];
  following: number;
  suggested: Suggested[];
  children: ReactNode;
}) {
  const t = await getTranslations();
  const greeting = <>{username ? t("Welcome back, {0}", username) : t("Welcome back")} <Image src="/emoticons/wink.png" alt=";D" width={28} height={28} className="inline-block size-6 align-[-0.3em] sm:size-7 sm:align-[-0.15em]" /></>;

  return (
    <main className="flex w-full flex-col gap-6 pb-16 sm:gap-8">
      <HomeStage items={continueWatching} fallback={fallbackStill} greeting={greeting} />

      <section aria-labelledby="friends-title" className={`py-5 ${ROW_GUTTER}`}>
        <h2 id="friends-title" className="pb-3 text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{following === 0 ? t("Find people to follow") : t("From people you follow")}</h2>
        {following === 0 ? <FindPeople people={suggested} />
          : friends.length === 0 ? <p className="text-white/55">{t("Nobody you follow has logged anything yet. Their episodes, ratings and reviews will land here.")}</p>
          : <ul className="grid grid-cols-1 gap-x-8 gap-y-6 border-white/25 sm:grid-cols-2 lg:grid-cols-3">{friends.map((item) => <FriendEntry key={item.key} item={item} />)}</ul>}
      </section>

      {friendReviews.length > 0 && <QuotedReviews title={t("Reviews")} reviews={friendReviews} />}
      {children}
    </main>
  );
}
