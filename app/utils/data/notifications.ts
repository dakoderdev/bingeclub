import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, notifications, profiles, quizPlays, quizRounds, shows } from "../db/schema";

export async function getNotifications(accountId: string) {
  const db = database();
  const inbox = eq(notifications.recipientId, accountId);
  const unread = db.select({ id: notifications.id }).from(notifications).where(and(inbox, isNull(notifications.readAt)));
  const own = await db.select({ avatarUrl: profiles.avatarUrl }).from(profiles).where(eq(profiles.userId, accountId));
  const rows = await db.select({
    id: notifications.id,
    actorId: profiles.userId,
    username: profiles.username,
    nickname: quizPlays.nickname,
    avatarUrl: profiles.avatarUrl,
    reviewId: notifications.reviewId,
    quizRoundId: quizPlays.roundId,
    showId: shows.tmdbId,
    showName: shows.name,
    createdAt: notifications.createdAt,
    readAt: notifications.readAt,
    hasUnread: sql<boolean>`exists (${unread})`,
  }).from(notifications)
    .leftJoin(quizPlays, eq(quizPlays.id, notifications.quizPlayId))
    .leftJoin(quizRounds, eq(quizRounds.id, quizPlays.roundId))
    .leftJoin(profiles, sql`${profiles.userId} = coalesce(${notifications.actorId}, ${quizPlays.userId})`)
    .leftJoin(diaryEntries, eq(diaryEntries.id, notifications.reviewId))
    .leftJoin(shows, sql`${shows.tmdbId} = coalesce(${diaryEntries.showId}, ${quizRounds.showId})`)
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
      /** A guest's nickname, or a username. */
      name: row.nickname ?? `@${row.username ?? ""}`,
      avatarUrl: row.avatarUrl,
      reviewId: row.reviewId,
      quizRoundId: row.quizRoundId,
      showId: row.showId,
      showName: row.showName,
      createdAt: row.createdAt?.toISOString() ?? null,
      unread: row.readAt === null,
    })),
  };
}

export type NotificationInbox = Awaited<ReturnType<typeof getNotifications>>;
