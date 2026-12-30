// One colour, like a GIF from an old homepage. Each character is a pixel.
const TV = [
  "....#.....#......",
  ".....#...#.......",
  "......#.#........",
  ".###############.",
  "#...............#",
  "#.###########...#",
  "#.#.........#.#.#",
  "#.#..#...#..#...#",
  "#.#.#.#.#.#.#.#.#",
  "#.#.........#...#",
  "#.#...###...#...#",
  "#.#.........#...#",
  "#.###########...#",
  "#...............#",
  ".###############.",
  "...##.......##...",
];

const TV_PATH = TV.flatMap((row, y) => [...row].map((pixel, x) => (pixel === "#" ? `M${x.toString()} ${y.toString()}h1v1h-1z` : ""))).join("");

/** A happy TV, jumping in two frames. The jump is in globals.css. From sm up it is as wide as the collapsed logo, and three quarters of that on phones. */
function Sprite({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 17 16" shapeRendering="crispEdges" fill="currentColor" className={`pointer-events-none text-white motion-safe:animate-gif-jump ${className}`}>
      <path d={TV_PATH} />
    </svg>
  );
}

/**
 * From sm up, on a finished show's page: follows the bottom of the screen and stops above the footer.
 * As wide as the page's right padding, so the TV is centered in it like the logo's B is on the left.
 */
export default function HappyTv() {
  return (
    <div className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-12 flex-col items-center justify-end pb-4 sm:flex md:w-17">
      <Sprite className="sticky bottom-4 aspect-17/16 w-[calc(1.75rem*38/49)] shrink-0" />
    </div>
  );
}

/** On phones: at the end of the pills under the title, standing on the same line as them. The negative margin keeps the row as tall as the pills. */
export function InlineHappyTv() {
  return <Sprite className="-mt-1 ml-1 aspect-17/16 w-[calc(1.75rem*38/49*0.75)] shrink-0 self-end sm:hidden" />;
}
