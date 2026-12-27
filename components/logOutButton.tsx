"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/utils/auth/client";

export default function LogoutButton() {
  const t = useTranslations();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const handleLogOut = async () => {
    const failure = await signOut();
    if (failure) {
      setError(failure);
      return;
    }
    router.refresh();
    router.push("/");
  };

  return (
    <div className="flex flex-col max-sm:flex-1 items-stretch gap-2 sm:items-end">
      <button type="button" onClick={() => void handleLogOut()} className="min-w-26 whitespace-nowrap rounded-full border border-white/15 px-5 py-2 text-sm font-medium text-white/80 hover:border-white/30 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        {t("Log Out")}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-300/90">
          {error}
        </p>
      )}
    </div>
  );
}
