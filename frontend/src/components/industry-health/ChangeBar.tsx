interface ChangeBarProps {
  value: number;
  /** Largest and smallest values in the list, so every bar shares one scale. */
  high: number;
  low: number;
}

export function ChangeBar({ value, high, low }: ChangeBarProps) {
  const span = high - low || 1;
  const zero = (-low / span) * 100;
  const width = (Math.abs(value) / span) * 100;
  return (
    <span className="relative block h-4" aria-hidden="true">
      <span
        className={`absolute inset-y-0 ${value < 0 ? "rounded-l bg-health-down" : "rounded-r bg-health-up"}`}
        style={{ left: `${value < 0 ? zero - width : zero}%`, width: `${width}%` }}
      />
      <span className="absolute -inset-y-1 w-px bg-health-axis" style={{ left: `${zero}%` }} />
    </span>
  );
}
