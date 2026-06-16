import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";

import { cn } from "../../lib/cn";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  icon: ReactNode;
  selected?: boolean;
  tooltipSide?: Tooltip.TooltipContentProps["side"];
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, icon, label, selected = false, tooltipSide = "top", ...props }, ref) => (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          ref={ref}
          aria-label={label}
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
            selected
              ? "bg-[var(--accent)] text-white shadow-[var(--shadow-action)]"
              : "bg-[var(--surface-elevated)] ring-1 ring-[var(--stroke-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]",
            className,
          )}
          {...props}
        >
          {icon}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          avoidCollisions={false}
          side={tooltipSide}
          sideOffset={8}
          className="rounded-md bg-[var(--surface-inverse)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-inverse)] shadow-xl"
        >
          {label}
          <Tooltip.Arrow className="fill-[var(--surface-inverse)]" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  ),
);

IconButton.displayName = "IconButton";
