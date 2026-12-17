"use client";
import { useEffect, useState } from "react";
import { watchAccount } from "@/utils/auth/client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { DEFAULT_PROFILE_PICTURE } from "@/utils/constants";

export function Account() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const signedIn = userId !== null;

  useEffect(
    () =>
      watchAccount((account) => {
        setUserId(account?.userId ?? null);
        setProfilePicture(account?.profilePicture ?? null);
      }),
    [],
  );

  const goToProfile = () => {
    if (userId) router.push(`/profile/${userId}`);
  };

  if (signedIn) {
    return (
      <button type="button" className="items-center h-10 w-10" onClick={goToProfile}>
        <Image src={profilePicture ?? DEFAULT_PROFILE_PICTURE} alt="User Avatar" width={32} height={32} sizes="32px" className="rounded-full w-full h-full object-cover ring ring-neutral-100/20" />
      </button>
    );
  }

  return (
    <ul className="flex h-10 sm:gap-1 bg-white p-1 xs:p-2 rounded-full shadow-none sm:shadow-xs sm:shadow-gray-950/10">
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
        <Account />
      </div>
    </nav>
  );
}
