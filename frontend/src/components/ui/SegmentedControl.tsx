import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

type Segment<T extends string> = {
  value: T;
  label: ReactNode;
};

type SegmentedControlProps<T extends string> = {
  value: T;
  segments: Segment<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
};

export function SegmentedControl<T extends string>({
  value,
  segments,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      aria-label={label}
      className={cn(
        "inline-flex min-h-11 items-center gap-1 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-1",
        className,
      )}
      role="radiogroup"
    >
      {segments.map((segment) => (
        <button
          aria-checked={segment.value === value}
          className={cn(
            "min-h-8 rounded-md px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:px-3 sm:text-sm",
            segment.value === value
              ? "bg-[var(--surface-inverse)] text-[var(--text-inverse)] shadow-sm"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
          )}
          key={segment.value}
          onClick={() => onChange(segment.value)}
          role="radio"
          type="button"
        >
          {segment.label}
        </button>
      ))}
    </div>
  );
}
