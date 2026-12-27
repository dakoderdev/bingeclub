import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Avatar from "@/components/avatar";
import { PROFILE_COLUMN } from "@/components/rowGutter";
import { getProfileHeader } from "@/utils/data/profile";
import { getTranslations } from "@/utils/i18n/server";

type Tab = "saved" | "diary" | "reviews" | "followers" | "following";

/** The pages behind a profile's counts: whose they are, tabs between them, then the page itself. */
export default async function ProfileSubpage({ userId, active, children }: { userId: string; active: Tab; children: ReactNode }) {
  const [t, { viewerId, profile, reviewCount, follows }] = await Promise.all([getTranslations(), getProfileHeader(userId)]);

  if (!profile) {
    return <div className="grid min-h-dvh place-items-center text-white/70">{t("Profile not found")}</div>;
  }

  const tabs: { key: Tab; label: string; count?: number }[] = [
    // The diary is its owner's alone.
    ...(viewerId === userId ? [{ key: "diary" as const, label: t("Diary") }] : []),
    { key: "reviews", label: t("Reviews"), count: reviewCount },
    // Opened from the posters on the profile, so it only needs a tab while you're on it.
    ...(active === "saved" ? [{ key: "saved" as const, label: t("Saved") }] : []),
    { key: "followers", label: t("Followers"), count: follows.followers },
    { key: "following", label: t("Following"), count: follows.following },
  ];

  return (
    <main className={`flex min-h-dvh flex-col gap-6 pt-6 pb-16 sm:gap-8 sm:pt-8 px-4 sm:px-12 ${PROFILE_COLUMN}`}>
      <header>
        <Link href={`/profile/${userId}`} className="flex w-fit items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
          <ArrowLeft size={16} aria-hidden />
          {t("Back to profile")}
        </Link>
        <div className="mt-3 flex items-center gap-3">
          <Avatar src={profile.profile_picture} alt="" width={44} height={44} sizes="44px" className="size-11 shrink-0" />
          <h1 className="min-w-0 text-3xl font-semibold tracking-tight text-foreground wrap-anywhere sm:text-4xl">{profile.username}</h1>
        </div>
        <nav aria-label={t("Profile")} className="no-scrollbar mt-6 flex overflow-x-auto max-sm:-mx-4 max-sm:px-4">
          <div className="flex shrink-0 gap-1 rounded-2xl bg-neutral-900 p-1">
            {tabs.map(({ key, label, count }) => (
              <Link key={key} href={`/profile/${userId}/${key}`} replace aria-current={key === active ? "page" : undefined} className={`flex h-8 items-center gap-1 rounded-xl px-2 text-sm sm:gap-1.5 sm:px-3 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${key === active ? "bg-foreground font-medium text-black" : "text-white/90 hover:bg-white/10 hover:text-white"}`}>
                {label}
                {count !== undefined && <span className={`tabular-nums ${key === active ? "text-black/60" : "text-white/55"}`}>{count}</span>}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      {children}
    </main>
  );
}
