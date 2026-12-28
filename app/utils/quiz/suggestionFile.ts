import "server-only";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Text } from ".";

/** Someone's rewrite of a question, with a note about it. */
export type Suggestion = { en: Text; es: Text; note: string };

type SuggestionFile = Partial<Record<string, Partial<Record<string, Suggestion>>>>;

const FILE = path.join(process.cwd(), "quiz-suggestions.json");

/** DRAFT: suggestions are saved to a file in the project, so they only work on the developer's computer. */
export const canSuggest = process.env.NODE_ENV === "development";

async function readAll(): Promise<SuggestionFile> {
  const text = await readFile(FILE, "utf8").catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return "{}";
    throw error;
  });
  // Only written by writeSuggestion below.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const suggestions: SuggestionFile = JSON.parse(text);
  return suggestions;
}

/** Suggestions for one show's quiz, by question id. */
export async function readSuggestions(showId: number) {
  return canSuggest ? ((await readAll())[showId.toString()] ?? {}) : {};
}

/** Saves a suggestion over the last one for that question. Null takes it away. */
export async function writeSuggestion(showId: number, questionId: string, suggestion: Suggestion | null) {
  const all = await readAll();
  const entries = Object.entries(all[showId.toString()] ?? {}).filter(([id]) => id !== questionId);
  if (suggestion) entries.push([questionId, suggestion]);
  await writeFile(FILE, `${JSON.stringify({ ...all, [showId.toString()]: Object.fromEntries(entries) }, null, 2)}\n`);
}
