import type { HTMLAttributes } from "react";

import { cn } from "../../lib/cn";

type SurfaceProps = HTMLAttributes<HTMLDivElement> & {
  tone?: "base" | "raised" | "muted";
};

export function Surface({ className, tone = "base", ...props }: SurfaceProps) {
  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        tone === "base" &&
          "border-[var(--stroke-subtle)] bg-[var(--surface-panel)] shadow-[var(--shadow-panel)]",
        tone === "raised" &&
          "border-[var(--stroke-muted)] bg-[var(--surface-elevated)] shadow-[var(--shadow-floating)]",
        tone === "muted" &&
          "border-[var(--stroke-subtle)] bg-[var(--surface-muted)]",
        className,
      )}
      {...props}
    />
  );
}
