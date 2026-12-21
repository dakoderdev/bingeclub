import AuthWrapper from "@/components/authWrapper";
import LogIn from "@/components/logIn";

export default function Page() {
  return (
      <AuthWrapper page="login">
        <LogIn />
      </AuthWrapper>
  );
}