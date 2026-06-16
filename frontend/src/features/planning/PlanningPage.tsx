import { useEffect, useState, type FormEvent } from "react";
import { BarChart3, CalendarClock, Pencil, Plus, ReceiptText, Save, Target, Trash2, TrendingUp, X } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  useBudgetProgress,
  useCategorySpending,
  useCategoryTrend,
  useFixedCommitments,
  useForecastProjection,
  useLargeExpenses,
  useManualSpecialPayments,
  useMonthlyCashflow,
  useExpectedIncomeSetup,
  useSavingsConsistency,
  useSecondPillarProjection,
  useSecondPillarSetup,
  useThirdPillarContributions,
  useThirdPillarProjection,
  useThirdPillarSetup,
} from "../../api/queries";
import {
  useCreateManualSpecialPayment,
  useCreateThirdPillarContribution,
  useDeleteManualSpecialPayment,
  useDeleteThirdPillarContribution,
  useSaveExpectedIncomeSetup,
  useSaveSecondPillarSetup,
  useSaveThirdPillarSetup,
  useUpdateManualSpecialPayment,
} from "../../api/mutations";
import type {
  ForecastProjection,
  MemberScope,
  SecondPillarProjection,
  ThirdPillarContribution,
  ThirdPillarProjection,
  ThirdPillarSetup,
} from "../../api/types";
import { Button } from "../../components/ui/Button";
import { CategoryBadge } from "../../components/ui/CategoryBadge";
import { MetricCard } from "../../components/ui/MetricCard";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Surface } from "../../components/ui/Surface";
import { TextField } from "../../components/ui/TextField";
import { TimeframePicker, type TimeframeValue } from "../../components/ui/TimeframePicker";
import { translations, type Locale } from "../../i18n/translations";
import { currentPeriodKey, formatDate, formatDecimal, formatInteger } from "../../lib/format";

type PlanningPageProps = {
  initialView?: AnalyticsView;
  locale: Locale;
  memberScope: MemberScope;
  memberId: string | null;
};

type AnalyticsView = "overview" | "spending" | "savings" | "forecast";
type ForecastTimeframe = "year_end" | "3" | "6" | "12" | "24" | "36" | "48" | "60";
type ExpectedIncomeForm = {
  monthlySalaryNet: string;
  monthlySalaryPaymentDay: string;
  thirteenthSalaryNet: string;
  thirteenthPaymentMonth: string;
  bonusAnnualBaseNet: string;
  bonusPercent: string;
  bonusFixedNet: string;
  bonusPaymentMonth: string;
  startDate: string;
};

type SpecialPaymentForm = {
  id: string | null;
  name: string;
  expectedDate: string;
  amount: string;
  notes: string;
};
type SecondPillarForm = {
  certificateDate: string;
  statementDate: string;
  capitalStartDate: string;
  savingsCapitalStart: string;
  savingsCapitalTotal: string;
  savingsCapitalLob: string;
  annualSavingsContribution: string;
  annualInterest: string;
  maximumPurchase: string;
  annualSalary: string;
  insuredSalary: string;
  employeeMonthlyContribution: string;
  employerMonthlyContribution: string;
  expectedAnnualInterestRate: string;
};
type ThirdPillarForm = {
  statementDate: string;
  contributionStartDate: string;
  currentCapital: string;
  monthlyContribution: string;
  contributionDay: string;
  annualContributionLimit: string;
  expectedAnnualInterestRate: string;
};
type ThirdPillarContributionForm = {
  contributionDate: string;
  amount: string;
  notes: string;
};

const secondPillarColor = "var(--pillar-second)";
const thirdPillarColor = "var(--pillar-third)";

