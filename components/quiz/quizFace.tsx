import Avatar from "@/components/ui/avatar";
import type { Player } from "@/utils/quiz/round";

const COLORS = ["bg-amber-700", "bg-emerald-700", "bg-rose-700", "bg-teal-700", "bg-fuchsia-800", "bg-orange-800"];

/** A player's picture. People without an account get the first letter of their nickname, so they can be told apart. */
export default function QuizFace({ player, size, className = "", label = false }: { player: Player; size: 24 | 28 | 32 | 40; className?: string; label?: boolean }) {
  const box = { 24: "size-6 text-xs", 28: "size-7 text-xs", 32: "size-8 text-sm", 40: "size-10 text-base" }[size];
  if (!player.isGuest) return <Avatar src={player.avatar} seed={player.userId ?? player.name} alt={label ? player.name : ""} width={size} height={size} sizes={`${size.toString()}px`} className={`shrink-0 ${box} ${className}`} />;
  const color = COLORS[[...player.name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % COLORS.length];
  return (
    <span role={label ? "img" : undefined} aria-label={label ? player.name : undefined} aria-hidden={!label} className={`flex shrink-0 items-center justify-center rounded-full font-medium text-foreground uppercase ${color} ${box} ${className}`}>
      {[...player.name][0]}
    </span>
  );
}
