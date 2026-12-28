import AuthWrapper from "@/components/authWrapper";
import SignUp from "@/components/signUp";
import { readNextPath } from "@/utils/nextPath";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = readNextPath((await searchParams).next);
  return (
    <AuthWrapper page="signup">
        <SignUp next={next} />
    </AuthWrapper>
  );
}
