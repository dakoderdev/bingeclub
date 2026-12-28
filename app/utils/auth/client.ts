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

/** `needsCode` means the address has to be confirmed with an emailed code before the account can be used. */
export type EntryResult = { error: string | null; needsCode: boolean };

export async function signInWithPassword(email: string, password: string): Promise<EntryResult> {
  let needsCode = false;
  const error = await attempt(async () => {
    try {
      const result = await authClient.signIn.email({ email, password });
      needsCode = result.error?.code === "EMAIL_NOT_VERIFIED";
      return result;
    } catch (thrown) {
      needsCode = isAuthError(thrown) && thrown.code === "email_not_confirmed";
      throw thrown;
    }
  });
  return { error, needsCode };
}

export async function signUp(username: string, email: string, password: string): Promise<EntryResult> {
  let needsCode = false;
  const error = await attempt(async () => {
    const result = await authClient.signUp.email({ email, password, name: username });
    // No session token means the server is waiting for the email to be confirmed.
    needsCode = result.data !== null && result.data.token === null;
    return result;
  });
  return { error, needsCode };
}

/** Emails a new code. Returns an error message, or null on success. */
export function sendEmailCode(email: string) {
  return attempt(() => authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" }));
}

/** `signedIn` is false when the server confirms the address without starting a session. */
export async function verifyEmailCode(email: string, otp: string) {
  let signedIn = false;
  const error = await attempt(async () => {
    const result = await authClient.emailOtp.verifyEmail({ email, otp });
    signedIn = Boolean(result.data && "token" in result.data && result.data.token);
    return result;
  });
  return { error, signedIn };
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
