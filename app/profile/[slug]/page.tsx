import { notFound } from "next/navigation";
import { getTranslations } from "@/utils/i18n/server";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import BannerPicker from "@/components/profile/bannerPicker";
import TestCard from "@/components/profile/testCard";
import PosterActivityBoundary from "@/components/posters/posterActivityBoundary";
import FollowButton from "@/components/profile/followButton";
import LogoutButton from "@/components/auth/logOutButton";
import ProfileName from "@/components/profile/profileName";
import ProfileReview from "@/components/profile/profileReview";
import { DiaryPreview, PosterStrip, RatingsChart, SideSection } from "@/components/profile/profileSidebar";
import ProfileTopFour from "@/components/profile/profileTopFour";
import PosterCard from "@/components/posters/posterCard";
import Poster from "@/components/posters/poster";
import Avatar from "@/components/ui/avatar";
import AvatarPicker from "@/components/profile/avatarPicker";
import { PROFILE_COLUMN, PROFILE_GUTTER } from "@/components/ui/rowGutter";
import ShareButton from "@/components/ui/shareButton";
import ShowRow from "@/components/posters/showRow";
import { StarDisplay } from "@/components/ui/stars";
import { getUserDiary } from "@/utils/data/diary";
import { linkPreview } from "@/utils/linkPreview";
import type { ShowCard } from "@/utils/data/shows";
import { getBanner, getProfileData, getProfileHeader, type WatchingShow } from "@/utils/data/profile";

/** Two rows of four. */
const GRID_PREVIEW = 8;
const POSTERS = "grid grid-cols-2 gap-x-2 gap-y-4 min-[480px]:grid-cols-4 sm:gap-x-3";

type PageProps = {
  params: Promise<{ slug: string }>;
};

function Stat({ label, value, href }: { label: string; value: number; href?: string }) {
  return (
    <div className="group relative flex flex-col-reverse items-center sm:flex-row-reverse sm:items-baseline sm:justify-end sm:gap-1.5">
      <dt className="text-xs sm:text-sm text-white/60 underline-offset-4 has-[a]:group-hover:text-white has-[a]:group-hover:underline">{href === undefined ? label : <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">{label}</Link>}</dt>
      <dd className="text-lg font-medium tabular-nums text-white/90">{value}</dd>
    </div>
  );
}

/** The line under a heading that has nothing to list. */
function Nothing({ children }: { children: ReactNode }) {
  return <p className="text-sm text-white/55">{children}</p>;
}

function ShowPoster({ show }: { show: ShowCard }) {
  return (
    <PosterCard show={show} className="relative block aspect-2/3 overflow-hidden rounded-xl before:pointer-events-none before:absolute before:inset-0 before:z-10 before:rounded-xl before:ring-2 before:ring-inset before:ring-white/10 before:transition-shadow hover:before:ring-white/20">
      <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 200px, (min-width: 480px) 25vw, 50vw" className="object-cover" />
    </PosterCard>
  );
}

/** Shows as a grid in the main column, each with a line under its poster, or `empty` when there are none. */
async function ShowGrid<T extends ShowCard>({ id, title, shows, empty, caption }: { id: string; title: string; shows: T[]; empty: string; caption: (show: T) => ReactNode }) {
  const t = await getTranslations();
  const items = (some: T[]) => some.map((show) => <li key={show.show_id} className="min-w-0"><ShowPoster show={show} /><div className="mt-2 min-h-4 text-sm">{caption(show)}</div></li>);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="min-w-0 scroll-mt-20">
      <div className="flex items-baseline gap-4 pb-3">
        <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{title}</h2>
        <span className="text-sm tabular-nums text-white/55">{shows.length > 0 && shows.length}</span>
      </div>
      {shows.length === 0 ? <Nothing>{empty}</Nothing> : <ul className={POSTERS}>{items(shows.slice(0, GRID_PREVIEW))}</ul>}
      {shows.length > GRID_PREVIEW && (
        <details className="mt-4">
          <summary className="w-fit cursor-pointer text-sm text-white/60 hover:text-white">{t("{0} more", shows.length - GRID_PREVIEW)}</summary>
          <ul className={`mt-4 ${POSTERS}`}>{items(shows.slice(GRID_PREVIEW))}</ul>
        </details>
      )}
    </section>
  );
}

