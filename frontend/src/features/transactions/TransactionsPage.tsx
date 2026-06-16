import { useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { useDeleteTransaction, useUpdateTransactionCategory } from "../../api/mutations";
import { useCategories, useTransactions, useTransactionsSummary } from "../../api/queries";
import type { HouseholdMember, MemberScope, Transaction } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { CategoryBadge } from "../../components/ui/CategoryBadge";
import { MetricCard } from "../../components/ui/MetricCard";
import { MultiSelectDropdown } from "../../components/ui/MultiSelectDropdown";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Surface } from "../../components/ui/Surface";
import { TextField } from "../../components/ui/TextField";
import { translations, type Locale } from "../../i18n/translations";
import { formatDate, formatDecimal, formatInteger, formatMoney } from "../../lib/format";
import { cn } from "../../lib/cn";

type TransactionsPageProps = {
  locale: Locale;
  memberId: string | null;
  memberScope: MemberScope;
  members: HouseholdMember[];
};

export function TransactionsPage({ locale, memberId, memberScope, members }: TransactionsPageProps) {
  const t = translations[locale];
  const [search, setSearch] = useState("");
  const [statuses, setStatuses] = useState<string[]>([]);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [cashflowType, setCashflowType] = useState<"all" | "income" | "expense">("all");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Transaction | null>(null);
  const [page, setPage] = useState(1);
  const categoriesQuery = useCategories();
  const updateCategoryMutation = useUpdateTransactionCategory();
  const deleteTransactionMutation = useDeleteTransaction();
  const currentYear = useMemo(() => String(new Date().getFullYear()), []);
  const yearOptions = useMemo(() => buildYearOptions(), []);
  const monthOptions = useMemo(
    () => buildMonthsForYear(Number(selectedYear || currentYear), locale),
    [currentYear, locale, selectedYear],
  );
  const categories = useMemo(
    () => (categoriesQuery.data ?? []).filter((category) => category.isActive),
    [categoriesQuery.data],
  );
  const statusOptions = [
    { value: "uncategorized", label: t.uncategorized },
    { value: "auto_rule", label: t.auto },
    { value: "manual", label: t.manual },
    { value: "ai_suggested", label: t.aiSuggested },
  ];
  const filterParams = useMemo(
    () => ({
      search: search || undefined,
      memberId: memberScope === "member" ? memberId : undefined,
      categorizationStatuses: statuses.length > 0 ? statuses.join(",") : undefined,
      categoryIds: categoryIds.length > 0 ? categoryIds.join(",") : undefined,
      periods: selectedYear && selectedMonth ? `${selectedYear}-${selectedMonth}` : undefined,
      year: selectedYear && !selectedMonth ? selectedYear : undefined,
      cashflowType: cashflowType === "all" ? undefined : cashflowType,
    }),
    [cashflowType, categoryIds, memberId, memberScope, search, selectedMonth, selectedYear, statuses],
  );
  const hasActiveFilters = Object.values(filterParams).some(Boolean);
  const hasClearableFilters =
    Boolean(search) ||
    statuses.length > 0 ||
    categoryIds.length > 0 ||
    Boolean(selectedYear) ||
    Boolean(selectedMonth) ||
    cashflowType !== "all";
  const clearFilters = () => {
    setSearch("");
    setStatuses([]);
    setCategoryIds([]);
    setSelectedYear("");
    setSelectedMonth("");
    setCashflowType("all");
    setPage(1);
  };
  const query = useTransactions({
    page,
    limit: 25,
    ...filterParams,
  });
  const summaryQuery = useTransactionsSummary(filterParams, true);
  const displaySummaryMoney = (amount: number | null | undefined) => formatDecimal(amount);
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil((query.data?.total ?? 0) / (query.data?.limit ?? 25))),
    [query.data?.limit, query.data?.total],
  );
  const transactions = query.data?.items ?? [];

  return (
    <div className="grid gap-4">
      <Surface className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-[var(--text-primary)]">{t.transactions}</p>
            <p className="text-sm text-[var(--text-secondary)]">{t.transactionsPageDetail}</p>
          </div>
          <Button disabled={!hasClearableFilters} onClick={clearFilters} size="sm" variant="ghost">
            {t.clearFilters}
          </Button>
          <div className="grid w-full items-start gap-3 xl:grid-cols-[minmax(220px,1fr)_minmax(250px,1fr)_minmax(260px,0.9fr)_minmax(210px,0.7fr)_minmax(130px,0.46fr)]">
            <TextField
              label={t.search}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setPage(1);
              }}
              placeholder={t.searchPlaceholder}
              value={search}
            />
            <MultiSelectDropdown
              label={t.category}
              onChange={(values) => {
                setCategoryIds(values);
                setPage(1);
              }}
              options={categories.map((category) => ({ value: category.id, label: category.name }))}
              placeholder={t.allCategories}
              values={categoryIds}
            />
            <MonthPicker
              label={t.timeframe}
              monthOptions={monthOptions}
              onMonthChange={(value) => {
                if (value && !selectedYear) {
                  setSelectedYear(currentYear);
                }
                setSelectedMonth(value);
                setPage(1);
              }}
              onYearChange={(value) => {
                setSelectedYear(value);
                setSelectedMonth("");
                setPage(1);
              }}
              placeholder={t.allMonths}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              yearPlaceholder={t.allYears}
              yearOptions={yearOptions}
            />
            <div className="grid content-end gap-2 text-sm text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">{t.cashflowType}</span>
              <SegmentedControl
                label={t.cashflowType}
                onChange={(value) => {
                  setCashflowType(value);
                  setPage(1);
                }}
                segments={[
                  { value: "all", label: t.all },
                  { value: "income", label: t.income },
                  { value: "expense", label: t.expenses },
                ]}
                value={cashflowType}
              />
            </div>
            <MultiSelectDropdown
              label={t.status}
              onChange={(values) => {
                setStatuses(values);
                setPage(1);
              }}
              options={statusOptions}
              placeholder={t.all}
              values={statuses}
            />
          </div>
        </div>
      </Surface>

      <Surface className="grid gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">{t.filteredSummary}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {hasActiveFilters ? t.matchingTransactions : t.allTransactions} - {t.transactionsSummaryDetail}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            delta={summaryQuery.isLoading ? t.loading : undefined}
            label={t.matchingTransactions}
            value={formatInteger(summaryQuery.data?.count)}
          />
          <MetricCard
            currency="CHF"
            label={t.totalIncome}
            tone="positive"
            valueTone="positive"
            value={summaryQuery.isLoading ? "..." : displaySummaryMoney(summaryQuery.data?.income)}
          />
          <MetricCard
            currency="CHF"
            label={t.totalExpenses}
            tone="warning"
            valueTone="warning"
            value={summaryQuery.isLoading ? "..." : displaySummaryMoney(summaryQuery.data?.expenses)}
          />
          <MetricCard
            currency="CHF"
            label={t.netTotal}
            tone={(summaryQuery.data?.net ?? 0) >= 0 ? "positive" : "negative"}
            valueTone={(summaryQuery.data?.net ?? 0) >= 0 ? "positive" : "negative"}
            value={summaryQuery.isLoading ? "..." : displaySummaryMoney(summaryQuery.data?.net)}
          />
        </div>
      </Surface>

      <Surface className="overflow-hidden p-0">
        <div className="hidden min-h-11 grid-cols-[110px_1fr_170px_140px_88px_140px_40px] items-center gap-3 border-b border-[var(--stroke-subtle)] px-4 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] md:grid">
          <span>{t.date}</span>
          <span>{t.description}</span>
          <span>{t.category}</span>
          <span>{t.member}</span>
          <span>{t.status}</span>
          <span className="text-right">{t.amount}</span>
        </div>
        <div className="grid">
          {transactions.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">
              {query.isLoading ? t.loading : t.noTransactions}
            </div>
          ) : (
            transactions.map((transaction) => (
              <div
                className="grid min-h-16 grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-[var(--stroke-subtle)] px-4 py-3 last:border-b-0 md:grid-cols-[110px_1fr_170px_140px_88px_140px_40px]"
                key={transaction.id}
              >
                <span className="hidden text-sm text-[var(--text-muted)] md:block">
                  {formatDate(transaction.bookingDate, locale)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {transaction.merchant ?? transaction.description}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] md:hidden">
                    {formatDate(transaction.bookingDate, locale)} - {memberName(transactionMemberId(transaction), members, t)} -{" "}
                    {transaction.categoryName ?? t.uncategorized}
                  </p>
                </div>
                <CategoryCell
                  categories={categories}
                  editing={editingCategoryId === transaction.id}
                  locale={locale}
                  onEditDone={() => setEditingCategoryId(null)}
                  onUpdate={(categoryId) =>
                    updateCategoryMutation.mutate(
                      { transactionId: transaction.id, categoryId },
                      { onSuccess: () => setEditingCategoryId(null) },
                    )
                  }
                  t={t}
                  transaction={transaction}
                />
                <div className="hidden min-w-0 md:block">
                  <MemberBadge memberId={transactionMemberId(transaction)} members={members} t={t} />
                </div>
                <span
                  className={cn(
                    "hidden w-fit rounded-full px-2.5 py-1 text-xs font-medium md:inline-flex",
                    transaction.categorizationStatus === "uncategorized"
                      ? "bg-[color-mix(in_srgb,var(--danger)_14%,var(--surface-muted))] text-[var(--danger-soft)]"
                      : "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
                  )}
                >
                  {statusLabel(transaction.categorizationStatus, t)}
                </span>
                <strong
                  className={cn(
                    "justify-self-end whitespace-nowrap text-sm",
                    transaction.amount > 0 ? "text-[var(--success)]" : "text-[var(--text-primary)]",
                  )}
                >
                  {formatMoney(transaction.amount, transaction.currency, locale, {
                    signDisplay: "exceptZero",
                  })}
                </strong>
                <RowMenu
                  disabled={deleteTransactionMutation.isPending}
                  onDelete={() => setDeleteCandidate(transaction)}
                  onEdit={() => setEditingCategoryId(transaction.id)}
                  t={t}
                />
              </div>
            ))
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[var(--stroke-subtle)] px-4 py-3">
          <p className="text-sm text-[var(--text-muted)]">
            {t.page} {page} / {totalPages}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <label className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)]">
              <span className="hidden sm:inline">{t.goToPage}</span>
              <input
                aria-label={t.goToPage}
                className="h-8 w-20 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-2 text-center text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
                max={totalPages}
                min={1}
                onChange={(event) => {
                  const nextPage = Number(event.currentTarget.value);
                  if (!Number.isInteger(nextPage)) return;
                  setPage(Math.min(totalPages, Math.max(1, nextPage)));
                }}
                type="number"
                value={page}
              />
            </label>
            <Button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} size="sm">
              {t.previous}
            </Button>
            <Button disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} size="sm">
              {t.next}
            </Button>
          </div>
        </div>
      </Surface>
      <ConfirmDeleteDialog
        deleting={deleteTransactionMutation.isPending}
        locale={locale}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!deleteCandidate) return;
          deleteTransactionMutation.mutate(deleteCandidate.id, {
            onSuccess: () => setDeleteCandidate(null),
          });
        }}
        open={Boolean(deleteCandidate)}
        t={t}
        transaction={deleteCandidate}
      />
    </div>
  );
}

