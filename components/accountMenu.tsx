"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";
import { signOut, type Account } from "@/utils/auth/client";
import { DEFAULT_PROFILE_PICTURE } from "@/utils/constants";

const ITEM = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white";

/** The avatar button and its menu. The browser closes it on Escape or a click outside. */
export default function AccountMenu({ account }: { account: Account }) {
  const router = useRouter();
  const menu = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const close = () => menu.current?.hidePopover();

  const handleLogOut = async () => {
    const failure = await signOut();
    setError(failure);
    if (failure) return;
    close();
    router.push("/");
    router.refresh();
  };

  return (
    <>
      <button type="button" aria-label="Account menu" popoverTarget="account-menu" className="items-center h-10 w-10 cursor-pointer">
        <Image src={account.image ?? DEFAULT_PROFILE_PICTURE} alt="" width={32} height={32} sizes="32px" className="rounded-full w-full h-full object-cover ring ring-neutral-100/20" />
      </button>
      <div ref={menu} id="account-menu" popover="auto" className="fixed inset-auto top-16 right-3.5 m-0 w-44 rounded-xl border border-white/15 bg-background p-1 text-white shadow-lg shadow-black/60">
        <Link href={`/profile/${account.userId}`} onClick={close} className={ITEM}>
          <User size={16} />
          Profile
        </Link>
        <button type="button" onClick={() => void handleLogOut()} className={ITEM}>
          <LogOut size={16} />
          Log out
        </button>
        {error && (
          <p role="alert" className="px-3 py-1 text-xs text-red-300/90">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
