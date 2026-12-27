import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { neonAuth } from "../auth/neonServer";
import { database } from "../db";
import { profiles } from "../db/schema";
import { USERNAME_MAX, randomUsername } from "../username";

/** Every Neon Auth cookie starts with this. */
const AUTH_COOKIE_PREFIX = "__Secure-neon-auth";

/** The signed-in user for this request, or null. Visitors without a login cookie are not looked up, which saves a trip to Neon. */
export const getCurrentUser = cache(async () => {
  if (!(await cookies()).getAll().some(({ name }) => name.startsWith(AUTH_COOKIE_PREFIX))) return null;
  const { data } = await neonAuth.getSession();
  return data?.user ?? null;
});

type User = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/**
 * The name typed at email sign-up, or a random one. Google accounts always get a random
 * one, so their real name is never used.
 */
async function baseUsername(user: User) {
  const { data } = await neonAuth.listAccounts();
  if (!data || data.some((account) => account.providerId === "google")) return randomUsername();
  return user.name.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, USERNAME_MAX) || randomUsername();
}

/** Creates the user's profile the first time it's needed. Usernames get a number added when taken. */
export async function ensureProfile(user: User) {
  const db = database();
  const existing = await db.select({ userId: profiles.userId }).from(profiles).where(eq(profiles.userId, user.id));
  if (existing.length > 0) return;

  const base = await baseUsername(user);
  for (let attempt = 0; attempt < 5; attempt++) {
    const username = attempt === 0 ? base : `${base.slice(0, USERNAME_MAX - 4)}${Math.floor(1000 + Math.random() * 9000).toString()}`;
    const inserted = await db.insert(profiles).values({ userId: user.id, username, avatarUrl: user.image ?? null }).onConflictDoNothing().returning({ userId: profiles.userId });
    if (inserted.length > 0) return;
    const created = await db.select({ userId: profiles.userId }).from(profiles).where(eq(profiles.userId, user.id));
    if (created.length > 0) return;
  }
  throw new Error("Couldn't pick a free username");
}

export async function hasProfile(userId: string) {
  return (await database().select({ userId: profiles.userId }).from(profiles).where(eq(profiles.userId, userId))).length > 0;
}
