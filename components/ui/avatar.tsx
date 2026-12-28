import Image, { type ImageProps } from "next/image";
import { profilePicture } from "@/utils/constants";

type AvatarProps = Pick<ImageProps, "alt" | "width" | "height" | "sizes" | "priority"> & {
  src: string | null | undefined;
  /** The person's user id, which picks their face when they have no picture. */
  seed: string;
  className?: string;
};

export default function Avatar({ src, seed, className = "", ...imageProps }: AvatarProps) {
  return (
    <span className={`relative block overflow-hidden rounded-full after:pointer-events-none after:absolute after:inset-0 after:rounded-full after:ring-[1.5px] after:ring-inset after:ring-white/10 ${className}`}>
      <Image {...imageProps} src={profilePicture(src, seed)} className="size-full object-cover" />
    </span>
  );
}
