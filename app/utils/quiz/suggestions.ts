"use server";

import type { ActionResult } from "../data/actions";
import { getQuiz } from ".";
import { canSuggest, writeSuggestion, type Suggestion } from "./suggestionFile";

const isText = (value: unknown) => typeof value === "string" && value.length <= 500;

function isWording(value: unknown) {
  return typeof value === "object" && value !== null && "prompt" in value && isText(value.prompt) && "options" in value && Array.isArray(value.options) && value.options.length === 4 && value.options.every(isText);
}

/** Saves a suggested rewrite of a question, or takes it away when null. */
export async function suggestQuestion(showId: number, questionId: string, suggestion: Suggestion | null): Promise<ActionResult> {
  if (!canSuggest || !getQuiz(showId)?.questions.some((q) => q.id === questionId)) return { ok: false, reason: "invalid" };
  if (suggestion === null) await writeSuggestion(showId, questionId, null);
  else {
    if (!isWording(suggestion.en) || !isWording(suggestion.es) || !isText(suggestion.note)) return { ok: false, reason: "invalid" };
    const { en, es, note } = suggestion;
    await writeSuggestion(showId, questionId, { en: { prompt: en.prompt, options: en.options }, es: { prompt: es.prompt, options: es.options }, note });
  }
  return { ok: true };
}
