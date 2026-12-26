import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, notifications, profiles, shows } from "../db/schema";

export async function getNotifications(accountId: string) {
  const db = database();
  const inbox = eq(notifications.recipientId, accountId);
  const unread = db.select({ id: notifications.id }).from(notifications).where(and(inbox, isNull(notifications.readAt)));
  const own = await db.select({ avatarUrl: profiles.avatarUrl }).from(profiles).where(eq(profiles.userId, accountId));
  const rows = await db.select({
    id: notifications.id,
    actorId: notifications.actorId,
    username: profiles.username,
    avatarUrl: profiles.avatarUrl,
    reviewId: notifications.reviewId,
    showId: shows.tmdbId,
    showName: shows.name,
    createdAt: notifications.createdAt,
    readAt: notifications.readAt,
    hasUnread: sql<boolean>`exists (${unread})`,
  }).from(notifications)
    .innerJoin(profiles, eq(profiles.userId, notifications.actorId))
    .leftJoin(diaryEntries, eq(diaryEntries.id, notifications.reviewId))
    .leftJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .where(inbox)
    .orderBy(sql`${notifications.createdAt} desc nulls last`, desc(notifications.id))
    .limit(25);

  return {
    accountId,
    avatarUrl: own.at(0)?.avatarUrl ?? null,
    hasUnread: rows.at(0)?.hasUnread ?? false,
    items: rows.map((row) => ({
      id: row.id,
      actorId: row.actorId,
      username: row.username,
      avatarUrl: row.avatarUrl,
      reviewId: row.reviewId,
      showId: row.showId,
      showName: row.showName,
      createdAt: row.createdAt?.toISOString() ?? null,
      unread: row.readAt === null,
    })),
  };
}

export type NotificationInbox = Awaited<ReturnType<typeof getNotifications>>;
