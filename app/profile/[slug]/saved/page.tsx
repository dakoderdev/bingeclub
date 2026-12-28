import Poster from "@/components/posters/poster";
import PosterActivityBoundary from "@/components/posters/posterActivityBoundary";
import PosterCard from "@/components/posters/posterCard";
import ProfileSubpage from "@/components/profile/profileSubpage";
import { getProfileData } from "@/utils/data/profile";
import { getTranslations } from "@/utils/i18n/server";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("Saved") };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [t, { slug }] = await Promise.all([getTranslations(), params]);
  const { saved } = await getProfileData(slug);
  return (
    <ProfileSubpage userId={slug} active="saved">
      {saved.length === 0 ? <p className="text-white/60">{t("No saved shows yet.")}</p> : (
        <PosterActivityBoundary ids={saved.map((show) => show.show_id)}>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {saved.map((show) => (
              <li key={show.show_id}>
                <PosterCard show={show} className="relative block aspect-2/3 overflow-hidden rounded-xl before:pointer-events-none before:absolute before:inset-0 before:z-10 before:rounded-xl before:ring-2 before:ring-inset before:ring-white/10 before:transition-shadow hover:before:ring-white/20">
                  <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 182px, 33vw" className="object-cover" />
                </PosterCard>
              </li>
            ))}
          </ul>
        </PosterActivityBoundary>
      )}
    </ProfileSubpage>
  );
}
