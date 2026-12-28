"use client";
import { useState, useTransition, type ChangeEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { useTranslations } from "@/utils/i18n/client";
import { saveAvatar } from "@/utils/data/avatar";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";
import { AVATAR_CHANGED } from "@/components/layout/useNotifications";

const SIZE = 256;

/** The middle square of a photo, shrunk to a small JPEG. */
async function squareJpeg(file: File) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable.");
  // JPEG has no transparency; without this it turns black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SIZE, SIZE);
  const side = Math.min(image.width, image.height);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("Could not convert the image.");
  return blob;
}

/** Your own avatar; choosing it opens the file picker. */
export default function AvatarPicker({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<FailReason | null>(null);
  const [unreadable, setUnreadable] = useState(false);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // So picking the same file again still counts as a change.
    event.target.value = "";
    if (!file) return;
    setError(null);
    setUnreadable(false);
    start(async () => {
      const blob = await squareJpeg(file).catch(() => null);
      if (!blob) {
        setUnreadable(true);
        return;
      }
      const form = new FormData();
      form.set("avatar", blob, "avatar.jpg");
      const result = await run(() => saveAvatar(form));
      if (!result.ok) {
        setError(result.reason);
        return;
      }
      window.dispatchEvent(new Event(AVATAR_CHANGED));
      router.refresh();
    });
  };

  return (
    <div className="flex w-fit shrink-0 flex-col gap-2">
      <label className="group relative w-fit cursor-pointer rounded-full has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
        <span className={`block transition-opacity ${pending ? "animate-pulse opacity-50" : "group-hover:opacity-80"}`}>{children}</span>
        <span aria-hidden="true" className="absolute bottom-1 right-1 grid size-8 place-items-center rounded-full border border-white/20 bg-background text-white/80 group-hover:text-white">
          <Camera size={16} />
        </span>
        <input type="file" accept="image/*" disabled={pending} onChange={pick} aria-label={t("Change profile photo")} className="sr-only" />
      </label>
      {unreadable && <p role="alert" className="max-w-36 text-xs text-red-300/90">{t("Couldn't read that image. Try another one.")}</p>}
      <ActionError reason={error} signedOutText={t("to change your photo.")} />
    </div>
  );
}
