"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useRouter } from "next/navigation";
import UsernameForm from "./usernameForm";

export default function WelcomeForm({ suggestion }: { suggestion: string }) {
  const t = useTranslations();
  const router = useRouter();
  return (
    <UsernameForm
      initial={suggestion}
      submitLabel={t("Continue")}
      suggest
      onSaved={() => {
        router.push("/");
        router.refresh();
      }}
    />
  );
}
