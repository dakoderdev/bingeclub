"use client";
import { useLinkStatus } from "next/link";

/** Fades a link's contents while the page it leads to is loading. Goes inside a Link. */
export default function LinkPending({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useLinkStatus();
  return <span className={`flex items-center gap-1.5 ${className} ${pending ? "animate-pulse" : ""}`}>{children}</span>;
}
