import { neonAuth } from "@/utils/auth/neonServer";

// Keeps the login session fresh and finishes Google sign-in. Every page is public.
export default neonAuth.middleware({
  loginUrl: "/auth/login",
  publicRoutes: ["/", "/shows", "/profile", "/auth/login", "/auth/signup", "/api/health", "/api/notifications", "/api/avatar"],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
