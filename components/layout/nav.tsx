"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useAccount, type Account as SignedInAccount } from "@/utils/auth/client";
import Link from "next/link";
import Form from "next/form";
import { Search, User, X } from "lucide-react";
import Logo from "@/components/layout/logo";
import { HomeIcon, TvIcon } from "@/components/ui/icons";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import AccountMenu from "@/components/layout/accountMenu";

// Phones get a bar along the bottom, sized like an iOS tab bar: 62px tall, 21px from the edges, with search on its own beside it.
const TAB = "flex flex-col items-center justify-center gap-0.5 size-full rounded-full text-[10px] font-medium leading-3 sm:hidden";
const GLASS = "bg-neutral-800/85 shadow-lg shadow-black/50 ring-1 ring-inset ring-white/10 backdrop-blur-xl";
const tabColor = (active: boolean) => (active ? "bg-white/12 text-white" : "text-white *:opacity-60");

function Account({ account, pathname }: { account: SignedInAccount | null | undefined; pathname: string }) {
  const t = useTranslations();

  if (account) return <AccountMenu key={account.userId} account={account} />;
  // Not known yet: hold the space rather than offering to log in.
  if (account === undefined) return (
    <div aria-hidden className={`${TAB.replace("sm:hidden", "")} text-white *:opacity-60 sm:size-10`}>
      <span className="size-[25px] rounded-full bg-neutral-700/40 animate-pulse sm:size-10" />
      <span className="sm:hidden">{t("Profile")}</span>
    </div>
  );

  return (
    <>
      <Link href="/auth/login" className={`${TAB} ${tabColor(pathname.startsWith("/auth"))}`}>
        <User size={25} aria-hidden />
        {t("Log In")}
      </Link>
      {/* The corner that holds notifications once signed in. */}
      {!pathname.startsWith("/auth") && <Link href="/auth/signup" className="fixed top-3.5 right-3.5 flex h-10 items-center rounded-full bg-solid px-4 text-sm font-medium text-black sm:hidden">{t("Sign Up")}</Link>}
      <ul className="hidden h-10 gap-1 bg-solid p-1 rounded-full shadow-xs shadow-gray-950/10 sm:flex">
        <li className="rounded-full w-fit hover:bg-black hover:text-white transition-colors">
          <Link href="/auth/login" className="flex items-center w-full h-full py-1 px-4 text-[0.938rem] text-nowrap">
            {t("Log In")}
          </Link>
        </li>
        <li className="rounded-full w-fit bg-black text-white transition-all">
          <Link href="/auth/signup" className="flex items-center w-full h-full py-1 px-4 text-[0.938rem] text-nowrap">
            {t("Sign Up")}
          </Link>
        </li>
      </ul>
    </>
  );
}

/** How far up the keyboard reaches past things pinned to the bottom, which phones leave behind it. */
function useKeyboardHeight(watching: boolean) {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    if (!watching || !view) return;
    // Where "bottom" is differs between browsers and their toolbars, so measure it rather than work it out.
    const bottom = document.body.appendChild(document.createElement("div"));
    bottom.style.cssText = "position:fixed;bottom:0";
    const update = () => setHeight(Math.max(0, bottom.getBoundingClientRect().top - view.offsetTop - view.height));
    update();
    view.addEventListener("resize", update);
    view.addEventListener("scroll", update);
    return () => {
      view.removeEventListener("resize", update);
      view.removeEventListener("scroll", update);
      bottom.remove();
    };
  }, [watching]);
  return watching ? height : 0;
}

