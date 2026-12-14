interface TimerRingProps {
  /** 0 to 1. */
  progress: number;
  tone?: "default" | "wait" | "good" | "warn";
  children: React.ReactNode;
}

const stroke: Record<NonNullable<TimerRingProps["tone"]>, string> = {
  default: "hsl(var(--primary))",
  wait: "hsl(var(--muted-foreground))",
  good: "rgb(16 185 129)",
  warn: "rgb(245 158 11)",
};

export default function TimerRing({ progress, tone = "default", children }: TimerRingProps) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));

  return (
    <div className="relative mx-auto w-56 h-56 sm:w-64 sm:h-64" data-testid="timer-ring">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={stroke[tone]}
          strokeWidth="4"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 200ms linear, stroke 300ms" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">{children}</div>
    </div>
  );
}
