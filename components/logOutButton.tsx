"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/utils/auth/client";

export default function LogoutButton() {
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
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={() => void handleLogOut()} className="mt-4 px-4 py-1 border border-white/10 rounded-full">
        Log Out
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-300/90">
          {error}
        </p>
      )}
    </div>
  );
}
