"use client";
import { useAccount } from "@/utils/auth/client";
import Link from "next/link";
import Form from "next/form";
import { Search, X } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import AccountMenu from "./accountMenu";

export function Account() {
  const account = useAccount();

  if (account) return <AccountMenu account={account} />;
  // Not known yet: hold the space rather than offering to log in.
  if (account === undefined) return <div aria-hidden className="h-10 w-10 rounded-full bg-neutral-700/40 animate-pulse" />;

  return (
    <ul className="flex h-10 sm:gap-1 bg-solid p-1 xs:p-2 rounded-full shadow-none sm:shadow-xs sm:shadow-gray-950/10">
      <li className="rounded-full w-fit hover:bg-black hover:text-white transition-colors">
        <Link href="/auth/login" className="flex font-medium sm:font-normal items-center w-full h-full py-1 px-4 text-sm sm:text-[0.938rem] text-nowrap">
          Log In
        </Link>
      </li>
      <li className="rounded-full w-fit bg-black text-white transition-all">
        <Link href="/auth/signup" className="flex font-medium sm:font-normal items-center w-full h-full py-1 px-4 text-sm sm:text-[0.938rem] text-nowrap">
          Sign Up
        </Link>
      </li>
    </ul>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const [searching, setSearching] = useState(false);
  return (
    <nav className="z-999 shadow-xs sm:shadow-none sm:backdrop-blur-none flex w-full px-3.5 fixed font-inter top-3.5 text-black ring-inset justify-between left-1/2 -translate-x-1/2 items-center">
      <Link href="/" className="group flex justify-center items-center h-10 w-10 bg-neutral-700/40 backdrop-blur-sm rounded-full shadow-none shadow-xs shadow-gray-950/10 self-stretch text-white">
        <Image className="text-white h-7 sm:group-hover:scale-90 transition-transform" src="/logo.svg" alt="Showboxd logo, with an S in the shape of a movie popcorn holder" priority width={35} sizes="35px" height={36} />
      </Link>
      <div className="flex h-10 gap-1 sm:gap-2">
        <ul className="flex items-stretch sm:gap-1 bg-neutral-700/40 backdrop-blur-sm sm:p-1 rounded-full shadow-none sm:shadow-xs sm:shadow-gray-950/10">
          <li className={`${pathname === "/" ? "bg-foreground text-black" : "text-white"} hidden sm:block rounded-full w-fit hover:bg-foreground target:bg-neutral-100/65 hover:text-black transition-colors`}>
            <Link className=" sm:flex font-normal items-center w-full h-full py-1 px-4 text-sm sm:text-[0.938rem]" href="/">
              Home
            </Link>
          </li>
          <li className={`${pathname === "/shows" ? "bg-foreground text-black" : "text-white"} rounded-full w-fit hover:bg-foreground target:bg-neutral-100/65 hover:text-black transition-colors`}>
            <Link className="flex font-medium sm:font-normal items-center w-full h-full py-1 px-4 text-sm sm:text-[0.938rem]" href="/shows">
              Shows
            </Link>
          </li>
        </ul>
        {/* Phones have no room for the field, so a button opens it over the nav. */}
        <button type="button" onClick={() => setSearching(true)} aria-label="Search shows" aria-expanded={searching} className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-700/40 text-white backdrop-blur-sm sm:hidden">
          <Search size={18} />
        </button>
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
            className="absolute inset-x-3.5 top-0 flex h-10 items-center gap-2 rounded-full bg-neutral-800 pl-4 text-white shadow-md shadow-black/50 sm:hidden"
          >
            <Search size={16} aria-hidden className="shrink-0 text-white/50" />
            {/* 16px text stops iOS zooming in on focus. */}
            <input type="search" name="q" autoFocus required maxLength={100} enterKeyHint="search" aria-label="Search shows" placeholder="Search shows" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-white/50 [&::-webkit-search-cancel-button]:appearance-none" />
            <button type="button" onClick={() => setSearching(false)} aria-label="Close search" className="flex h-10 w-10 shrink-0 items-center justify-center text-white/60">
              <X size={18} />
            </button>
          </Form>
        )}
        <Form action="/shows/all" role="search" className="hidden h-10 items-center gap-2 rounded-full bg-neutral-700/40 px-4 text-white backdrop-blur-sm focus-within:outline-1 focus-within:outline-white/30 sm:flex">
          <Search size={16} aria-hidden className="shrink-0 text-white/50" />
          <input type="search" name="q" required maxLength={100} aria-label="Search shows" placeholder="Search" className="w-40 bg-transparent text-sm outline-none placeholder:text-white/50 [&::-webkit-search-cancel-button]:appearance-none sm:text-[0.938rem]" />
        </Form>
        <Account />
      </div>
    </nav>
  );
}
