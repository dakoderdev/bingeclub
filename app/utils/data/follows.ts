import "server-only";
import { and, count, eq } from "drizzle-orm";
import { database } from "../db";
import { follows } from "../db/schema";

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
