import "server-only";
import { and, avg, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, follows, profiles } from "../db/schema";
import { getCurrentUser } from "./db";
import { getShowById, type ShowCard } from "./shows";
import { getShowStill } from "./stills";

/** Someone the user follows who has logged the show. Their rating is of the whole show, in half stars. */
export type FriendWatch = { id: string; username: string; avatar: string | null; rating: number | null };

/** The people the user follows who have logged each show. Those who rated the whole show come first. */
async function friendsByShow(showIds: number[]) {
  const byShow = new Map<number, FriendWatch[]>();
  const user = await getCurrentUser();
  if (!user) return byShow;
  const db = database();
  const followed = db.select({ id: follows.followedId }).from(follows).where(eq(follows.followerId, user.id));
  const mine = and(inArray(diaryEntries.showId, showIds), inArray(diaryEntries.userId, followed));
  const [watched, ratings] = await Promise.all([
    db
      .selectDistinct({ showId: diaryEntries.showId, id: profiles.userId, username: profiles.username, avatar: profiles.avatarUrl })
      .from(diaryEntries)
      .innerJoin(profiles, eq(profiles.userId, diaryEntries.userId))
      .where(mine)
      .orderBy(profiles.username),
    db
      .selectDistinctOn([diaryEntries.showId, diaryEntries.userId], { showId: diaryEntries.showId, userId: diaryEntries.userId, rating: diaryEntries.rating })
      .from(diaryEntries)
      .where(and(mine, isNull(diaryEntries.seasonId), isNull(diaryEntries.episodeId), isNotNull(diaryEntries.rating)))
      .orderBy(diaryEntries.showId, diaryEntries.userId, desc(diaryEntries.createdAt)),
  ]);
  for (const { showId, ...friend } of watched) {
    const rating = ratings.find((r) => r.showId === showId && r.userId === friend.id)?.rating ?? null;
    byShow.set(showId, [...(byShow.get(showId) ?? []), { ...friend, rating }]);
  }
  for (const friends of byShow.values()) friends.sort((a, b) => Number(b.rating !== null) - Number(a.rating !== null));
  return byShow;
}

/** Each show's average rating, counting only everyone's latest rating of the whole show. */
export async function averageRatings(showIds: number[]) {
  const db = database();
  const latest = db
    .selectDistinctOn([diaryEntries.showId, diaryEntries.userId], { showId: diaryEntries.showId, rating: diaryEntries.rating })
    .from(diaryEntries)
    .where(and(inArray(diaryEntries.showId, showIds), isNull(diaryEntries.seasonId), isNull(diaryEntries.episodeId), isNotNull(diaryEntries.rating)))
    .orderBy(diaryEntries.showId, diaryEntries.userId, desc(diaryEntries.createdAt))
    .as("latest");
  const rows = await db.select({ showId: latest.showId, average: avg(latest.rating).mapWith(Number) }).from(latest).groupBy(latest.showId);
  return new Map(rows.map((row) => [row.showId, row.average]));
}

/** Adds what a film still has room for: details of the show, its rating and the friends who have logged it. */
export async function withStillDetails(shows: ShowCard[]) {
  if (shows.length === 0) return [];
  const ids = shows.map((show) => show.show_id);
  const [friends, averages, stills, details] = await Promise.all([
    friendsByShow(ids),
    averageRatings(ids),
    Promise.all(ids.map(getShowStill)),
    // Without its details a show still has its name and still.
    Promise.all(ids.map((id) => getShowById(id).catch(() => null))),
  ]);
  return shows.map((show, i) => ({
    ...show,
    name: details[i]?.name ?? show.name,
    description: details[i]?.description ?? null,
    seasons: details[i]?.airedSeasons ?? 0,
    genre: details[i]?.genres.at(0)?.name ?? null,
    still: stills[i],
    average: averages.get(show.show_id) ?? null,
    friends: friends.get(show.show_id) ?? [],
  }));
}

export type StillShow = Awaited<ReturnType<typeof withStillDetails>>[number];
