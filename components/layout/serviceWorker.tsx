"use client";

import { useEffect } from "react";

/** Turns on the offline page. Off in development, where it would only get in the way. */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(console.error);
  }, []);
  return null;
}
