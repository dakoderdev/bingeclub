"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2, X } from "lucide-react";
import { useTranslations } from "@/utils/i18n/client";
import type { ShowCard } from "@/utils/data/shows";

type Props = { shows: (ShowCard | null)[]; username: string };
const styles = ["Paper", "Green", "Blue", "Red"];
const control = "rounded-full border border-white/20 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-40";

async function loadImage(src: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  return image;
}

async function renderStory({ shows, username }: Props, style: number) {
  const [overlay, posters] = await Promise.all([
    loadImage(`/stories/top-${style + 1}.png`),
    Promise.all(shows.map(show => show?.img_vertical ? loadImage(show.img_vertical).catch(() => null) : null)),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 2160;
  canvas.height = 3840;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.scale(2, 2);
  ctx.fillStyle = style === 0 ? "white" : "black";
  ctx.fillRect(0, 0, 1080, 1920);
  const positions = style === 0 ? [[124,379],[592,491],[111,1066],[592,1141]] : [[162,617],[604,617],[162,1180],[604,1180]];
  const width = style === 0 ? 360 : 322;
  const height = width * 1.5;
  positions.forEach(([x,y], index) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, style === 0 ? 0 : 15);
    ctx.clip();
    ctx.fillStyle = "#292929";
    ctx.fillRect(x,y,width,height);
    const poster = posters[index];
    if (poster) {
      const scale = Math.max(width / poster.width, height / poster.height);
      const w = poster.width * scale;
      const h = poster.height * scale;
      ctx.drawImage(poster, x + (width-w)/2, y + (height-h)/2, w, h);
    } else {
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.font = "32px sans-serif";
      ctx.fillText(shows[index]?.name ?? "—", x + width/2, y + height/2, width - 28);
    }
    ctx.restore();
  });
  ctx.drawImage(overlay, 0, 0, 1080, 1920);
  ctx.fillStyle = style === 0 ? "black" : "white";
  ctx.font = "bold 42px sans-serif";
  ctx.fillText(`@${username}`, 74, 1843, 610);
  ctx.textAlign = "right";
  ctx.font = "500 28px sans-serif";
  ctx.globalAlpha = 0.75;
  ctx.fillText("@_thebingeclub", 1024, 1780);
  const output = document.createElement("canvas");
  output.width = 1080;
  output.height = 1920;
  const finalCtx = output.getContext("2d", { alpha: false });
  if (!finalCtx) throw new Error("Canvas unavailable");
  finalCtx.imageSmoothingEnabled = true;
  finalCtx.imageSmoothingQuality = "high";
  finalCtx.drawImage(canvas, 0, 0, output.width, output.height);
  canvas.width = canvas.height = 0;
  // Preview, download and native share all use this single PNG.
  return new Promise<File>((resolve, reject) => output.toBlob(blob => {
    if (blob) resolve(new File([blob], "bingeclub-top-4.png", { type: "image/png" }));
    else reject(new Error("PNG unavailable"));
  }, "image/png"));
}

function StoryPreview({ shows, username }: Props) {
  const [style, setStyle] = useState(0);
  const t = useTranslations();
  const [rendered, setResult] = useState<{ style: number; file: File; url: string }>();
  const result = rendered?.style === style ? rendered : undefined;
  const [error, setError] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let url = "";
    renderStory({ shows, username }, style).then(file => {
      if (!active) return;
      url = URL.createObjectURL(file);
      setResult({ style, file, url });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [shows, username, style]);

  async function share() {
    if (!result) return;
    setShareFailed(false);
    try { await navigator.share({ files: [result.file] }); }
    catch (err) { if (!(err instanceof Error && err.name === "AbortError")) setShareFailed(true); }
  }

  function selectStyle(index: number) {
    setStyle(index);
    setResult(undefined);
    setError(false);
    setShareFailed(false);
  }

  return <>
    {result ? <img src={result.url} alt={t("Top 4 story preview")} className="mx-auto max-h-[40dvh] rounded-lg" /> :
      <p role="status">{error ? t("Could not create preview.") : t("Preparing preview…")}</p>}
    <fieldset>
      <legend className="mb-2 text-sm text-white/75">{t("Story template")}</legend>
      <div className="grid grid-cols-4 gap-2">
        {styles.map((name, index) => (
          <label key={name} className="relative min-w-0 cursor-pointer">
            <input type="radio" name="story-template" value={index} checked={style === index} aria-label={t(name)}
              onChange={() => selectStyle(index)} className="peer sr-only" />
            <span className="block overflow-hidden rounded-xl border border-white/15 bg-neutral-900 peer-checked:border-accent/40 peer-checked:bg-accent/10 peer-checked:text-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              <span aria-hidden="true" className="block aspect-[3/2] bg-cover bg-top bg-no-repeat"
                style={{ backgroundColor: index === 0 ? "white" : "black", backgroundImage: `url(/stories/top-${index + 1}.svg)` }} />
              <span className="flex min-h-8 items-center justify-center gap-1 text-xs font-medium">
                {style === index && <Check size={12} aria-hidden="true" />}
                {t(name)}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
    {result && <>
      <div className="flex flex-wrap gap-2">
        {Reflect.has(navigator, "canShare") && navigator.canShare({ files: [result.file] }) && <button className={control} onClick={() => void share()}>{t("Share image")}</button>}
        <a className={control} download={result.file.name} href={result.url}>{t("Download PNG")}</a>
      </div>
      {shareFailed && <p role="alert">{t("Sharing failed. Download the image instead.")}</p>}
    </>}
  </>;
}

export default function ShareTopFour({ triggerClassName, ...props }: Props & { triggerClassName: string }) {
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={triggerClassName + " gap-2"} onClick={() => { dialog.current?.showModal(); setOpen(true); }}><Share2 size={16} />{t("Share")}</button>
    <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={t("Share Top 4")} className="m-auto max-h-[95dvh] w-[min(92vw,24rem)] space-y-4 overflow-y-auto rounded-2xl border border-white/15 bg-neutral-950 p-5 text-white backdrop:bg-black/75">
      <header className="flex items-center justify-between"><h2 className="text-xl font-medium">{t("Share Top 4")}</h2><button aria-label={t("Close")} onClick={() => dialog.current?.close()}><X size={20} /></button></header>
      {open && <StoryPreview {...props} />}
    </dialog>
  </>;
}
