import PosterActivityBoundary from "@/components/posterActivityBoundary";
import Image from "next/image";
import Link from "next/link";
import { EyeIcon } from "@/components/watchButton";
import { CommentIcon, LikeIcon, SaveIcon } from "@/components/icons";
import LogoutButton from "@/components/logOutButton";
import ProgressRing from "@/components/progressRing";
import ProfileName from "@/components/profileName";
import ProfileShelfScroller from "@/components/profileShelfScroller";
import ProfileTopFour from "@/components/profileTopFour";
import PosterCard from "@/components/posterCard";
import Poster from "@/components/poster";
import { DEFAULT_PROFILE_PICTURE } from "@/utils/constants";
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

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="border border-white/10 bg-neutral-900/35 rounded-2xl px-4 py-3 flex items-center gap-3">
      <div className="text-accent/90">{icon}</div>
      <div>
        <div className="text-2xl font-semibold text-white/90">{value}</div>
        <div className="text-xs text-white/45">{label}</div>
      </div>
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

function ShowShelf({ title, shows, emptyText }: { title: string; shows: ShowSummary[]; emptyText: string }) {
  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <h2 className="text-2xl font-medium text-white/85">{title}</h2>
        <span className="text-sm text-white/35">{shows.length}</span>
      </div>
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

function ReviewCard({ review }: { review: ReviewRow }) {
  const show = review.shows;

  return (
    <article className="relative border border-white/10 bg-neutral-900/35 hover:bg-neutral-900/55 rounded-2xl p-4 transition-colors flex items-start gap-4">
      <Link href={`/shows/${show.show_id}/reviews/${review.id}`} aria-label={`Read review of ${show.name}`} className="absolute inset-0 z-1 rounded-2xl" />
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
  const { slug } = await params;
  const { profile } = await getProfileData(slug);

  return {
    title: profile?.username ? `${profile.username}'s Profile` : "Profile",
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  const { viewerId, profile, watched: watchedShows, watching: watchingShows, saved: savedShows, liked: likedShows, reviews, topShows } = await getProfileData(slug);

  if (!profile) {
    return <div className="min-h-dvh grid place-items-center text-white/70">Profile not found</div>;
  }

  const joinedDate = new Date(profile.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const isOwnProfile = viewerId === slug;

  return (
    <main className="min-h-dvh px-5 sm:px-10 py-8 text-white">
      <div className="mx-auto max-w-6xl flex flex-col gap-8">
        <header className="flex flex-col sm:flex-row gap-5 sm:items-end border-b border-white/10 pb-6">
          <Image src={profile.profile_picture ?? DEFAULT_PROFILE_PICTURE} priority alt={`${profile.username} avatar`} width={128} height={128} sizes="128px" className="rounded-full w-28 h-28 sm:w-32 sm:h-32 object-cover ring ring-white/10 shadow-md shadow-black/50" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0 max-w-full">
                <ProfileName username={profile.username} editable={isOwnProfile} />
                <p className="text-white/45 mt-2">Member since {joinedDate}</p>
              </div>
              {isOwnProfile ? <LogoutButton /> : null}
            </div>
          </div>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard label="Watching" value={watchingShows.length} icon={<ProgressRing value={0.65} width={22} height={22} />} />
          <StatCard label="Finished" value={watchedShows.length} icon={<EyeIcon size={22} />} />
          <StatCard label="Saved" value={savedShows.length} icon={<SaveIcon size={22} />} />
          <StatCard label="Liked" value={likedShows.length} icon={<LikeIcon size={22} />} />
          <StatCard label="Reviews" value={reviews.length} icon={<CommentIcon size={22} />} />
        </section>

        <div className="grid lg:grid-cols-[1fr_22rem] gap-8 items-start">
          <PosterActivityBoundary ids={[...topShows, ...watchedShows, ...watchingShows, ...savedShows, ...likedShows].flatMap(show => show ? [show.show_id] : [])}>
            <div className="flex flex-col gap-8 min-w-0">
              <ProfileTopFour shows={topShows} editable={isOwnProfile}>
                {topShows.some(Boolean) && (
                  <div className="grid grid-cols-2 gap-3 pt-4 min-[480px]:grid-cols-4">
                    {topShows.map((show, index) => show ? (
                      <ShowPoster key={show.show_id} show={show} className="min-w-0" sizes="(min-width: 1024px) 200px, (min-width: 480px) 25vw, 50vw" />
                    ) : <div key={`empty-${index}`} aria-hidden="true" />)}
                  </div>
                )}
              </ProfileTopFour>
              <ShowShelf title="Watching" shows={watchingShows} emptyText="Nothing in progress." />
              <ShowShelf title="Finished" shows={watchedShows} emptyText="No finished shows yet." />
              <ShowShelf title="Saved" shows={savedShows} emptyText="No saved shows yet." />
              <ShowShelf title="Liked" shows={likedShows} emptyText="No liked shows yet." />
            </div>
          </PosterActivityBoundary>

          <aside className="lg:sticky lg:top-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="text-2xl font-medium text-white/85">Recent Reviews</h2>
              <span className="text-sm text-white/35">{reviews.length}</span>
            </div>
            {reviews.length > 0 ? (
              <div className="flex flex-col gap-3 pt-4">
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            ) : (
              <div className="text-white/45 text-sm py-6">No reviews yet.</div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
