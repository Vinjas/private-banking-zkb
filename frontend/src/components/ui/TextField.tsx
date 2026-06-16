import { forwardRef, type InputHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ className, label, id, ...props }, ref) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");

    return (
      <label className="grid gap-2 text-sm text-[var(--text-secondary)]" htmlFor={inputId}>
        <span className="font-semibold text-[var(--text-primary)]">{label}</span>
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "h-11 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]",
            className,
          )}
          {...props}
        />
      </label>
    );
  },
);

TextField.displayName = "TextField";
