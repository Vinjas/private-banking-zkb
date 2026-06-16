import { useState } from "react";
import {
  BarChart3,
  CloudUpload,
  ExternalLink,
  Landmark,
  PiggyBank,
  Search,
  Tags,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  useDashboardSummary,
  useForecastProjection,
  useMonthlyCashflow,
  useSecondPillarProjection,
  useThirdPillarProjection,
  useTransactions,
  useUncategorizedSummary,
} from "../../api/queries";
import type {
  ForecastProjection,
  HouseholdMember,
  MemberScope,
  SecondPillarProjection,
  ThirdPillarProjection,
} from "../../api/types";
import { Button } from "../../components/ui/Button";
import { IconButton } from "../../components/ui/IconButton";
import { MetricCard } from "../../components/ui/MetricCard";
import { Surface } from "../../components/ui/Surface";
import { UploadDropzone } from "../../components/ui/UploadDropzone";
import { translations, type Locale } from "../../i18n/translations";
import { formatDate, formatDecimal, formatInteger, formatMoney } from "../../lib/format";
import { cn } from "../../lib/cn";

type DashboardPageProps = {
  locale: Locale;
  period: string;
  memberScope: MemberScope;
  memberId: string | null;
  memberLabel: string;
  members: HouseholdMember[];
  onForecastClick: () => void;
  onImportClick: () => void;
  onImportFile: (file: File) => void;
  onTransactionsClick: () => void;
  onWealthClick: () => void;
  importPending: boolean;
};

const secondPillarColor = "var(--pillar-second)";
const thirdPillarColor = "var(--pillar-third)";
type MonthlyCashflowRange = 6 | 12 | 24 | 36;

