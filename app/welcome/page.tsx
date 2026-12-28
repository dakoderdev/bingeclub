import { getTranslations } from "@/utils/i18n/server";
import { redirect } from "next/navigation";
import AuthWrapper from "@/components/auth/authWrapper";
import WelcomeForm from "@/components/auth/welcomeForm";
import { getCurrentUser, hasProfile } from "@/utils/data/db";
import { readNextPath, withNext } from "@/utils/nextPath";
import { randomUsername } from "@/utils/username";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("Pick your username") };
}

/** Where Google sign-in lands. Only people without a profile stay. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations();
  const next = readNextPath((await searchParams).next);
  const user = await getCurrentUser();
  if (!user) redirect(withNext("/auth/login", next));
  if (await hasProfile(user.id)) redirect(next);

  return (
    <AuthWrapper page="signup">
      <div className="flex flex-col items-stretch gap-4 w-full max-w-xs">
        <h1 className="text-3xl font-semibold tracking-tight">{t("Pick your username")}</h1>
        <WelcomeForm suggestion={randomUsername()} next={next} />
      </div>
    </AuthWrapper>
  );
}
