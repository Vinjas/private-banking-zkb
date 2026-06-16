import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";

import { translations, type Locale } from "../../i18n/translations";
import { formatDate } from "../../lib/format";
import { cn } from "../../lib/cn";

export type TimeframeValue = {
  startDate: string;
  endDate: string;
  allTime?: boolean;
  granularity: "auto" | "day" | "week" | "month";
};

type TimeframePickerProps = {
  label: string;
  locale: Locale;
  value: TimeframeValue;
  onChange: (value: TimeframeValue) => void;
};

const presets = [
  { kind: "currentMonth", labelKey: "currentMonth" },
  { kind: "lastMonth", labelKey: "lastMonth" },
  { kind: "months", months: 3, labelKey: "last3Months" },
  { kind: "months", months: 6, labelKey: "last6Months" },
  { kind: "months", months: 12, labelKey: "last12Months" },
  { kind: "months", months: 24, labelKey: "last24Months" },
  { kind: "all", labelKey: "all" },
] as const;

export function TimeframePicker({ label, locale, value, onChange }: TimeframePickerProps) {
  const t = translations[locale];
  const [open, setOpen] = useState(false);
  const selectedRange = useMemo(() => valueToRange(value), [value]);
  const [draftRange, setDraftRange] = useState<DateRange | undefined>(selectedRange);
  const activePreset = presets.find((preset) =>
    preset.kind === "all" ? value.allTime : sameRange(value, presetValue(preset)),
  );
  const draftDateRange = valueToDateRange(draftRange ?? selectedRange);

  useEffect(() => {
    setDraftRange(selectedRange);
  }, [selectedRange]);

  const canApply = Boolean(draftRange?.from && draftRange.to);

  return (
    <div className="relative grid gap-2 text-sm text-[var(--text-secondary)]">
      <span className="font-semibold text-[var(--text-primary)]">{label}</span>
      <button
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-white/10 bg-[rgb(255_255_255_/_0.055)] px-3 text-left text-sm text-[var(--text-primary)] shadow-[inset_0_1px_0_rgb(255_255_255_/_0.08)] backdrop-blur-xl transition hover:bg-[rgb(255_255_255_/_0.075)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
          open && "border-[var(--accent)] ring-2 ring-[var(--focus-ring)]",
        )}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarDays className="shrink-0 text-[var(--accent-soft)]" size={17} />
          <span className="truncate">
            {value.allTime
              ? t.all
              : `${activePreset ? `${t[activePreset.labelKey]} - ` : ""}${rangeLabel(selectedRange, locale)}`}
          </span>
        </span>
        <ChevronDown className={cn("shrink-0 transition", open && "rotate-180")} size={16} />
      </button>

      {open ? (
        <div className="timeframe-popover absolute left-0 top-full z-40 mt-2 grid w-[min(760px,calc(100vw-32px))] gap-3 rounded-lg border border-[var(--stroke-muted)] bg-[linear-gradient(145deg,rgb(18_23_42_/_0.9),rgb(15_18_36_/_0.72)_48%,rgb(11_16_32_/_0.82))] p-3 shadow-[var(--shadow-floating)] backdrop-blur-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {presets.map((preset) => (
                <button
                  className={cn(
                    "min-h-8 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--stroke-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]",
                    (preset.kind === "all" ? value.allTime : sameRange(value, presetValue(preset))) &&
                      "border-[var(--accent-soft)] bg-[var(--accent-muted)] text-[var(--text-primary)]",
                  )}
                  key={preset.labelKey}
                  onClick={() => {
                    onChange(preset.kind === "all" ? allTimeValue() : presetValue(preset));
                    setOpen(false);
                  }}
                  type="button"
                >
                  {t[preset.labelKey]}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center">
              <button
                className="h-9 rounded-lg bg-[var(--accent)] px-3 text-sm font-semibold text-white shadow-[var(--shadow-action)] transition hover:bg-[var(--accent-strong)] disabled:opacity-45"
                disabled={!canApply}
                onClick={() => {
                  if (!draftRange?.from || !draftRange.to) {
                    return;
                  }

                  onChange({ ...rangeToValue(draftRange.from, draftRange.to), allTime: false });
                  setOpen(false);
                }}
                type="button"
              >
                {t.apply}
              </button>
            </div>
          </div>

          <div className="timeframe-date-grid grid gap-5 md:grid-cols-2">
            <DateSelectField
              label={t.startDate}
              locale={locale}
              maxDate={draftDateRange.to}
              onChange={(date) => setDraftRange(dateRangeToDraft(date, draftDateRange.to))}
              t={t}
              value={draftDateRange.from}
            />
            <DateSelectField
              label={t.endDate}
              locale={locale}
              maxDate={currentDateKey(new Date())}
              minDate={draftDateRange.from}
              onChange={(date) => setDraftRange(dateRangeToDraft(draftDateRange.from, date))}
              t={t}
              value={draftDateRange.to}
            />
          </div>

          <div className="grid gap-3">
            <DayPicker
              className="timeframe-calendar"
              disabled={{ after: new Date() }}
              mode="range"
              numberOfMonths={2}
              onSelect={setDraftRange}
              pagedNavigation
              selected={draftRange}
              showOutsideDays
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DateSelectField({
  label,
  locale,
  maxDate,
  minDate,
  onChange,
  t,
  value,
}: {
  label: string;
  locale: Locale;
  maxDate?: string;
  minDate?: string;
  onChange: (date: string) => void;
  t: Record<string, string>;
  value: string;
}) {
  const date = parseDateKey(value);
  const yearOptions = buildYearOptions(value, minDate, maxDate);
  const monthOptions = buildMonthOptions(locale);
  const dayOptions = buildDayOptions(date.getFullYear(), date.getMonth());

  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-semibold text-[var(--text-secondary)]">{label}</span>
      <div className="grid grid-cols-[0.8fr_1.15fr_0.9fr] gap-1.5">
        <DateSelect
          ariaLabel={`${label}: ${t.day}`}
          onChange={(day) => onChange(dateKeyFromParts(date.getFullYear(), date.getMonth(), Number(day)))}
          value={String(date.getDate())}
        >
          {dayOptions.map((day) => (
            <option key={day} value={day}>
              {String(day).padStart(2, "0")}
            </option>
          ))}
        </DateSelect>
        <DateSelect
          ariaLabel={`${label}: ${t.month}`}
          onChange={(month) => onChange(dateKeyFromParts(date.getFullYear(), Number(month), date.getDate()))}
          value={String(date.getMonth())}
        >
          {monthOptions.map((month) => (
            <option key={month.value} value={month.value}>
              {month.label}
            </option>
          ))}
        </DateSelect>
        <DateSelect
          ariaLabel={`${label}: ${t.year}`}
          onChange={(year) => onChange(dateKeyFromParts(Number(year), date.getMonth(), date.getDate()))}
          value={String(date.getFullYear())}
        >
          {yearOptions.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </DateSelect>
      </div>
    </div>
  );
}

function DateSelect({
  ariaLabel,
  children,
  onChange,
  value,
}: {
  ariaLabel: string;
  children: ReactNode;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
      className="h-10 min-w-0 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-2 text-sm font-semibold text-[var(--text-primary)] outline-none transition hover:border-[var(--stroke-muted)] hover:bg-[var(--surface-hover)] focus:border-[var(--accent-soft)] focus:ring-2 focus:ring-[var(--focus-ring)]"
      onChange={(event) => onChange(event.currentTarget.value)}
      value={value}
    >
      {children}
    </select>
  );
}

function valueToRange(value: TimeframeValue): DateRange {
  if (value.allTime) {
    return valueToRange(presetValue({ kind: "months", months: 3, labelKey: "last3Months" }));
  }

  return {
    from: parseDateKey(value.startDate),
    to: parseDateKey(value.endDate),
  };
}

function valueToDateRange(range: DateRange) {
  return {
    from: currentDateKey(range.from ?? new Date()),
    to: currentDateKey(range.to ?? range.from ?? new Date()),
  };
}

function rangeToValue(from: Date, to: Date): TimeframeValue {
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;

  return {
    startDate: currentDateKey(start),
    endDate: currentDateKey(end),
    granularity: "auto",
  };
}

function dateRangeToDraft(fromDate: string, toDate: string): DateRange {
  const from = parseDateKey(fromDate);
  const to = parseDateKey(toDate);

  return {
    from: from <= to ? from : to,
    to: from <= to ? to : from,
  };
}

function buildDayOptions(year: number, monthIndex: number) {
  return Array.from({ length: daysInMonth(year, monthIndex) }, (_, index) => index + 1);
}

function buildMonthOptions(locale: Locale) {
  return Array.from({ length: 12 }, (_, index) => ({
    value: String(index),
    label: new Intl.DateTimeFormat(locale, { month: "short" }).format(new Date(2026, index, 1)),
  }));
}

function buildYearOptions(value: string, minDate?: string, maxDate?: string) {
  const currentYear = new Date().getFullYear();
  const years = new Set<number>();
  const parsedValue = parseDateKey(value);

  years.add(parsedValue.getFullYear());

  if (minDate) {
    years.add(parseDateKey(minDate).getFullYear());
  }

  if (maxDate) {
    years.add(parseDateKey(maxDate).getFullYear());
  }

  for (let year = currentYear; year >= currentYear - 10; year -= 1) {
    years.add(year);
  }

  return [...years].sort((left, right) => right - left);
}

function dateKeyFromParts(year: number, monthIndex: number, day: number) {
  const clampedDay = Math.min(day, daysInMonth(year, monthIndex));

  return currentDateKey(new Date(year, monthIndex, clampedDay));
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function rangeLabel(range: DateRange, locale: Locale) {
  return `${formatDate(currentDateKey(range.from ?? new Date()), locale)} - ${formatDate(
    currentDateKey(range.to ?? new Date()),
    locale,
  )}`;
}

function currentDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function currentMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function presetValue(preset: Exclude<(typeof presets)[number], { kind: "all" }>): TimeframeValue {
  const today = new Date();
  const start =
    preset.kind === "currentMonth"
      ? new Date(today.getFullYear(), today.getMonth(), 1)
      : preset.kind === "lastMonth"
        ? new Date(today.getFullYear(), today.getMonth() - 1, 1)
        : new Date(today.getFullYear(), today.getMonth() - preset.months + 1, 1);
  const end =
    preset.kind === "lastMonth"
      ? new Date(today.getFullYear(), today.getMonth(), 0)
      : today;

  return {
    startDate: currentDateKey(start),
    endDate: currentDateKey(end),
    allTime: false,
    granularity: "auto",
  };
}

function allTimeValue(): TimeframeValue {
  const today = new Date();

  return {
    startDate: currentDateKey(today),
    endDate: currentDateKey(today),
    allTime: true,
    granularity: "auto",
  };
}

function sameRange(left: TimeframeValue, right: TimeframeValue) {
  return left.startDate === right.startDate && left.endDate === right.endDate;
}
