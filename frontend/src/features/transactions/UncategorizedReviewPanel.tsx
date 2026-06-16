import { useMemo } from "react";

import { useUpdateTransactionCategory } from "../../api/mutations";
import { useCategories, useTransactions } from "../../api/queries";
import { Button } from "../../components/ui/Button";
import { Surface } from "../../components/ui/Surface";
import { translations, type Locale } from "../../i18n/translations";
import { formatDate, formatMoney } from "../../lib/format";

type UncategorizedReviewPanelProps = {
  locale: Locale;
  limit?: number;
  onOpenTransactions?: () => void;
};

export function UncategorizedReviewPanel({
  locale,
  limit = 12,
  onOpenTransactions,
}: UncategorizedReviewPanelProps) {
  const t = translations[locale];
  const updateCategoryMutation = useUpdateTransactionCategory();
  const categoriesQuery = useCategories();
  const uncategorizedQuery = useTransactions({
    limit,
    categorizationStatus: "uncategorized",
  });
  const categories = useMemo(
    () => (categoriesQuery.data ?? []).filter((category) => category.isActive),
    [categoriesQuery.data],
  );
  const transactions = uncategorizedQuery.data?.items ?? [];

  return (
    <Surface className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">{t.reviewQueue}</p>
          <p className="text-xs text-[var(--text-muted)]">{t.quickCategorization}</p>
        </div>
        {onOpenTransactions ? (
          <Button onClick={onOpenTransactions} size="sm" variant="ghost">
            {t.open}
          </Button>
        ) : null}
      </div>

      <div className="grid gap-2">
        {transactions.length === 0 ? (
          <div className="rounded-lg bg-[var(--surface-muted)] px-3 py-4 text-sm text-[var(--text-muted)]">
            {uncategorizedQuery.isLoading ? t.loading : t.noUncategorized}
          </div>
        ) : (
          transactions.map((transaction) => (
            <div className="grid gap-2 rounded-lg bg-[var(--surface-muted)] p-3" key={transaction.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {transaction.merchant ?? transaction.description}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {formatDate(transaction.bookingDate, locale)}
                  </p>
                </div>
                <strong className="whitespace-nowrap text-sm text-[var(--text-primary)]">
                  {formatMoney(transaction.amount, transaction.currency, locale)}
                </strong>
              </div>
              <select
                className="h-9 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
                defaultValue=""
                disabled={updateCategoryMutation.isPending}
                onChange={(event) => {
                  const categoryId = event.currentTarget.value;
                  if (categoryId) {
                    updateCategoryMutation.mutate({
                      transactionId: transaction.id,
                      categoryId,
                    });
                  }
                }}
              >
                <option value="">{t.selectCategory}</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          ))
        )}
      </div>
    </Surface>
  );
}