function statusLabel(status: string, t: Record<string, string>) {
  if (status === "uncategorized") return t.uncategorized;
  if (status === "auto_rule") return t.auto;
  if (status === "manual") return t.manual;
  if (status === "ai_suggested") return t.aiSuggested;
  return status;
}

function CategoryCell({
  categories,
  editing,
  onEditDone,
  onUpdate,
  t,
  transaction,
}: {
  categories: Array<{ id: string; name: string; color: string | null; icon: string | null }>;
  editing: boolean;
  locale: Locale;
  onEditDone: () => void;
  onUpdate: (categoryId: string | null) => void;
  t: Record<string, string>;
  transaction: Transaction;
}) {
  const shouldEdit = editing || transaction.categorizationStatus === "uncategorized";

  if (shouldEdit) {
    return (
      <div className="hidden min-w-0 md:block">
        <select
          className="h-9 w-full rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
          onBlur={onEditDone}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (value) {
              onUpdate(value);
            }
          }}
          value={transaction.categoryId ?? ""}
        >
          <option value="">{t.selectCategory}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="hidden min-w-0 md:block">
      <CategoryBadge
        color={transaction.categoryColor}
        icon={transaction.categoryIcon}
        name={transaction.categoryName ?? t.uncategorized}
      />
    </div>
  );
}

