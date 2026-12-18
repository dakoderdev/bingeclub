import { adjectives, animals, uniqueNamesGenerator } from "unique-names-generator";

export const USERNAME_MAX = 24;
export const USERNAME_RULES = "3 to 24 characters: lowercase letters, numbers and underscores.";

export const isUsername = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9_]{3,24}$/.test(value);

/** A random name like lively_llama. */
export function randomUsername(): string {
  const name = uniqueNamesGenerator({ dictionaries: [adjectives, animals], separator: "_", style: "lowerCase" }).replace(/[^a-z0-9_]+/g, "_");
  return name.length <= USERNAME_MAX ? name : randomUsername();
}
