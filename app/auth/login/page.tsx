import AuthWrapper from "@/components/authWrapper";
import LogIn from "@/components/logIn";
import { readNextPath } from "@/utils/nextPath";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = readNextPath((await searchParams).next);
  return (
      <AuthWrapper page="login">
        <LogIn next={next} />
      </AuthWrapper>
  );
}