import Image, { type ImageProps } from "next/image";

type PosterProps = Omit<ImageProps, "src" | "alt"> & { src: string | null; name: string };

/** A show's poster, or its name on a plain card when TMDB has no poster. */
export default function Poster({ src, name, className = "", fill, ...rest }: PosterProps) {
  if (src) return <Image src={src} alt={name} className={className} fill={fill} {...rest} />;
  return (
    <div role="img" aria-label={name} className={`${className} ${fill ? "absolute inset-0" : ""} grid place-items-center bg-neutral-800 p-3 text-center text-sm font-medium text-white/60 wrap-anywhere`}>
      {name}
    </div>
  );
}
