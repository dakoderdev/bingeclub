"use client";
import { useRouter } from "next/navigation";
import UsernameForm from "./usernameForm";

export default function WelcomeForm({ suggestion }: { suggestion: string }) {
  const router = useRouter();
  return (
    <UsernameForm
      initial={suggestion}
      submitLabel="Continue"
      suggest
      onSaved={() => {
        router.push("/");
        router.refresh();
      }}
    />
  );
}
