"use client";

import { signOut } from "@/utils/auth/client";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  const handleLogOut = async () => {
    await signOut();
    router.refresh();
    router.push("/");
  };

  return (
    <button 
      onClick={handleLogOut}
      className="mt-4 px-4 py-1 border border-white/10 rounded-full"
    >
      Log Out
    </button>
  );
}