export function PlanningPage({ initialView = "overview", locale, memberScope, memberId }: PlanningPageProps) {
  const t = translations[locale];
  const [timeframe, setTimeframe] = useState<TimeframeValue>(defaultTimeframe());
  const [categoryLimit, setCategoryLimit] = useState(8);
  const [analyticsView, setAnalyticsView] = useState<AnalyticsView>(initialView);
  const [forecastTimeframe, setForecastTimeframe] = useState<ForecastTimeframe>("12");
  const expectedOwnerId = memberScope === "member" ? memberId : null;
  const [expectedIncomeForm, setExpectedIncomeForm] = useState<ExpectedIncomeForm>(() => defaultExpectedIncomeForm());
  const [specialPaymentForm, setSpecialPaymentForm] = useState<SpecialPaymentForm>(() => defaultSpecialPaymentForm());
  const [secondPillarForm, setSecondPillarForm] = useState<SecondPillarForm>(() => defaultSecondPillarForm());
  const [thirdPillarForm, setThirdPillarForm] = useState<ThirdPillarForm>(() => defaultThirdPillarForm());
  const [thirdPillarContributionForm, setThirdPillarContributionForm] = useState<ThirdPillarContributionForm>(() =>
    defaultThirdPillarContributionForm(),
  );
  const analyticsParams = {
    memberScope,
    memberId,
    ...timeframe,
    incomeBasis: "actual" as const,
  };
  const forecastHorizonMonths = forecastTimeframe === "year_end" ? undefined : Number(forecastTimeframe);
  const forecastEndDate = forecastTimeframe === "year_end" ? currentYearEndDate() : undefined;
  const forecastParams = {
    memberScope,
    memberId,
    incomeBasis: "actual_plus_expected" as const,
    lookbackMonths: 6,
    horizonMonths: forecastHorizonMonths,
    endDate: forecastEndDate,
  };
  const monthlyQuery = useMonthlyCashflow(analyticsParams);
  const categoryQuery = useCategorySpending({ ...analyticsParams, limit: categoryLimit });
  const fixedCommitmentsQuery = useFixedCommitments(analyticsParams);
  const categoryTrendQuery = useCategoryTrend({ ...analyticsParams, limit: 6 });
  const largeExpensesQuery = useLargeExpenses({ ...analyticsParams, limit: 10 });
  const savingsConsistencyQuery = useSavingsConsistency(analyticsParams);
  const budgetPeriod = currentPeriodKey(parseDateKey(timeframe.endDate));
  const budgetQuery = useBudgetProgress({ memberScope, memberId, period: budgetPeriod });
  const forecastQuery = useForecastProjection(forecastParams);
  const secondPillarForecastStart = forecastQuery.data?.today ?? dateKey(new Date());
  const secondPillarForecastEnd =
    forecastTimeframe === "year_end"
      ? currentYearEndDate()
      : dateKey(addMonthsClamped(parseDateKey(secondPillarForecastStart), forecastHorizonMonths ?? 12));
  const secondPillarForecastParams = {
    memberScope,
    memberId,
    startDate: secondPillarForecastStart,
    endDate: secondPillarForecastEnd,
    granularity: "month" as const,
  };
  const expectedIncomeQuery = useExpectedIncomeSetup(expectedOwnerId);
  const manualSpecialPaymentsQuery = useManualSpecialPayments(expectedOwnerId);
  const secondPillarQuery = useSecondPillarSetup(expectedOwnerId);
  const thirdPillarQuery = useThirdPillarSetup(expectedOwnerId);
  const thirdPillarContributionsQuery = useThirdPillarContributions(expectedOwnerId);
  const secondPillarProjectionQuery = useSecondPillarProjection(analyticsParams);
  const thirdPillarProjectionQuery = useThirdPillarProjection(analyticsParams);
  const secondPillarForecastQuery = useSecondPillarProjection(secondPillarForecastParams);
  const thirdPillarForecastQuery = useThirdPillarProjection(secondPillarForecastParams);
  const saveExpectedIncome = useSaveExpectedIncomeSetup();
  const saveSecondPillar = useSaveSecondPillarSetup();
  const saveThirdPillar = useSaveThirdPillarSetup();
  const createThirdPillarContribution = useCreateThirdPillarContribution();
  const deleteThirdPillarContribution = useDeleteThirdPillarContribution();
  const createSpecialPayment = useCreateManualSpecialPayment();
  const updateSpecialPayment = useUpdateManualSpecialPayment();
  const deleteSpecialPayment = useDeleteManualSpecialPayment();
  const monthly = monthlyQuery.data ?? [];
  const categories = categoryQuery.data ?? [];
  const fixedCommitments = fixedCommitmentsQuery.data ?? null;
  const categoryTrend = categoryTrendQuery.data ?? null;
  const largeExpenses = largeExpensesQuery.data ?? [];
  const savingsConsistency = savingsConsistencyQuery.data ?? null;
  const budgets = budgetQuery.data ?? [];
  const forecastProjection = forecastQuery.data ?? null;
  const thirdPillarContributions = thirdPillarContributionsQuery.data ?? [];
  const chartData = monthly.map((item) => ({
    ...item,
    label: formatPeriodLabel(item.period, locale),
  }));
  const overviewSummary = summarizeOverview(monthly);
  const projectionChartData = forecastProjection
    ? forecastChartData(forecastProjection, locale)
    : [];
  const secondPillarChartData = secondPillarProjectionQuery.data
    ? secondPillarProjectionQuery.data.points.map((point) => ({
        ...point,
        label: formatPeriodLabel(point.period, locale),
      }))
    : [];
  const secondPillarForecastChartData = secondPillarForecastQuery.data
    ? secondPillarForecastQuery.data.points.map((point) => ({
        ...point,
        label: formatForecastPeriodLabel(point.period, locale),
      }))
    : [];
  const secondPillarForecastEndPoint =
    secondPillarForecastQuery.data?.points[secondPillarForecastQuery.data.points.length - 1] ?? null;
  const thirdPillarChartData = thirdPillarProjectionQuery.data
    ? thirdPillarProjectionQuery.data.points.map((point) => ({
        ...point,
        label: formatPeriodLabel(point.period, locale),
      }))
    : [];
  const thirdPillarForecastChartData = thirdPillarForecastQuery.data
    ? thirdPillarForecastQuery.data.points.map((point) => ({
        ...point,
        label: formatForecastPeriodLabel(point.period, locale),
      }))
    : [];
  const thirdPillarForecastEndPoint =
    thirdPillarForecastQuery.data?.points[thirdPillarForecastQuery.data.points.length - 1] ?? null;
  const thirdPillarAnnualSummary = summarizeThirdPillarAnnualContributions({
    contributions: thirdPillarContributions,
    setup: thirdPillarQuery.data ?? null,
    year: new Date().getFullYear(),
  });
  const totalProjectionComponents = buildTotalProjectionComponents({
    forecast: forecastProjection,
    secondPillar: secondPillarForecastQuery.data ?? null,
    thirdPillar: thirdPillarForecastQuery.data ?? null,
    labels: {
      cash: t.projectedCashBalance,
      secondPillar: t.secondPillar,
      thirdPillar: t.thirdPillar,
    },
  });
  const totalProjectionChartData = totalProjectionData(totalProjectionComponents, locale);
  const totalProjectionStartPoint = totalProjectionChartData[0] ?? null;
  const totalProjectionEndPoint =
    totalProjectionChartData[totalProjectionChartData.length - 1] ?? null;
  const projectedEndPoint =
    forecastProjection?.points[forecastProjection.points.length - 1] ?? null;
  const nextSpecialPayment = forecastProjection
    ? forecastProjection.points.find((point) => point.expectedPayment > 0)
    : null;
  const specialPayments = forecastProjection
    ? forecastProjection.points.flatMap((point) =>
        point.expectedPayments.length > 0
          ? point.expectedPayments
          : point.expectedPayment > 0
            ? [{
                id: point.period,
                type: "expected_payment",
                name: t.specialPayment,
                expectedDate: point.period,
                amountMinor: point.expectedPaymentMinor,
                amount: point.expectedPayment,
                currency: "CHF",
                sourceType: "forecast",
                notes: null,
                editable: false,
              }]
            : [],
      )
    : [];

  useEffect(() => {
    if (expectedIncomeQuery.data === undefined) return;
    if (expectedIncomeQuery.data === null) {
      setExpectedIncomeForm(defaultExpectedIncomeForm());
      return;
    }

    setExpectedIncomeForm({
      monthlySalaryNet: String(expectedIncomeQuery.data.monthlySalaryNet ?? ""),
      monthlySalaryPaymentDay: String(expectedIncomeQuery.data.monthlySalaryPaymentDay ?? 25),
      thirteenthSalaryNet: String(expectedIncomeQuery.data.thirteenthSalaryNet ?? ""),
      thirteenthPaymentMonth: String(expectedIncomeQuery.data.thirteenthPaymentMonth ?? 12),
      bonusAnnualBaseNet: String(expectedIncomeQuery.data.bonusAnnualBaseNet ?? ""),
      bonusPercent: String(expectedIncomeQuery.data.bonusPercent ?? 7),
      bonusFixedNet: String(expectedIncomeQuery.data.bonusFixedNet ?? 2000),
      bonusPaymentMonth: String(expectedIncomeQuery.data.bonusPaymentMonth ?? 3),
      startDate: expectedIncomeQuery.data.startDate ?? `${new Date().getFullYear()}-01-01`,
    });
  }, [expectedIncomeQuery.data]);

  useEffect(() => {
    if (secondPillarQuery.data === undefined) return;
    if (secondPillarQuery.data === null) {
      setSecondPillarForm(defaultSecondPillarForm());
      return;
    }

    setSecondPillarForm({
      certificateDate: secondPillarQuery.data.certificateDate,
      statementDate: secondPillarQuery.data.statementDate,
      capitalStartDate: secondPillarQuery.data.capitalStartDate,
      savingsCapitalStart: String(secondPillarQuery.data.savingsCapitalStart ?? ""),
      savingsCapitalTotal: String(secondPillarQuery.data.savingsCapitalTotal ?? ""),
      savingsCapitalLob: String(secondPillarQuery.data.savingsCapitalLob ?? ""),
      annualSavingsContribution: String(secondPillarQuery.data.annualSavingsContribution ?? ""),
      annualInterest: String(secondPillarQuery.data.annualInterest ?? ""),
      maximumPurchase: String(secondPillarQuery.data.maximumPurchase ?? ""),
      annualSalary: String(secondPillarQuery.data.annualSalary ?? ""),
      insuredSalary: String(secondPillarQuery.data.insuredSalary ?? ""),
      employeeMonthlyContribution: String(secondPillarQuery.data.employeeMonthlyContribution ?? ""),
      employerMonthlyContribution: String(secondPillarQuery.data.employerMonthlyContribution ?? ""),
      expectedAnnualInterestRate: String(secondPillarQuery.data.expectedAnnualInterestRate ?? 2.5),
    });
  }, [secondPillarQuery.data]);

  useEffect(() => {
    if (thirdPillarQuery.data === undefined) return;
    if (thirdPillarQuery.data === null) {
      setThirdPillarForm(defaultThirdPillarForm());
      return;
    }

    setThirdPillarForm({
      statementDate: thirdPillarQuery.data.statementDate,
      contributionStartDate: thirdPillarQuery.data.contributionStartDate,
      currentCapital: String(thirdPillarQuery.data.currentCapital ?? ""),
      monthlyContribution: String(thirdPillarQuery.data.monthlyContribution ?? ""),
      contributionDay: String(thirdPillarQuery.data.contributionDay ?? 25),
      annualContributionLimit: String(thirdPillarQuery.data.annualContributionLimit ?? ""),
      expectedAnnualInterestRate: String(thirdPillarQuery.data.expectedAnnualInterestRate ?? 2),
    });
  }, [thirdPillarQuery.data]);

  const updateExpectedIncomeForm = (field: keyof ExpectedIncomeForm, value: string) => {
    setExpectedIncomeForm((current) => ({ ...current, [field]: value }));
  };

  const updateSpecialPaymentForm = (field: keyof SpecialPaymentForm, value: string) => {
    setSpecialPaymentForm((current) => ({ ...current, [field]: value }));
  };

  const updateSecondPillarForm = (field: keyof SecondPillarForm, value: string) => {
    setSecondPillarForm((current) => ({ ...current, [field]: value }));
  };

  const updateThirdPillarForm = (field: keyof ThirdPillarForm, value: string) => {
    setThirdPillarForm((current) => ({ ...current, [field]: value }));
  };

  const updateThirdPillarContributionForm = (field: keyof ThirdPillarContributionForm, value: string) => {
    setThirdPillarContributionForm((current) => ({ ...current, [field]: value }));
  };

  const handleExpectedIncomeSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveExpectedIncome.mutate({
      ownerId: expectedOwnerId,
      currency: "CHF",
      startDate: expectedIncomeForm.startDate,
      monthlySalaryNet: parseFormNumber(expectedIncomeForm.monthlySalaryNet),
      monthlySalaryPaymentDay: parseFormInteger(expectedIncomeForm.monthlySalaryPaymentDay),
      thirteenthSalaryNet: parseFormNumber(expectedIncomeForm.thirteenthSalaryNet),
      thirteenthPaymentMonth: parseFormInteger(expectedIncomeForm.thirteenthPaymentMonth),
      bonusAnnualBaseNet: parseFormNumber(expectedIncomeForm.bonusAnnualBaseNet),
      bonusPercent: parseFormNumber(expectedIncomeForm.bonusPercent),
      bonusFixedNet: parseFormNumber(expectedIncomeForm.bonusFixedNet),
      bonusPaymentMonth: parseFormInteger(expectedIncomeForm.bonusPaymentMonth),
    });
  };

  const handleSpecialPaymentSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = {
      ownerId: expectedOwnerId,
      currency: "CHF",
      name: specialPaymentForm.name,
      expectedDate: specialPaymentForm.expectedDate,
      amount: parseFormNumber(specialPaymentForm.amount),
      notes: specialPaymentForm.notes || null,
    };

    if (specialPaymentForm.id) {
      updateSpecialPayment.mutate(
        { id: specialPaymentForm.id, body },
        { onSuccess: () => setSpecialPaymentForm(defaultSpecialPaymentForm()) },
      );
      return;
    }

    createSpecialPayment.mutate(body, {
      onSuccess: () => setSpecialPaymentForm(defaultSpecialPaymentForm()),
    });
  };

  const handleSecondPillarSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveSecondPillar.mutate({
      ownerId: expectedOwnerId,
      currency: "CHF",
      certificateDate: secondPillarForm.certificateDate,
      statementDate: secondPillarForm.statementDate,
      capitalStartDate: secondPillarForm.capitalStartDate,
      savingsCapitalStart: parseFormNumber(secondPillarForm.savingsCapitalStart),
      savingsCapitalTotal: parseFormNumber(secondPillarForm.savingsCapitalTotal),
      savingsCapitalLob: parseOptionalFormNumber(secondPillarForm.savingsCapitalLob),
      annualSavingsContribution: parseFormNumber(secondPillarForm.annualSavingsContribution),
      annualInterest: parseOptionalFormNumber(secondPillarForm.annualInterest),
      maximumPurchase: parseOptionalFormNumber(secondPillarForm.maximumPurchase),
      annualSalary: parseOptionalFormNumber(secondPillarForm.annualSalary),
      insuredSalary: parseOptionalFormNumber(secondPillarForm.insuredSalary),
      employeeMonthlyContribution: parseOptionalFormNumber(secondPillarForm.employeeMonthlyContribution),
      employerMonthlyContribution: parseOptionalFormNumber(secondPillarForm.employerMonthlyContribution),
      expectedAnnualInterestRate: parseOptionalFormNumber(secondPillarForm.expectedAnnualInterestRate),
    });
  };

  const handleThirdPillarSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveThirdPillar.mutate({
      ownerId: expectedOwnerId,
      currency: "CHF",
      statementDate: thirdPillarForm.statementDate,
      contributionStartDate: thirdPillarForm.contributionStartDate,
      currentCapital: parseFormNumber(thirdPillarForm.currentCapital),
      monthlyContribution: parseFormNumber(thirdPillarForm.monthlyContribution),
      contributionDay: parseFormInteger(thirdPillarForm.contributionDay),
      annualContributionLimit: parseOptionalFormNumber(thirdPillarForm.annualContributionLimit),
      expectedAnnualInterestRate: parseOptionalFormNumber(thirdPillarForm.expectedAnnualInterestRate),
    });
  };

  const handleThirdPillarContributionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    createThirdPillarContribution.mutate(
      {
        ownerId: expectedOwnerId,
        currency: "CHF",
        contributionDate: thirdPillarContributionForm.contributionDate,
        amount: parseFormNumber(thirdPillarContributionForm.amount),
        notes: thirdPillarContributionForm.notes || null,
      },
      {
        onSuccess: () => setThirdPillarContributionForm(defaultThirdPillarContributionForm()),
      },
    );
  };

  const editSpecialPayment = (paymentId: string) => {
    const payment = manualSpecialPaymentsQuery.data?.find((item) => item.id === paymentId);

    if (!payment) return;

    setSpecialPaymentForm({
      id: payment.id,
      name: payment.name,
      expectedDate: payment.expectedDate,
      amount: String(payment.amount),
      notes: payment.notes ?? "",
    });
  };

  return (
    <div className="grid gap-4">
      <Surface className="grid gap-1">
        <p className="text-lg font-semibold text-[var(--text-primary)]">{t.planning}</p>
        <p className="text-sm text-[var(--text-secondary)]">{t.planningPageDetail}</p>
        <SegmentedControl
          className="mt-3 w-full overflow-x-auto sm:w-fit"
          label={t.analyticsSection}
          onChange={setAnalyticsView}
          segments={[
            { value: "overview", label: t.overview },
            { value: "spending", label: t.spending },
            { value: "savings", label: t.savings },
            { value: "forecast", label: t.forecast },
          ]}
          value={analyticsView}
        />
      </Surface>

      <Surface className="grid gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">{t.filters}</p>
          <p className="text-xs text-[var(--text-muted)]">{t.alwaysMemberAware}</p>
        </div>
        <div className={analyticsView === "spending" ? "grid gap-3 md:grid-cols-[minmax(280px,1fr)_180px]" : "grid gap-3"}>
          <TimeframePicker
            label={t.timeframe}
            locale={locale}
            onChange={setTimeframe}
            value={timeframe}
          />
          {analyticsView === "spending" ? (
            <label className="grid gap-2 text-sm text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">{t.topCategories}</span>
              <select
                className="h-11 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
                onChange={(event) => setCategoryLimit(Number(event.currentTarget.value))}
                value={categoryLimit}
              >
                <option value={5}>5</option>
                <option value={8}>8</option>
                <option value={12}>12</option>
                <option value={20}>20</option>
              </select>
            </label>
          ) : null}
        </div>
      </Surface>

      {analyticsView === "overview" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              currency="CHF"
              icon={<TrendingUp size={18} />}
              label={t.balance}
              tone="cash"
              value={overviewSummary.balance === null ? "..." : formatDecimal(overviewSummary.balance)}
              valueTone="cash"
            />
            <MetricCard
              currency="CHF"
              icon={<BarChart3 size={18} />}
              label={t.totalIncome}
              tone="positive"
              value={formatDecimal(overviewSummary.income)}
              valueTone="positive"
            />
            <MetricCard
              currency="CHF"
              icon={<Target size={18} />}
              label={t.totalExpenses}
              tone="warning"
              value={formatDecimal(overviewSummary.expenses)}
              valueTone="warning"
            />
            <MetricCard
              icon={<CalendarClock size={18} />}
              label={t.netCashflow}
              tone={overviewSummary.netCashflow >= 0 ? "positive" : "negative"}
              value={formatDecimal(overviewSummary.netCashflow)}
              valueTone={overviewSummary.netCashflow >= 0 ? "positive" : "negative"}
            />
          </div>

          <Surface className="grid gap-4">
            <PanelTitle title={t.balanceEvolution} detail={t.balanceEvolutionDetail} />
            <div className="h-72 min-w-0">
              <ResponsiveContainer height="100%" width="100%">
                <LineChart data={chartData} margin={{ left: 0, right: 12, top: 8 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={54} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    itemStyle={chartTooltipItemStyle}
                    labelStyle={chartTooltipLabelStyle}
                  formatter={(value: number) => [`${formatDecimal(value)} CHF`, ""]}
                  labelFormatter={(value) => `${t.timeframe}: ${value}`}
                />
                  <Line
                    connectNulls
                    dataKey="balance"
                    dot={{ fill: "var(--accent)", r: 3, strokeWidth: 0 }}
                    name={t.balance}
                    stroke="var(--accent)"
                    strokeWidth={2.6}
                    type="monotone"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Surface>

          <Surface className="grid gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <PanelTitle title={t.secondPillarEvolution} detail={t.secondPillarEvolutionDetail} />
              <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[420px]">
                <MetricCard
                  currency="CHF"
                  icon={<TrendingUp size={18} />}
                  label={t.currentPensionCapital}
                  tone="secondPillar"
                  value={
                    secondPillarProjectionQuery.data
                      ? formatDecimal(secondPillarProjectionQuery.data.currentValue)
                      : "..."
                  }
                  valueTone="secondPillar"
                />
                <MetricCard
                  currency="CHF"
                  icon={<CalendarClock size={18} />}
                  label={t.monthlyPensionContribution}
                  tone="secondPillar"
                  value={
                    secondPillarProjectionQuery.data
                      ? formatDecimal(secondPillarProjectionQuery.data.monthlyContribution)
                      : "..."
                  }
                  valueTone="secondPillar"
                />
              </div>
            </div>
            <div className="h-72 min-w-0">
              <ResponsiveContainer height="100%" width="100%">
                <LineChart data={secondPillarChartData} margin={{ left: 0, right: 12, top: 8 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={64} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    itemStyle={chartTooltipItemStyle}
                    labelStyle={chartTooltipLabelStyle}
                    formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.secondPillar]}
                    labelFormatter={(value) => `${t.timeframe}: ${value}`}
                  />
                  <Line
                    connectNulls
                    dataKey="value"
                    dot={{ fill: secondPillarColor, r: 3, strokeWidth: 0 }}
                    name={t.secondPillar}
                    stroke={secondPillarColor}
                    strokeWidth={2.6}
                    type="monotone"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <form className="grid gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-3" onSubmit={handleSecondPillarSubmit}>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <TextField
                  label={t.statementDate}
                  onChange={(event) => updateSecondPillarForm("statementDate", event.currentTarget.value)}
                  type="date"
                  value={secondPillarForm.statementDate}
                />
                <TextField
                  label={t.capitalStartDate}
                  onChange={(event) => updateSecondPillarForm("capitalStartDate", event.currentTarget.value)}
                  type="date"
                  value={secondPillarForm.capitalStartDate}
                />
                <TextField
                  inputMode="decimal"
                  label={t.pensionCapitalStart}
                  onChange={(event) => updateSecondPillarForm("savingsCapitalStart", event.currentTarget.value)}
                  value={secondPillarForm.savingsCapitalStart}
                />
                <TextField
                  inputMode="decimal"
                  label={t.currentPensionCapital}
                  onChange={(event) => updateSecondPillarForm("savingsCapitalTotal", event.currentTarget.value)}
                  value={secondPillarForm.savingsCapitalTotal}
                />
                <TextField
                  inputMode="decimal"
                  label={t.annualSavingsContribution}
                  onChange={(event) => updateSecondPillarForm("annualSavingsContribution", event.currentTarget.value)}
                  value={secondPillarForm.annualSavingsContribution}
                />
                <TextField
                  inputMode="decimal"
                  label={t.employeeMonthlyContribution}
                  onChange={(event) => updateSecondPillarForm("employeeMonthlyContribution", event.currentTarget.value)}
                  value={secondPillarForm.employeeMonthlyContribution}
                />
                <TextField
                  inputMode="decimal"
                  label={t.employerMonthlyContribution}
                  onChange={(event) => updateSecondPillarForm("employerMonthlyContribution", event.currentTarget.value)}
                  value={secondPillarForm.employerMonthlyContribution}
                />
                <TextField
                  inputMode="decimal"
                  label={t.projectedInterestRate}
                  onChange={(event) => updateSecondPillarForm("expectedAnnualInterestRate", event.currentTarget.value)}
                  value={secondPillarForm.expectedAnnualInterestRate}
                />
              </div>
              <details className="grid gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-panel)] p-3 text-sm text-[var(--text-secondary)]">
                <summary className="cursor-pointer font-semibold text-[var(--text-primary)]">{t.morePensionFields}</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <TextField
                    label={t.certificateDate}
                    onChange={(event) => updateSecondPillarForm("certificateDate", event.currentTarget.value)}
                    type="date"
                    value={secondPillarForm.certificateDate}
                  />
                  <TextField
                    inputMode="decimal"
                    label={t.lobPensionCapital}
                    onChange={(event) => updateSecondPillarForm("savingsCapitalLob", event.currentTarget.value)}
                    value={secondPillarForm.savingsCapitalLob}
                  />
                  <TextField
                    inputMode="decimal"
                    label={t.annualInterest}
                    onChange={(event) => updateSecondPillarForm("annualInterest", event.currentTarget.value)}
                    value={secondPillarForm.annualInterest}
                  />
                  <TextField
                    inputMode="decimal"
                    label={t.maximumPurchase}
                    onChange={(event) => updateSecondPillarForm("maximumPurchase", event.currentTarget.value)}
                    value={secondPillarForm.maximumPurchase}
                  />
                  <TextField
                    inputMode="decimal"
                    label={t.annualSalary}
                    onChange={(event) => updateSecondPillarForm("annualSalary", event.currentTarget.value)}
                    value={secondPillarForm.annualSalary}
                  />
                  <TextField
                    inputMode="decimal"
                    label={t.insuredSalary}
                    onChange={(event) => updateSecondPillarForm("insuredSalary", event.currentTarget.value)}
                    value={secondPillarForm.insuredSalary}
                  />
                </div>
              </details>
              <div className="flex justify-end">
                <Button disabled={saveSecondPillar.isPending} type="submit" variant="primary">
                  <Save size={16} />
                  {saveSecondPillar.isPending ? t.saving : t.save}
                </Button>
              </div>
            </form>
          </Surface>

          <Surface className="grid gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <PanelTitle title={t.thirdPillarEvolution} detail={t.thirdPillarEvolutionDetail} />
              <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[420px]">
                <MetricCard
                  currency="CHF"
                  icon={<TrendingUp size={18} />}
                  label={t.currentPensionCapital}
                  tone="thirdPillar"
                  value={thirdPillarProjectionQuery.data ? formatDecimal(thirdPillarProjectionQuery.data.currentValue) : "..."}
                  valueTone="thirdPillar"
                />
                <MetricCard
                  currency="CHF"
                  icon={<CalendarClock size={18} />}
                  label={t.monthlyThirdPillarContribution}
                  tone="thirdPillar"
                  value={thirdPillarProjectionQuery.data ? formatDecimal(thirdPillarProjectionQuery.data.monthlyContribution) : "..."}
                  valueTone="thirdPillar"
                />
              </div>
            </div>
            <div className="h-72 min-w-0">
              <ResponsiveContainer height="100%" width="100%">
                <LineChart data={thirdPillarChartData} margin={{ left: 0, right: 12, top: 8 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={64} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    itemStyle={chartTooltipItemStyle}
                    labelStyle={chartTooltipLabelStyle}
                    formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.thirdPillar]}
                    labelFormatter={(value) => `${t.timeframe}: ${value}`}
                  />
                  <Line
                    connectNulls
                    dataKey="value"
                    dot={{ fill: thirdPillarColor, r: 3, strokeWidth: 0 }}
                    name={t.thirdPillar}
                    stroke={thirdPillarColor}
                    strokeWidth={2.6}
                    type="monotone"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <form className="grid gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-3" onSubmit={handleThirdPillarSubmit}>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                <TextField
                  label={t.statementDate}
                  onChange={(event) => updateThirdPillarForm("statementDate", event.currentTarget.value)}
                  type="date"
                  value={thirdPillarForm.statementDate}
                />
                <TextField
                  label={t.contributionStartDate}
                  onChange={(event) => updateThirdPillarForm("contributionStartDate", event.currentTarget.value)}
                  type="date"
                  value={thirdPillarForm.contributionStartDate}
                />
                <TextField
                  inputMode="decimal"
                  label={t.currentPensionCapital}
                  onChange={(event) => updateThirdPillarForm("currentCapital", event.currentTarget.value)}
                  value={thirdPillarForm.currentCapital}
                />
                <TextField
                  inputMode="decimal"
                  label={t.monthlyThirdPillarContribution}
                  onChange={(event) => updateThirdPillarForm("monthlyContribution", event.currentTarget.value)}
                  value={thirdPillarForm.monthlyContribution}
                />
                <TextField
                  inputMode="decimal"
                  label={t.annualContributionLimit}
                  onChange={(event) => updateThirdPillarForm("annualContributionLimit", event.currentTarget.value)}
                  value={thirdPillarForm.annualContributionLimit}
                />
                <TextField
                  inputMode="decimal"
                  label={t.projectedInterestRate}
                  onChange={(event) => updateThirdPillarForm("expectedAnnualInterestRate", event.currentTarget.value)}
                  value={thirdPillarForm.expectedAnnualInterestRate}
                />
                <TextField
                  inputMode="numeric"
                  label={t.contributionDay}
                  max={31}
                  min={1}
                  onChange={(event) => updateThirdPillarForm("contributionDay", event.currentTarget.value)}
                  type="number"
                  value={thirdPillarForm.contributionDay}
                />
              </div>
              <div className="flex justify-end">
                <Button disabled={saveThirdPillar.isPending} type="submit" variant="primary">
                  <Save size={16} />
                  {saveThirdPillar.isPending ? t.saving : t.save}
                </Button>
              </div>
            </form>
            <div className="grid gap-3 border-t border-[var(--stroke-subtle)] pt-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <PanelTitle
                  title={t.thirdPillarLumpSumContributions}
                  detail={t.thirdPillarLumpSumContributionsDetail}
                />
                <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[620px]">
                  <MetricCard
                    currency="CHF"
                    icon={<Target size={18} />}
                    label={t.plannedThirdPillarThisYear}
                    tone="thirdPillar"
                    value={formatDecimal(thirdPillarAnnualSummary.planned)}
                    valueTone="thirdPillar"
                  />
                  <MetricCard
                    currency={thirdPillarAnnualSummary.limit === null ? undefined : "CHF"}
                    icon={<Target size={18} />}
                    label={t.annualContributionLimit}
                    tone="thirdPillar"
                    value={
                      thirdPillarAnnualSummary.limit === null
                        ? t.notConfigured
                        : formatDecimal(thirdPillarAnnualSummary.limit)
                    }
                    valueTone="thirdPillar"
                  />
                  <MetricCard
                    currency={thirdPillarAnnualSummary.remaining === null ? undefined : "CHF"}
                    icon={<Target size={18} />}
                    label={t.remainingThirdPillarRoom}
                    tone={
                      thirdPillarAnnualSummary.remaining !== null && thirdPillarAnnualSummary.remaining < 0
                        ? "warning"
                        : "thirdPillar"
                    }
                    value={
                      thirdPillarAnnualSummary.remaining === null
                        ? t.notConfigured
                        : formatDecimal(thirdPillarAnnualSummary.remaining)
                    }
                    valueTone={
                      thirdPillarAnnualSummary.remaining !== null && thirdPillarAnnualSummary.remaining < 0
                        ? "warning"
                        : "thirdPillar"
                    }
                  />
                </div>
              </div>
              <form
                className="grid gap-2 md:grid-cols-[150px_140px_minmax(0,1fr)_auto] md:items-end"
                onSubmit={handleThirdPillarContributionSubmit}
              >
                <TextField
                  label={t.date}
                  onChange={(event) => updateThirdPillarContributionForm("contributionDate", event.currentTarget.value)}
                  type="date"
                  value={thirdPillarContributionForm.contributionDate}
                />
                <TextField
                  inputMode="decimal"
                  label={t.amount}
                  onChange={(event) => updateThirdPillarContributionForm("amount", event.currentTarget.value)}
                  value={thirdPillarContributionForm.amount}
                />
                <TextField
                  label={t.notes}
                  onChange={(event) => updateThirdPillarContributionForm("notes", event.currentTarget.value)}
                  value={thirdPillarContributionForm.notes}
                />
                <Button
                  className="w-full sm:w-auto"
                  disabled={createThirdPillarContribution.isPending}
                  size="sm"
                  type="submit"
                  variant="primary"
                >
                  <Plus size={16} />
                  {createThirdPillarContribution.isPending ? t.saving : t.addThirdPillarContribution}
                </Button>
              </form>
              {thirdPillarContributions.length > 0 ? (
                <div className="grid gap-2">
                  {thirdPillarContributions.map((contribution) => (
                    <div
                      className="grid gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-sm sm:grid-cols-[120px_minmax(0,1fr)_auto_auto]"
                      key={contribution.id}
                    >
                      <span className="text-[var(--text-secondary)]">
                        {formatDate(contribution.contributionDate, locale)}
                      </span>
                      <span className="truncate text-[var(--text-muted)]">
                        {contribution.notes || t.thirdPillarLumpSumContribution}
                      </span>
                      <span className="whitespace-nowrap font-semibold text-[var(--pillar-third-soft)]">
                        {formatDecimal(contribution.amount)} {contribution.currency}
                      </span>
                      <Button
                        aria-label={t.delete}
                        disabled={deleteThirdPillarContribution.isPending}
                        onClick={() =>
                          deleteThirdPillarContribution.mutate({
                            id: contribution.id,
                            ownerId: expectedOwnerId,
                          })
                        }
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  label={
                    thirdPillarContributionsQuery.isLoading
                      ? t.loading
                      : t.noThirdPillarContributions
                  }
                />
              )}
            </div>
          </Surface>
        </>
      ) : null}

      {analyticsView === "spending" ? (
        <div className="grid gap-4">
          <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <Surface className="grid gap-4">
              <PanelTitle title={t.categorySpending} detail={`${t.topCategories}: ${categoryLimit}`} />
              <div className="h-72 min-w-0">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={categories} layout="vertical" margin={{ left: 12, right: 8, top: 4, bottom: 4 }}>
                    <CartesianGrid stroke="rgb(255 255 255 / 0.08)" horizontal={false} />
                    <XAxis hide type="number" />
                    <YAxis dataKey="categoryName" hide type="category" />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      itemStyle={chartTooltipItemStyle}
                      labelStyle={chartTooltipLabelStyle}
                      formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.expenses]}
                    />
                    <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                      {categories.map((category) => (
                        <Cell fill={category.categoryColor ?? "var(--accent-soft)"} key={category.categoryId ?? category.categoryName} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid gap-2">
                {categories.slice(0, 5).map((category) => (
                  <div className="flex items-center justify-between gap-3" key={category.categoryId ?? category.categoryName}>
                    <CategoryBadge color={category.categoryColor} icon={category.categoryIcon} name={category.categoryName} />
                    <span className="whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]">
                      {formatDecimal(category.amount)} CHF
                    </span>
                  </div>
                ))}
              </div>
            </Surface>

            <Surface className="grid gap-4">
              <PanelTitle title={t.fixedCommitments} detail={t.fixedCommitmentsDetail} />
              {fixedCommitments === null ? (
                <EmptyState label={t.loading} />
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <MetricCard
                      currency="CHF"
                      icon={<ReceiptText size={18} />}
                      label={t.fixedCommitments}
                      tone="warning"
                      value={formatDecimal(fixedCommitments.fixedCommitments)}
                      valueTone="warning"
                    />
                    <MetricCard
                      icon={<BarChart3 size={18} />}
                      label={t.commitmentRatio}
                      tone={(fixedCommitments.fixedShare ?? 0) < 0.5 ? "positive" : "warning"}
                      value={fixedCommitments.fixedShare === null ? "..." : `${formatDecimal(fixedCommitments.fixedShare * 100)}%`}
                      valueTone={(fixedCommitments.fixedShare ?? 0) < 0.5 ? "positive" : "warning"}
                    />
                  </div>
                  <div className="grid gap-2">
                    {fixedCommitments.categories.map((category) => (
                      <div className="flex items-center justify-between gap-3" key={category.categoryId ?? category.categoryName}>
                        <CategoryBadge color={category.categoryColor} icon={category.categoryIcon} name={category.categoryName} />
                        <span className="whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]">
                          {formatDecimal(category.amount)} CHF
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Surface>
          </div>

          <Surface className="grid gap-4">
            <PanelTitle title={t.categoryTrend} detail={t.categoryTrendDetail} />
            {categoryTrend === null || categoryTrend.categories.length === 0 ? (
              <EmptyState label={t.noTransactions} />
            ) : (
              <div className="h-80 min-w-0">
                <ResponsiveContainer height="100%" width="100%">
                  <LineChart data={categoryTrend.months} margin={{ left: 0, right: 12, top: 8 }}>
                    <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                    <XAxis dataKey="period" stroke="var(--text-muted)" tickLine={false} />
                    <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={54} />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      itemStyle={chartTooltipItemStyle}
                      labelStyle={chartTooltipLabelStyle}
                      formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.expenses]}
                    />
                    {categoryTrend.categories.map((category) => (
                      <Line
                        dataKey={category.categoryName}
                        dot={false}
                        key={category.categoryId ?? category.categoryName}
                        name={category.categoryName}
                        stroke={category.categoryColor ?? "var(--accent-soft)"}
                        strokeWidth={2}
                        type="monotone"
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Surface>

          <Surface className="grid gap-4">
            <PanelTitle title={t.largeExpenses} detail={t.largeExpensesDetail} />
            {largeExpenses.length === 0 ? (
              <EmptyState label={t.noTransactions} />
            ) : (
              <div className="grid gap-2">
                {largeExpenses.map((expense) => (
                  <div
                    className="grid gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 py-2 sm:grid-cols-[110px_minmax(0,1fr)_auto]"
                    key={expense.transactionId}
                  >
                    <span className="text-sm text-[var(--text-secondary)]">{formatDate(expense.bookingDate, locale)}</span>
                    <div className="grid min-w-0 gap-1">
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {expense.merchant ?? expense.description}
                      </span>
                      <CategoryBadge color={expense.categoryColor} icon={expense.categoryIcon} name={expense.categoryName} />
                    </div>
                    <span className="whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]">
                      {formatDecimal(expense.amount)} CHF
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Surface>
        </div>
      ) : null}

      {analyticsView === "savings" ? (
        <Surface className="grid gap-4">
        <PanelTitle title={t.savingsConsistency} detail={t.savingsConsistencyDetail} />
        {savingsConsistency === null || savingsConsistency.activeMonthCount === 0 ? (
          <EmptyState label={t.noTransactions} />
        ) : (
          <div className="grid gap-4 xl:grid-cols-[0.55fr_1.45fr]">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <MetricCard
                currency="CHF"
                icon={<Target size={18} />}
                label={t.averageSavings}
                tone={savingsConsistency.averageSavings >= 0 ? "positive" : "negative"}
                value={formatDecimal(savingsConsistency.averageSavings)}
                valueTone={savingsConsistency.averageSavings >= 0 ? "positive" : "negative"}
              />
              <MetricCard
                currency="CHF"
                icon={<BarChart3 size={18} />}
                label={t.vsAverage}
                tone={(savingsConsistency.latestDeviation ?? 0) >= 0 ? "positive" : "negative"}
                value={
                  savingsConsistency.latestDeviation === null
                    ? "..."
                    : formatDecimal(savingsConsistency.latestDeviation)
                }
                valueTone={(savingsConsistency.latestDeviation ?? 0) >= 0 ? "positive" : "negative"}
              />
            </div>
            <div className="h-80 min-w-0">
              <ResponsiveContainer height="100%" width="100%">
                <BarChart data={savingsConsistency.months} margin={{ bottom: 4, left: 0, right: 12, top: 8 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                  <XAxis dataKey="period" stroke="var(--text-muted)" tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={54} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    itemStyle={chartTooltipItemStyle}
                    labelStyle={chartTooltipLabelStyle}
                    formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.netCashflow]}
                  />
                  <Bar dataKey="netCashflow" radius={[6, 6, 0, 0]}>
                    {savingsConsistency.months.map((month) => (
                      <Cell
                        fill={month.netCashflow >= 0 ? "var(--success)" : "var(--danger)"}
                        key={month.period}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </Surface>
      ) : null}

      {analyticsView === "forecast" ? (
        <div className="grid gap-4">
        <Surface className="grid gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <PanelTitle title={t.moneyProjection} detail={t.forecastProjectionDetail} />
            <label className="grid gap-1 text-xs text-[var(--text-secondary)] sm:w-44">
              <span className="font-semibold text-[var(--text-primary)]">{t.futureTimeframe}</span>
              <select
                className="h-10 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
                onChange={(event) => setForecastTimeframe(event.currentTarget.value as ForecastTimeframe)}
                value={forecastTimeframe}
              >
                <option value="year_end">{t.currentYearEnd}</option>
                <option value="3">{t.next3Months}</option>
                <option value="6">{t.next6Months}</option>
                <option value="12">{t.next12Months}</option>
                <option value="24">{t.next24Months}</option>
                <option value="36">{t.next3Years}</option>
                <option value="48">{t.next4Years}</option>
                <option value="60">{t.next5Years}</option>
              </select>
            </label>
          </div>
          {forecastProjection === null ? (
            <EmptyState label={t.loading} />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  currency="CHF"
                  icon={<TrendingUp size={18} />}
                  label={t.currentCashBalance}
                  tone="cash"
                  value={formatDecimal(forecastProjection.currentBalance)}
                  valueTone="cash"
                />
                <MetricCard
                  currency="CHF"
                  icon={<Target size={18} />}
                  label={t.targetSavings}
                  tone="positive"
                  value={formatDecimal(forecastProjection.targetMonthlySavings)}
                  valueTone="positive"
                />
                <MetricCard
                  currency="CHF"
                  icon={<BarChart3 size={18} />}
                  label={t.nextSpecialPayment}
                  tone="positive"
                  value={nextSpecialPayment ? formatDecimal(nextSpecialPayment.expectedPayment) : "..."}
                  valueTone="positive"
                />
                <MetricCard
                  currency="CHF"
                  icon={<CalendarClock size={18} />}
                  label={t.projectedEndBalance}
                  tone="cash"
                  value={projectedEndPoint ? formatDecimal(projectedEndPoint.projectedCashBalance) : "..."}
                  valueTone="cash"
                />
              </div>
              <div className="h-80 min-w-0">
                <ResponsiveContainer height="100%" width="100%">
                  <LineChart data={projectionChartData} margin={{ left: 0, right: 12, top: 8 }}>
                    <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                    <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                    <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={64} />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      itemStyle={chartTooltipItemStyle}
                      labelStyle={chartTooltipLabelStyle}
                      formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.projectedCashBalance]}
                    />
                    <Line
                      dataKey="projectedCashBalance"
                      dot={<ForecastPaymentDot />}
                      name={t.projectedCashBalance}
                      stroke="var(--accent)"
                      strokeWidth={2.8}
                      type="monotone"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {specialPayments.length > 0 ? (
                <div className="grid gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-3">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{t.specialPayments}</p>
                  <div className="grid gap-2">
                    {specialPayments.map((payment) => (
                      <div
                        className="grid gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-sm sm:grid-cols-[120px_minmax(0,1fr)_auto]"
                        key={`${payment.id}-${payment.expectedDate}`}
                      >
                        <span className="text-[var(--text-secondary)]">{formatDate(payment.expectedDate, locale)}</span>
                        <div className="grid min-w-0 gap-1">
                          <span className="truncate font-semibold text-[var(--text-primary)]">
                            {payment.name}
                          </span>
                          <span className="truncate text-xs text-[var(--text-muted)]">
                            {paymentLabel(payment.type, t)}
                            {payment.notes ? ` - ${payment.notes}` : ""}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 sm:justify-end">
                          <span className="whitespace-nowrap font-semibold text-[var(--success)]">
                            {formatDecimal(payment.amount)} {payment.currency}
                          </span>
                          {payment.editable ? (
                            <div className="flex items-center gap-1">
                              <Button
                                aria-label={t.edit}
                                onClick={() => editSpecialPayment(payment.id)}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                <Pencil size={14} />
                              </Button>
                              <Button
                                aria-label={t.delete}
                                disabled={deleteSpecialPayment.isPending}
                                onClick={() => deleteSpecialPayment.mutate({ id: payment.id, ownerId: expectedOwnerId })}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </Surface>

        <Surface className="grid gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <PanelTitle title={t.secondPillarProjection} detail={t.secondPillarProjectionDetail} />
            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[620px]">
              <MetricCard
                currency="CHF"
                icon={<TrendingUp size={18} />}
                label={t.currentPensionCapital}
                tone="secondPillar"
                value={secondPillarForecastQuery.data ? formatDecimal(secondPillarForecastQuery.data.startValue) : "..."}
                valueTone="secondPillar"
              />
              <MetricCard
                currency="CHF"
                icon={<CalendarClock size={18} />}
                label={t.monthlyPensionContribution}
                tone="secondPillar"
                value={secondPillarForecastQuery.data ? formatDecimal(secondPillarForecastQuery.data.monthlyContribution) : "..."}
                valueTone="secondPillar"
              />
              <MetricCard
                currency="CHF"
                icon={<Target size={18} />}
                label={t.projectedPensionCapital}
                tone="secondPillar"
                value={secondPillarForecastEndPoint ? formatDecimal(secondPillarForecastEndPoint.value) : "..."}
                valueTone="secondPillar"
              />
            </div>
          </div>
          {secondPillarForecastQuery.data === undefined ? (
            <EmptyState label={t.loading} />
          ) : (
            <div className="h-72 min-w-0">
              <ResponsiveContainer height="100%" width="100%">
                <LineChart data={secondPillarForecastChartData} margin={{ left: 0, right: 12, top: 8 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={64} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    itemStyle={chartTooltipItemStyle}
                    labelStyle={chartTooltipLabelStyle}
                    formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.secondPillar]}
                    labelFormatter={(value) => String(value)}
                  />
                  <Line
                    connectNulls
                    dataKey="value"
                    dot={{ fill: secondPillarColor, r: 3, strokeWidth: 0 }}
                    name={t.secondPillar}
                    stroke={secondPillarColor}
                    strokeWidth={2.8}
                    type="monotone"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Surface>

        <Surface className="grid gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <PanelTitle title={t.thirdPillarProjection} detail={t.thirdPillarProjectionDetail} />
            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[620px]">
              <MetricCard
                currency="CHF"
                icon={<TrendingUp size={18} />}
                label={t.currentPensionCapital}
                tone="thirdPillar"
                value={thirdPillarForecastQuery.data ? formatDecimal(thirdPillarForecastQuery.data.startValue) : "..."}
                valueTone="thirdPillar"
              />
              <MetricCard
                currency="CHF"
                icon={<CalendarClock size={18} />}
                label={t.monthlyThirdPillarContribution}
                tone="thirdPillar"
                value={thirdPillarForecastQuery.data ? formatDecimal(thirdPillarForecastQuery.data.monthlyContribution) : "..."}
                valueTone="thirdPillar"
              />
              <MetricCard
                currency="CHF"
                icon={<Target size={18} />}
                label={t.projectedPensionCapital}
                tone="thirdPillar"
                value={thirdPillarForecastEndPoint ? formatDecimal(thirdPillarForecastEndPoint.value) : "..."}
                valueTone="thirdPillar"
              />
            </div>
          </div>
          {thirdPillarForecastQuery.data === undefined ? (
            <EmptyState label={t.loading} />
          ) : (
            <div className="h-72 min-w-0">
              <ResponsiveContainer height="100%" width="100%">
                <LineChart data={thirdPillarForecastChartData} margin={{ left: 0, right: 12, top: 8 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.08)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tickFormatter={(value) => formatInteger(Number(value))} tickLine={false} width={64} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    itemStyle={chartTooltipItemStyle}
                    labelStyle={chartTooltipLabelStyle}
                    formatter={(value: number) => [`${formatDecimal(value)} CHF`, t.thirdPillar]}
                    labelFormatter={(value) => String(value)}
                  />
                  <Line
                    connectNulls
                    dataKey="value"
                    dot={{ fill: thirdPillarColor, r: 3, strokeWidth: 0 }}
                    name={t.thirdPillar}
                    stroke={thirdPillarColor}
                    strokeWidth={2.8}
                    type="monotone"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Surface>

        <Surface className="grid gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <PanelTitle title={t.totalMoneyProjection} detail={t.totalMoneyProjectionDetail} />
            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[620px]">
              <MetricCard
                currency="CHF"
                icon={<TrendingUp size={18} />}
                label={t.currentProjectedTotal}
                tone="positive"
                value={totalProjectionStartPoint ? formatDecimal(totalProjectionStartPoint.total) : "..."}
                valueTone="positive"
              />
              <MetricCard
                currency="CHF"
                icon={<Target size={18} />}
                label={t.projectedTotal}
                tone="positive"
                value={totalProjectionEndPoint ? formatDecimal(totalProjectionEndPoint.total) : "..."}
                valueTone="positive"
              />
              <MetricCard
                currency="CHF"
                icon={<BarChart3 size={18} />}
                label={t.projectedTotalChange}
                tone="positive"
                value={
                  totalProjectionStartPoint && totalProjectionEndPoint
                    ? formatDecimal(totalProjectionEndPoint.total - totalProjectionStartPoint.total)
                    : "..."
                }
                valueTone="positive"
              />
            </div>
          </div>
          {totalProjectionChartData.length === 0 ? (
            <EmptyState label={t.loading} />
          ) : (
            <>
              <div className="h-72 min-w-0">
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
              <div className="grid gap-2 md:grid-cols-2">
                {totalProjectionComponents.map((component) => {
                  const startCandidate = totalProjectionStartPoint?.[component.key];
                  const endCandidate = totalProjectionEndPoint?.[component.key];
                  const startValue = typeof startCandidate === "number" ? startCandidate : null;
                  const endValue = typeof endCandidate === "number" ? endCandidate : null;

                  return (
                    <div
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 py-2 text-sm"
                      key={component.key}
                    >
                      <span className="font-semibold text-[var(--text-primary)]">{component.label}</span>
                      <span className="whitespace-nowrap text-[var(--text-secondary)]">
                        {startValue === null || endValue === null
                          ? "..."
                          : `${formatDecimal(startValue)} -> ${formatDecimal(endValue)} CHF`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Surface>

        <Surface className="grid gap-4">
          <PanelTitle title={t.spendingBaseline} detail={forecastProjection ? `${forecastProjection.lookbackStart} - ${forecastProjection.lookbackEnd}` : t.loading} />
          {forecastProjection === null ? (
            <EmptyState label={t.loading} />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <MetricCard
                  currency="CHF"
                  icon={<ReceiptText size={18} />}
                  label={t.avgMonthlyExpenses}
                  tone="warning"
                  value={formatDecimal(forecastProjection.averageMonthlyExpenses)}
                  valueTone="warning"
                />
                <MetricCard
                  currency="CHF"
                  icon={<BarChart3 size={18} />}
                  label={t.fixedBaseline}
                  tone="warning"
                  value={formatDecimal(forecastProjection.averageFixedMonthlyExpenses)}
                  valueTone="warning"
                />
                <MetricCard
                  currency="CHF"
                  icon={<Target size={18} />}
                  label={t.targetSavings}
                  tone="positive"
                  value={formatDecimal(forecastProjection.targetMonthlySavings)}
                  valueTone="positive"
                />
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {forecastProjection.averageExpenseCategories.map((category) => (
                  <div className="flex items-center justify-between gap-3" key={category.categoryId ?? category.categoryName}>
                    <CategoryBadge color={category.categoryColor} icon={category.categoryIcon} name={category.categoryName} />
                    <span className="whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]">
                      {formatDecimal(category.averageMonthlyAmount)} CHF
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Surface>

        <div className="grid items-start gap-4 xl:grid-cols-[0.95fr_1.05fr]">
          <Surface className="grid gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <PanelTitle title={t.expectedIncome} detail={t.expectedIncomeDetail} />
              <span className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                CHF
              </span>
            </div>
            <div className="grid gap-3">
              <form className="grid gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-3" onSubmit={handleExpectedIncomeSubmit}>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{t.monthlySalary}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    inputMode="decimal"
                    label={t.monthlySalaryNet}
                    onChange={(event) => updateExpectedIncomeForm("monthlySalaryNet", event.currentTarget.value)}
                    value={expectedIncomeForm.monthlySalaryNet}
                  />
                  <TextField
                    inputMode="numeric"
                    label={t.salaryPaymentDay}
                    max={31}
                    min={1}
                    onChange={(event) => updateExpectedIncomeForm("monthlySalaryPaymentDay", event.currentTarget.value)}
                    type="number"
                    value={expectedIncomeForm.monthlySalaryPaymentDay}
                  />
                  <TextField
                    label={t.accrualStartDate}
                    onChange={(event) => updateExpectedIncomeForm("startDate", event.currentTarget.value)}
                    type="date"
                    value={expectedIncomeForm.startDate}
                  />
                </div>
                <FormActions pending={saveExpectedIncome.isPending} saveLabel={t.save} savingLabel={t.saving} />
              </form>

              <form className="grid gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-3" onSubmit={handleExpectedIncomeSubmit}>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{t.thirteenthSalary}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    inputMode="decimal"
                    label={t.thirteenthSalaryNet}
                    onChange={(event) => updateExpectedIncomeForm("thirteenthSalaryNet", event.currentTarget.value)}
                    value={expectedIncomeForm.thirteenthSalaryNet}
                  />
                  <MonthSelect
                    label={t.thirteenthPaymentMonth}
                    locale={locale}
                    onChange={(value) => updateExpectedIncomeForm("thirteenthPaymentMonth", value)}
                    value={expectedIncomeForm.thirteenthPaymentMonth}
                  />
                </div>
                <FormActions pending={saveExpectedIncome.isPending} saveLabel={t.save} savingLabel={t.saving} />
              </form>

              <form className="grid gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] p-3" onSubmit={handleExpectedIncomeSubmit}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{t.annualBonus}</p>
                  <span className="text-xs text-[var(--text-muted)]">
                    {expectedIncomeQuery.data
                      ? `${t.expectedAnnualBonus}: ${formatDecimal(expectedIncomeQuery.data.bonusAnnualNet)} CHF`
                      : t.expectedIncomeNotConfigured}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    inputMode="decimal"
                    label={t.bonusAnnualBaseNet}
                    onChange={(event) => updateExpectedIncomeForm("bonusAnnualBaseNet", event.currentTarget.value)}
                    value={expectedIncomeForm.bonusAnnualBaseNet}
                  />
                  <TextField
                    inputMode="decimal"
                    label={t.bonusPercent}
                    onChange={(event) => updateExpectedIncomeForm("bonusPercent", event.currentTarget.value)}
                    value={expectedIncomeForm.bonusPercent}
                  />
                  <TextField
                    inputMode="decimal"
                    label={t.bonusFixedNet}
                    onChange={(event) => updateExpectedIncomeForm("bonusFixedNet", event.currentTarget.value)}
                    value={expectedIncomeForm.bonusFixedNet}
                  />
                  <MonthSelect
                    label={t.bonusPaymentMonth}
                    locale={locale}
                    onChange={(value) => updateExpectedIncomeForm("bonusPaymentMonth", value)}
                    value={expectedIncomeForm.bonusPaymentMonth}
                  />
                </div>
                <FormActions pending={saveExpectedIncome.isPending} saveLabel={t.save} savingLabel={t.saving} />
              </form>
            </div>
          </Surface>

          <Surface className="grid gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <PanelTitle
                title={t.manualSpecialPayments}
                detail={
                  (manualSpecialPaymentsQuery.data?.length ?? 0) > 0
                    ? `${manualSpecialPaymentsQuery.data?.length ?? 0} ${t.manual}`
                    : t.noManualSpecialPayments
                }
              />
              {specialPaymentForm.id ? (
                <Button
                  onClick={() => setSpecialPaymentForm(defaultSpecialPaymentForm())}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <X size={14} />
                  {t.cancel}
                </Button>
              ) : null}
            </div>
            <form
              className="grid gap-2 md:grid-cols-[minmax(0,1fr)_120px_150px_auto] md:items-end"
              onSubmit={handleSpecialPaymentSubmit}
            >
              <TextField
                label={t.specialPaymentName}
                onChange={(event) => updateSpecialPaymentForm("name", event.currentTarget.value)}
                value={specialPaymentForm.name}
              />
              <TextField
                inputMode="decimal"
                label={t.amount}
                onChange={(event) => updateSpecialPaymentForm("amount", event.currentTarget.value)}
                value={specialPaymentForm.amount}
              />
              <TextField
                label={t.date}
                onChange={(event) => updateSpecialPaymentForm("expectedDate", event.currentTarget.value)}
                type="date"
                value={specialPaymentForm.expectedDate}
              />
              <div className="flex justify-end md:justify-start">
                <Button
                  className="w-full sm:w-auto"
                  disabled={createSpecialPayment.isPending || updateSpecialPayment.isPending}
                  size="sm"
                  type="submit"
                  variant="primary"
                >
                  {specialPaymentForm.id ? <Save size={16} /> : <Plus size={16} />}
                  {createSpecialPayment.isPending || updateSpecialPayment.isPending
                    ? t.saving
                    : specialPaymentForm.id
                      ? t.save
                      : t.addSpecialPayment}
                </Button>
              </div>
              <div className="md:col-span-3">
                <TextField
                  label={t.notes}
                  onChange={(event) => updateSpecialPaymentForm("notes", event.currentTarget.value)}
                  value={specialPaymentForm.notes}
                />
              </div>
            </form>
          </Surface>
        </div>

        {budgets.length > 0 ? (
          <Surface className="grid gap-3">
            <PanelTitle title={t.budgetProgress} detail={budgetPeriod} />
            {budgets.map((budget) => (
              <div className="grid gap-2" key={budget.budgetId}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-[var(--text-primary)]">{budget.budgetName}</span>
                  <span className="text-[var(--text-secondary)]">
                    {formatDecimal(budget.spent)} / {formatDecimal(budget.totalLimit)} CHF
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-sunken)]">
                  <div
                    className="h-full rounded-full bg-[var(--warning)]"
                    style={{ width: `${Math.min(100, Math.max(0, (budget.progress ?? 0) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </Surface>
        ) : null}
      </div>
      ) : null}
    </div>
  );
}

function PanelTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="text-xs text-[var(--text-muted)]">{detail}</p>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-lg bg-[var(--surface-muted)] px-3 py-6 text-sm text-[var(--text-muted)]">
      {label}
    </div>
  );
}

function FormActions({
  pending,
  saveLabel,
  savingLabel,
}: {
  pending: boolean;
  saveLabel: string;
  savingLabel: string;
}) {
  return (
    <div className="flex justify-end">
      <Button disabled={pending} type="submit" variant="primary">
        <Save size={16} />
        {pending ? savingLabel : saveLabel}
      </Button>
    </div>
  );
}

function MonthSelect({
  label,
  locale,
  onChange,
  value,
}: {
  label: string;
  locale: Locale;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-2 text-sm text-[var(--text-secondary)]">
      <span className="font-semibold text-[var(--text-primary)]">{label}</span>
      <select
        className="h-11 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
        onChange={(event) => onChange(event.currentTarget.value)}
        value={value}
      >
        {monthOptions(locale).map((month) => (
          <option key={month.value} value={month.value}>
            {month.label}
          </option>
        ))}
      </select>
    </label>
  );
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

function summarizeOverview(
  points: Array<{
    balance: number | null;
    income: number;
    expenses: number;
    netCashflow: number;
  }>,
) {
  const latestBalancePoint = [...points].reverse().find((point) => point.balance !== null);

  return {
    balance: latestBalancePoint?.balance ?? null,
    income: points.reduce((sum, point) => sum + point.income, 0),
    expenses: points.reduce((sum, point) => sum + point.expenses, 0),
    netCashflow: points.reduce((sum, point) => sum + point.netCashflow, 0),
  };
}

function defaultExpectedIncomeForm(): ExpectedIncomeForm {
  const year = new Date().getFullYear();

  return {
    monthlySalaryNet: "",
    monthlySalaryPaymentDay: "25",
    thirteenthSalaryNet: "",
    thirteenthPaymentMonth: "12",
    bonusAnnualBaseNet: "",
    bonusPercent: "7",
    bonusFixedNet: "2000",
    bonusPaymentMonth: "3",
    startDate: `${year}-01-01`,
  };
}

function defaultSpecialPaymentForm(): SpecialPaymentForm {
  const nextMonth = addMonthsClamped(new Date(), 1);

  return {
    id: null,
    name: "",
    expectedDate: dateKey(nextMonth),
    amount: "",
    notes: "",
  };
}

function defaultSecondPillarForm(): SecondPillarForm {
  const year = new Date().getFullYear();
  const today = dateKey(new Date());

  return {
    certificateDate: today,
    statementDate: today,
    capitalStartDate: `${year}-01-01`,
    savingsCapitalStart: "",
    savingsCapitalTotal: "",
    savingsCapitalLob: "",
    annualSavingsContribution: "",
    annualInterest: "",
    maximumPurchase: "",
    annualSalary: "",
    insuredSalary: "",
    employeeMonthlyContribution: "",
    employerMonthlyContribution: "",
    expectedAnnualInterestRate: "2.5",
  };
}

function defaultThirdPillarForm(): ThirdPillarForm {
  const today = dateKey(new Date());

  return {
    statementDate: today,
    contributionStartDate: today,
    currentCapital: "",
    monthlyContribution: "",
    contributionDay: "25",
    annualContributionLimit: "",
    expectedAnnualInterestRate: "2",
  };
}

function defaultThirdPillarContributionForm(): ThirdPillarContributionForm {
  return {
    contributionDate: dateKey(new Date()),
    amount: "",
    notes: "",
  };
}

function parseFormNumber(value: string) {
  const normalized = value.replace(",", ".").trim();
  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? parsed : 0;
}

function parseOptionalFormNumber(value: string) {
  const normalized = value.replace(",", ".").trim();

  if (normalized === "") {
    return null;
  }

  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? parsed : null;
}

function parseFormInteger(value: string) {
  const parsed = Number(value);

  return Number.isInteger(parsed) ? parsed : 0;
}

function monthOptions(locale: Locale) {
  return Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: new Intl.DateTimeFormat(locale, { month: "short" }).format(
      new Date(2026, index, 1),
    ),
  }));
}

function forecastChartData(forecast: ForecastProjection, locale: Locale) {
  return [
    {
      period: forecast.startPeriod,
      label: formatPeriodLabel(forecast.startPeriod, locale),
      projectedCashBalance: forecast.currentBalance,
      expectedPayment: 0,
    },
    ...forecast.points.map((point) => ({
      ...point,
      label: formatPeriodLabel(point.period, locale),
    })),
  ];
}

type TotalProjectionComponent = {
  key: string;
  label: string;
  color: string;
  points: Array<{
    period: string;
    value: number;
  }>;
};

type TotalProjectionPoint = {
  period: string;
  label: string;
  total: number;
} & Record<string, string | number>;

function buildTotalProjectionComponents({
  forecast,
  labels,
  secondPillar,
  thirdPillar,
}: {
  forecast: ForecastProjection | null;
  labels: {
    cash: string;
    secondPillar: string;
    thirdPillar: string;
  };
  secondPillar: SecondPillarProjection | null;
  thirdPillar: ThirdPillarProjection | null;
}): TotalProjectionComponent[] {
  const components: TotalProjectionComponent[] = [];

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
      points: secondPillar.points.map((point) => ({
        period: point.period,
        value: point.value,
      })),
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
    {
      period: forecast.startPeriod,
      value: forecast.currentBalance,
    },
    ...forecast.points.map((point) => ({
      period: point.period,
      value: point.projectedCashBalance,
    })),
  ];
  const latestByMonth = new Map<string, number>();

  points.forEach((point) => {
    latestByMonth.set(point.period.slice(0, 7), point.value);
  });

  return [...latestByMonth.entries()].map(([period, value]) => ({
    period,
    value,
  }));
}

function totalProjectionData(
  components: TotalProjectionComponent[],
  locale: Locale,
): TotalProjectionPoint[] {
  if (components.length === 0) {
    return [] as TotalProjectionPoint[];
  }

  const periods = [
    ...new Set(components.flatMap((component) => component.points.map((point) => point.period))),
  ].sort();
  const valueByComponent = new Map(
    components.map((component) => [
      component.key,
      new Map(component.points.map((point) => [point.period, point.value])),
    ]),
  );

  return periods.map((period) => {
    const values = Object.fromEntries(
      components.map((component) => [
        component.key,
        valueByComponent.get(component.key)?.get(period) ?? 0,
      ]),
    ) as Record<string, number>;
    const total = Object.values(values).reduce((sum, value) => sum + value, 0);

    return {
      period,
      label: formatForecastPeriodLabel(period, locale),
      ...values,
      total,
    };
  });
}

function summarizeThirdPillarAnnualContributions({
  contributions,
  setup,
  year,
}: {
  contributions: ThirdPillarContribution[];
  setup: ThirdPillarSetup | null;
  year: number;
}) {
  const monthlyContribution = setup?.monthlyContribution ?? 0;
  const monthlyCount = setup
    ? thirdPillarMonthlyContributionCountForYear({
        contributionDay: setup.contributionDay,
        contributionStartDate: setup.contributionStartDate,
        year,
      })
    : 0;
  const lumpSum = contributions
    .filter((contribution) => Number(contribution.contributionDate.slice(0, 4)) === year)
    .reduce((sum, contribution) => sum + contribution.amount, 0);
  const planned = monthlyContribution * monthlyCount + lumpSum;
  const limit = setup?.annualContributionLimit ?? null;

  return {
    planned,
    limit,
    remaining: limit === null ? null : limit - planned,
  };
}

function thirdPillarMonthlyContributionCountForYear({
  contributionDay,
  contributionStartDate,
  year,
}: {
  contributionDay: number;
  contributionStartDate: string;
  year: number;
}) {
  let count = 0;

  for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
    const period = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    const contributionDate = `${period}-${String(
      Math.min(contributionDay, daysInMonth(year, monthIndex)),
    ).padStart(2, "0")}`;

    if (contributionDate >= contributionStartDate) {
      count += 1;
    }
  }

  return count;
}

function paymentLabel(type: string, t: Record<string, string>) {
  if (type === "thirteenth_salary") return t.thirteenthSalary;
  if (type === "annual_bonus") return t.annualBonus;
  if (type === "manual_special_payment") return t.manualSpecialPayment;

  return t.specialPayment;
}

type ForecastPaymentDotProps = {
  cx?: number;
  cy?: number;
  payload?: {
    expectedPayment?: number;
  };
};

function ForecastPaymentDot({ cx, cy, payload }: ForecastPaymentDotProps) {
  if (cx === undefined || cy === undefined || (payload?.expectedPayment ?? 0) <= 0) {
    return null;
  }

  return (
    <circle
      cx={cx}
      cy={cy}
      fill="var(--success)"
      r={5}
      stroke="var(--surface-elevated)"
      strokeWidth={2}
    />
  );
}

function defaultTimeframe() {
  const today = new Date();
  const start = addMonthsClamped(today, -3);
  start.setDate(start.getDate() + 1);

  return {
    startDate: dateKey(start),
    endDate: dateKey(today),
    granularity: "day" as const,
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
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function currentYearEndDate(date = new Date()) {
  return `${date.getFullYear()}-12-31`;
}

function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function formatPeriodLabel(period: string, locale: Locale) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
    return formatDate(period, locale);
  }

  if (/^\d{4}-W\d{2}$/.test(period)) {
    return period.replace("-", " ");
  }

  return period.slice(5);
}

function formatForecastPeriodLabel(period: string, locale: Locale) {
  if (/^\d{4}-\d{2}$/.test(period)) {
    const [year, month] = period.split("-").map(Number);

    return new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
    }).format(new Date(year, month - 1, 1));
  }

  return formatPeriodLabel(period, locale);
}
