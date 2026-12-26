import { getTranslations } from "@/utils/i18n/server";
import PosterActivityBoundary from "@/components/posterActivityBoundary";
import Image from "next/image";
import Link from "next/link";
import { EyeIcon } from "@/components/watchButton";
import { CommentIcon, LikeIcon, SaveIcon } from "@/components/icons";
import FollowButton from "@/components/followButton";
import LogoutButton from "@/components/logOutButton";
import ProgressRing from "@/components/progressRing";
import ProfileName from "@/components/profileName";
import ProfileShelfScroller from "@/components/profileShelfScroller";
import ProfileTopFour from "@/components/profileTopFour";
import PosterCard from "@/components/posterCard";
import Poster from "@/components/poster";
import Avatar from "@/components/avatar";
import AvatarPicker from "@/components/avatarPicker";
import { getProfileData } from "@/utils/data/profile";
import { StarDisplay } from "@/components/stars";
import type { Review } from "@/utils/data/reviews";
import SpoilerText from "@/components/spoilerText";
import type { ShowCard } from "@/utils/data/shows";

type PageProps = {
  params: Promise<{ slug: string }>;
};

type ShowSummary = ShowCard;

type ReviewRow = Review;

function Stat({ label, value, href }: { label: string; value: number; href?: string }) {
  return (
    <div className={`relative flex flex-row-reverse items-baseline justify-end gap-1.5 ${href ? "[&_dt]:hover:text-white" : ""}`}>
      <dt className="text-sm text-white/60">{href ? <Link href={href} className="after:absolute after:inset-0">{label}</Link> : label}</dt>
      <dd className="text-lg font-semibold tabular-nums text-white/90">{value}</dd>
    </div>
  );
}

function SectionHeading({ title, count, icon }: { title: string; count: number; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
      <span className="text-accent/90">{icon}</span>
      <h2 className="text-2xl font-medium text-white/85">{title}</h2>
      <span className="ml-auto text-sm text-white/60">{count}</span>
    </div>
  );
}

function ShowPoster({ show, className = "w-28 shrink-0 sm:w-32", sizes = "(min-width: 640px) 128px, 112px" }: { show: ShowSummary; className?: string; sizes?: string }) {
  return (
    <div className={`group ${className}`}>
      <PosterCard show={show} className="relative aspect-2/3 overflow-hidden rounded-xl shadow-sm shadow-black/50 before:pointer-events-none before:absolute before:inset-0 before:z-10 before:rounded-xl before:ring-2 before:ring-inset before:ring-white/10">
        <Poster src={show.img_vertical} name={show.name} fill sizes={sizes} className="object-cover transition-transform duration-300 group-hover:scale-105" />
      </PosterCard>
      <Link href={`/shows/${show.show_id}`} className="block text-sm text-white/70 mt-2 truncate group-hover:text-white transition-colors">{show.name}</Link>
    </div>
  );
}

function ShowShelf({ title, icon, shows, emptyText }: { title: string; icon: React.ReactNode; shows: ShowSummary[]; emptyText: string }) {
  return (
    <section className="min-w-0">
      <SectionHeading title={title} count={shows.length} icon={icon} />
      {shows.length > 0 ? (
        <ProfileShelfScroller title={title}>
          {shows.map((show) => (
            <ShowPoster key={show.show_id} show={show} />
          ))}
        </ProfileShelfScroller>
      ) : (
        <div className="text-white/45 text-sm py-6">{emptyText}</div>
      )}
    </section>
  );
}