export async function generateMetadata({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const { profile } = await getProfileHeader(slug);

  if (!profile) return { title: t("Profile") };
  const banner = (await getBanner(slug))?.image ?? null;
  return { title: t("{0}'s Profile", profile.username), ...linkPreview({ title: `@${profile.username}`, image: banner ?? profile.profile_picture, square: banner === null }) };
}

export default async function Page({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const { viewerId, profile, watched: watchedShows, watching, saved: savedShows, liked: likedShows, reviews, reviewCount, follows, topShows, episodeCount, ratings, banner } = await getProfileData(slug);

  if (!profile) {
    notFound();
  }

  const joinedDate = new Date(profile.created_at).toLocaleDateString(t.locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const isOwnProfile = viewerId === slug;
  const avatar = <Avatar src={profile.profile_picture} seed={slug} priority alt={t("{0} avatar", profile.username)} width={112} height={112} sizes="112px" className="size-24 shrink-0 sm:size-28" />;
  const diary = isOwnProfile ? await getUserDiary(viewerId) : [];

  // Every section shows, even with nothing in it yet; only another person's empty Top 4 is left out. The main column should
  // hold two sections of posters, so the finished and then the liked shows move up from the rows below to fill it.
  const hasTopFour = topShows.some(Boolean);
  const upper = Number(hasTopFour || isOwnProfile) + Number(watching.length > 0);
  const finishedInGrid = upper < 2 && watchedShows.length > 0;
  const likedInGrid = upper + Number(finishedInGrid) < 2 && likedShows.length > 0;
  const blank = watching.length + watchedShows.length + likedShows.length + savedShows.length + reviews.length + ratings.size + diary.length === 0;
  const own = [...topShows, ...watching, ...watchedShows, ...likedShows].filter((show) => show !== null);
  const bannerSuggestions = [...new Map(own.map((show) => [show.show_id, show])).values()].slice(0, 20);
  const bannerImage = banner?.image ?? null;
  // Your own profile keeps a place for a banner before there is one.
  const hasBanner = bannerImage !== null || isOwnProfile;

  const share = <ShareButton path={`/profile/${slug}`} className="size-9.5 rounded-full border border-white/15 text-white/80 hover:border-white/30 hover:text-white focus-visible:outline-offset-2" />;

  const topFour = (
    <ProfileTopFour username={profile.username} shows={topShows} editable={isOwnProfile}>
      <div className={POSTERS}>
        {topShows.map((show, index) => show ? <ShowPoster key={show.show_id} show={show} /> : <div key={`empty-${index.toString()}`} aria-hidden="true" />)}
      </div>
    </ProfileTopFour>
  );
  const stars = (show: ShowCard) => {
    const rating = ratings.get(show.show_id);
    return rating !== undefined && <StarDisplay rating={rating} starClassName="size-4" />;
  };
  const progress = (show: WatchingShow) => (
    <p className="flex flex-wrap justify-between gap-x-2 tabular-nums text-white/55">
      {show.at && <span className="text-white/85">{t("S{0}", show.at.season)} E{show.at.episode}</span>}
      {show.aired > 0 && <span>{t("{0} of {1}", show.ticked, show.aired)}</span>}
    </p>
  );

  return (
    <main className={`flex min-h-dvh flex-col gap-6 pt-6 pb-16 text-white sm:gap-8 sm:pt-8 ${PROFILE_COLUMN}`}>
      {hasBanner && (
        <div className={PROFILE_GUTTER}>
          <div className={`relative overflow-hidden rounded-xl ${bannerImage === null ? "h-28 border-2 border-dashed border-white/10 sm:h-36" : "h-36 bg-neutral-900 after:pointer-events-none after:absolute after:inset-0 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10 sm:h-64"}`}>
            {bannerImage !== null && <Image src={bannerImage} alt="" fill priority sizes="(min-width: 1288px) 1152px, 100vw" className="object-cover object-[50%_25%]" />}
            {isOwnProfile && <BannerPicker current={banner?.showId ?? null} suggestions={bannerSuggestions} />}
          </div>
        </div>
      )}
      <header className={`flex flex-col items-start sm:flex-row sm:gap-6 ${hasBanner ? "gap-3 sm:items-start" : "gap-4"} ${PROFILE_GUTTER}`}>
        {/* Over a banner, the avatar sits across its bottom edge. */}
        <div className={hasBanner ? "relative z-10 -mt-18 ml-3 w-fit rounded-full bg-background ring-4 ring-background sm:-mt-20 sm:ml-6" : ""}>{isOwnProfile ? <AvatarPicker>{avatar}</AvatarPicker> : avatar}</div>
        <div className="w-full min-w-0 sm:flex-1">
          <ProfileName username={profile.username} editable={isOwnProfile} />
          <p className="mt-1 text-sm text-white/60">{t("Member since")} {joinedDate}</p>
          <dl className="mt-5 flex justify-between gap-x-1 sm:mt-3 sm:flex-wrap sm:justify-start sm:gap-x-6 sm:gap-y-1">
            <Stat label={episodeCount === 1 ? t("Episode") : t("Episodes")} value={episodeCount} href={watching.length > 0 ? "#watching" : undefined} />
            <Stat label={t("Finished")} value={watchedShows.length} href={watchedShows.length > 0 ? "#finished" : undefined} />
            <Stat label={reviewCount === 1 ? t("Review") : t("Reviews")} value={reviewCount} href={`/profile/${slug}/reviews`} />
            <Stat label={follows.followers === 1 ? t("Follower") : t("Followers")} value={follows.followers} href={`/profile/${slug}/followers`} />
            <Stat label={t("Following")} value={follows.following} href={`/profile/${slug}/following`} />
          </dl>
        </div>
        {isOwnProfile ? (
          <div className="mt-2 flex w-full items-start gap-2 sm:mt-0 sm:w-auto">
            <Link href={`/profile/${slug}/diary`} className="min-w-26 rounded-full max-sm:flex-1 border border-transparent bg-solid px-5 py-2 text-center text-sm font-medium text-black transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">{t("Diary")}</Link>
            <LogoutButton />
            {share}
          </div>
        ) : (
          <div className="flex w-full items-start gap-2 sm:w-auto">
            <div className="max-sm:flex-1"><FollowButton wide userId={slug} following={follows.isFollowing} /></div>
            {share}
          </div>
        )}
      </header>

      <PosterActivityBoundary ids={[...topShows, ...watching, ...watchedShows, ...likedShows].flatMap(show => show ? [show.show_id] : [])}>
        {blank ? (
          <div className={`flex flex-col gap-10 py-5 ${PROFILE_GUTTER}`}>
            {hasTopFour && topFour}
            <TestCard>
              {isOwnProfile
                ? <>{t("Log a show and it turns up here.")} <Link href="/shows" className="text-accent underline-offset-4 hover:underline">[{t("Shows")}]</Link></>
                : t("{0} hasn't logged anything yet.", profile.username)}
            </TestCard>
            {isOwnProfile && !hasTopFour && topFour}
          </div>
        ) : (
          <>
            <div className={`grid items-start gap-x-8 gap-y-10 py-5 lg:grid-cols-[minmax(0,1fr)_22rem] ${PROFILE_GUTTER}`}>
              <div className="flex min-w-0 flex-col gap-10">
                {topFour}
                <ShowGrid id="watching" title={t("Watching")} shows={watching} empty={t("Nothing in progress.")} caption={progress} />
                {finishedInGrid && <ShowGrid id="finished" title={t("Finished")} shows={watchedShows} empty="" caption={stars} />}
                {likedInGrid && <ShowGrid id="liked" title={t("Liked")} shows={likedShows} empty="" caption={stars} />}
              </div>
              <div className="flex min-w-0 flex-col gap-8">
                <SideSection title={t("Recent Reviews")} href={reviewCount > reviews.length ? `/profile/${slug}/reviews` : undefined}>
                  {reviews.length === 0 ? <Nothing>{t("No reviews yet.")}</Nothing> : <ul className="grid gap-5">{reviews.map((review) => <ProfileReview key={review.id} review={review} />)}</ul>}
                </SideSection>
                {isOwnProfile && (
                  <SideSection title={t("Diary")} href={diary.length > 0 ? `/profile/${slug}/diary` : undefined}>
                    {diary.some((day) => day.date !== null) ? <DiaryPreview days={diary} /> : <Nothing>{t("Nothing with a date yet.")}</Nothing>}
                  </SideSection>
                )}
                <SideSection title={t("Ratings")} count={ratings.size > 0 ? ratings.size : undefined}>
                  {ratings.size === 0 ? <Nothing>{t("No rated shows yet.")}</Nothing> : <RatingsChart ratings={[...ratings.values()]} />}
                </SideSection>
                <SideSection title={t("Saved")} count={savedShows.length > 0 ? savedShows.length : undefined}>
                  {savedShows.length === 0 ? <Nothing>{t("No saved shows yet.")}</Nothing> : <PosterStrip shows={savedShows} href={`/profile/${slug}/saved`} label={t("Saved")} />}
                </SideSection>
              </div>
            </div>
            {!finishedInGrid && (
              <div id="finished" className="scroll-mt-14">
                <ShowRow inColumn ratings={ratings} title={t("Finished")} count={watchedShows.length} shows={watchedShows} empty={t("No finished shows yet.")} />
              </div>
            )}
            {!likedInGrid && <ShowRow inColumn ratings={ratings} title={t("Liked")} count={likedShows.length} shows={likedShows} empty={t("No liked shows yet.")} />}
          </>
        )}
      </PosterActivityBoundary>
    </main>
  );
}