function MemberBadge({
  memberId,
  members,
  t,
}: {
  memberId: string | null;
  members: HouseholdMember[];
  t: Record<string, string>;
}) {
  const member = members.find((item) => item.id === memberId) ?? null;
  const color = member?.badgeColor ?? fallbackMemberColor(member);

  return (
    <span
      className="inline-flex max-w-full items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold"
      style={{
        backgroundColor: `${color}24`,
        borderColor: `${color}66`,
        color,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span className="truncate">{member?.displayName ?? t.household}</span>
    </span>
  );
}

function transactionMemberId(transaction: Transaction) {
  return transaction.splits[0]?.ownerId ?? transaction.ownerId;
}

function memberName(memberId: string | null, members: HouseholdMember[], t: Record<string, string>) {
  return members.find((member) => member.id === memberId)?.displayName ?? t.household;
}

function fallbackMemberColor(member: HouseholdMember | null) {
  if (!member) return "#60a5fa";
  const role = member.role.toLowerCase();
  const isPartner = role.includes("partner") || role.includes("spouse");

  return isPartner ? "#f472b6" : "#60a5fa";
}

function RowMenu({
  disabled,
  onDelete,
  onEdit,
  t,
}: {
  disabled: boolean;
  onDelete: () => void;
  onEdit: () => void;
  t: Record<string, string>;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label={t.actions}
          className="grid h-9 w-9 place-items-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          type="button"
        >
          <MoreHorizontal size={18} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="z-50 grid min-w-44 gap-1 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-elevated)] p-2 shadow-[var(--shadow-floating)]"
          sideOffset={8}
        >
          <DropdownMenu.Item
            className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-[var(--text-secondary)] outline-none hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            onSelect={onEdit}
          >
            <Pencil size={15} />
            {t.edit}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-[var(--danger-soft)] outline-none hover:bg-[color-mix(in_srgb,var(--danger)_14%,var(--surface-hover))]"
            disabled={disabled}
            onSelect={onDelete}
          >
            <Trash2 size={15} />
            {t.delete}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function ConfirmDeleteDialog({
  deleting,
  locale,
  onCancel,
  onConfirm,
  open,
  t,
  transaction,
}: {
  deleting: boolean;
  locale: Locale;
  onCancel: () => void;
  onConfirm: () => void;
  open: boolean;
  t: Record<string, string>;
  transaction: Transaction | null;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(value) => (!value ? onCancel() : undefined)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 grid w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-floating)]">
          <div className="grid gap-2">
            <Dialog.Title className="text-lg font-semibold text-[var(--text-primary)]">
              {t.deleteTransaction}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-[var(--text-secondary)]">
              {t.deleteTransactionConfirm}
            </Dialog.Description>
          </div>
          {transaction ? (
            <div className="rounded-lg bg-[var(--surface-muted)] p-3">
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                {transaction.merchant ?? transaction.description}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {formatDate(transaction.bookingDate, locale)} -{" "}
                {formatMoney(transaction.amount, transaction.currency, locale)}
              </p>
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button disabled={deleting} onClick={onCancel} variant="secondary">
              {t.cancel}
            </Button>
            <Button disabled={deleting} onClick={onConfirm} variant="danger">
              {deleting ? t.deleting : t.delete}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function buildYearOptions() {
  const now = new Date();
  const currentYear = now.getFullYear();

  return Array.from({ length: 6 }, (_, index) => String(currentYear - index));
}

function buildMonthsForYear(year: number, locale: Locale) {
  const now = new Date();
  const lastMonth = year === now.getFullYear() ? now.getMonth() + 1 : 12;

  return Array.from({ length: lastMonth }, (_, index) => {
    const month = index + 1;
    const date = new Date(year, index, 1);

    return {
      value: `${year}-${String(month).padStart(2, "0")}`,
      monthValue: String(month).padStart(2, "0"),
      label: new Intl.DateTimeFormat(locale, {
        month: "long",
      }).format(date),
    };
  });
}

function MonthPicker({
  label,
  monthOptions,
  onMonthChange,
  onYearChange,
  placeholder,
  selectedMonth,
  selectedYear,
  yearPlaceholder,
  yearOptions,
}: {
  label: string;
  monthOptions: Array<{ value: string; label: string; monthValue: string }>;
  onMonthChange: (value: string) => void;
  onYearChange: (value: string) => void;
  placeholder: string;
  selectedMonth: string;
  selectedYear: string;
  yearPlaceholder: string;
  yearOptions: string[];
}) {
  return (
    <div className="grid gap-2 text-sm text-[var(--text-secondary)]">
      <span className="font-semibold text-[var(--text-primary)]">{label}</span>
      <div className="grid grid-cols-[0.8fr_1.2fr] gap-2">
        <select
          className="h-11 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
          onChange={(event) => onYearChange(event.currentTarget.value)}
          value={selectedYear}
        >
          <option value="">{yearPlaceholder}</option>
          {yearOptions.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        <select
          className="h-11 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
          onChange={(event) => onMonthChange(event.currentTarget.value)}
          value={selectedMonth}
        >
          <option value="">{placeholder}</option>
          {monthOptions.map((month) => (
            <option key={month.value} value={month.monthValue}>
              {month.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
