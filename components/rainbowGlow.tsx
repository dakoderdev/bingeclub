export default function RainbowGlow({ animated = false }: { animated?: boolean }) {
  return (
    <>
      <div className={`fixed -z-1 inset-x-4 top-0 -translate-y-1/2 h-7 gradient-rainbow rounded-xl blur-3xl ${animated ? "glow-animate" : ""}`} />
      {animated && <div aria-hidden className="film-grain pointer-events-none fixed inset-x-0 top-0 -z-1 h-64 mask-b-from-10%" />}
    </>
  );
}
