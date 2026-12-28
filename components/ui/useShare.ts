import { useEffect, useState } from "react";

const MESSAGE_MS = 4000;

/** Shares a page of the site. Phones open their share menu; computers copy the link. */
export function useShare() {
  const [shared, setShared] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (shared === null) return;
    const timer = window.setTimeout(() => setShared(null), MESSAGE_MS);
    return () => window.clearTimeout(timer);
  }, [shared]);

  async function share(path: string, text?: string) {
    const url = `${window.location.origin}${path}`;
    try {
      if (Reflect.has(navigator, "share") && window.matchMedia("(pointer: coarse)").matches) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(text ? `${text} ${url}` : url);
        setShared("copied");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setShared("failed");
    }
  }

  return { shared, share };
}
