import "server-only";
import { ensureShow } from "./catalog";
import { ensureProfile, getCurrentUser } from "./db";
import { MAX_ID } from "../show";

export const isId = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0 && value <= MAX_ID;
export const isRating = (value: unknown, min: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= 10;
export const isBool = (value: unknown): value is boolean => typeof value === "boolean";
export const isSeasonNumber = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1000;

/** The signed-in user, with their profile and the show's row in place; null when signed out. */
export async function prepareWrite(showId: number) {
  const user = await getCurrentUser();
  if (!user) return null;
  await Promise.all([ensureProfile(user), ensureShow(showId)]);
  return user;
}
