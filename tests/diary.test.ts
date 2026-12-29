import { asc } from "drizzle-orm";
import { expect, test } from "vitest";
import { deleteEntry, editReview, logWatch, rateShow, setShowWatched } from "@/utils/data/actions";
import { rateSeasonOrEpisode, setEpisodeWatched, setSeasonWatched } from "@/utils/data/episodes";
import { getWatchedEpisodeCount } from "@/utils/data/seasons";
import { database } from "@/utils/db";
import { diaryEntries } from "@/utils/db/schema";
import { airedEpisodeCount } from "@/utils/tmdb/aired";
import { fetchShow } from "@/utils/tmdb/client";
import { AIRING, CONTINUOUS, episodeId, signIn } from "./fakes";

// Rules that protect what people have saved. Add a test here when a diary bug gets past these.

const OK = { ok: true };
const NOT_WATCHED = { ok: false, reason: "not-watched" };
const AIRED = [episodeId(AIRING, 1, 1), episodeId(AIRING, 1, 2), episodeId(AIRING, 2, 1)];

const entries = () => database().select().from(diaryEntries).orderBy(asc(diaryEntries.id));
const ticks = async () => (await entries()).flatMap((e) => e.episodeId ?? []).sort((a, b) => a - b);
const log = (seasonsWatched: number[] | null, verdict: { rating?: number; comment?: string } = {}) =>
  logWatch({ showId: AIRING, saved: false, liked: false, rating: 0, comment: null, containsSpoilers: false, watchedAt: null, seasonsWatched, ...verdict });

test("logging a show ticks what has aired and nothing else", async () => {
  signIn("ana");
  expect(await log([1, 2, 3])).toEqual(OK);
  expect(await ticks()).toEqual(AIRED);
});

test.each([["a show still airing", AIRING], ["a show that numbers its episodes straight through", CONTINUOUS]])("marking %s watched catches you up", async (_, showId) => {
  signIn("ana");
  expect(await setShowWatched(showId, true)).toEqual(OK);
  const aired = airedEpisodeCount(await fetchShow(showId));
  expect(await ticks()).toHaveLength(aired);
  expect(await getWatchedEpisodeCount(showId, aired)).toBe(aired);
});

test("logging a show twice keeps both watches but ticks each episode once", async () => {
  signIn("ana");
  await log([1, 2]);
  await log([1, 2]);
  expect(await ticks()).toEqual(AIRED);
  expect((await entries()).filter((e) => e.episodeId === null)).toHaveLength(2);
});

test("unticking a season drops its rating but keeps a written review", async () => {
  signIn("ana");
  await setSeasonWatched(AIRING, 1, true);
  expect(await rateSeasonOrEpisode(AIRING, 1, null, 8)).toEqual(OK);
  await log([2], { rating: 6, comment: "Better than the first." });

  // One episode at a time: the rating goes with the last one.
  await setEpisodeWatched(AIRING, 1, episodeId(AIRING, 1, 1), false);
  expect((await entries()).map((e) => e.rating)).toContain(8);
  await setEpisodeWatched(AIRING, 1, episodeId(AIRING, 1, 2), false);
  await setSeasonWatched(AIRING, 2, false);

  expect(await entries()).toMatchObject([{ rating: 6, review: "Better than the first." }]);
});

test("nothing can be rated before it's watched", async () => {
  signIn("ana");
  expect(await rateShow(AIRING, 8)).toEqual(NOT_WATCHED);
  expect(await rateSeasonOrEpisode(AIRING, 1, null, 8)).toEqual(NOT_WATCHED);
  expect(await rateSeasonOrEpisode(AIRING, 1, episodeId(AIRING, 1, 1), 8)).toEqual(NOT_WATCHED);
  expect(await log(null, { rating: 8 })).toEqual(NOT_WATCHED);
  expect(await entries()).toEqual([]);
});

test("nobody can change or delete someone else's review", async () => {
  signIn("ana");
  await log([1], { rating: 9, comment: "Loved it." });
  const before = await entries();
  const review = before.find((e) => e.review !== null);
  if (!review) throw new Error("The review wasn't saved");

  signIn("bruno");
  expect(await editReview(review.id, "Hated it.", 1, false)).toMatchObject({ ok: false });
  await deleteEntry(review.id);
  expect(await entries()).toEqual(before);
});
