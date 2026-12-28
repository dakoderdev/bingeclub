"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, isNotNull, ne } from "drizzle-orm";
import { database } from "../db";
import { notifications, profiles, quizPlays, quizRounds } from "../db/schema";
import { getTranslations } from "../i18n/server";
import { getQuiz } from "../quiz";
import { drawRound, MAX_SEED, NICKNAME_MAX, type SavedPicks, type SavedPlay } from "../quiz/round";
import { ensureShow } from "./catalog";
import { ensureProfile, getCurrentUser } from "./db";
import { getGuestId, getPlays, GUEST_COOKIE } from "./quiz";
import { isId } from "./write";

type FinishedRound = {
  showId: number;
  seed: number;
  /** The shared round it was played in, or null to start one. */
  roundId: string | null;
  picks: SavedPicks;
  seconds: number;
  /** Ignored when signed in. */
  nickname: string | null;
};

type SaveResult = { ok: true; roundId: string; plays: SavedPlay[] } | { ok: false };

type Transaction = Parameters<Parameters<ReturnType<typeof database>["transaction"]>[0]>[0];
type Play = { roundId: string; picks: SavedPicks; seconds: number };

const isWhole = (value: unknown, max: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max;

/** Invisible characters would let two people look like they have the same name. */
const cleanNickname = (value: unknown) => (typeof value === "string" ? value.normalize("NFC").replace(/[\p{C}\s]+/gu, " ").trim().slice(0, NICKNAME_MAX) : "");

/** One answer for each question, and nothing else. */
function isComplete(picks: unknown, questions: { id: string; optionCount: number }[]): picks is SavedPicks {
  if (typeof picks !== "object" || picks === null) return false;
  const given = new Map<string, unknown>(Object.entries(picks));
  return given.size === questions.length && questions.every(({ id, optionCount }) => isWhole(given.get(id), optionCount - 1));
}

/** Saves a guest's play. If the nickname was taken while they played, it gets a number. Gives back its id, or null if they had already played. */
async function insertGuestPlay(tx: Transaction, play: Play, guestId: string, nickname: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = await tx.select({ guestId: quizPlays.guestId, nickname: quizPlays.nickname, username: profiles.username })
      .from(quizPlays).leftJoin(profiles, eq(profiles.userId, quizPlays.userId)).where(eq(quizPlays.roundId, play.roundId));
    if (rows.some((row) => row.guestId === guestId)) return null;
    const taken = new Set(rows.map((row) => (row.nickname ?? row.username ?? "").toLowerCase()));
    let name = nickname;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${nickname.slice(0, NICKNAME_MAX - n.toString().length - 1)} ${n.toString()}`;
    const inserted = await tx.insert(quizPlays).values({ ...play, guestId, nickname: name }).onConflictDoNothing().returning({ id: quizPlays.id });
    if (inserted.length > 0) return inserted[0].id;
  }
  throw new Error("Couldn't pick a free nickname");
}

/** The right option is always the first one in the question file. */
const countRight = (picks: SavedPicks) => Object.values(picks).filter((pick) => pick === 0).length;

/** Tells everyone with an account whose score this play beat, on points or on time. */
async function notifyBeaten(tx: Transaction, playId: number, { roundId, picks, seconds }: Play) {
  const others = await tx.select({ userId: quizPlays.userId, picks: quizPlays.picks, seconds: quizPlays.seconds }).from(quizPlays)
    .where(and(eq(quizPlays.roundId, roundId), ne(quizPlays.id, playId), isNotNull(quizPlays.userId)));
  const beaten = others.flatMap((other) => {
    const lead = countRight(picks) - countRight(other.picks);
    return other.userId !== null && (lead > 0 || (lead === 0 && seconds < other.seconds)) ? [{ recipientId: other.userId, quizPlayId: playId }] : [];
  });
  if (beaten.length > 0) await tx.insert(notifications).values(beaten);
}

/** Saves a finished round and gives back everyone's answers. Only the first try at a round counts. */
export async function saveQuizRound(finished: FinishedRound): Promise<SaveResult> {
  const { showId, seed, roundId, picks, seconds } = finished;
  const quiz = isId(showId) ? getQuiz(showId) : null;
  if (!quiz || !isWhole(seed, MAX_SEED) || !isWhole(seconds, 86_400)) return { ok: false };

  const db = database();
  const shared = typeof roundId === "string" ? (await db.select().from(quizRounds).where(and(eq(quizRounds.id, roundId), eq(quizRounds.showId, showId)))).at(0) : undefined;
  if (roundId !== null && !shared) return { ok: false };
  const questionIds = shared?.questionIds ?? drawRound(quiz.questions, seed);
  const questions = quiz.questions.filter((q) => questionIds.includes(q.id)).map((q) => ({ id: q.id, optionCount: q.en.options.length }));
  if (!isComplete(picks, questions)) return { ok: false };

  const user = await getCurrentUser();
  const nickname = cleanNickname(finished.nickname);
  if (!user && !nickname) return { ok: false };
  const guestId = (await getGuestId()) ?? randomUUID();
  if (user) await ensureProfile(user);
  if (!shared) await ensureShow(showId);

  const { locale } = await getTranslations();
  const id = shared?.id ?? randomBytes(6).toString("base64url");
  await db.transaction(async (tx) => {
    if (!shared) await tx.insert(quizRounds).values({ id, showId, seed, questionIds, locale });
    const play = { roundId: id, picks, seconds };
    const playId = user
      ? (await tx.insert(quizPlays).values({ ...play, userId: user.id }).onConflictDoNothing().returning({ id: quizPlays.id })).at(0)?.id ?? null
      : await insertGuestPlay(tx, play, guestId, nickname);
    if (playId !== null) await notifyBeaten(tx, playId, play);
  });

  if (!user) (await cookies()).set(GUEST_COOKIE, guestId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 365 * 24 * 60 * 60 });
  return { ok: true, roundId: id, plays: await getPlays(id, { userId: user?.id ?? null, guestId }) };
}
