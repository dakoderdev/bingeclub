"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { database } from "../db";
import { profiles, profileTopShows } from "../db/schema";
import { searchShows } from "../tmdb/client";
import { ensureShow } from "./catalog";
import { ensureProfile, getCurrentUser } from "./db";
import { fromTmdb, type ShowCard } from "./shows";
import { isId } from "./write";
import type { ActionResult } from "./actions";

export async function searchTopShows(query: string): Promise<ShowCard[]> {
  if (typeof query !== "string" || !query.trim() || query.length > 100 || !(await getCurrentUser())) return [];
  const { results } = await searchShows(query.trim());
  return results.map(fromTmdb);
}

export async function saveTopShows(slots: (number | null)[]): Promise<ActionResult> {
  if (!Array.isArray(slots) || slots.length > 4 || !slots.every((id) => id === null || isId(id))) return { ok: false, reason: "invalid" };
  const picks = slots.flatMap((showId, index) => showId === null ? [] : [{ showId, position: index + 1 }]);
  if (new Set(picks.map((pick) => pick.showId)).size !== picks.length) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  await Promise.all([ensureProfile(user), ...picks.map((pick) => ensureShow(pick.showId))]);

  await database().transaction(async (tx) => {
    // Serialize concurrent replacements for this profile, including an empty Top 4.
    await tx.select({ id: profiles.userId }).from(profiles).where(eq(profiles.userId, user.id)).for("no key update");
    await tx.delete(profileTopShows).where(eq(profileTopShows.userId, user.id));
    if (picks.length > 0) {
      await tx.insert(profileTopShows).values(picks.map((pick) => ({ userId: user.id, ...pick })));
    }
  });

  revalidatePath(`/profile/${encodeURIComponent(user.id)}`);
  return { ok: true };
}
