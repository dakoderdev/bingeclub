import { createAuthClient, isAuthError } from "@neon/auth/next";
import { useEffect, useSyncExternalStore } from "react";
import { withNext } from "../nextPath";

/** Browser-side sign-in, sign-up and session helpers, through the app's /api/auth proxy. */

const authClient = createAuthClient();

const UNREACHABLE = "Couldn't reach the server. Check your connection and try again.";

async function attempt(call: () => Promise<{ error: { message?: string } | null }>) {
  try {
    const { error } = await call();
    return error ? (error.message ?? "Something went wrong. Try again.") : null;
  } catch (thrown) {
    // Neon's client throws when the server says no, as well as when it can't be reached.
    return isAuthError(thrown) ? thrown.message : UNREACHABLE;
  }
}

/** Returns an error message, or null on success. */
export function signInWithPassword(email: string, password: string) {
  return attempt(() => authClient.signIn.email({ email, password }));
}

/** Returns an error message, or null once signed in. */
export function signUp(username: string, email: string, password: string) {
  return attempt(() => authClient.signUp.email({ email, password, name: username }));
}

/** Returns an error message, or null when the redirect to Google starts. */
export function signInWithGoogle(next: string) {
  return attempt(() => authClient.signIn.social({ provider: "google", callbackURL: `${window.location.origin}${withNext("/welcome", next)}` }));
}

/** Returns an error message, or null on success. */
export function signOut() {
  return attempt(() => authClient.signOut());
}

export type Account = { userId: string; image: string | null };

const REMEMBERED = "showboxd:account";
const never = () => () => {};

/** Reads back a stored account; anything unexpected counts as signed out. */
function parseAccount(stored: string): Account | null {
  const value: unknown = JSON.parse(stored);
  if (typeof value !== "object" || value === null || !("userId" in value) || !("image" in value)) return null;
  const { userId, image } = value;
  return typeof userId === "string" && (typeof image === "string" || image === null) ? { userId, image } : null;
}

function remembered() {
  return localStorage.getItem(REMEMBERED);
}

/**
 * The signed-in account, or null when signed out; updates on sign-in and sign-out.
 * While the session is still being checked it gives the answer from last time, and
 * undefined if there isn't one.
 */
export function useAccount(): Account | null | undefined {
  const { data, isPending } = authClient.useSession();
  const last = useSyncExternalStore(never, remembered, () => null);
  const userId = data?.user.id;
  const image = data?.user.image ?? null;

  useEffect(() => {
    if (!isPending) localStorage.setItem(REMEMBERED, JSON.stringify(userId ? { userId, image } : null));
  }, [isPending, userId, image]);

  if (!isPending) return userId ? { userId, image } : null;
  return last === null ? undefined : parseAccount(last);
}
