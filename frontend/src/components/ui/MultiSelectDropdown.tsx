import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";

import { cn } from "../../lib/cn";

type MultiSelectOption = {
  value: string;
  label: string;
};

type MultiSelectDropdownProps = {
  label: string;
  placeholder: string;
  options: MultiSelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  className?: string;
  disabled?: boolean;
};

export function MultiSelectDropdown({
  label,
  placeholder,
  options,
  values,
  onChange,
  className,
  disabled = false,
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOptions = useMemo(
    () => options.filter((option) => values.includes(option.value)),
    [options, values],
  );

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  return (
    <div className={cn("relative grid gap-2 text-sm text-[var(--text-secondary)]", className)} ref={containerRef}>
      <span className="font-semibold text-[var(--text-primary)]">{label}</span>
      <button
        className={cn(
          "flex max-h-24 min-h-11 w-full items-start justify-between gap-3 overflow-y-auto rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-2.5 py-2 text-left text-sm text-[var(--text-primary)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
          open && "border-[var(--accent)] ring-2 ring-[var(--focus-ring)]",
          disabled && "cursor-not-allowed opacity-70",
        )}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {selectedOptions.length > 0 ? (
            selectedOptions.map((option) => (
              <span
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-[var(--accent-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--accent-soft)]"
                key={option.value}
              >
                <span className="truncate">{option.label}</span>
                <span
                  aria-label={`Remove ${option.label}`}
                  className="grid h-4 w-4 place-items-center rounded-full hover:bg-[rgb(255_255_255_/_0.1)]"
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange(values.filter((value) => value !== option.value));
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <X size={11} />
                </span>
              </span>
            ))
          ) : (
            <span className="text-[var(--text-muted)]">{placeholder}</span>
          )}
        </span>
        <ChevronDown className={cn("shrink-0 transition", open && "rotate-180")} size={16} />
      </button>

      {open && !disabled ? (
        <div className="absolute left-0 top-full z-40 mt-2 grid max-h-72 w-full min-w-64 gap-1 overflow-auto rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-elevated)] p-2 shadow-[var(--shadow-floating)]">
          {options.map((option) => {
            const selected = values.includes(option.value);

            return (
              <button
                className={cn(
                  "flex min-h-9 items-center justify-between gap-2 rounded-md px-2 text-left text-sm text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]",
                  selected && "bg-[var(--accent-muted)] text-[var(--text-primary)]",
                )}
                key={option.value}
                onClick={() => {
                  onChange(
                    selected
                      ? values.filter((value) => value !== option.value)
                      : [...values, option.value],
                  );
                }}
                type="button"
              >
                <span className="truncate">{option.label}</span>
                {selected ? <Check size={16} /> : null}
              </button>
            );
          })}
          {values.length > 0 ? (
            <button
              className="min-h-8 rounded-md px-2 text-left text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              onClick={() => onChange([])}
              type="button"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
