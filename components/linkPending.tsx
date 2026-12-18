"use client";
import { useLinkStatus } from "next/link";

/** Fades a link's contents while the page it leads to is loading. Goes inside a Link. */
export default function LinkPending({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={`flex items-center gap-1.5 ${pending ? "animate-pulse" : ""}`}>{children}</span>;
}
