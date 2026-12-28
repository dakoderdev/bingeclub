/** Openers start every round. Fandom questions are about the making of the show, not its story. */
export type Level = "opener" | "medium" | "still" | "fandom" | "hard";

/** A question in the visitor's language. The first option is the right one; rounds shuffle them. */
export type Question = {
  id: string;
  level: Level;
  prompt: string;
  options: string[];
  /** Shown with the question, so it can't give the answer away. */
  image: string;
  /** The image is taller than wide. */
  portrait?: boolean;
};

/** The options are shuffled; the choices are the same ones in the file's order. */
export type RoundQuestion = Question & { answer: string; choices: string[] };

export const NICKNAME_MAX = 20;

/** How many of each kind a round has, in the order they are asked. */
const ROUND = [["opener", 3], ["medium", 3], ["still", 2], ["fandom", 2], ["hard", 2]] as const;
export const ROUND_LENGTH = ROUND.reduce((sum, [, count]) => sum + count, 0);

export const MAX_SEED = 999_999;

/** Random numbers that always come out the same for the same seed (mulberry32). */
function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function shuffle<T>(items: T[], random: () => number) {
  return items.map((item) => ({ item, order: random() })).sort((a, b) => a.order - b.order).map(({ item }) => item);
}

/** Draws the questions of a round, in the order they are asked. */
export function drawRound(pool: Pick<Question, "id" | "level">[], seed: number): string[] {
  const random = randomFrom(seed);
  return ROUND.flatMap(([level, count]) => {
    const questions = pool.filter((q) => q.level === level);
    return (level === "opener" ? questions : shuffle(questions, random)).slice(0, count).map((q) => q.id);
  });
}

/** The questions of a round with their options shuffled, the same way for everyone. Questions taken out of the quiz since are skipped. */
export function buildRound(pool: Question[], ids: string[], seed: number): RoundQuestion[] {
  return ids.flatMap((id, i) => {
    const q = pool.find((question) => question.id === id);
    return q ? [{ ...q, answer: q.options[0], choices: q.options, options: shuffle(q.options, randomFrom(seed + i + 1)) }] : [];
  });
}

/** Answers as they are stored: by question id, the option's position in the question file. They read the same in every language. */
export type SavedPicks = Partial<Record<string, number>>;

/** Someone's finished round, as the server gives it. */
export type SavedPlay = { id: number; userId: string | null; name: string; avatar: string | null; isGuest: boolean; isYou: boolean; seconds: number; picks: SavedPicks };

/** A shared round, and everyone who has played it. Whoever sent the link comes first. */
export type SharedRound = { id: string; seed: number; questionIds: string[]; plays: SavedPlay[] };

/** Someone in the round, with what they've answered so far. */
export type Player = { id: number; userId: string | null; name: string; avatar: string | null; picks: string[]; isYou: boolean; /** Time spent answering. Only breaks ties. */ seconds: number; /** Plays without an account, under a nickname. */ isGuest: boolean };

export function toPlayer(round: RoundQuestion[], play: SavedPlay): Player {
  return { ...play, picks: round.map((q) => {
    const pick = play.picks[q.id];
    return pick === undefined ? "" : q.choices[pick];
  }) };
}

export function toSavedPicks(round: RoundQuestion[], picks: string[]): SavedPicks {
  return Object.fromEntries(round.map((q, i) => [q.id, q.choices.indexOf(picks[i])]));
}

export const POINTS = 100;

/** Points from the first `upTo` questions: the same for every right answer. */
export function scoreOf(round: RoundQuestion[], picks: string[], upTo = round.length) {
  return round.slice(0, upTo).filter((q, i) => picks[i] === q.answer).length * POINTS;
}
