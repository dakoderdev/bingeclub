import Image from "next/image";
import { getTranslations } from "@/utils/i18n/server";
import Link from "next/link";
import Avatar from "@/components/avatar";
import FollowButton from "@/components/followButton";
import Poster from "@/components/poster";
import PosterCard from "@/components/posterCard";
import RainbowGlow from "@/components/rainbowGlow";
import ContinueLogging, { EpisodeTag } from "@/components/continueLogging";
import { HOME_GRID, HOME_POSTER } from "@/components/homeGrid";
import { ROW_GUTTER } from "@/components/rowGutter";
import { ReviewCard } from "@/components/reviewsSection";
import { StarDisplay } from "@/components/stars";
import { CommentIcon } from "@/components/icons";
import { EyeIcon } from "@/components/watchButton";
import type { ContinueItem, FriendActivity } from "@/utils/data/home";
import type { Review } from "@/utils/data/reviews";

/** "S2 E5", or "S2" for a whole season. */
const episodeCode = ({ season, episode }: { season: number; episode: number | null }) => (episode === null ? `S${season.toString()}` : `S${season.toString()} E${episode.toString()}`);
async function FriendCard({ item }: { item: FriendActivity }) {
  const t = await getTranslations();
  const episodeWords = ({ season, episode }: { season: number; episode: number | null }) => (episode === null ? t("season {0}", season.toString()) : t("season {0}, episode {1}", season.toString(), episode.toString()));

  /** What a friend did, in a few words, for when there's no rating to show. */
  function activityWords(item: FriendActivity) {
    if (item.episodes > 0) return item.episodes === 1 ? t("1 episode") : t("{0} episodes", item.episodes.toString());
    return item.review ? t("Reviewed") : t("Watched");
  }
  const { user, show, rating, review } = item;
  const ratedPart = rating?.scope.season != null ? { season: rating.scope.season, episode: rating.scope.episode } : null;
  const tag = ratedPart ?? (item.furthest ? { season: item.furthest.season, episode: item.furthest.episode } : null);
  const profile = `/profile/${encodeURIComponent(user.id)}`;
  return (
    <li className="min-w-0">
      <PosterCard show={show} className={HOME_POSTER}>
        <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 16vw, (min-width: 640px) 33vw, 50vw" className="object-cover" />
        {tag && <EpisodeTag>{episodeCode(tag)}</EpisodeTag>}
      </PosterCard>
      <div className="mt-2 flex items-center gap-1.5">
        <Avatar src={user.avatar} alt="" width={20} height={20} sizes="20px" className="size-5 shrink-0" />
        <Link href={profile} className="min-w-0 truncate text-sm font-medium text-white/85 transition-colors hover:text-white">{user.username}</Link>
        <time dateTime={item.at} className="ml-auto shrink-0 text-xs text-white/40 tabular-nums">{item.ago}</time>
      </div>
      <div className="mt-1 flex h-4 items-center gap-1.5 text-xs text-white/55">
        {rating ? (
          <>
            {tag && <span className="sr-only">{t("Rated")} {episodeWords(tag)}:</span>}
            <StarDisplay rating={rating.value} starClassName="size-3.5" />
          </>
        ) : (
          <>
            {item.review ? <CommentIcon size={14} className="text-white/45" /> : <EyeIcon size={14} className="text-white/45" />}
            <span className="truncate">{activityWords(item)}{tag && <span className="sr-only"> {t("up to")} {episodeWords(tag)}</span>}</span>
          </>
        )}
        {review && rating && (
          <Link href={`/shows/${show.show_id.toString()}/reviews/${review.id.toString()}`} aria-label={t("Read {0}'s review of {1}", user.username, show.name)} title={t("Read review")} className="-m-1 grid size-6 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white">
            <CommentIcon size={14} />
          </Link>
        )}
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
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {people.map((person) => (
            <li key={person.user_id} className="flex items-center gap-3 rounded-2xl bg-neutral-900/60 p-3 ring-1 ring-inset ring-white/10">
              <Avatar src={person.users.profile_picture} alt="" width={44} height={44} sizes="44px" className="size-11 shrink-0" />
              <div className="min-w-0 flex-1">
                <Link href={`/profile/${encodeURIComponent(person.user_id)}`} className="block truncate font-medium text-white/90 hover:text-white">{person.users.username}</Link>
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

export default async function SignedInHome({ username, continueWatching, friends, friendReviews, following, suggested }: {
  username: string | null;
  continueWatching: ContinueItem[];
  friends: FriendActivity[];
  friendReviews: Review[];
  following: number;
  suggested: Suggested[];
}) {
  const t = await getTranslations();
  // Each language places the name, so its punctuation can wrap around it.
  const [beforeName, afterName] = t("Welcome back, {0}").split("{0}");

  return (
    <div className="relative w-full bg-linear-to-b from-transparent to-background to-[12rem] pt-5 pb-16 sm:pt-4">
      <RainbowGlow animated />
      <h1 className="px-4 pb-3 text-center text-4xl font-semibold tracking-tighter text-balance text-white/90 sm:text-5xl">
        {username ? <>{beforeName}<strong className="gradient-text bg-clip-text font-semibold text-white/70 wrap-anywhere">{username}</strong>{afterName} <Image src="/emoticons/wink.png" alt=";D" width={28} height={28} className="inline-block align-[calc(0.5ex-12px)]" /></> : t("Welcome back")}
      </h1>

      {continueWatching.length > 0 && <ContinueLogging items={continueWatching} />}

      <section aria-labelledby="friends-title" className={`py-5 ${ROW_GUTTER}`}>
        <h2 id="friends-title" className="pb-3 text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{t("From people you follow")}</h2>
        {following === 0 ? <FindPeople people={suggested} />
          : friends.length === 0 ? <p className="text-white/55">{t("Nobody you follow has logged anything yet. Their episodes, ratings and reviews will land here.")}</p>
          : <ul className={HOME_GRID}>{friends.map((item) => <FriendCard key={item.key} item={item} />)}</ul>}
      </section>

      {friendReviews.length > 0 && (
        <section aria-labelledby="friend-reviews" className={`py-5 ${ROW_GUTTER}`}>
          <div className="grid grid-cols-1 justify-items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {friendReviews.map((review) => <ReviewCard key={review.id} review={review} />)}
          </div>
        </section>
      )}
    </div>
  );
}
