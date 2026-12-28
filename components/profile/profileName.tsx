"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import UsernameForm from "@/components/auth/usernameForm";

/** The profile heading; on your own profile it can be edited. */
export default function ProfileName({ username, editable }: { username: string; editable: boolean }) {
  const t = useTranslations();
  const [editing, setEditing] = useState(false);
  const router = useRouter();

  if (editing) {
    return (
      <div className="flex">
        <UsernameForm
          initial={username}
          submitLabel={t("Save")}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            router.refresh();
          }}
        />
      </div>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground wrap-anywhere sm:text-4xl">{username}</h1>
      {editable && (
        <button type="button" onClick={() => setEditing(true)} className="mt-1 text-sm text-white/60 underline underline-offset-4 hover:text-white">
          {t("Edit username")}
        </button>
      )}
    </>
  );
}
