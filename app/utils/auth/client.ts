import { createAuthClient } from "@neon/auth/next";

/** Browser-side sign-in, sign-up and session helpers, through the app's /api/auth proxy. */

const authClient = createAuthClient();

const UNREACHABLE = "Couldn't reach the server. Check your connection and try again.";

async function attempt(call: () => Promise<{ error: { message?: string } | null }>) {
  try {
    const { error } = await call();
    return error ? (error.message ?? "Something went wrong. Try again.") : null;
  } catch {
    return UNREACHABLE;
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
export function signInWithGoogle() {
  return attempt(() => authClient.signIn.social({ provider: "google", callbackURL: window.location.origin }));
}

/** Returns an error message, or null on success. */
export function signOut() {
  return attempt(() => authClient.signOut());
}

export type Account = { userId: string; image: string | null };

/** The signed-in account, or null; updates on sign-in and sign-out. */
export function useAccount(): Account | null {
  const { data } = authClient.useSession();
  return data ? { userId: data.user.id, image: data.user.image ?? null } : null;
}