async function ReviewCard({ review }: { review: ReviewRow }) {
  const t = await getTranslations();
  const show = review.shows;

  return (
    <article className="relative border border-white/10 bg-neutral-900/35 hover:bg-neutral-900/55 rounded-2xl p-4 transition-colors flex items-start gap-4">
      <Link href={`/shows/${show.show_id}/reviews/${review.id}`} aria-label={t("Read review of {0}", show.name)} className="absolute inset-0 z-1 rounded-2xl" />
      <div className="relative aspect-2/3 w-14 shrink-0 overflow-hidden rounded-lg bg-neutral-800 before:pointer-events-none before:absolute before:inset-0 before:z-10 before:rounded-lg before:ring-2 before:ring-inset before:ring-white/10">
        {show.img_vertical ? <Image src={show.img_vertical} alt={show.name} fill sizes="56px" className="object-cover" /> : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="font-medium text-white/85 truncate">{show.name}</h3>
          <StarDisplay rating={review.rating} starClassName="w-4 h-4" />
        </div>
        <SpoilerText text={review.comment} containsSpoilers={review.contains_spoilers} className="wrap-anywhere min-w-0 text-sm text-white/60 line-clamp-3" />
      </div>
    </article>
  );
}

export async function generateMetadata({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const { profile } = await getProfileData(slug);

  return {
    title: profile?.username ? t("{0}'s Profile", profile.username) : t("Profile"),
  };
}

export default async function Page({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const { viewerId, profile, watched: watchedShows, watching: watchingShows, saved: savedShows, liked: likedShows, reviews, reviewCount, follows, topShows } = await getProfileData(slug);

  if (!profile) {
    return <div className="min-h-dvh grid place-items-center text-white/70">{t("Profile not found")}</div>;
  }

  const joinedDate = new Date(profile.created_at).toLocaleDateString(t.locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const isOwnProfile = viewerId === slug;
  const avatar = <Avatar src={profile.profile_picture} priority alt={t("{0} avatar", profile.username)} width={144} height={144} sizes="144px" className="size-28 shrink-0 shadow-md shadow-black/50 sm:size-36" />;

  return (
    <main className="min-h-dvh px-5 sm:px-10 py-8 text-white">
      <div className="mx-auto max-w-6xl flex flex-col gap-8">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-center sm:gap-7">
          {isOwnProfile ? <AvatarPicker>{avatar}</AvatarPicker> : avatar}
          <div className="min-w-0 flex-1">
            <ProfileName username={profile.username} editable={isOwnProfile} />
            <p className="mt-1 text-sm text-white/60">{t("Member since")} {joinedDate}</p>
            <dl className="mt-4 grid w-fit grid-cols-[auto_auto] gap-x-8 gap-y-1 md:flex md:gap-x-6">
              <Stat label={t("Finished")} value={watchedShows.length} />
              <Stat label={reviewCount === 1 ? t("Review") : t("Reviews")} value={reviewCount} />
              <Stat label={follows.followers === 1 ? t("Follower") : t("Followers")} value={follows.followers} href={`/profile/${slug}/followers`} />
              <Stat label={t("Following")} value={follows.following} href={`/profile/${slug}/following`} />
            </dl>
          </div>
          {isOwnProfile ? <LogoutButton /> : <FollowButton userId={slug} following={follows.isFollowing} />}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_22rem] gap-8 items-start">
          <PosterActivityBoundary ids={[...topShows, ...watchedShows, ...watchingShows, ...savedShows, ...likedShows].flatMap(show => show ? [show.show_id] : [])}>
            <div className="flex flex-col gap-8 min-w-0">
              <ProfileTopFour username={profile.username} shows={topShows} editable={isOwnProfile}>
                {topShows.some(Boolean) && (
                  <div className="grid grid-cols-2 gap-3 pt-4 min-[480px]:grid-cols-4">
                    {topShows.map((show, index) => show ? (
                      <ShowPoster key={show.show_id} show={show} className="min-w-0" sizes="(min-width: 1024px) 200px, (min-width: 480px) 25vw, 50vw" />
                    ) : <div key={`empty-${index}`} aria-hidden="true" />)}
                  </div>
                )}
              </ProfileTopFour>
              <ShowShelf title={t("Watching")} icon={<ProgressRing value={0.65} width={22} height={22} />} shows={watchingShows} emptyText={t("Nothing in progress.")} />
              <ShowShelf title={t("Finished")} icon={<EyeIcon size={22} />} shows={watchedShows} emptyText={t("No finished shows yet.")} />
              <ShowShelf title={t("Saved")} icon={<SaveIcon size={22} />} shows={savedShows} emptyText={t("No saved shows yet.")} />
              <ShowShelf title={t("Liked")} icon={<LikeIcon size={22} />} shows={likedShows} emptyText={t("No liked shows yet.")} />
            </div>
          </PosterActivityBoundary>

          <aside className="lg:sticky lg:top-4">
            <SectionHeading title={t("Recent Reviews")} count={reviewCount} icon={<CommentIcon size={22} />} />
            {reviews.length > 0 ? (
              <div className="flex flex-col gap-3 pt-4">
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            ) : (
              <div className="text-white/45 text-sm py-6">{t("No reviews yet.")}</div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
