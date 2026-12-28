import AuthWrapper from "@/components/auth/authWrapper";
import SignUp from "@/components/auth/signUp";
import { readNextPath } from "@/utils/nextPath";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = readNextPath((await searchParams).next);
  return (
    <AuthWrapper page="signup">
        <SignUp next={next} />
    </AuthWrapper>
  );
}
