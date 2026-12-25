"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";
import { signOut, type Account } from "@/utils/auth/client";
import Avatar from "@/components/avatar";

const ITEM = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white";

/** The avatar button and its menu. The browser closes it on Escape or a click outside. */
export default function AccountMenu({ account }: { account: Account }) {
  const t = useTranslations();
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
      <button type="button" aria-label={t("Account menu")} popoverTarget="account-menu" className="items-center h-10 w-10 cursor-pointer">
        <Avatar src={account.image} alt="" width={32} height={32} sizes="32px" className="w-full h-full" />
      </button>
      <div ref={menu} id="account-menu" popover="auto" className="fixed inset-auto top-16 right-3.5 m-0 w-44 rounded-xl border border-white/15 bg-background p-1 text-white shadow-lg shadow-black/60">
        <Link href={`/profile/${account.userId}`} onClick={close} className={ITEM}>
          <User size={16} />
          {t("Profile")}
        </Link>
        <button type="button" onClick={() => void handleLogOut()} className={ITEM}>
          <LogOut size={16} />
          {t("Log out")}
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
