import { createNeonAuth } from "@neon/auth/next/server";

/** Neon Auth, server side. Not used by the login pages yet: those move together with the data. */
const baseUrl = process.env.NEON_AUTH_BASE_URL;
const secret = process.env.NEON_AUTH_COOKIE_SECRET;
if (!baseUrl || !secret) throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set");

export const neonAuth = createNeonAuth({ baseUrl, cookies: { secret } });
