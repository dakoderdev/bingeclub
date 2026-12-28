import { NextResponse, type NextRequest } from "next/server";
import { neonAuth } from "@/utils/auth/neonServer";

// Keeps the login session fresh and finishes Google sign-in. Every page is public.
const auth = neonAuth.middleware({
  loginUrl: "/auth/login",
  publicRoutes: ["/", "/shows", "/profile", "/auth/login", "/auth/signup", "/api/health", "/api/notifications", "/api/avatar", "/api/share", "/api/auth-emails"],
});

/** The first part of every address the app has. Add new top-level routes here. */
const APP_ROUTES = new Set(["", "shows", "profile", "auth", "welcome", "api"]);

export default function proxy(request: NextRequest) {
  // Auth sends any address it doesn't know to log in, so mistyped ones skip it and reach the 404 page.
  if (!APP_ROUTES.has(request.nextUrl.pathname.split("/")[1])) return NextResponse.next();
  return auth(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
