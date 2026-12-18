"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { database } from "../db";
import { profiles } from "../db/schema";
import { isUsername } from "../username";
import type { ActionResult } from "./actions";
import { getCurrentUser } from "./db";

/** Sets the signed-in user's username, creating their profile if they don't have one yet. */
export async function saveUsername(username: string): Promise<ActionResult> {
  if (!isUsername(username)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const db = database();
  const isTaken = async () => (await db.select({ userId: profiles.userId }).from(profiles).where(and(eq(profiles.username, username), ne(profiles.userId, user.id)))).length > 0;
  if (await isTaken()) return { ok: false, reason: "taken" };

  try {
    await db
      .insert(profiles)
      .values({ userId: user.id, username, avatarUrl: user.image ?? null })
      .onConflictDoUpdate({ target: profiles.userId, set: { username } });
  } catch (error) {
    // Someone else may have taken it in between.
    if (await isTaken()) return { ok: false, reason: "taken" };
    throw error;
  }
  // The home page shows usernames on reviews and is cached.
  revalidatePath("/");
  return { ok: true };
}
