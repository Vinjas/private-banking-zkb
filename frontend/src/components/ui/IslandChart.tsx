import { cn } from "../../lib/cn";

const bars = [42, 68, 58, 94, 61, 65, 59];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function IslandChart() {
  return (
    <div className="grid gap-4 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-panel)] p-4 shadow-[var(--shadow-panel)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--text-secondary)]">Cashflow</p>
          <p className="font-display text-3xl font-semibold text-[var(--text-primary)]">+2,840 CHF</p>
        </div>
        <span className="rounded-full bg-[var(--success-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--success)]">
          +8%
        </span>
      </div>
      <div className="grid h-44 grid-cols-7 items-end gap-2">
        {bars.map((height, index) => (
          <div className="grid h-full content-end gap-2" key={days[index]}>
            <div
              className={cn(
                "min-h-8 rounded-t-lg bg-[var(--chart-muted)] transition",
                index === 3 && "bg-[var(--chart-active)] shadow-[var(--shadow-action)]",
              )}
              style={{ height: `${height}%` }}
            />
            <span className="text-center text-xs text-[var(--text-muted)]">{days[index]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
