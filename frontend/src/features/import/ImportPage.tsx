import { CheckCircle2, CloudUpload, CopyX, Tags, WalletCards } from "lucide-react";

import type { ImportedTransactionPreview, ImportSummary } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { MetricCard } from "../../components/ui/MetricCard";
import { Surface } from "../../components/ui/Surface";
import { UploadDropzone } from "../../components/ui/UploadDropzone";
import { translations, type Locale } from "../../i18n/translations";
import { formatDate, formatInteger, formatMoney } from "../../lib/format";
import { UncategorizedReviewPanel } from "../transactions/UncategorizedReviewPanel";

type ImportPageProps = {
  locale: Locale;
  onReviewTransactions: () => void;
  selectedFileName: string | null;
  importSummary: ImportSummary | null;
  importPending: boolean;
  importErrorMessage: string | null;
  onFileSelected: (file: File) => void;
};

export function ImportPage({
  locale,
  onReviewTransactions,
  selectedFileName,
  importSummary,
  importPending,
  importErrorMessage,
  onFileSelected,
}: ImportPageProps) {
  const t = translations[locale];
  const summary = importSummary;

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="grid content-start gap-4">
        <Surface tone="raised" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-semibold text-[var(--text-primary)]">{t.zkbImport}</p>
              <p className="text-sm text-[var(--text-secondary)]">{t.importPageDetail}</p>
            </div>
            <Button disabled={importPending} variant="secondary">
              <CloudUpload size={18} />
              {importPending ? t.importing : t.uploadCsv}
            </Button>
          </div>
          <UploadDropzone
            accept=".csv,text/csv"
            detail={selectedFileName ?? t.zkbStatements}
            disabled={importPending}
            label={importPending ? t.importing : t.dropCsv}
            onFileSelected={onFileSelected}
          />
          {importErrorMessage ? (
            <p className="rounded-lg bg-[color-mix(in_srgb,var(--danger)_12%,var(--surface-muted))] px-3 py-2 text-sm text-[var(--danger-soft)]">
              {importErrorMessage}
            </p>
          ) : null}
        </Surface>

        {summary ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <MetricCard
                icon={<WalletCards size={18} />}
                label={t.rowsProcessed}
                value={formatInteger(summary.rowsProcessed)}
              />
              <MetricCard
                icon={<CheckCircle2 size={18} />}
                label={t.created}
                tone="positive"
                value={formatInteger(summary.transactionsCreated)}
              />
              <MetricCard
                icon={<CopyX size={18} />}
                label={t.duplicates}
                tone={summary.duplicatesSkipped > 0 ? "warning" : "positive"}
                value={formatInteger(summary.duplicatesSkipped)}
              />
              <MetricCard
                icon={<Tags size={18} />}
                label={t.autoCategorized}
                tone="positive"
                value={formatInteger(summary.autoCategorized)}
              />
              <MetricCard
                icon={<Tags size={18} />}
                label={t.uncategorized}
                tone={summary.uncategorized > 0 ? "negative" : "positive"}
                value={formatInteger(summary.uncategorized)}
              />
            </div>

            <ImportResultTable
              emptyLabel={t.noDuplicates}
              items={summary.duplicateTransactions}
              locale={locale}
              title={t.duplicateTransactions}
            />
          </>
        ) : null}
      </section>

      <aside className="grid content-start gap-4">
        <UncategorizedReviewPanel locale={locale} onOpenTransactions={onReviewTransactions} />
      </aside>
    </div>
  );
}

function ImportResultTable({
  emptyLabel,
  items,
  locale,
  title,
}: {
  emptyLabel: string;
  items: ImportedTransactionPreview[];
  locale: Locale;
  title: string;
}) {
  return (
    <Surface className="overflow-hidden p-0">
      <div className="border-b border-[var(--stroke-subtle)] p-4">
        <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      </div>
      <div className="grid">
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">{emptyLabel}</div>
        ) : (
          items.map((item, index) => (
            <div
              className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-3 border-b border-[var(--stroke-subtle)] px-4 py-3 last:border-b-0 md:grid-cols-[120px_1fr_auto]"
              key={`${item.bookingDate}-${item.amountMinor}-${index}`}
            >
              <span className="hidden text-xs text-[var(--text-muted)] md:block">
                {formatDate(item.bookingDate, locale)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                  {item.merchant ?? item.description}
                </p>
                <p className="text-xs text-[var(--text-muted)] md:hidden">
                  {formatDate(item.bookingDate, locale)}
                </p>
              </div>
              <strong className="whitespace-nowrap text-sm text-[var(--text-primary)]">
                {formatMoney(item.amount, item.currency, locale)}
              </strong>
            </div>
          ))
        )}
      </div>
    </Surface>
  );
}
