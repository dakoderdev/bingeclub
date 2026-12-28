import Image, { getImageProps } from "next/image";

type Props = {
  src: string;
  /** Shows all of a tall picture, over a blurred copy of itself. */
  portrait?: boolean;
  /** The still is on screen. */
  onShown?: () => void;
  /** A tall picture for phones, which then takes all the room the content leaves. */
  tall?: string;
  children: React.ReactNode;
};

/** The tall picture on phones, the wide one beside the content. Only the one on screen is downloaded. */
function TwoShapes({ wide, tall }: { wide: string; tall: string }) {
  const shared = { alt: "", fill: true, loading: "eager", fetchPriority: "high" } as const;
  const { props: beside } = getImageProps({ ...shared, src: wide, sizes: "60vw" });
  const { props: phone } = getImageProps({ ...shared, src: tall, sizes: "100vw" });
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={beside.srcSet} sizes={beside.sizes} />
      <img {...phone} alt="" className="object-cover object-[50%_35%] lg:object-[50%_25%]" />
    </picture>
  );
}

/** A still that fills its side of the screen from edge to edge, with the quiz beside it. On phones the still goes on top. */
export default function QuizStage({ src, portrait = false, onShown, tall, children }: Props) {
  // With a tall picture it grows and the content keeps its own height. Otherwise it's the other way round.
  const height = tall ? "min-h-[34svh] flex-1 [@media(max-height:700px)]:min-h-[22svh] lg:flex-none" : "h-[34svh] [@media(max-height:700px)]:h-[22svh] shrink-0";
  return (
    <div className="-mt-14 flex min-h-svh flex-col lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className={`film-still relative overflow-hidden bg-neutral-900 lg:sticky lg:top-0 lg:h-svh ${height}`}>
        {portrait && <Image src={src} alt="" fill sizes="20vw" className="scale-110 object-cover blur-2xl brightness-50" />}
        {tall ? <TwoShapes wide={src} tall={tall} /> : <Image key={src} src={src} alt="" fill priority onLoad={onShown} sizes="(min-width: 1024px) 60vw, 100vw" className={portrait ? "object-contain" : "object-cover object-[50%_25%]"} />}
        {/* Keeps the menu readable over a light still on phones. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 z-2 h-24 bg-linear-to-b from-black/70 to-transparent lg:hidden" />
      </div>
      <div className={`flex ${tall ? "" : "flex-1 "}flex-col px-4 pt-5 pb-4 lg:pb-12 sm:px-12 lg:min-h-svh lg:px-10 lg:pt-20 xl:px-14`}>
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col lg:my-auto lg:flex-none">{children}</div>
      </div>
    </div>
  );
}
