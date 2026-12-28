"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useEffect, useRef } from "react";

/** A modal that asks before a big change; red by default, for things that can't be undone. Closing it any other way cancels. */
export default function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onCancel, tone = "danger" }: { open: boolean; title: string; body: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void; tone?: "danger" | "neutral" }) {
  const t = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onCancel();
      }}
      className="fixed top-1/2 left-1/2 -translate-1/2 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-white/20 bg-background p-5 text-white shadow-sm shadow-black/70 backdrop:bg-background/80 backdrop:backdrop-blur-xs"
    >
      <p className="mb-2 text-lg font-medium">{title}</p>
      <p className="mb-5 text-sm text-white/60">{body}</p>
      <div className="flex justify-end gap-2 text-sm">
        <button type="button" onClick={onCancel} className="rounded-full border border-white/15 px-4 py-1.5 text-white/80 transition-colors hover:border-white/30 hover:text-white">
          {t("Cancel")}
        </button>
        <button type="button" onClick={onConfirm} className={`rounded-full px-4 py-1.5 font-medium text-black transition-colors ${tone === "danger" ? "bg-red-300/90 hover:bg-red-300" : "bg-accent/90 hover:bg-accent"}`}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
