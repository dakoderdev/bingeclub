import Link from "next/link";
import Avatar from "@/components/ui/avatar";
import FollowButton from "@/components/profile/followButton";
import ProfileSubpage from "@/components/profile/profileSubpage";
import { getCurrentUser } from "@/utils/data/db";
import { getFollowList, type FollowList as List } from "@/utils/data/follows";
import { getTranslations } from "@/utils/i18n/server";

/** The people on a profile's followers or following page, each with a follow button. */
export default async function FollowList({ userId, list }: { userId: string; list: List }) {
  const [t, viewer, people] = await Promise.all([getTranslations(), getCurrentUser(), getFollowList(userId, list)]);
  const followed = new Set(viewer ? (await getFollowList(viewer.id, "following")).map((person) => person.userId) : []);

  return (
    <ProfileSubpage userId={userId} active={list}>
      {people.length === 0 ? (
        <p className="text-white/60">{t(list === "followers" ? "No followers yet." : "Not following anyone yet.")}</p>
      ) : (
        <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => (
            <li key={person.userId} className="flex min-w-0 items-center gap-3">
              <Link prefetch={false} href={`/profile/${encodeURIComponent(person.userId)}`} className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                <Avatar src={person.avatarUrl} seed={person.userId} alt="" width={44} height={44} sizes="44px" className="size-11 shrink-0" />
                <span className="truncate font-medium text-white/85 transition-colors group-hover:text-white">{person.username}</span>
              </Link>
              {person.userId !== viewer?.id && <FollowButton userId={person.userId} following={followed.has(person.userId)} />}
            </li>
          ))}
        </ul>
      )}
    </ProfileSubpage>
  );
}
