import { getTranslations } from "@/utils/i18n/server";
import Image from "next/image";
import Link from "next/link";
import Avatar from "@/components/ui/avatar";
import Poster from "@/components/posters/poster";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import { AverageRating, StarDisplay } from "@/components/ui/stars";
import type { FriendWatch, StillShow } from "@/utils/data/popularStills";

const MAX_FRIENDS = 3;

/** Who among the people you follow has watched the show: their avatars, then it in words. */
async function Friends({ friends, big }: { friends: FriendWatch[]; big: boolean }) {
  const t = await getTranslations();
  if (friends.length === 0) return null;
  const [lead] = friends;
  const alone = friends.length === 1;
  return (
    <div className={`absolute z-10 flex items-center gap-2 text-white ${big ? "inset-x-4 top-3 text-sm sm:inset-x-6 sm:top-5" : "inset-x-3 top-2 text-xs sm:inset-x-4 sm:top-3"}`}>
      <div aria-hidden="true" className="flex shrink-0 -space-x-1.5">
        {friends.slice(0, MAX_FRIENDS).map((friend) => <Avatar key={friend.id} src={friend.avatar} seed={friend.id} alt="" width={24} height={24} sizes="24px" className={big ? "size-6" : "size-5"} />)}
      </div>
      <span className="subtitle min-w-0 truncate">{alone ? t("{0} watched it", lead.username) : t("{0} friends watched it", friends.length)}</span>
      {big && alone && lead.rating !== null && <StarDisplay rating={lead.rating} starClassName="size-3.5" />}
    </div>
  );
}

async function Still({ show, rank }: { show: StillShow; rank: number }) {
  const t = await getTranslations();
  const big = rank === 1;
  const facts = [
    show.release_year?.toString(),
    show.seasons > 0 && (show.seasons === 1 ? t("1 season") : t("{0} seasons", show.seasons)),
    show.genre,
  ].filter(Boolean);
  return (
    <Link prefetch={false} href={`/shows/${show.show_id.toString()}`} className="group/still relative isolate block aspect-video h-full w-full overflow-hidden rounded-xl bg-neutral-900 after:pointer-events-none after:absolute after:inset-0 after:z-20 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10 after:transition-shadow hover:after:ring-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <div className="film-still absolute inset-0">
        {show.still
          ? <Image src={show.still} alt="" fill sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} loading={big ? "eager" : "lazy"} fetchPriority={big ? "high" : "auto"} className="object-cover object-[50%_25%] brightness-[0.82] saturate-[0.85] transition-[filter] group-hover/still:brightness-95" />
          : <Poster src={show.img_vertical} name={show.name} fill sizes="50vw" className="object-cover" />}
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-3/4 bg-linear-to-t from-black/85 via-black/45 to-transparent" />
      {show.friends.length > 0 && <div aria-hidden="true" className="absolute inset-x-0 top-0 z-10 h-1/3 bg-linear-to-b from-black/70 to-transparent" />}
      <Friends friends={show.friends} big={big} />
      <div className={`absolute z-10 ${big ? "inset-x-4 bottom-3 space-y-1.5 sm:inset-x-6 sm:bottom-5" : "inset-x-3 bottom-2 sm:inset-x-4 sm:bottom-3"}`}>
        <h3 className={`subtitle flex items-baseline font-medium text-white ${big ? "gap-3 text-xl sm:text-3xl" : "gap-2 text-sm sm:text-base"}`}>
          <span className="text-white/80 tabular-nums">{rank}</span>
          <span className="min-w-0 truncate">{show.name}</span>
        </h3>
        <div className={`items-center gap-x-3 text-white/75 ${big ? "flex text-sm" : "hidden text-xs sm:flex"}`}>
          {show.average !== null && <AverageRating rating={show.average} starClassName={big ? "size-4" : "size-3"} />}
          <span className="min-w-0 truncate tabular-nums">{facts.join(", ")}</span>
        </div>
        {big && show.description && <p className="line-clamp-2 max-w-prose text-sm text-white/75 max-sm:hidden">{show.description}</p>}
      </div>
    </Link>
  );
}

/** The week's top five as film stills, the first one four times the size of the rest. */
export default async function PopularStills({ shows, seeAllHref }: { shows: StillShow[]; seeAllHref: string }) {
  const t = await getTranslations();
  const title = t("Popular this week");
  if (shows.length === 0) return null;
  return (
    <section aria-labelledby="popular-title" className={`py-5 ${ROW_GUTTER}`}>
      <div className="flex items-baseline justify-between gap-4 pb-3">
        <h2 id="popular-title" className="text-lg font-medium text-foreground/90 sm:text-xl">{title}</h2>
        <Link href={seeAllHref} aria-label={t("See all: {0}", title)} className="shrink-0 text-sm text-accent underline-offset-4 hover:underline">[{t("See all")}]</Link>
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {shows.map((show, index) => (
          <li key={show.show_id} className={index === 0 ? "col-span-2 lg:row-span-2" : ""}>
            <Still show={show} rank={index + 1} />
          </li>
        ))}
      </ol>
    </section>
  );
}
