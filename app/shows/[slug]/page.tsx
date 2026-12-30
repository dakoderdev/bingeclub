import { notFound } from "next/navigation";
import { getTranslations } from "@/utils/i18n/server";
import { parseId } from "@/utils/show";
import Image from "next/image";
import ShowDetailAside from "@/components/shows/showDetailAside";
import Tab from "@/components/ui/tab";
import Reviews from "@/components/reviews/reviews";
import Seasons from "@/components/shows/seasons";
import HappyTv, { InlineHappyTv } from "@/components/shows/happyTv";
import Diary from "@/components/shows/diary";
import { getShowDiary } from "@/utils/data/diary";
import { getSeasonView, getTickedPerSeason, getWatchedEpisodeCount } from "@/utils/data/seasons";
import { getShowActivity, getShowById } from "@/utils/data/shows";
import Poster from "@/components/posters/poster";
import ShowBackdrop from "@/components/shows/showBackdrop";
import ProgressRing from "@/components/ui/progressRing";
import QuizCard from "@/components/quiz/quizCard";
import { getShowStill } from "@/utils/data/stills";
import { linkPreview, showImage } from "@/utils/linkPreview";
import { getQuiz } from "@/utils/quiz";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const show = await getShowById(parseId(slug) ?? 0);
  if (!show) return { title: t("Show") };
  return { title: show.name, ...linkPreview({ title: show.name, description: show.description ?? undefined, image: showImage(show.show_id, await getShowStill(show.show_id), show.img_vertical) }) };
}

async function StreamingSites({ streamingSites }: { streamingSites: { name: string; logo: string | null }[] }) {
  const t = await getTranslations();
return (
    <article className={`${streamingSites.length > 0 ? "block" : "hidden"} self-stretch border-white/10 border-l sm:border sm:self-stretch text-white pl-2 sm:p-2 sm:rounded-2xl justify-center w-fit sm:w-full max-w-80 gap-2 flex flex-col`}>
      <p className="font-medium hidden sm:block font-inter p-1 pb-2 border-b border-white/10 opacity-60">{t("Where to watch")}</p>
      <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
        {streamingSites.flatMap((site) => (site.logo ? [<Image key={site.name} className=" sm:rounded-lg rounded-md w-5 h-5 sm:w-10 sm:h-10" src={site.logo} alt={t("{0} logo", site.name)} title={site.name} width={40} height={40} sizes="40px" />] : []))}
      </div>
    </article>
  );
}

