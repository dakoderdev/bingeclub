import ProfileReview from "@/components/profile/profileReview";
import ProfileSubpage from "@/components/profile/profileSubpage";
import { getProfileHeader } from "@/utils/data/profile";
import { getUserReviews } from "@/utils/data/reviews";
import { getTranslations } from "@/utils/i18n/server";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps) {
  const [t, { slug }] = await Promise.all([getTranslations(), params]);
  const { profile } = await getProfileHeader(slug);
  return { title: profile ? t("{0} Reviews", profile.username) : t("Reviews") };
}

export default async function Page({ params }: PageProps) {
  const [t, { slug }] = await Promise.all([getTranslations(), params]);
  const reviews = await getUserReviews(slug);
  return (
    <ProfileSubpage userId={slug} active="reviews">
      {reviews.length === 0
        ? <p className="text-white/60">{t("No reviews yet.")}</p>
        : <ul className="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">{reviews.map((review) => <ProfileReview key={review.id} review={review} />)}</ul>}
    </ProfileSubpage>
  );
}
