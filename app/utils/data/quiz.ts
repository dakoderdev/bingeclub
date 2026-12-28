import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { and, asc, eq, notInArray, sql } from "drizzle-orm";
import { database } from "../db";
import { profiles, quizPlays, quizRounds } from "../db/schema";
import type { SavedPlay } from "../quiz/round";
import { ensureProfile, getCurrentUser } from "./db";

/** Ties a guest's scores to their browser until they make an account. */
export const GUEST_COOKIE = "quiz-guest";

/** The most people sent to the browser for one round. */
const MAX_PLAYS = 200;

export async function getGuestId() {
  return (await cookies()).get(GUEST_COOKIE)?.value ?? null;
}

/** Everyone who played a round: whoever sent the link first, then in the order they played. */
export async function getPlays(roundId: string, viewer: { userId: string | null; guestId: string | null }, senderId: number | null = null): Promise<SavedPlay[]> {
  // Signed in, a guest score still in this browser is someone else's.
  const isYou = viewer.userId !== null ? eq(quizPlays.userId, viewer.userId) : viewer.guestId !== null ? eq(quizPlays.guestId, viewer.guestId) : sql`false`;
  const rows = await database().select({
    id: quizPlays.id,
    nickname: quizPlays.nickname,
    userId: quizPlays.userId,
    username: profiles.username,
    avatar: profiles.avatarUrl,
    isYou: sql<boolean>`coalesce(${isYou}, false)`,
    seconds: quizPlays.seconds,
    picks: quizPlays.picks,
  }).from(quizPlays)
    .leftJoin(profiles, eq(profiles.userId, quizPlays.userId))
    .where(eq(quizPlays.roundId, roundId))
    .orderBy(sql`${quizPlays.id} = ${senderId ?? 0} desc`, sql`coalesce(${isYou}, false) desc`, asc(quizPlays.id))
    .limit(MAX_PLAYS);
  const sender = rows.find((row) => row.id === senderId);
  const rest = rows.filter((row) => row !== sender).sort((a, b) => a.id - b.id);
  return [...(sender ? [sender] : []), ...rest].map(({ nickname, username, ...row }) => ({ ...row, name: nickname ?? username ?? "", isGuest: nickname !== null }));
}

/** Hands the scores this browser made as a guest to the account that just signed in. Rounds the account already played are left alone. */
async function claimGuestPlays(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>, guestId: string) {
  const db = database();
  const played = db.select({ roundId: quizPlays.roundId }).from(quizPlays).where(eq(quizPlays.userId, user.id));
  const waiting = and(eq(quizPlays.guestId, guestId), notInArray(quizPlays.roundId, played));
  if ((await db.select({ id: quizPlays.id }).from(quizPlays).where(waiting).limit(1)).length === 0) return;
  await ensureProfile(user);
  await db.update(quizPlays).set({ userId: user.id, guestId: null, nickname: null }).where(waiting);
}

const findRound = cache(async (roundId: string) => (await database().select().from(quizRounds).where(eq(quizRounds.id, roundId))).at(0) ?? null);

/** A shared round of a show's quiz, or null if there's no such round. */
export async function getSharedRound(showId: number, roundId: string, senderId: number | null) {
  const round = await findRound(roundId);
  if (round?.showId !== showId) return null;
  const [user, guestId] = await Promise.all([getCurrentUser(), getGuestId()]);
  if (user && guestId) await claimGuestPlays(user, guestId);
  const plays = await getPlays(roundId, { userId: user?.id ?? null, guestId }, senderId);
  return { id: round.id, seed: round.seed, questionIds: round.questionIds, plays };
}

/** What a link's preview needs: the round's language and who sent it. */
export async function getRoundPreview(showId: number, roundId: string, senderId: number | null) {
  const round = await findRound(roundId);
  if (round?.showId !== showId) return null;
  const sender = (await getPlays(roundId, { userId: null, guestId: null }, senderId)).at(0);
  return { locale: round.locale === "es" ? "es" as const : "en" as const, sender: sender?.name ?? null };
}