export default async function Page({ params, searchParams }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const showId = parseId(slug) ?? 0;
  const show = await getShowById(showId);
  if (!show) notFound();

  const quiz = getQuiz(showId);
  const query = await searchParams;
  const requested = query.season;
  const firstSeason = show.seasonList.find((s) => s.number > 0) ?? show.seasonList.at(0);
  const chosen = show.seasonList.find((s) => s.number.toString() === requested) ?? firstSeason;
  const [activity, seasonView, watchedEpisodes, diary, tickedPerSeason, still] = await Promise.all([
    getShowActivity(showId, show.airedEpisodes),
    chosen ? getSeasonView(showId, chosen.number) : null,
    getWatchedEpisodeCount(showId, show.airedEpisodes),
    getShowDiary(showId),
    getTickedPerSeason(showId),
    getShowStill(showId),
  ]);

  // Every aired episode ticked: Watched if the show has ended, caught up if it's still airing.
  const allAiredTicked = watchedEpisodes !== null && show.airedEpisodes > 0 && watchedEpisodes >= show.airedEpisodes;
  const userChoices = { ...activity.choices, watched: allAiredTicked };
  const progress = { started: activity.ticked, ticked: watchedEpisodes ?? 0, aired: show.airedEpisodes, ongoing: show.ongoing };
  // Not when caught up on a show still airing.
  const finished = allAiredTicked && !show.ongoing;
  const userRating = activity.rating;
  const usersAverageRating = activity.averageRating;
  const truncatedAverageRating = Math.floor((usersAverageRating / 2) * 10) / 10;

  const formatter = Intl.NumberFormat(t.locale, { notation: "compact" });
  const counts = {
    saved: formatter.format(activity.counts.saved),
    watching: formatter.format(activity.counts.watching),
    watched: formatter.format(activity.counts.watched),
    liked: formatter.format(activity.counts.liked),
  };

  return (
    <main className="relative isolate flex flex-col sm:flex-row gap-4 px-8 sm:px-12  md:px-17 pb-10 min-h-[200vh] font-geist">
      {still && <ShowBackdrop key={still} src={still} />}
      <section className="sm:sticky top-2 flex flex-col items-center sm:items-stretch gap-2 h-fit">
        <figure className="relative w-fit h-fit -mt-5 sm:mt-0 before:inset-0 before:absolute before:ring-2 before:ring-inset before:ring-white/10 before:rounded-2xl shadow-md shadow-black/30">
          <Poster className="rounded-2xl object-cover min-w-72 md:min-w-80 h-120" src={show.img_vertical} name={show.name} width={320} height={480} sizes="320px" />
        </figure>
        <div className="flex sm:flex-col justify-between items-center sm:items-stretch gap-3 sm:gap-2 h-fit sm:w-full">
          <article className="flex gap-2 justify-center">
            <div className="flex gap-1">
              <svg className="text-white/50 transition-all inline-block" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                <path d="M14 2a5 5 0 0 1 5 5v14a1 1 0 0 1 -1.555 .832l-5.445 -3.63l-5.444 3.63a1 1 0 0 1 -1.55 -.72l-.006 -.112v-14a5 5 0 0 1 5 -5h4z" />
              </svg>
              <span className="text-xs opacity-40 text-inter text-center">{counts.saved}</span>
            </div>
            <div className="flex gap-1" title={t("{0} watching", counts.watching)}>
              <ProgressRing value={0.65} width={16} height={16} className="text-white/50" />
              <span className="text-xs opacity-40 text-inter text-center">{counts.watching}</span>
            </div>
            <div className="flex gap-1" title={t("{0} finished", counts.watched)}>
              <svg className="text-white/50 transition-all inline-block" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                <path d="M12 4c4.29 0 7.863 2.429 10.665 7.154l.22 .379l.045 .1l.03 .083l.014 .055l.014 .082l.011 .1v.11l-.014 .111a.992 .992 0 0 1 -.026 .11l-.039 .108l-.036 .075l-.016 .03c-2.764 4.836 -6.3 7.38 -10.555 7.499l-.313 .004c-4.396 0 -8.037 -2.549 -10.868 -7.504a1 1 0 0 1 0 -.992c2.831 -4.955 6.472 -7.504 10.868 -7.504zm0 5a3 3 0 1 0 0 6a3 3 0 0 0 0 -6z" />
              </svg>
              <span className="text-xs opacity-40 text-inter text-center">{counts.watched}</span>
            </div>
            <div className="flex gap-1">
              <svg className="text-white/50 transition-all inline-block" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                <path d="M6.979 3.074a6 6 0 0 1 4.988 1.425l.037 .033l.034 -.03a6 6 0 0 1 4.733 -1.44l.246 .036a6 6 0 0 1 3.364 10.008l-.18 .185l-.048 .041l-7.45 7.379a1 1 0 0 1 -1.313 .082l-.094 -.082l-7.493 -7.422a6 6 0 0 1 3.176 -10.215z" />{" "}
              </svg>
              <span className="text-xs opacity-40 text-inter text-center">{counts.liked}</span>
            </div>
          </article>
          <StreamingSites streamingSites={show.providers} />
        </div>
      </section>
      <section className="min-w-0 flex-1">
        <article className="sm:pb-4 flex justify-center sm:justify-start items-baseline flex-wrap flex-row gap-x-4 lg:gap-x-6 sm:items-end sm:border-b border-white/10 mb-2">
          <h1 className="text-6xl text-center sm:text-start md:text-7xl font-semibold tracking-tighter text-wrap wrap-anywhere">{show.name}</h1>
          <span className="text-3xl flex gap-2 items-center pb-1">
            {usersAverageRating > 0 ? truncatedAverageRating : "–"}
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#fff">
              <path stroke="none" d="M0 0h24v24H0z" fill="none" />
              <path d="M8.243 7.34l-6.38 .925l-.113 .023a1 1 0 0 0 -.44 1.684l4.622 4.499l-1.09 6.355l-.013 .11a1 1 0 0 0 1.464 .944l5.706 -3l5.693 3l.1 .046a1 1 0 0 0 1.352 -1.1l-1.091 -6.355l4.624 -4.5l.078 -.085a1 1 0 0 0 -.633 -1.62l-6.38 -.926l-2.852 -5.78a1 1 0 0 0 -1.794 0l-2.853 5.78z" />
            </svg>
          </span>
        </article>
        <article className="flex flex-col lg:flex-row justify-between gap-4 mb-12">
          {/* As wide as the description, so a short one keeps the cast list narrow too. */}
          <div className="w-fit max-w-full min-w-[min(100%,20rem)]">
            <div className="mb-6 sm:mb-4 gap-1 flex justify-center sm:justify-start">
              <span className="bg-solid text-black rounded-full py-0.5 px-3 text-xs">
                {show.seasons} {show.seasons === 1 ? t("Season") : t("Seasons")}
              </span>
              <span className="bg-solid text-black rounded-full py-0.5 px-3 text-xs">{show.ongoing ? t("Ongoing") : t("Completed")}</span>
              <span className={`${show.age_rating ? "block" : "hidden"} bg-solid text-black rounded-full py-0.5 px-3 text-xs`}>{show.age_rating}</span>
              {finished && <InlineHappyTv />}
            </div>
            <h2 className="text-wrap text-lg opacity-80">{show.description ?? t("No description")}</h2>
            <div className="w-0 min-w-full">
              <Tab show={{ cast: show.cast, crew: show.crew, genres: show.genres }} />
              {quiz && <QuizCard href={`/shows/${slug}/quiz`} showName={show.name} cover={quiz.cover} />}
            </div>
          </div>
          <ShowDetailAside
            history={<Diary entries={diary} showName={show.name} still={still} />}
            initialLogOpen={query.log === "1"}
            showId={show.show_id}
            show={{
              show_id: show.show_id,
              name: show.name,
              img_vertical: show.img_vertical,
              still,
              seasons: show.seasonList.filter((s) => s.number > 0 && s.aired > 0).map((s) => ({ number: s.number, aired: s.aired, done: (tickedPerSeason[s.number] ?? 0) >= s.aired })),
              ticked: activity.ticked,
            }}
            userChoices={userChoices}
            progress={progress}
            userRating={userRating}
            canRate={activity.ticked}
            initialReview={activity.rating === null ? null : { rating: activity.rating, comment: null }}
          />
        </article>
        <Seasons showId={show.show_id} seasons={show.seasonList.map((s) => ({ ...s, ticked: tickedPerSeason[s.number] ?? 0 }))} view={seasonView} progress={{ watched: watchedEpisodes, total: show.airedEpisodes }} />
        <Reviews showId={show.show_id} season={typeof requested === "string" ? chosen?.number : undefined} />
      </section>
      {finished && <HappyTv />}
    </main>
  );
}
