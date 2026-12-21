import AuthWrapper from "@/components/authWrapper";
import SignUp from "@/components/signUp";

export default function Page() {
  return (
    <AuthWrapper page="signup">
        <SignUp />
    </AuthWrapper>
  );
}
