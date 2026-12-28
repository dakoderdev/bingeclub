import "server-only";
import type { Locale } from "../i18n";
import { originalImageUrl } from "../tmdb/client";
import type { Question } from "./round";
import { theGoodPlace } from "./theGoodPlace";

export type Text = { prompt: string; options: string[] };

/** The season is the latest one the question gives away. Pictures are TMDB paths. */
export type QuizQuestion = { id: string; level: Question["level"]; season: number; image: string; portrait?: boolean; en: Text; es: Text };

/** By TMDB show id. The cover and the poster (the tall one, for phones) are TMDB pictures, chosen so they give no answers away. */
const quizzes: Partial<Record<number, { cover: string; poster: string; questions: QuizQuestion[] }>> = {
  66573: { cover: originalImageUrl("/pnUSS35COucARA439gSzjZnHq7o.jpg"), poster: originalImageUrl("/epbOFPm6dMRYxEqQMM3B7vzPq4P.jpg"), questions: theGoodPlace },
};

/** A show's quiz, or null if it has no quiz. */
export function getQuiz(showId: number) {
  return quizzes[showId] ?? null;
}

export function inLanguage(questions: QuizQuestion[], locale: Locale): Question[] {
  return questions.map((q) => ({ id: q.id, level: q.level, ...q[locale], image: originalImageUrl(q.image), portrait: q.portrait }));
}
