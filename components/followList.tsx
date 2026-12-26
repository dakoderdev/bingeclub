import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Avatar from "@/components/avatar";
import { getFollowList, type FollowList as List } from "@/utils/data/follows";
import { getProfileData } from "@/utils/data/profile";
import { getTranslations } from "@/utils/i18n/server";

const TAB = "flex-1 border-b-2 pb-3 text-center text-sm font-medium transition-colors";

/** The followers and following pages: two tabs over a list of profiles. */
export default async function FollowList({ userId, list }: { userId: string; list: List }) {
  const [t, { profile }, people] = await Promise.all([getTranslations(), getProfileData(userId), getFollowList(userId, list)]);

  if (!profile) {
    return <div className="min-h-dvh grid place-items-center text-white/70">{t("Profile not found")}</div>;
  }

  const tabs = [["followers", t("Followers")], ["following", t("Following")]] as const;

  return (
    <main className="min-h-dvh px-5 sm:px-10 py-8 text-white">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <Link href={`/profile/${userId}`} className="flex w-fit items-center gap-2 text-sm text-white/60 hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" />
          <span className="wrap-anywhere">{profile.username}</span>
        </Link>
        <nav className="flex border-b border-white/10">
          {tabs.map(([key, label]) => (
            <Link key={key} href={`/profile/${userId}/${key}`} replace aria-current={key === list ? "page" : undefined} className={`${TAB} ${key === list ? "border-accent text-white" : "border-transparent text-white/60 hover:text-white"}`}>
              {label}
            </Link>
          ))}
        </nav>
        {people.length === 0 ? (
          <p className="py-6 text-center text-sm text-white/60">{t(list === "followers" ? "No followers yet." : "Not following anyone yet.")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {people.map((person) => (
              <li key={person.userId}>
                <Link href={`/profile/${encodeURIComponent(person.userId)}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 hover:bg-white/10">
                  <Avatar src={person.avatarUrl} alt="" width={36} height={36} sizes="36px" className="size-9 shrink-0" />
                  <span className="truncate font-medium">@{person.username}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
