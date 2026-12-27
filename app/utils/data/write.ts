import "server-only";
import { ensureShow } from "./catalog";
import { ensureProfile, getCurrentUser } from "./db";
import { MAX_ID } from "../show";

export const isId = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0 && value <= MAX_ID;
export const isRating = (value: unknown, min: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= 10;
export const isBool = (value: unknown): value is boolean => typeof value === "boolean";
export const isSeasonNumber = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1000;

/** A YYYY-MM-DD date no later than tomorrow (UTC), so every time zone's "today" passes. */
export const isWatchDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) return false;
  return value >= "1900-01-01" && Date.parse(value) <= Date.now() + 24 * 60 * 60 * 1000;
};

/** The signed-in user, with their profile and the show's row in place; null when signed out. */
export async function prepareWrite(showId: number) {
  const user = await getCurrentUser();
  if (!user) return null;
  await Promise.all([ensureProfile(user), ensureShow(showId)]);
  return user;
}
