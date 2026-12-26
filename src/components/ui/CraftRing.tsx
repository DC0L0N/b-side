interface CraftRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
}

export function CraftRing({
  score,
  size = 36,
  strokeWidth = 3.5,
  showLabel = true,
}: CraftRingProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 100
      ? '#10B981'
      : clamped >= 60
        ? 'var(--pv-accent)'
        : '#D97706';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--pv-border)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset,stroke] duration-200 ease-out"
        />
      </svg>
      {showLabel && (
        <span
          className="tabular-nums absolute text-[10px] font-semibold"
          style={{ color: 'var(--pv-text)' }}
        >
          {clamped}
        </span>
      )}
    </div>
  );
}
