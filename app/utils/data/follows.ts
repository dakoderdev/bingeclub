import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import { database } from "../db";
import { follows, profiles } from "../db/schema";

/** A person's follower and following counts, and whether the viewer follows them. */
export async function getFollows(userId: string, viewerId: string | null) {
  const db = database();
  const [followers, following, own] = await Promise.all([
    db.select({ count: count() }).from(follows).where(eq(follows.followedId, userId)),
    db.select({ count: count() }).from(follows).where(eq(follows.followerId, userId)),
    viewerId ? db.select({ followedId: follows.followedId }).from(follows).where(and(eq(follows.followerId, viewerId), eq(follows.followedId, userId))) : [],
  ]);
  return { followers: followers[0]?.count ?? 0, following: following[0]?.count ?? 0, isFollowing: own.length > 0 };
}

export type FollowList = "followers" | "following";

/** Who follows a person, or whom they follow, newest first. */
export async function getFollowList(userId: string, list: FollowList) {
  const [own, other] = list === "followers" ? [follows.followedId, follows.followerId] : [follows.followerId, follows.followedId];
  return database()
    .select({ userId: profiles.userId, username: profiles.username, avatarUrl: profiles.avatarUrl })
    .from(follows)
    .innerJoin(profiles, eq(profiles.userId, other))
    .where(eq(own, userId))
    .orderBy(desc(follows.createdAt));
}
