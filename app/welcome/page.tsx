import { redirect } from "next/navigation";
import AuthWrapper from "@/components/authWrapper";
import WelcomeForm from "@/components/welcomeForm";
import { getCurrentUser, hasProfile } from "@/utils/data/db";
import { randomUsername } from "@/utils/username";

export const metadata = { title: "Pick your username" };

/** Where Google sign-in lands. Only people without a profile stay. */
export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (await hasProfile(user.id)) redirect("/");

  return (
    <AuthWrapper page="signup">
      <div className="flex flex-col items-stretch gap-4 w-full max-w-xs">
        <h1 className="text-3xl font-semibold tracking-tight">Pick your username</h1>
        <WelcomeForm suggestion={randomUsername()} />
      </div>
    </AuthWrapper>
  );
}
