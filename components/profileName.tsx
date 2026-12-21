"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import UsernameForm from "./usernameForm";

/** The profile heading; on your own profile it can be edited. */
export default function ProfileName({ username, editable }: { username: string; editable: boolean }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();

  if (editing) {
    return (
      <UsernameForm
        initial={username}
        submitLabel="Save"
        onCancel={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          router.refresh();
        }}
      />
    );
  }

  return (
    <>
      <h1 className="text-5xl sm:text-6xl font-semibold tracking-tighter leading-[1.15] wrap-anywhere">{username}</h1>
      {editable && (
        <button type="button" onClick={() => setEditing(true)} className="mt-2 text-sm text-white/60 underline hover:text-white">
          Edit username
        </button>
      )}
    </>
  );
}
