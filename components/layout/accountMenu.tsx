"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, BookOpen, LogOut, User, X } from "lucide-react";
import { signOut, type Account } from "@/utils/auth/client";
import { markNotificationsRead } from "@/utils/data/actions";
import type { NotificationInbox } from "@/utils/data/notifications";
import Avatar from "@/components/ui/avatar";
import { useNotifications } from "@/components/layout/useNotifications";

const ITEM = "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white";
function focusBackButton(button: HTMLButtonElement | null) {
  button?.focus();
}

type Item = NotificationInbox["items"][number];

/** What happened, and the page that shows it. */
function describe({ name, actorId, reviewId, quizRoundId, showId, showName }: Item, t: ReturnType<typeof useTranslations>) {
  if (showId !== null && showName !== null) {
    const show = `/shows/${showId.toString()}`;
    if (quizRoundId !== null) return { text: t("{0} beat you in the {1} quiz", name, showName), href: `${show}/quiz/${quizRoundId}` };
    if (reviewId !== null) return { text: t("{0} liked your review of {1}", name, showName), href: `${show}/reviews/${reviewId.toString()}` };
  }
  return { text: t("{0} followed you", name), href: `/profile/${encodeURIComponent(actorId ?? "")}` };
}

function NotificationList({ items, close }: { items: NotificationInbox["items"]; close: () => void }) {
  const t = useTranslations();
  const formatDate = new Intl.DateTimeFormat(t.locale, { dateStyle: "medium", timeStyle: "short" });

  return (
    <ul className="max-h-[min(22rem,50dvh)] max-sm:max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain">
      {items.map((item) => {
        const { text, href } = describe(item, t);
        return (
          <li key={item.id}>
            <Link prefetch={false} href={href} onClick={close} className={`${ITEM} ${item.unread ? "bg-white/5" : ""}`}>
              <Avatar src={item.avatarUrl} seed={item.actorId ?? item.name} alt="" width={32} height={32} sizes="32px" className="size-8 shrink-0" />
              <span className="min-w-0 flex-1 wrap-break-word">
                {text}
                {item.createdAt && <time dateTime={item.createdAt} className="block text-xs text-white/50">{formatDate.format(new Date(item.createdAt))}</time>}
              </span>
              {item.unread && <><span className="sr-only">{t("Unread")}</span><span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-red-500" /></>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The avatar button and its menu. The browser closes it on Escape or a click outside.
 * On phones the avatar is a tab that goes to the profile, and a bell in the corner opens the notifications.
 */
export default function AccountMenu({ account }: { account: Account }) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const profile = `/profile/${account.userId}`;
  const menu = useRef<HTMLDivElement>(null);
  const notificationsButton = useRef<HTMLButtonElement>(null);
  const [showInbox, setShowInbox] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markFailed, setMarkFailed] = useState(false);
  const [marking, startMarking] = useTransition();
  const { inbox, loadFailed, refresh } = useNotifications(account.userId);
  const close = () => menu.current?.hidePopover();

  const openInbox = () => {
    setShowInbox(true);
    void refresh();
  };

  const back = () => {
    setShowInbox(false);
    window.requestAnimationFrame(() => notificationsButton.current?.focus());
  };

  const markRead = () => {
    if (marking || !inbox?.hasUnread) return;
    setMarkFailed(false);
    startMarking(async () => {
      try {
        const result = await markNotificationsRead(account.userId);
        if (!result.ok) throw new Error("Could not mark notifications as read.");
        await refresh();
      } catch {
        setMarkFailed(true);
      }
    });
  };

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
      <Link href={profile} aria-current={pathname === profile ? "page" : undefined} className={`flex size-full flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium leading-3 text-white sm:hidden ${pathname.startsWith(profile) ? "bg-white/12" : "*:opacity-60"}`}>
        <Avatar src={inbox ? inbox.avatarUrl : account.image} seed={account.userId} alt="" width={25} height={25} sizes="25px" className="size-[25px]" />
        {t("Profile")}
      </Link>
      <button type="button" aria-label={t("Notifications")} popoverTarget="account-menu" onClick={() => { if (!menu.current?.matches(":popover-open")) openInbox(); }} className="fixed top-3.5 right-3.5 grid size-10 cursor-pointer place-items-center rounded-full bg-neutral-800/85 text-white backdrop-blur-xl sm:hidden">
        <Bell size={20} aria-hidden="true" />
        {inbox?.hasUnread && <><span className="sr-only">{t("Unread")}</span><span aria-hidden="true" className="absolute right-0 top-0 size-3 rounded-full border-2 border-background bg-red-500" /></>}
      </button>
      <button type="button" aria-label={t(inbox?.hasUnread ? "Account menu, unread notifications" : "Account menu")} popoverTarget="account-menu"
        onClick={() => { if (!menu.current?.matches(":popover-open")) setShowInbox(false); }} className="relative hidden size-10 cursor-pointer sm:block">
        <Avatar src={inbox ? inbox.avatarUrl : account.image} seed={account.userId} alt="" width={32} height={32} sizes="32px" className="w-full h-full" />
        {inbox?.hasUnread && <span aria-hidden="true" className="absolute right-0 top-0 size-3 rounded-full border-2 border-background bg-red-500" />}
      </button>
      <div ref={menu} id="account-menu" popover="auto" onToggle={(event) => {
        if (event.newState === "open") void refresh();
      }} className="fixed inset-auto top-16 right-3.5 max-sm:inset-3.5 max-sm:h-auto max-sm:w-auto max-sm:max-h-none max-sm:rounded-[28px] max-sm:bg-neutral-900 max-sm:p-2 m-0 rounded-2xl border border-white/15 bg-background p-1 text-white shadow-lg shadow-black/60">
        {!showInbox ? <div className="w-44">
          <Link href={`/profile/${account.userId}`} onClick={close} className={ITEM}><User size={16} />{t("Profile")}</Link>
          <Link href={`/profile/${account.userId}/diary`} onClick={close} className={ITEM}><BookOpen size={16} />{t("Diary")}</Link>
          <button ref={notificationsButton} type="button" onClick={openInbox} className={ITEM}>
            <Bell size={16} aria-hidden="true" />{t("Notifications")}
            {inbox?.hasUnread && <><span className="sr-only">{t("Unread")}</span><span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-red-500" /></>}
          </button>
          <button type="button" onClick={() => void handleLogOut()} className={ITEM}><LogOut size={16} />{t("Log out")}</button>
          {error && <p role="alert" className="px-3 py-1 text-xs text-red-300/90">{error}</p>}
        </div> : (
          <section aria-labelledby="account-inbox-title" className="w-[min(21rem,calc(100vw-2.5rem))] max-sm:w-full">
            <header className="mb-1 flex flex-wrap items-center gap-x-1 border-b border-white/10 p-1">
              <button ref={focusBackButton} type="button" aria-label={t("Back to account menu")} onClick={back} className="grid size-8 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white max-sm:hidden">
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
              <h2 id="account-inbox-title" className="text-sm font-medium max-sm:pl-2 max-sm:text-lg">{t("Notifications")}</h2>
              {inbox && inbox.items.length > 0 && (
                <button type="button" aria-disabled={marking || !inbox.hasUnread} onClick={markRead} className="ml-auto rounded px-2 py-1 text-xs text-accent hover:bg-white/10 aria-disabled:cursor-default aria-disabled:text-white/40">
                  {t("Mark all as read")}
                </button>
              )}
              <button type="button" aria-label={t("Close")} onClick={close} className={`grid size-11 place-items-center rounded-full text-white/70 sm:hidden ${inbox && inbox.items.length > 0 ? "" : "ml-auto"}`}>
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            {inbox && inbox.items.length > 0 && <NotificationList items={inbox.items} close={close} />}
            {loadFailed && <p role="status" className="px-3 py-3 text-sm text-red-300">{t("Could not load notifications.")}</p>}
            {markFailed && <p role="alert" className="px-3 py-2 text-sm text-red-300">{t("Could not mark notifications as read.")}</p>}
            {!loadFailed && (!inbox || inbox.items.length === 0) && (
              <p role="status" className="px-3 py-4 text-center text-sm text-white/60">{t(inbox ? "No notifications yet." : "Loading notifications…")}</p>
            )}
          </section>
        )}
      </div>
    </>
  );
}
