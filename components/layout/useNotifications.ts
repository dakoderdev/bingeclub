import { useCallback, useEffect, useRef, useState } from "react";
import type { NotificationInbox } from "@/utils/data/notifications";

/** Fired on window after uploading a picture, so the menu shows it right away. */
export const AVATAR_CHANGED = "avatar-changed";

type Item = NotificationInbox["items"][number];

function isItem(value: unknown): value is Item {
  if (typeof value !== "object" || value === null) return false;
  return "id" in value && typeof value.id === "number"
    && "actorId" in value && (value.actorId === null || typeof value.actorId === "string")
    && "name" in value && typeof value.name === "string"
    && "avatarUrl" in value && (value.avatarUrl === null || typeof value.avatarUrl === "string")
    && "reviewId" in value && (value.reviewId === null || typeof value.reviewId === "number")
    && "quizRoundId" in value && (value.quizRoundId === null || typeof value.quizRoundId === "string")
    && "showId" in value && (value.showId === null || typeof value.showId === "number")
    && "showName" in value && (value.showName === null || typeof value.showName === "string")
    && "createdAt" in value && (value.createdAt === null || typeof value.createdAt === "string")
    && "unread" in value && typeof value.unread === "boolean";
}

function isInbox(value: unknown): value is NotificationInbox {
  return typeof value === "object" && value !== null
    && "accountId" in value && typeof value.accountId === "string"
    && "avatarUrl" in value && (value.avatarUrl === null || typeof value.avatarUrl === "string")
    && "hasUnread" in value && typeof value.hasUnread === "boolean"
    && "items" in value && Array.isArray(value.items) && value.items.every(isItem);
}

export function useNotifications(accountId: string) {
  const [inbox, setInbox] = useState<NotificationInbox>();
  const [loadFailed, setLoadFailed] = useState(false);
  const request = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    try {
      const response = await fetch("/api/notifications", { signal, cache: "no-store" });
      signal.throwIfAborted();
      if (response.status === 401) setInbox(undefined);
      if (!response.ok) throw new Error("Could not load notifications.");
      const data: unknown = await response.json();
      signal.throwIfAborted();
      if (!isInbox(data)) throw new Error("Invalid notifications response.");
      if (data.accountId !== accountId) {
        setInbox(undefined);
        throw new Error("Account changed.");
      }
      setInbox(data);
      setLoadFailed(false);
    } catch {
      if (!signal.aborted) setLoadFailed(true);
    }
  }, [accountId]);

  useEffect(() => {
    const refreshWhileVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    refreshWhileVisible();
    const interval = window.setInterval(refreshWhileVisible, 30_000);
    document.addEventListener("visibilitychange", refreshWhileVisible);
    window.addEventListener(AVATAR_CHANGED, refreshWhileVisible);
    return () => {
      request.current?.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhileVisible);
      window.removeEventListener(AVATAR_CHANGED, refreshWhileVisible);
    };
  }, [refresh]);

  return { inbox, loadFailed, refresh };
}
