import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

type MetricCardProps = {
  label: string;
  value: string;
  currency?: string;
  delta?: string;
  tone?: "neutral" | "cash" | "positive" | "negative" | "warning" | "secondPillar" | "thirdPillar";
  valueTone?: "neutral" | "cash" | "positive" | "negative" | "warning" | "secondPillar" | "thirdPillar";
  icon?: ReactNode;
  className?: string;
  onClick?: () => void;
};

const toneClass = {
  neutral: "text-[var(--text-secondary)]",
  cash: "text-[var(--cash-value)]",
  positive: "text-[var(--success)]",
  negative: "text-[var(--danger-soft)]",
  warning: "text-[var(--warning)]",
  secondPillar: "text-[var(--pillar-second-soft)]",
  thirdPillar: "text-[var(--pillar-third-soft)]",
};

export function MetricCard({
  label,
  value,
  currency,
  delta,
  tone = "neutral",
  valueTone = "neutral",
  icon,
  className,
  onClick,
}: MetricCardProps) {
  const Component = onClick ? "button" : "section";

  return (
    <Component
      onClick={onClick}
      className={cn(
        "grid min-h-32 content-between rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-panel)] p-4 shadow-[var(--shadow-panel)]",
        onClick &&
          "text-left transition hover:border-[var(--stroke-strong)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
        {icon ? <div className="text-[var(--text-muted)]">{icon}</div> : null}
      </div>
      <div className="grid gap-1">
        <strong
          className={cn(
            "flex min-w-0 items-baseline gap-1.5 whitespace-nowrap font-display text-xl font-semibold leading-none md:text-2xl",
            valueTone === "neutral" ? "text-[var(--text-primary)]" : toneClass[valueTone],
          )}
        >
          <span className="min-w-0 tabular-nums">{value}</span>
          {currency ? (
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              {currency}
            </span>
          ) : null}
        </strong>
        {delta ? <span className={cn("text-xs font-medium", toneClass[tone])}>{delta}</span> : null}
      </div>
    </Component>
  );
}
