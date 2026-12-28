import "server-only";
import { createPublicKey, verify } from "node:crypto";
import { field } from "./field";

const MAX_AGE_MS = 5 * 60 * 1000;

/** Neon's public signing keys. Fetched each time, so a changed key never blocks a code. */
async function signingKey(kid: string) {
  const response = await fetch(`${process.env.NEON_AUTH_BASE_URL ?? ""}/.well-known/jwks.json`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`Neon's signing keys answered ${response.status.toString()}`);
  const keys = field(await response.json(), "keys");
  const key: unknown = Array.isArray(keys) ? keys.find((candidate) => field(candidate, "kid") === kid) : undefined;
  const x = field(key, "x");
  return typeof x === "string" ? createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x }, format: "jwk" }) : null;
}

/**
 * Whether Neon Auth really sent this request, recently. Throws when its keys can't be
 * reached, so the caller can ask Neon to try again.
 * https://neon.com/docs/auth/guides/webhooks#signature-verification
 */
export async function isFromNeon(rawBody: string, headers: Headers) {
  const signature = headers.get("neon-better-auth-signature");
  const kid = headers.get("neon-better-auth-signature-kid");
  const timestamp = headers.get("neon-better-auth-timestamp");
  if (!signature || !kid || !timestamp) return false;
  if (!(Math.abs(Date.now() - Number(timestamp)) <= MAX_AGE_MS)) return false;

  const [header, payload, signed, ...rest] = signature.split(".");
  if (!header || payload !== "" || !signed || rest.length > 0) return false;

  const key = await signingKey(kid);
  if (!key) return false;

  // The body is encoded twice: once by itself, and again together with the timestamp.
  const body = Buffer.from(rawBody, "utf8").toString("base64url");
  const signedText = `${header}.${Buffer.from(`${timestamp}.${body}`, "utf8").toString("base64url")}`;
  return verify(null, Buffer.from(signedText), key, Buffer.from(signed, "base64url"));
}
