/** The "Watching" icon: a ring filled as far as the viewer has got. The eye means finished, everywhere. */
export default function ProgressRing({ value, className, width = 24, height = 24 }: { value: number; className?: string; width?: number; height?: number }) {
  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.min(Math.max(value, 0), 1);
  return (
    <svg className={className} width={width} height={height} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r={radius} stroke="currentColor" strokeOpacity={0.25} strokeWidth={3.5} />
      <circle cx="12" cy="12" r={radius} stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeDasharray={`${(filled * circumference).toString()} ${circumference.toString()}`} transform="rotate(-90 12 12)" />
    </svg>
  );
}
