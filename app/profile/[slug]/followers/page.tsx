import FollowList from "@/components/profile/followList";
import { getTranslations } from "@/utils/i18n/server";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("Followers") };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <FollowList userId={slug} list="followers" />;
}