export default function Nav() {
  const t = useTranslations();
  const account = useAccount();
  const pathname = usePathname();
  const [searching, setSearching] = useState(false);
  const keyboard = useKeyboardHeight(searching);
  const links = [
    { href: "/", label: t("Home"), Icon: HomeIcon, current: pathname === "/", active: pathname === "/" },
    { href: "/shows", label: t("Shows"), Icon: TvIcon, current: pathname === "/shows", active: pathname.startsWith("/shows") },
  ];
  return (
    // No transform here: it would pin the phones' bottom bar to this box instead of the screen.
    <nav className="z-999 flex w-full px-3.5 fixed inset-x-0 top-3.5 font-inter text-black justify-between items-center">
      {/* Left padding keeps the B where it sat when it was centred in a 40px box. */}
      <Link href="/" className="flex items-center h-10 pl-[9px] self-stretch text-white">
        {/* A show's own page always gets just the B. */}
        <Logo compactOnMobile alwaysCollapsed={/^\/shows\/(?!all(\/|$))[^/]+\/?$/.test(pathname)} />
      </Link>
      <div className={`flex gap-2 ${searching ? "max-sm:invisible" : ""} max-sm:[body:has(textarea:focus,input:not([type=checkbox],[type=radio]):focus)_&]:invisible max-sm:fixed max-sm:inset-x-[21px] max-sm:bottom-[calc(21px+env(safe-area-inset-bottom))] max-sm:h-[62px] sm:h-10`}>
        {/* On phones this is the bar itself; on wider screens its parts sit in the row. */}
        <div className="relative grid flex-1 grid-cols-3 p-1 sm:contents">
          <span aria-hidden className={`absolute inset-0 -z-10 rounded-full ${GLASS} sm:hidden`} />
          <ul className="col-span-2 grid grid-cols-2 sm:flex sm:items-stretch sm:gap-1 sm:bg-neutral-700/40 sm:backdrop-blur-sm sm:p-1 sm:rounded-full sm:shadow-xs sm:shadow-gray-950/10">
            {links.map(({ href, label, Icon, current, active }) => (
              <li key={href} className={`rounded-full transition-colors sm:w-fit sm:hover:bg-foreground sm:hover:text-black ${current ? "sm:bg-foreground sm:text-black" : "sm:text-white"}`}>
                <Link prefetch="auto" href={href} className={`${TAB} ${tabColor(active)}`}>
                  <Icon size={25} aria-hidden />
                  {label}
                </Link>
                <Link prefetch="auto" href={href} className="hidden items-center w-full h-full py-1 px-4 text-[0.938rem] sm:flex">{label}</Link>
              </li>
            ))}
          </ul>
          <div className="flex justify-center sm:order-last">
            <Account account={account} pathname={pathname} />
          </div>
        </div>
        <button type="button" onClick={() => setSearching(true)} aria-label={t("Search shows or usernames")} aria-expanded={searching} className={`flex size-[62px] shrink-0 items-center justify-center rounded-full text-white ${GLASS} sm:hidden`}>
          <Search size={25} />
        </button>
        <Form action="/shows/all" role="search" className="hidden h-10 items-center gap-2 rounded-full bg-neutral-700/40 px-4 text-white backdrop-blur-sm focus-within:outline-1 focus-within:outline-white/30 sm:flex">
          <Search size={16} aria-hidden className="shrink-0 text-white/50" />
          <input type="search" name="q" required maxLength={100} aria-label={t("Search shows or usernames")} placeholder={t("Search")} className="w-40 bg-transparent text-sm outline-none placeholder:text-white/50 [&::-webkit-search-cancel-button]:appearance-none sm:text-[0.938rem]" />
        </Form>
      </div>
      {/* Phones have no room for the field, so it takes the bar's place, and rides above the keyboard. */}
      {searching && (
        <Form
          action="/shows/all"
          role="search"
          onSubmit={() => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
            setSearching(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setSearching(false);
          }}
          style={{ bottom: keyboard > 0 ? `${(keyboard + 8).toString()}px` : "calc(21px + env(safe-area-inset-bottom))" }}
          className="fixed inset-x-[21px] flex h-[62px] gap-2 text-white sm:hidden"
        >
          <label className={`flex min-w-0 flex-1 items-center gap-3 rounded-full px-5 ${GLASS}`}>
            <Search size={22} aria-hidden className="shrink-0 text-white/50" />
            {/* 16px text stops iOS zooming in on focus. */}
            <input type="search" name="q" autoFocus required maxLength={100} enterKeyHint="search" aria-label={t("Search shows or usernames")} placeholder={t("Shows or usernames")} className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-white/50 [&::-webkit-search-cancel-button]:appearance-none" />
          </label>
          <button type="button" onClick={() => setSearching(false)} aria-label={t("Close search")} className={`flex size-[62px] shrink-0 items-center justify-center rounded-full ${GLASS}`}>
            <X size={25} />
          </button>
        </Form>
      )}
    </nav>
  );
}
