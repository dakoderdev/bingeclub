"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useRouter } from "next/navigation";
import UsernameForm from "@/components/auth/usernameForm";

export default function WelcomeForm({ suggestion, next }: { suggestion: string; /** Where to go afterwards. */ next: string }) {
  const t = useTranslations();
  const router = useRouter();
  return (
    <UsernameForm
      initial={suggestion}
      submitLabel={t("Continue")}
      suggest
      onSaved={() => {
        router.push(next);
        router.refresh();
      }}
    />
  );
}