export function DashboardPage({
  locale,
  period,
  memberScope,
  memberId,
  memberLabel,
  members,
  onForecastClick,
  onImportClick,
  onImportFile,
  onTransactionsClick,
  onWealthClick,
  importPending,
}: DashboardPageProps) {
  const t = translations[locale];
  const [monthlyCashflowRange, setMonthlyCashflowRange] = useState<MonthlyCashflowRange>(6);
  const ownerId = memberScope === "member" ? memberId : null;
  const selectedPeriod = periodRange(period);
  const forecastHorizonMonths = 12;
  const forecastEndDate = dateKey(addMonthsClamped(parseDateKey(selectedPeriod.endDate), forecastHorizonMonths));
  const summaryQuery = useDashboardSummary({ memberScope, memberId, period });
  const monthlyQuery = useMonthlyCashflow({
    memberScope,
    memberId,
    months: monthlyCashflowRange,
    endPeriod: period,
    granularity: "month",
    incomeBasis: "actual",
  });
  const forecastQuery = useForecastProjection({
    memberScope,
    memberId,
    incomeBasis: "actual_plus_expected",
    lookbackMonths: 6,
    horizonMonths: forecastHorizonMonths,
  });
  const secondPillarQuery = useSecondPillarProjection({
    memberScope,
    memberId,
    startDate: selectedPeriod.endDate,
    endDate: forecastEndDate,
    granularity: "month",
  });
  const thirdPillarQuery = useThirdPillarProjection({
    memberScope,
    memberId,
    startDate: selectedPeriod.endDate,
    endDate: forecastEndDate,
    granularity: "month",
  });
  const transactionsQuery = useTransactions({
    limit: 5,
    memberId: ownerId,
  });
  const uncategorizedQuery = useUncategorizedSummary(5);

  const summary = summaryQuery.data;
  const monthly = monthlyQuery.data ?? [];
  const averageNetCashflow =
    monthly.length > 0
      ? monthly.reduce((sum, item) => sum + item.netCashflow, 0) / monthly.length
      : null;
  const transactions = transactionsQuery.data?.items ?? [];
  const uncategorizedTotal =
    uncategorizedQuery.data?.reduce((sum, item) => sum + item.count, 0) ?? 0;
  const cashBalance = summary?.currentCashBalance.amount ?? 0;
  const secondPillar = secondPillarQuery.data?.startValue ?? 0;
  const thirdPillar = thirdPillarQuery.data?.startValue ?? 0;
  const assets = summary?.netWorth.assets ?? 0;
  const liabilities = summary?.netWorth.liabilities ?? 0;
  const netWorth = cashBalance + secondPillar + thirdPillar + assets - liabilities;
  const monthlyChartData = monthly.map((item) => ({
    ...item,
    label: formatMonthLabel(item.period, locale),
  }));
  const wealthComponents = [
    { key: "cash", label: t.cashBalance, value: cashBalance, color: "var(--accent)" },
    { key: "secondPillar", label: t.secondPillar, value: secondPillar, color: secondPillarColor },
    { key: "thirdPillar", label: t.thirdPillar, value: thirdPillar, color: thirdPillarColor },
    { key: "assets", label: t.assets, value: assets, color: "var(--success)" },
    { key: "liabilities", label: t.liabilities, value: -liabilities, color: "var(--danger-soft)" },
  ];
  const totalProjectionComponents = buildDashboardProjectionComponents({
    forecast: forecastQuery.data ?? null,
    secondPillar: secondPillarQuery.data ?? null,
    thirdPillar: thirdPillarQuery.data ?? null,
    labels: {
      cash: t.projectedCashBalance,
      secondPillar: t.secondPillar,
      thirdPillar: t.thirdPillar,
    },
  });
  const totalProjectionChartData = totalProjectionData(totalProjectionComponents, locale);
  const totalProjectionEndPoint =
    totalProjectionChartData[totalProjectionChartData.length - 1] ?? null;

  return (
    <div className="grid gap-4">
      {summaryQuery.isError ? <ApiNotice title={t.backendUnavailable} detail={t.backendUnavailableDetail} /> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          currency="CHF"
          delta={summary ? `${t.netCashflow}: ${formatMoney(summary.cashflow.netCashflow, "CHF", locale)}` : t.loading}
          icon={<WalletCards size={18} />}
          label={t.cashBalance}
          onClick={onTransactionsClick}
          tone="cash"
          value={summary ? formatDecimal(cashBalance) : "..."}
          valueTone="cash"
        />
        <MetricCard
          currency="CHF"
          delta={
            secondPillarQuery.data
              ? `${t.monthlyPensionContribution}: ${formatMoney(secondPillarQuery.data.monthlyContribution, "CHF", locale)}`
              : t.loading
          }
          icon={<Landmark size={18} />}
          label={t.secondPillar}
          onClick={onWealthClick}
          tone="secondPillar"
          value={secondPillarQuery.data || summary ? formatDecimal(secondPillar) : "..."}
          valueTone="secondPillar"
        />
        <MetricCard
          currency="CHF"
          delta={
            thirdPillarQuery.data
              ? `${t.monthlyThirdPillarContribution}: ${formatMoney(thirdPillarQuery.data.monthlyContribution, "CHF", locale)}`
              : t.notConfigured
          }
          icon={<PiggyBank size={18} />}
          label={t.thirdPillar}
          onClick={onWealthClick}
          tone="thirdPillar"
          value={thirdPillarQuery.data ? formatDecimal(thirdPillar) : "..."}
          valueTone="thirdPillar"
        />
        <MetricCard
          currency="CHF"
          delta={summary ? `${t.liabilities}: ${formatMoney(liabilities, "CHF", locale)}` : t.loading}
          icon={<TrendingUp size={18} />}
          label={t.netWorth}
          onClick={onWealthClick}
          tone={netWorth >= 0 ? "positive" : "negative"}
          value={summary ? formatDecimal(netWorth) : "..."}
          valueTone={netWorth >= 0 ? "positive" : "negative"}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Surface className="grid gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{t.monthlyCashflow}</p>
              <p className="text-xs text-[var(--text-muted)]">{memberLabel}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3">
                <span className="text-xs font-semibold text-[var(--text-muted)]">{t.averageNetCashflow}</span>
                <strong
                  className={cn(
                    "whitespace-nowrap text-sm font-semibold tabular-nums",
                    (averageNetCashflow ?? 0) >= 0 ? "text-[var(--success)]" : "text-[var(--danger-soft)]",
                  )}
                >
                  {monthlyQuery.isLoading || averageNetCashflow === null
                    ? "..."
                    : `${formatDecimal(averageNetCashflow)} CHF`}
                </strong>
              </div>
              <label className="sr-only" htmlFor="monthly-cashflow-range">
                {t.timeframe}
              </label>
              <select
                className="h-9 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm font-semibold text-[var(--text-secondary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
                id="monthly-cashflow-range"
                onChange={(event) => setMonthlyCashflowRange(Number(event.currentTarget.value) as MonthlyCashflowRange)}
                value={monthlyCashflowRange}
              >
                <option value={6}>{t.last6Months}</option>
                <option value={12}>{t.last12Months}</option>
                <option value={24}>{t.last24Months}</option>
                <option value={36}>{t.last36Months}</option>
              </select>
              <IconButton icon={<Search size={18} />} label={t.open} onClick={onTransactionsClick} />
            </div>
          </div>
          <div className="h-80 min-w-0">
            <ResponsiveContainer height="100%" width="100%">
              <ComposedChart data={monthlyChartData} margin={{ bottom: 4, left: 0, right: 12, top: 8 }}>
                <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={56} />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                  formatter={(value: number, name: string) => [`${formatDecimal(value)} CHF`, name]}
                />
                <Bar dataKey="income" name={t.income} radius={[6, 6, 0, 0]}>
                  {monthlyChartData.map((item) => (
                    <Cell fill="rgb(34 197 94 / 0.32)" key={`income-${item.period}`} />
                  ))}
                </Bar>
                <Bar dataKey="expenses" name={t.expenses} radius={[6, 6, 0, 0]}>
                  {monthlyChartData.map((item) => (
                    <Cell fill="rgb(245 158 11 / 0.28)" key={`expenses-${item.period}`} />
                  ))}
                </Bar>
                <Line
                  dataKey="netCashflow"
                  dot={{ fill: "var(--accent)", r: 3, strokeWidth: 0 }}
                  name={t.netCashflow}
                  stroke="var(--accent)"
                  strokeWidth={2.4}
                  type="monotone"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface className="grid gap-4">
          <PanelTitle
            actionIcon={<ExternalLink size={18} />}
            actionLabel={t.open}
            detail={t.wealthCompositionDetail}
            onAction={onWealthClick}
            title={t.wealthComposition}
          />
          <div className="grid gap-2">
            {wealthComponents.map((component) => (
              <ComponentBar component={component} key={component.key} locale={locale} maxAbsValue={maxAbsValue(wealthComponents)} />
            ))}
          </div>
        </Surface>
      </div>

      <Surface className="grid gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <PanelTitle
            actionIcon={<BarChart3 size={18} />}
            actionLabel={t.openForecast}
            detail={t.totalMoneyProjectionDetail}
            onAction={onForecastClick}
            title={t.totalMoneyProjection}
          />
          <div className="rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 py-2 text-right">
            <p className="text-xs font-semibold text-[var(--text-muted)]">{t.projectedTotal}</p>
            <p className="font-display text-xl font-semibold text-[var(--success)]">
              {totalProjectionEndPoint ? formatDecimal(totalProjectionEndPoint.total) : "..."} CHF
            </p>
          </div>
        </div>
        {totalProjectionChartData.length === 0 ? (
          <EmptyRow label={t.loading} />
        ) : (
          <div className="h-44 min-w-0">
            <ResponsiveContainer height="100%" width="100%">
              <LineChart data={totalProjectionChartData} margin={{ left: 0, right: 12, top: 8 }}>
                <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={64} />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                  formatter={(value: number, name: string) => [`${formatDecimal(value)} CHF`, name]}
                  labelFormatter={(value) => String(value)}
                />
                <Line
                  connectNulls
                  dataKey="total"
                  dot={{ fill: "var(--success)", r: 3, strokeWidth: 0 }}
                  name={t.totalProjectedMoney}
                  stroke="var(--success)"
                  strokeWidth={3}
                  type="monotone"
                />
                {totalProjectionComponents.map((component) => (
                  <Line
                    connectNulls
                    dataKey={component.key}
                    dot={false}
                    key={component.key}
                    name={component.label}
                    stroke={component.color}
                    strokeDasharray="4 4"
                    strokeWidth={1.8}
                    type="monotone"
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Surface>

      <div className="grid gap-4 xl:grid-cols-[1fr_0.75fr]">
        <Surface className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--stroke-subtle)] p-4">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{t.recentTransactions}</p>
              <p className="text-xs text-[var(--text-muted)]">{t.reviewSplitTag}</p>
            </div>
            <IconButton icon={<Search size={18} />} label={t.searchTransactions} onClick={onTransactionsClick} />
          </div>
          <div className="grid">
            {transactions.length === 0 ? (
              <EmptyRow label={transactionsQuery.isLoading ? t.loading : t.noTransactions} />
            ) : (
              transactions.map((transaction, index) => (
                <div
                  className={cn(
                    "grid min-h-16 cursor-pointer grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 transition hover:bg-[var(--surface-hover)] md:grid-cols-[1.2fr_0.8fr_auto]",
                    index !== transactions.length - 1 && "border-b border-[var(--stroke-subtle)]",
                  )}
                  key={transaction.id}
                  onClick={onTransactionsClick}
                  role="button"
                  tabIndex={0}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {transaction.merchant ?? transaction.description}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {formatDate(transaction.bookingDate, locale)} - {t.owner}:{" "}
                      {transaction.splits[0]?.ownerName ?? ownerName(transaction.ownerId, members) ?? memberLabel}
                    </p>
                  </div>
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
                </div>
              ))
            )}
          </div>
        </Surface>

        <Surface tone="raised" className="grid gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{t.actionQueue}</p>
              <p className="text-xs text-[var(--text-muted)]">{memberLabel}</p>
            </div>
            <IconButton icon={<CloudUpload size={18} />} label={t.uploadCsv} onClick={onImportClick} />
          </div>
          <div className="grid gap-2">
            <ActionRow
              label={t.uncategorized}
              onClick={onImportClick}
              value={
                uncategorizedQuery.isLoading
                  ? t.loading
                  : t.pendingReviewCount.replace("{count}", formatInteger(uncategorizedTotal))
              }
            />
            <ActionRow
              label={t.thirdPillar}
              onClick={onWealthClick}
              value={thirdPillarQuery.data ? formatMoney(thirdPillar, "CHF", locale) : t.notConfigured}
            />
          </div>
          <UploadDropzone
            accept=".csv,text/csv"
            detail={t.zkbStatements}
            disabled={importPending}
            label={importPending ? t.importing : t.dropCsv}
            onFileSelected={onImportFile}
          />
          <Button disabled={importPending} variant="primary" onClick={onImportClick}>
            <CloudUpload size={18} />
            {importPending ? t.importing : t.importStatement}
          </Button>
        </Surface>
      </div>
    </div>
  );
}

function PanelTitle({
  actionIcon,
  actionLabel,
  detail,
  onAction,
  title,
}: {
  actionIcon?: React.ReactNode;
  actionLabel?: string;
  detail: string;
  onAction?: () => void;
  title: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
        <p className="text-xs text-[var(--text-muted)]">{detail}</p>
      </div>
      {onAction && actionLabel ? (
        actionIcon ? (
          <IconButton icon={actionIcon} label={actionLabel} onClick={onAction} />
        ) : (
          <Button onClick={onAction} size="sm" type="button" variant="ghost">
            {actionLabel}
          </Button>
        )
      ) : null}
    </div>
  );
}

function ApiNotice({ title, detail }: { title: string; detail: string }) {
  return (
    <Surface className="border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_8%,var(--surface-panel))]">
      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">{detail}</p>
    </Surface>
  );
}

function EmptyRow({ label }: { label: string }) {
  return <div className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">{label}</div>;
}

function ComponentBar({
  component,
  locale,
  maxAbsValue,
}: {
  component: { label: string; value: number; color: string };
  locale: Locale;
  maxAbsValue: number;
}) {
  const width = maxAbsValue > 0 ? Math.max(3, (Math.abs(component.value) / maxAbsValue) * 100) : 3;

  return (
    <div className="grid gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-3">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold text-[var(--text-primary)]">{component.label}</span>
        <span className={component.value < 0 ? "text-[var(--danger-soft)]" : "text-[var(--text-secondary)]"}>
          {formatMoney(component.value, "CHF", locale)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
        <div className="h-full rounded-full" style={{ width: `${width}%`, background: component.color }} />
      </div>
    </div>
  );
}

function ActionRow({ label, onClick, value }: { label: string; onClick: () => void; value: string }) {
  return (
    <button
      className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-left transition hover:bg-[var(--surface-hover)]"
      onClick={onClick}
      type="button"
    >
      <span className="text-sm font-semibold text-[var(--text-primary)]">{label}</span>
      <span className="text-xs text-[var(--text-muted)]">{value}</span>
    </button>
  );
}

type DashboardProjectionComponent = {
  key: string;
  label: string;
  color: string;
  points: Array<{ period: string; value: number }>;
};

type DashboardProjectionPoint = {
  period: string;
  label: string;
  total: number;
} & Record<string, string | number>;

function buildDashboardProjectionComponents({
  forecast,
  labels,
  secondPillar,
  thirdPillar,
}: {
  forecast: ForecastProjection | null;
  labels: { cash: string; secondPillar: string; thirdPillar: string };
  secondPillar: SecondPillarProjection | null;
  thirdPillar: ThirdPillarProjection | null;
}): DashboardProjectionComponent[] {
  const components: DashboardProjectionComponent[] = [];

  if (forecast) {
    components.push({
      key: "cash",
      label: labels.cash,
      color: "var(--accent)",
      points: monthlyCashProjectionPoints(forecast),
    });
  }

  if (secondPillar) {
    components.push({
      key: "secondPillar",
      label: labels.secondPillar,
      color: secondPillarColor,
      points: secondPillar.points.map((point) => ({ period: point.period, value: point.value })),
    });
  }

  if (thirdPillar) {
    components.push({
      key: "thirdPillar",
      label: labels.thirdPillar,
      color: thirdPillarColor,
      points: thirdPillar.points.map((point) => ({
        period: point.period,
        value: point.value,
      })),
    });
  }

  return components;
}

function monthlyCashProjectionPoints(forecast: ForecastProjection | null) {
  if (!forecast) return [];

  const points = [
    { period: forecast.startPeriod, value: forecast.currentBalance },
    ...forecast.points.map((point) => ({
      period: point.period,
      value: point.projectedCashBalance,
    })),
  ];
  const latestByMonth = new Map<string, number>();

  points.forEach((point) => {
    latestByMonth.set(point.period.slice(0, 7), point.value);
  });

  return [...latestByMonth.entries()].map(([period, value]) => ({ period, value }));
}

function totalProjectionData(
  components: DashboardProjectionComponent[],
  locale: Locale,
): DashboardProjectionPoint[] {
  if (components.length === 0) return [];

  const periods = [...new Set(components.flatMap((component) => component.points.map((point) => point.period)))].sort();
  const valuesByComponent = new Map(
    components.map((component) => [
      component.key,
      new Map(component.points.map((point) => [point.period, point.value])),
    ]),
  );

  return periods.map((period) => {
    const values = Object.fromEntries(
      components.map((component) => [
        component.key,
        valuesByComponent.get(component.key)?.get(period) ?? 0,
      ]),
    ) as Record<string, number>;
    const total = Object.values(values).reduce((sum, value) => sum + value, 0);

    return {
      period,
      label: formatMonthLabel(period, locale),
      ...values,
      total,
    };
  });
}

function maxAbsValue(components: Array<{ value: number }>) {
  return Math.max(1, ...components.map((component) => Math.abs(component.value)));
}

function periodRange(period: string) {
  const [year, month] = period.split("-").map(Number);
  const endDate = new Date(Date.UTC(year, month, 0));

  return {
    startDate: `${period}-01`,
    endDate: `${year}-${String(month).padStart(2, "0")}-${String(endDate.getUTCDate()).padStart(2, "0")}`,
  };
}

function addMonthsClamped(date: Date, months: number) {
  const target = new Date(date);
  const day = target.getDate();

  target.setDate(1);
  target.setMonth(target.getMonth() + months);
  target.setDate(Math.min(day, daysInMonth(target.getFullYear(), target.getMonth())));

  return target;
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function formatMonthLabel(period: string, locale: Locale) {
  const [year, month] = period.slice(0, 7).split("-").map(Number);

  return new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit" }).format(
    new Date(year, month - 1, 1),
  );
}

function ownerName(ownerId: string | null, members: HouseholdMember[]) {
  return members.find((member) => member.id === ownerId)?.displayName ?? null;
}

const chartTooltipStyle = {
  background: "var(--surface-elevated)",
  border: "1px solid var(--stroke-subtle)",
  borderRadius: 8,
  color: "var(--text-primary)",
} as const;

const chartTooltipItemStyle = {
  color: "var(--text-primary)",
} as const;

const chartTooltipLabelStyle = {
  color: "var(--text-secondary)",
} as const;
