import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

type MemberScope = 'household' | 'member';

type AnalyticsQuery = Record<string, string | undefined>;

type Granularity = 'day' | 'week' | 'month';
type IncomeBasis = 'actual' | 'actual_plus_expected';

type PeriodWindow = {
  periods: string[];
  startDate: string;
  endDate: string;
  granularity: Granularity;
};

type MonthlyCashflowRow = {
  period: string;
  incomeMinor: number;
  expensesMinor: number;
  netCashflowMinor: number;
};

type MonthlyAccrualRow = {
  period: string;
  amountMinor: number;
};

type ForecastExpectedPayment = {
  id: string;
  type: string;
  name: string;
  expectedDate: string;
  amountMinor: number;
  amount: number;
  currency: string;
  sourceType: string;
  notes: string | null;
  editable: boolean;
};

type MonthlyAccrualSourceRow = {
  periodKey: string;
  amountMinor: number;
};

type BalanceCheckpoint = {
  accountKey: string;
  bookingDate: string;
  valueDate: string;
  balanceAfterMinor: number;
};

type ExpenseCategoryRow = {
  categoryId: string | null;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  count?: number;
  amountMinor: number;
};

type MonthlyExpenseCategoryRow = ExpenseCategoryRow & {
  period: string;
};

type ForecastAccrualRuleRow = {
  ruleId: string;
  componentType: string;
  paymentMonth: number | null;
};

type ExpectedIncomeSettings = {
  monthlySalaryNetMinor: number;
  monthlySalaryPaymentDay: number;
  thirteenthSalaryNetMinor: number;
  thirteenthPaymentMonth: number;
  bonusAnnualNetMinor: number;
  bonusPaymentMonth: number;
};

const fixedCommitmentCategories = new Set([
  'Housing',
  'Health Insurance',
  'Insurance',
  'Telecom',
  'Software Subscriptions',
  'Public Services',
]);
const thirdPillarProvider = 'Third Pillar';

@Injectable()
export class AnalyticsService {
  constructor(private readonly dataSource: DataSource) {}

  async monthlyCashflow(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const incomeBasis = this.parseIncomeBasis(query.incomeBasis);
    const window = await this.periodWindow(query, memberScope, memberId);

    const cashflowRows = await this.getMonthlyCashflowRows(
      memberScope,
      memberId,
      window,
    );
    const accrualRows =
      incomeBasis === 'actual_plus_expected'
        ? await this.getMonthlyAccrualRows(memberScope, memberId, window)
        : [];
    const balancesByPeriod = await this.getBalanceByPeriod(
      memberScope,
      memberId,
      window,
    );

    const cashflowByPeriod = new Map<string, MonthlyCashflowRow>(
      cashflowRows.map((row) => [row.period, row]),
    );
    const accrualByPeriod = new Map<string, number>(
      accrualRows.map((row) => [row.period, row.amountMinor]),
    );

    return window.periods.map((period) => {
      const cashflow = cashflowByPeriod.get(period) ?? {
        period,
        incomeMinor: 0,
        expensesMinor: 0,
        netCashflowMinor: 0,
      };
      const accruedIncomeMinor = accrualByPeriod.get(period) ?? 0;
      const economicIncomeMinor = cashflow.incomeMinor + accruedIncomeMinor;
      const balanceMinor = balancesByPeriod.get(period) ?? null;
      const savingsRate =
        economicIncomeMinor > 0
          ? cashflow.netCashflowMinor / economicIncomeMinor
          : null;

      return {
        period,
        incomeMinor: cashflow.incomeMinor,
        income: this.toMajor(cashflow.incomeMinor),
        expensesMinor: cashflow.expensesMinor,
        expenses: this.toMajor(cashflow.expensesMinor),
        netCashflowMinor: cashflow.netCashflowMinor,
        netCashflow: this.toMajor(cashflow.netCashflowMinor),
        accruedIncomeMinor,
        accruedIncome: this.toMajor(accruedIncomeMinor),
        economicIncomeMinor,
        economicIncome: this.toMajor(economicIncomeMinor),
        balanceMinor,
        balance: balanceMinor === null ? null : this.toMajor(balanceMinor),
        savingsRate,
      };
    });
  }

  async categorySpending(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const window = await this.periodWindow(query, memberScope, memberId);
    const limit = this.parseLimit(query.limit, 12, 500);

    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                c."id" AS "categoryId",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                count(*) AS "count",
                coalesce(sum(CASE WHEN t."amountMinor" < 0 THEN -t."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transactions" t
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE
                t."bookingDate" >= ?
                AND t."bookingDate" <= ?
                AND t."amountMinor" < 0
              GROUP BY c."id", c."name", c."color", c."icon"
              ORDER BY "amountMinor" DESC
              LIMIT ?
            `,
            [window.startDate, window.endDate, limit],
          )
        : await this.dataSource.query(
            `
              SELECT
                c."id" AS "categoryId",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                count(*) AS "count",
                coalesce(sum(CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE
                ts."ownerId" = ?
                AND t."bookingDate" >= ?
                AND t."bookingDate" <= ?
                AND ts."amountMinor" < 0
              GROUP BY c."id", c."name", c."color", c."icon"
              ORDER BY "amountMinor" DESC
              LIMIT ?
            `,
            [memberId, window.startDate, window.endDate, limit],
          );

    const totalMinor = rows.reduce(
      (sum: number, row: Record<string, unknown>) =>
        sum + Number(row.amountMinor ?? 0),
      0,
    );

    return rows.map((row: Record<string, unknown>) => {
      const amountMinor = Number(row.amountMinor ?? 0);

      return {
        categoryId: (row.categoryId as string | null) ?? null,
        categoryName: String(row.categoryName ?? 'Uncategorized'),
        categoryColor: (row.categoryColor as string | null) ?? null,
        categoryIcon: (row.categoryIcon as string | null) ?? null,
        count: Number(row.count ?? 0),
        amountMinor,
        amount: this.toMajor(amountMinor),
        share: totalMinor > 0 ? amountMinor / totalMinor : 0,
      };
    });
  }

  async savingsConsistency(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const incomeBasis = this.parseIncomeBasis(query.incomeBasis);
    const selectedWindow = await this.periodWindow(query, memberScope, memberId);
    const window: PeriodWindow = {
      ...selectedWindow,
      periods: this.periodKeys(
        selectedWindow.startDate,
        selectedWindow.endDate,
        'month',
      ),
      granularity: 'month',
    };

    const cashflowRows = await this.getMonthlyCashflowRows(
      memberScope,
      memberId,
      window,
    );
    const accrualRows =
      incomeBasis === 'actual_plus_expected'
        ? await this.getMonthlyAccrualRows(memberScope, memberId, window)
        : [];
    const cashflowByPeriod = new Map<string, MonthlyCashflowRow>(
      cashflowRows.map((row) => [row.period, row]),
    );
    const accrualByPeriod = new Map<string, number>(
      accrualRows.map((row) => [row.period, row.amountMinor]),
    );

    const months = window.periods.map((period) => {
      const cashflow = cashflowByPeriod.get(period) ?? {
        period,
        incomeMinor: 0,
        expensesMinor: 0,
        netCashflowMinor: 0,
      };
      const accruedIncomeMinor = accrualByPeriod.get(period) ?? 0;
      const economicIncomeMinor = cashflow.incomeMinor + accruedIncomeMinor;
      const savingsRate =
        economicIncomeMinor > 0
          ? cashflow.netCashflowMinor / economicIncomeMinor
          : null;

      return {
        period,
        incomeMinor: cashflow.incomeMinor,
        income: this.toMajor(cashflow.incomeMinor),
        expensesMinor: cashflow.expensesMinor,
        expenses: this.toMajor(cashflow.expensesMinor),
        netCashflowMinor: cashflow.netCashflowMinor,
        netCashflow: this.toMajor(cashflow.netCashflowMinor),
        economicIncomeMinor,
        economicIncome: this.toMajor(economicIncomeMinor),
        savingsRate,
        saved: cashflow.netCashflowMinor > 0,
      };
    });

    const activeMonths = months.filter(
      (month) =>
        month.incomeMinor !== 0 ||
        month.expensesMinor !== 0 ||
        month.economicIncomeMinor !== 0,
    );
    const averageSavingsMinor =
      activeMonths.length === 0
        ? 0
        : Math.round(
            activeMonths.reduce(
              (sum, month) => sum + month.netCashflowMinor,
              0,
            ) / activeMonths.length,
          );
    const savingsRates = activeMonths
      .map((month) => month.savingsRate)
      .filter((rate): rate is number => rate !== null);
    const averageSavingsRate =
      savingsRates.length === 0
        ? null
        : savingsRates.reduce((sum, rate) => sum + rate, 0) /
          savingsRates.length;
    const latestMonth = activeMonths[activeMonths.length - 1] ?? null;
    const currentStreakMonths = this.currentSavingsStreak(activeMonths);
    const savedMonths = activeMonths.filter((month) => month.saved).length;

    return {
      startDate: window.startDate,
      endDate: window.endDate,
      months,
      activeMonthCount: activeMonths.length,
      savedMonthCount: savedMonths,
      currentStreakMonths,
      consistencyRate:
        activeMonths.length > 0 ? savedMonths / activeMonths.length : null,
      averageSavingsMinor,
      averageSavings: this.toMajor(averageSavingsMinor),
      averageSavingsRate,
      latestPeriod: latestMonth?.period ?? null,
      latestSavingsMinor: latestMonth?.netCashflowMinor ?? null,
      latestSavings:
        latestMonth === null ? null : this.toMajor(latestMonth.netCashflowMinor),
      latestDeviationMinor:
        latestMonth === null
          ? null
          : latestMonth.netCashflowMinor - averageSavingsMinor,
      latestDeviation:
        latestMonth === null
          ? null
          : this.toMajor(latestMonth.netCashflowMinor - averageSavingsMinor),
      latestSavingsRate: latestMonth?.savingsRate ?? null,
      latestSavingsRateDeviation:
        latestMonth?.savingsRate === null ||
        latestMonth?.savingsRate === undefined ||
        averageSavingsRate === null
          ? null
          : latestMonth.savingsRate - averageSavingsRate,
    };
  }

  async fixedCommitments(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const selectedWindow = await this.periodWindow(query, memberScope, memberId);
    const window: PeriodWindow = {
      ...selectedWindow,
      periods: this.periodKeys(
        selectedWindow.startDate,
        selectedWindow.endDate,
        'month',
      ),
      granularity: 'month',
    };
    const rows = await this.getExpenseCategoryRows(memberScope, memberId, window);
    const monthlyRows = await this.getMonthlyExpenseCategoryRows(
      memberScope,
      memberId,
      window,
    );
    const totalMinor = rows.reduce(
      (sum: number, row: ExpenseCategoryRow) => sum + row.amountMinor,
      0,
    );
    const fixedRows = rows.filter((row) =>
      fixedCommitmentCategories.has(row.categoryName),
    );
    const fixedMinor = fixedRows.reduce(
      (sum: number, row: ExpenseCategoryRow) => sum + row.amountMinor,
      0,
    );

    return {
      startDate: window.startDate,
      endDate: window.endDate,
      totalExpensesMinor: totalMinor,
      totalExpenses: this.toMajor(totalMinor),
      fixedCommitmentsMinor: fixedMinor,
      fixedCommitments: this.toMajor(fixedMinor),
      variableExpensesMinor: totalMinor - fixedMinor,
      variableExpenses: this.toMajor(totalMinor - fixedMinor),
      fixedShare: totalMinor > 0 ? fixedMinor / totalMinor : null,
      categories: fixedRows.map((row) => ({
        ...row,
        amount: this.toMajor(row.amountMinor),
        share: fixedMinor > 0 ? row.amountMinor / fixedMinor : 0,
      })),
      months: window.periods.map((period) => {
        const monthRows = monthlyRows.filter(
          (row: MonthlyExpenseCategoryRow) => row.period === period,
        );
        const monthFixedMinor = monthRows
          .filter((row: MonthlyExpenseCategoryRow) =>
            fixedCommitmentCategories.has(row.categoryName),
          )
          .reduce(
            (sum: number, row: MonthlyExpenseCategoryRow) =>
              sum + row.amountMinor,
            0,
          );
        const monthTotalMinor = monthRows.reduce(
          (sum: number, row: MonthlyExpenseCategoryRow) =>
            sum + row.amountMinor,
          0,
        );

        return {
          period,
          fixedCommitmentsMinor: monthFixedMinor,
          fixedCommitments: this.toMajor(monthFixedMinor),
          totalExpensesMinor: monthTotalMinor,
          totalExpenses: this.toMajor(monthTotalMinor),
          fixedShare:
            monthTotalMinor > 0 ? monthFixedMinor / monthTotalMinor : null,
        };
      }),
    };
  }

  async categoryTrend(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const selectedWindow = await this.periodWindow(query, memberScope, memberId);
    const limit = this.parseLimit(query.limit, 6, 12);
    const window: PeriodWindow = {
      ...selectedWindow,
      periods: this.periodKeys(
        selectedWindow.startDate,
        selectedWindow.endDate,
        'month',
      ),
      granularity: 'month',
    };
    const totals = await this.getExpenseCategoryRows(memberScope, memberId, window);
    const topCategories = totals.slice(0, limit);
    const categoryNames = new Set(
      topCategories.map((row: ExpenseCategoryRow) => row.categoryName),
    );
    const monthlyRows = await this.getMonthlyExpenseCategoryRows(
      memberScope,
      memberId,
      window,
    );

    return {
      startDate: window.startDate,
      endDate: window.endDate,
      categories: topCategories.map((row) => ({
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        categoryColor: row.categoryColor,
        categoryIcon: row.categoryIcon,
      })),
      months: window.periods.map((period) => {
        const values = monthlyRows.filter(
          (row: MonthlyExpenseCategoryRow) =>
            row.period === period && categoryNames.has(row.categoryName),
        );

        return {
          period,
          ...Object.fromEntries(
            topCategories.map((category: ExpenseCategoryRow) => [
              category.categoryName,
              this.toMajor(
                values.find(
                  (value: MonthlyExpenseCategoryRow) =>
                    value.categoryName === category.categoryName,
                )?.amountMinor ?? 0,
              ),
            ]),
          ),
        };
      }),
    };
  }

  async largeExpenses(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const window = await this.periodWindow(query, memberScope, memberId);
    const limit = this.parseLimit(query.limit, 10, 50);
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                t."id" AS "transactionId",
                t."bookingDate" AS "bookingDate",
                t."description" AS "description",
                t."merchant" AS "merchant",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                -t."amountMinor" AS "amountMinor"
              FROM "transactions" t
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE t."bookingDate" >= ? AND t."bookingDate" <= ? AND t."amountMinor" < 0
              ORDER BY -t."amountMinor" DESC
              LIMIT ?
            `,
            [window.startDate, window.endDate, limit],
          )
        : await this.dataSource.query(
            `
              SELECT
                t."id" AS "transactionId",
                t."bookingDate" AS "bookingDate",
                t."description" AS "description",
                t."merchant" AS "merchant",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END AS "amountMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE
                ts."ownerId" = ?
                AND t."bookingDate" >= ?
                AND t."bookingDate" <= ?
                AND ts."amountMinor" < 0
              ORDER BY "amountMinor" DESC
              LIMIT ?
            `,
            [memberId, window.startDate, window.endDate, limit],
          );

    return rows.map((row: Record<string, unknown>) => {
      const amountMinor = Number(row.amountMinor ?? 0);

      return {
        transactionId: String(row.transactionId),
        bookingDate: String(row.bookingDate),
        description: String(row.description ?? ''),
        merchant: (row.merchant as string | null) ?? null,
        categoryName: String(row.categoryName ?? 'Uncategorized'),
        categoryColor: (row.categoryColor as string | null) ?? null,
        categoryIcon: (row.categoryIcon as string | null) ?? null,
        amountMinor,
        amount: this.toMajor(amountMinor),
      };
    });
  }

  async budgetProgress(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const period = this.parsePeriod(query.period);
    const periodRange = this.periodRange(period);

    const budgets =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                b."id" AS "budgetId",
                b."name" AS "budgetName",
                b."totalLimitMinor" AS "totalLimitMinor",
                b."savingsTargetMinor" AS "savingsTargetMinor",
                coalesce(sum(bc."limitMinor"), 0) AS "categoryLimitMinor"
              FROM "budgets" b
              LEFT JOIN "budget_categories" bc ON bc."budgetId" = b."id"
              WHERE b."periodKey" = ? AND b."memberScope" = 'household' AND b."isActive" = 1
              GROUP BY b."id", b."name", b."totalLimitMinor", b."savingsTargetMinor"
            `,
            [period],
          )
        : await this.dataSource.query(
            `
              SELECT
                b."id" AS "budgetId",
                b."name" AS "budgetName",
                b."totalLimitMinor" AS "totalLimitMinor",
                b."savingsTargetMinor" AS "savingsTargetMinor",
                coalesce(sum(bc."limitMinor"), 0) AS "categoryLimitMinor"
              FROM "budgets" b
              LEFT JOIN "budget_categories" bc ON bc."budgetId" = b."id"
              WHERE
                b."periodKey" = ?
                AND b."memberScope" = 'member'
                AND b."ownerId" = ?
                AND b."isActive" = 1
              GROUP BY b."id", b."name", b."totalLimitMinor", b."savingsTargetMinor"
            `,
            [period, memberId],
          );

    const spentMinor = await this.sumExpenses(memberScope, memberId, periodRange);

    return budgets.map((row: Record<string, unknown>) => {
      const totalLimitMinor =
        row.totalLimitMinor === null || row.totalLimitMinor === undefined
          ? Number(row.categoryLimitMinor ?? 0)
          : Number(row.totalLimitMinor);
      const remainingMinor = totalLimitMinor - spentMinor;

      return {
        budgetId: String(row.budgetId),
        budgetName: String(row.budgetName),
        period,
        totalLimitMinor,
        totalLimit: this.toMajor(totalLimitMinor),
        spentMinor,
        spent: this.toMajor(spentMinor),
        remainingMinor,
        remaining: this.toMajor(remainingMinor),
        progress: totalLimitMinor > 0 ? spentMinor / totalLimitMinor : null,
        savingsTargetMinor: Number(row.savingsTargetMinor ?? 0),
        savingsTarget: this.toMajor(Number(row.savingsTargetMinor ?? 0)),
      };
    });
  }

  private async getMonthlyCashflowRows(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
  ): Promise<MonthlyCashflowRow[]> {
    const periodExpression = this.periodExpression('t."bookingDate"', window.granularity);
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                ${periodExpression} AS "period",
                coalesce(sum(CASE WHEN t."amountMinor" > 0 THEN t."amountMinor" ELSE 0 END), 0) AS "incomeMinor",
                coalesce(sum(CASE WHEN t."amountMinor" < 0 THEN -t."amountMinor" ELSE 0 END), 0) AS "expensesMinor",
                coalesce(sum(t."amountMinor"), 0) AS "netCashflowMinor"
              FROM "transactions" t
              WHERE t."bookingDate" >= ? AND t."bookingDate" <= ?
              GROUP BY ${periodExpression}
            `,
            [window.startDate, window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                ${periodExpression} AS "period",
                coalesce(sum(CASE WHEN ts."amountMinor" > 0 THEN ts."amountMinor" ELSE 0 END), 0) AS "incomeMinor",
                coalesce(sum(CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END), 0) AS "expensesMinor",
                coalesce(sum(ts."amountMinor"), 0) AS "netCashflowMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              WHERE
                ts."ownerId" = ?
                AND t."bookingDate" >= ?
                AND t."bookingDate" <= ?
              GROUP BY ${periodExpression}
            `,
            [memberId, window.startDate, window.endDate],
          );

    return rows.map((row: Record<string, unknown>) => ({
      period: String(row.period),
      incomeMinor: Number(row.incomeMinor ?? 0),
      expensesMinor: Number(row.expensesMinor ?? 0),
      netCashflowMinor: Number(row.netCashflowMinor ?? 0),
    }));
  }

  async forecast(query: AnalyticsQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const incomeBasis = this.parseIncomeBasis(query.incomeBasis);
    const lookbackMonths = this.parseLimit(query.lookbackMonths, 6, 24);
    const requestedEndDate = query.endDate
      ? this.parseDate(query.endDate, 'endDate')
      : null;
    const forecastStartDate =
      (await this.latestTransactionDate(memberScope, memberId)) ??
      this.dateKey(new Date());
    if (requestedEndDate && requestedEndDate <= forecastStartDate) {
      throw new BadRequestException('endDate must be after the forecast start date.');
    }
    const horizonMonths =
      requestedEndDate === null
        ? this.parseLimit(query.horizonMonths, 12, 60)
        : this.monthSpan(forecastStartDate, requestedEndDate);
    const currentPeriod = forecastStartDate.slice(0, 7);
    const lookbackStart = this.dateKey(
      new Date(
        Date.UTC(
          Number(currentPeriod.slice(0, 4)),
          Number(currentPeriod.slice(5, 7)) - lookbackMonths - 1,
          1,
        ),
      ),
    );
    const lookbackEnd = this.dateKey(
      new Date(
        Date.UTC(
          Number(currentPeriod.slice(0, 4)),
          Number(currentPeriod.slice(5, 7)) - 1,
          0,
        ),
      ),
    );
    const lookbackWindow: PeriodWindow = {
      startDate: lookbackStart,
      endDate: lookbackEnd,
      periods: this.periodKeys(lookbackStart, lookbackEnd, 'month'),
      granularity: 'month',
    };
    const currentBalanceMinor =
      (await this.latestBalance(memberScope, memberId, forecastStartDate)) ?? 0;
    const averageRows = await this.getMonthlyCashflowRows(
      memberScope,
      memberId,
      lookbackWindow,
    );
    const averageDivisor = lookbackMonths;
    const averageMonthlyIncomeMinor = Math.round(
      averageRows.reduce((sum, row) => sum + row.incomeMinor, 0) / averageDivisor,
    );
    const averageMonthlyExpensesMinor = Math.round(
      averageRows.reduce((sum, row) => sum + row.expensesMinor, 0) / averageDivisor,
    );
    const averageCategoryRows = await this.averageExpenseCategories(
      memberScope,
      memberId,
      lookbackWindow,
      averageDivisor,
    );
    const averageFixedMonthlyExpensesMinor =
      await this.averageFixedMonthlyExpenses(
        memberScope,
        memberId,
        lookbackWindow,
        averageDivisor,
      );
    const expectedSettings =
      incomeBasis === 'actual_plus_expected'
        ? await this.expectedIncomeSettings(memberScope, memberId)
        : null;
    const forecastMonthlyIncomeMinor =
      expectedSettings?.monthlySalaryNetMinor ?? averageMonthlyIncomeMinor;
    const historicalAverageSavingsMinor =
      averageMonthlyIncomeMinor - averageMonthlyExpensesMinor;
    const affordableSavingsMinor = Math.max(
      0,
      forecastMonthlyIncomeMinor - averageFixedMonthlyExpensesMinor,
    );
    const targetMonthlySavingsMinor = Math.min(
      Math.max(70000, historicalAverageSavingsMinor),
      affordableSavingsMinor,
    );
    const adjustedMonthlyExpensesMinor = Math.max(
      averageFixedMonthlyExpensesMinor,
      Math.min(
        averageMonthlyExpensesMinor,
        forecastMonthlyIncomeMinor - targetMonthlySavingsMinor,
      ),
    );
    const averageVariableMonthlyExpensesMinor = Math.max(
      0,
      adjustedMonthlyExpensesMinor - averageFixedMonthlyExpensesMinor,
    );
    const fixedDailyExpenseProfile = await this.averageFixedExpenseByDayOfMonth(
      memberScope,
      memberId,
      lookbackWindow,
      averageDivisor,
    );
    const futureDates =
      requestedEndDate === null
        ? this.futureDateKeys(forecastStartDate, horizonMonths)
        : this.futureDateKeysUntil(forecastStartDate, requestedEndDate);
    const futurePeriods = [...new Set(futureDates.map((date) => date.slice(0, 7)))];
    const projectionWindow: PeriodWindow = {
      startDate: futureDates[0],
      endDate: futureDates[futureDates.length - 1],
      periods: futureDates,
      granularity: 'day',
    };
    const salaryPaymentDay =
      expectedSettings?.monthlySalaryPaymentDay ??
      (await this.mostCommonIncomeDay(memberScope, memberId, lookbackWindow));
    const futureAccrualRows =
      incomeBasis === 'actual_plus_expected'
        ? await this.getMonthlyAccrualRows(memberScope, memberId, projectionWindow)
        : [];
    const futurePaymentDetails =
      incomeBasis === 'actual_plus_expected'
        ? expectedSettings
          ? [
              ...this.expectedPaymentDetailsFromSettings(
                expectedSettings,
                projectionWindow,
              ),
              ...(await this.getManualSpecialPaymentDetailsByDate(
                memberScope,
                memberId,
                projectionWindow,
              )),
            ]
          : await this.getExpectedPaymentRowsByDate(
              memberScope,
              memberId,
              projectionWindow,
            )
        : [];
    const futureThirdPillarContributions =
      await this.getThirdPillarContributionDetailsByDate(
        memberScope,
        memberId,
        projectionWindow,
      );
    const accrualByPeriod = new Map(
      futureAccrualRows.map((row) => [row.period, row.amountMinor]),
    );
    const paymentByPeriod = new Map<string, number>();
    const paymentDetailsByPeriod = new Map<string, ForecastExpectedPayment[]>();
    const thirdPillarContributionByPeriod = new Map<string, number>();
    const thirdPillarContributionDetailsByPeriod = new Map<
      string,
      ForecastExpectedPayment[]
    >();

    futurePaymentDetails.forEach((payment) => {
      paymentByPeriod.set(
        payment.expectedDate,
        (paymentByPeriod.get(payment.expectedDate) ?? 0) + payment.amountMinor,
      );
      paymentDetailsByPeriod.set(payment.expectedDate, [
        ...(paymentDetailsByPeriod.get(payment.expectedDate) ?? []),
        payment,
      ]);
    });
    futureThirdPillarContributions.forEach((payment) => {
      thirdPillarContributionByPeriod.set(
        payment.expectedDate,
        (thirdPillarContributionByPeriod.get(payment.expectedDate) ?? 0) +
          payment.amountMinor,
      );
      thirdPillarContributionDetailsByPeriod.set(payment.expectedDate, [
        ...(thirdPillarContributionDetailsByPeriod.get(payment.expectedDate) ??
          []),
        payment,
      ]);
    });
    const currentUnpaidAccruedMinor =
      incomeBasis === 'actual_plus_expected'
        ? await this.currentUnpaidAccruedIncome(
            memberScope,
            memberId,
            forecastStartDate,
          )
        : 0;
    let projectedRealBalanceMinor = currentBalanceMinor;
    let projectedExpectedCashBalanceMinor = currentBalanceMinor;
    let theoreticalBalanceMinor =
      currentBalanceMinor + currentUnpaidAccruedMinor;
    let unpaidAccruedMinor = currentUnpaidAccruedMinor;

    const points = futureDates.map((date) => {
      const expectedPaymentMinor = paymentByPeriod.get(date) ?? 0;
      const thirdPillarContributionMinor =
        thirdPillarContributionByPeriod.get(date) ?? 0;
      const accruedExpectedMinor = accrualByPeriod.get(date) ?? 0;
      const dayOfMonth = Number(date.slice(8, 10));
      const fallbackDailyExpenseMinor = this.averageDailyExpenseForDate(
        averageVariableMonthlyExpensesMinor,
        date,
      );
      const projectedExpensesMinor =
        (fixedDailyExpenseProfile.get(dayOfMonth) ?? 0) +
        fallbackDailyExpenseMinor +
        thirdPillarContributionMinor;
      const salaryIncomeMinor =
        dayOfMonth === this.clampedDayForDate(salaryPaymentDay, date)
          ? (expectedSettings?.monthlySalaryNetMinor ?? averageMonthlyIncomeMinor)
          : 0;
      const projectedIncomeMinor =
        incomeBasis === 'actual_plus_expected' && expectedSettings
          ? salaryIncomeMinor
          : dayOfMonth === this.clampedDayForDate(salaryPaymentDay, date)
            ? averageMonthlyIncomeMinor
            : 0;

      projectedRealBalanceMinor += projectedIncomeMinor - projectedExpensesMinor;
      projectedExpectedCashBalanceMinor +=
        projectedIncomeMinor -
        projectedExpensesMinor +
        (incomeBasis === 'actual_plus_expected' ? expectedPaymentMinor : 0);
      unpaidAccruedMinor = Math.max(
        0,
        unpaidAccruedMinor + accruedExpectedMinor - expectedPaymentMinor,
      );
      theoreticalBalanceMinor =
        projectedExpectedCashBalanceMinor +
        (incomeBasis === 'actual_plus_expected' ? unpaidAccruedMinor : 0);

      return {
        period: date,
        projectedIncomeMinor,
        projectedIncome: this.toMajor(projectedIncomeMinor),
        projectedExpensesMinor,
        projectedExpenses: this.toMajor(projectedExpensesMinor),
        expectedPaymentMinor,
        expectedPayment: this.toMajor(expectedPaymentMinor),
        expectedPayments: paymentDetailsByPeriod.get(date) ?? [],
        thirdPillarContributionMinor,
        thirdPillarContribution: this.toMajor(thirdPillarContributionMinor),
        thirdPillarContributions:
          thirdPillarContributionDetailsByPeriod.get(date) ?? [],
        accruedExpectedMinor,
        accruedExpected: this.toMajor(accruedExpectedMinor),
        projectedRealBalanceMinor,
        projectedRealBalance: this.toMajor(projectedRealBalanceMinor),
        projectedCashBalanceMinor: projectedExpectedCashBalanceMinor,
        projectedCashBalance: this.toMajor(projectedExpectedCashBalanceMinor),
        theoreticalBalanceMinor,
        theoreticalBalance: this.toMajor(theoreticalBalanceMinor),
      };
    });

    return {
      today: forecastStartDate,
      startPeriod: forecastStartDate,
      endDate: futureDates[futureDates.length - 1] ?? forecastStartDate,
      horizonMonths,
      lookbackMonths,
      lookbackStart,
      lookbackEnd,
      incomeBasis,
      currentBalanceMinor,
      currentBalance: this.toMajor(currentBalanceMinor),
      currentUnpaidAccruedMinor,
      currentUnpaidAccrued: this.toMajor(currentUnpaidAccruedMinor),
      currentTheoreticalBalanceMinor: currentBalanceMinor + currentUnpaidAccruedMinor,
      currentTheoreticalBalance: this.toMajor(
        currentBalanceMinor + currentUnpaidAccruedMinor,
      ),
      averageMonthlyIncomeMinor,
      averageMonthlyIncome: this.toMajor(averageMonthlyIncomeMinor),
      averageMonthlyExpensesMinor: adjustedMonthlyExpensesMinor,
      averageMonthlyExpenses: this.toMajor(adjustedMonthlyExpensesMinor),
      observedAverageMonthlyExpensesMinor: averageMonthlyExpensesMinor,
      observedAverageMonthlyExpenses: this.toMajor(averageMonthlyExpensesMinor),
      averageFixedMonthlyExpensesMinor,
      averageFixedMonthlyExpenses: this.toMajor(averageFixedMonthlyExpensesMinor),
      averageVariableMonthlyExpensesMinor,
      averageVariableMonthlyExpenses: this.toMajor(
        averageVariableMonthlyExpensesMinor,
      ),
      targetMonthlySavingsMinor,
      targetMonthlySavings: this.toMajor(targetMonthlySavingsMinor),
      salaryPaymentDay,
      averageExpenseCategories: averageCategoryRows,
      points,
    };
  }

  private async getMonthlyAccrualRows(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
  ): Promise<MonthlyAccrualRow[]> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT e."periodKey" AS "periodKey", coalesce(sum(e."accruedAmountMinor"), 0) AS "amountMinor"
              FROM "income_accrual_entries" e
              WHERE e."periodStart" >= ? AND e."periodStart" <= ?
              GROUP BY e."periodKey"
            `,
            [this.monthStartDate(window.startDate), window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT e."periodKey" AS "periodKey", coalesce(sum(e."accruedAmountMinor"), 0) AS "amountMinor"
              FROM "income_accrual_entries" e
              INNER JOIN "income_sources" s ON s."id" = e."sourceId"
              WHERE e."periodStart" >= ? AND e."periodStart" <= ?
                AND s."ownerId" = ?
              GROUP BY e."periodKey"
            `,
            [this.monthStartDate(window.startDate), window.endDate, memberId],
          );

    return this.expandMonthlyAccrualRows(
      rows.map((row: Record<string, unknown>) => ({
        periodKey: String(row.periodKey),
        amountMinor: Number(row.amountMinor ?? 0),
      })),
      window,
    );
  }

  private async getExpectedPaymentRows(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
  ): Promise<MonthlyAccrualRow[]> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT e."periodKey" AS "period", coalesce(sum(e."expectedPaymentAmountMinor"), 0) AS "amountMinor"
              FROM "income_accrual_entries" e
              WHERE e."periodStart" >= ? AND e."periodStart" <= ?
              GROUP BY e."periodKey"
            `,
            [window.startDate, window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT e."periodKey" AS "period", coalesce(sum(e."expectedPaymentAmountMinor"), 0) AS "amountMinor"
              FROM "income_accrual_entries" e
              INNER JOIN "income_sources" s ON s."id" = e."sourceId"
              WHERE e."periodStart" >= ? AND e."periodStart" <= ?
                AND s."ownerId" = ?
              GROUP BY e."periodKey"
            `,
            [window.startDate, window.endDate, memberId],
          );

    return rows.map((row: Record<string, unknown>) => ({
      period: String(row.period),
      amountMinor: Number(row.amountMinor ?? 0),
    }));
  }

  private async getExpectedPaymentRowsByDate(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
  ): Promise<ForecastExpectedPayment[]> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                r."id" AS "id",
                r."componentType" AS "type",
                r."name" AS "name",
                e."periodKey" AS "period",
                e."expectedPaymentAmountMinor" AS "amountMinor",
                e."currency" AS "currency",
                r."paymentDay" AS "paymentDay",
                r."notes" AS "notes",
                s."sourceType" AS "sourceType"
              FROM "income_accrual_entries" e
              INNER JOIN "income_accrual_rules" r ON r."id" = e."ruleId"
              INNER JOIN "income_sources" s ON s."id" = e."sourceId"
              WHERE e."periodStart" >= ? AND e."periodStart" <= ?
                AND e."expectedPaymentAmountMinor" > 0
                AND r."isActive" = 1
                AND s."isActive" = 1
            `,
            [this.monthStartDate(window.startDate), window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                r."id" AS "id",
                r."componentType" AS "type",
                r."name" AS "name",
                e."periodKey" AS "period",
                e."expectedPaymentAmountMinor" AS "amountMinor",
                e."currency" AS "currency",
                r."paymentDay" AS "paymentDay",
                r."notes" AS "notes",
                s."sourceType" AS "sourceType"
              FROM "income_accrual_entries" e
              INNER JOIN "income_accrual_rules" r ON r."id" = e."ruleId"
              INNER JOIN "income_sources" s ON s."id" = e."sourceId"
              WHERE e."periodStart" >= ? AND e."periodStart" <= ?
                AND e."expectedPaymentAmountMinor" > 0
                AND s."ownerId" = ?
                AND r."isActive" = 1
                AND s."isActive" = 1
            `,
            [this.monthStartDate(window.startDate), window.endDate, memberId],
          );
    const payments: ForecastExpectedPayment[] = [];

    rows.forEach((row: Record<string, unknown>) => {
      const period = String(row.period);
      const paymentDay = Number(row.paymentDay ?? 25);
      const date = `${period}-${String(
        this.clampedDayForPeriod(paymentDay, period),
      ).padStart(2, '0')}`;

      if (date < window.startDate || date > window.endDate) {
        return;
      }

      const amountMinor = Number(row.amountMinor ?? 0);
      const type = String(row.type ?? 'expected_payment');

      payments.push({
        id: String(row.id),
        type,
        name: String(row.name ?? this.defaultPaymentName(type)),
        expectedDate: date,
        amountMinor,
        amount: this.toMajor(amountMinor),
        currency: String(row.currency ?? 'CHF'),
        sourceType: String(row.sourceType ?? 'income_accrual'),
        notes: (row.notes as string | null) ?? null,
        editable: type === 'manual_special_payment',
      });
    });

    return payments;
  }

  private async getManualSpecialPaymentDetailsByDate(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
  ): Promise<ForecastExpectedPayment[]> {
    const payments = await this.getExpectedPaymentRowsByDate(
      memberScope,
      memberId,
      window,
    );

    return payments.filter((payment) => payment.type === 'manual_special_payment');
  }

  private async getThirdPillarContributionDetailsByDate(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
  ): Promise<ForecastExpectedPayment[]> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                p."id" AS "id",
                p."currency" AS "currency",
                a."validFrom" AS "validFrom",
                a."annualSavingsContributionMinor" AS "annualSavingsContributionMinor",
                a."notes" AS "notes"
              FROM "pension_plans" p
              INNER JOIN "pension_projection_assumptions" a ON a."planId" = p."id"
              WHERE p."provider" = ? AND p."isActive" = 1
            `,
            [thirdPillarProvider],
          )
        : await this.dataSource.query(
            `
              SELECT
                p."id" AS "id",
                p."currency" AS "currency",
                a."validFrom" AS "validFrom",
                a."annualSavingsContributionMinor" AS "annualSavingsContributionMinor",
                a."notes" AS "notes"
              FROM "pension_plans" p
              INNER JOIN "pension_projection_assumptions" a ON a."planId" = p."id"
              WHERE p."provider" = ? AND p."isActive" = 1 AND p."ownerId" = ?
            `,
            [thirdPillarProvider, memberId],
          );
    const lumpSumRows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                m."id" AS "id",
                m."movementDate" AS "movementDate",
                m."amountMinor" AS "amountMinor",
                m."currency" AS "currency",
                m."remarks" AS "remarks"
              FROM "pension_movements" m
              INNER JOIN "pension_plans" p ON p."id" = m."planId"
              WHERE p."provider" = ?
                AND p."isActive" = 1
                AND m."movementType" = 'purchase'
                AND m."movementDate" >= ?
                AND m."movementDate" <= ?
            `,
            [thirdPillarProvider, window.startDate, window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                m."id" AS "id",
                m."movementDate" AS "movementDate",
                m."amountMinor" AS "amountMinor",
                m."currency" AS "currency",
                m."remarks" AS "remarks"
              FROM "pension_movements" m
              INNER JOIN "pension_plans" p ON p."id" = m."planId"
              WHERE p."provider" = ?
                AND p."isActive" = 1
                AND p."ownerId" = ?
                AND m."movementType" = 'purchase'
                AND m."movementDate" >= ?
                AND m."movementDate" <= ?
            `,
            [thirdPillarProvider, memberId, window.startDate, window.endDate],
          );
    const payments: ForecastExpectedPayment[] = [];

    rows.forEach((row: Record<string, unknown>) => {
      const validFrom = String(row.validFrom);
      const notes = this.parseJsonNotes(row.notes);
      const monthlyContributionMinor = Number(
        notes.monthlyContributionMinor ??
          Math.round(Number(row.annualSavingsContributionMinor ?? 0) / 12),
      );
      const contributionDay = Number(notes.contributionDay ?? 25);

      if (monthlyContributionMinor <= 0) {
        return;
      }

      for (const period of this.periodKeys(window.startDate, window.endDate, 'month')) {
        const date = `${period}-${String(
          this.clampedDayForPeriod(contributionDay, period),
        ).padStart(2, '0')}`;

        if (date < window.startDate || date > window.endDate || date < validFrom) {
          continue;
        }

        payments.push({
          id: `generated:third_pillar_contribution:${String(row.id)}:${period}`,
          type: 'third_pillar_contribution',
          name: 'Third pillar contribution',
          expectedDate: date,
          amountMinor: monthlyContributionMinor,
          amount: this.toMajor(monthlyContributionMinor),
          currency: String(row.currency ?? 'CHF'),
          sourceType: 'third_pillar',
          notes: null,
          editable: false,
        });
      }
    });
    lumpSumRows.forEach((row: Record<string, unknown>) => {
      const amountMinor = Number(row.amountMinor ?? 0);

      if (amountMinor <= 0) {
        return;
      }

      payments.push({
        id: String(row.id),
        type: 'third_pillar_lump_sum_contribution',
        name: 'Third pillar lump sum contribution',
        expectedDate: String(row.movementDate),
        amountMinor,
        amount: this.toMajor(amountMinor),
        currency: String(row.currency ?? 'CHF'),
        sourceType: 'third_pillar',
        notes: (row.remarks as string | null) ?? null,
        editable: true,
      });
    });

    return payments;
  }

  private async currentUnpaidAccruedIncome(
    memberScope: MemberScope,
    memberId: string | null,
    today: string,
  ) {
    const currentPeriod = today.slice(0, 7);
    const ruleRows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT r."id" AS "ruleId", r."componentType" AS "componentType", r."paymentMonth" AS "paymentMonth"
              FROM "income_accrual_rules" r
              WHERE r."isActive" = 1 AND r."includeInAccruedIncome" = 1
            `,
          )
        : await this.dataSource.query(
            `
              SELECT r."id" AS "ruleId", r."componentType" AS "componentType", r."paymentMonth" AS "paymentMonth"
              FROM "income_accrual_rules" r
              INNER JOIN "income_sources" s ON s."id" = r."sourceId"
              WHERE r."isActive" = 1 AND r."includeInAccruedIncome" = 1
                AND s."ownerId" = ?
            `,
            [memberId],
          );
    const rules = ruleRows.map((row: Record<string, unknown>) => ({
      ruleId: String(row.ruleId),
      componentType: String(row.componentType),
      paymentMonth:
        row.paymentMonth === null || row.paymentMonth === undefined
          ? null
          : Number(row.paymentMonth),
    })) as ForecastAccrualRuleRow[];
    let totalMinor = 0;

    for (const rule of rules) {
      const startPeriod = this.unpaidAccrualStartPeriod(
        currentPeriod,
        rule.paymentMonth,
      );
      const rows = await this.dataSource.query(
        `
          SELECT coalesce(sum(e."accruedAmountMinor" - e."expectedPaymentAmountMinor"), 0) AS "amountMinor"
          FROM "income_accrual_entries" e
          WHERE e."ruleId" = ? AND e."periodKey" >= ? AND e."periodKey" <= ?
        `,
        [rule.ruleId, startPeriod, currentPeriod],
      );
      totalMinor += Math.max(
        0,
        Number((rows[0] as Record<string, unknown> | undefined)?.amountMinor ?? 0),
      );
    }

    return totalMinor;
  }

  private unpaidAccrualStartPeriod(currentPeriod: string, paymentMonth: number | null) {
    if (!paymentMonth) {
      return `${currentPeriod.slice(0, 4)}-01`;
    }

    const currentYear = Number(currentPeriod.slice(0, 4));
    const currentMonth = Number(currentPeriod.slice(5, 7));
    const startYear = currentMonth > paymentMonth ? currentYear : currentYear - 1;
    const startMonth = currentMonth > paymentMonth ? paymentMonth + 1 : paymentMonth + 1;
    const normalizedDate = new Date(Date.UTC(startYear, startMonth - 1, 1));

    return `${normalizedDate.getUTCFullYear()}-${String(
      normalizedDate.getUTCMonth() + 1,
    ).padStart(2, '0')}`;
  }

  private async expectedIncomeSettings(
    memberScope: MemberScope,
    memberId: string | null,
  ): Promise<ExpectedIncomeSettings | null> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                s."notes" AS "notes",
                r."componentType" AS "componentType",
                r."annualAmountMinor" AS "annualAmountMinor",
                r."paymentMonth" AS "paymentMonth"
              FROM "income_sources" s
              LEFT JOIN "income_accrual_rules" r ON r."sourceId" = s."id" AND r."isActive" = 1
              WHERE s."sourceType" = 'expected_employment' AND s."isActive" = 1
                AND s."ownerId" IS NULL
            `,
          )
        : await this.dataSource.query(
            `
              SELECT
                s."notes" AS "notes",
                r."componentType" AS "componentType",
                r."annualAmountMinor" AS "annualAmountMinor",
                r."paymentMonth" AS "paymentMonth"
              FROM "income_sources" s
              LEFT JOIN "income_accrual_rules" r ON r."sourceId" = s."id" AND r."isActive" = 1
              WHERE s."sourceType" = 'expected_employment' AND s."isActive" = 1
                AND s."ownerId" = ?
            `,
            [memberId],
          );
    const notes = (rows[0] as Record<string, unknown> | undefined)?.notes;

    if (typeof notes !== 'string') {
      return null;
    }

    try {
      const parsed = JSON.parse(notes) as Record<string, unknown>;
      const ruleRows: Array<{
        componentType: string;
        annualAmountMinor: number;
        paymentMonth: number;
      }> = rows.map((row: Record<string, unknown>) => ({
        componentType: String(row.componentType ?? ''),
        annualAmountMinor: Number(row.annualAmountMinor ?? 0),
        paymentMonth: Number(row.paymentMonth ?? 0),
      }));
      const thirteenthRule = ruleRows.find(
        (row) => row.componentType === 'thirteenth_salary',
      );
      const bonusRule = ruleRows.find(
        (row) => row.componentType === 'annual_bonus',
      );
      return {
        monthlySalaryNetMinor: Number(parsed.monthlySalaryNetMinor ?? 0),
        monthlySalaryPaymentDay: Number(parsed.monthlySalaryPaymentDay ?? 25),
        thirteenthSalaryNetMinor: thirteenthRule?.annualAmountMinor ?? 0,
        thirteenthPaymentMonth: thirteenthRule?.paymentMonth || 12,
        bonusAnnualNetMinor: bonusRule?.annualAmountMinor ?? 0,
        bonusPaymentMonth: bonusRule?.paymentMonth || 3,
      };
    } catch {
      return null;
    }
  }

  private expectedPaymentDetailsFromSettings(
    settings: ExpectedIncomeSettings,
    window: PeriodWindow,
  ): ForecastExpectedPayment[] {
    const rows: ForecastExpectedPayment[] = [];

    for (const period of this.periodKeys(window.startDate, window.endDate, 'month')) {
      const month = Number(period.slice(5, 7));

      if (month === settings.thirteenthPaymentMonth) {
        const periodDate = `${period}-${String(
          this.clampedDayForPeriod(settings.monthlySalaryPaymentDay, period),
        ).padStart(2, '0')}`;

        if (
          settings.thirteenthSalaryNetMinor > 0 &&
          periodDate >= window.startDate &&
          periodDate <= window.endDate
        ) {
          rows.push({
            id: `generated:thirteenth_salary:${period}`,
            type: 'thirteenth_salary',
            name: '13th salary',
            expectedDate: periodDate,
            amountMinor: settings.thirteenthSalaryNetMinor,
            amount: this.toMajor(settings.thirteenthSalaryNetMinor),
            currency: 'CHF',
            sourceType: 'expected_employment',
            notes: null,
            editable: false,
          });
        }
      }

      if (month === settings.bonusPaymentMonth) {
        const periodDate = `${period}-${String(
          this.clampedDayForPeriod(settings.monthlySalaryPaymentDay, period),
        ).padStart(2, '0')}`;

        if (
          settings.bonusAnnualNetMinor > 0 &&
          periodDate >= window.startDate &&
          periodDate <= window.endDate
        ) {
          rows.push({
            id: `generated:annual_bonus:${period}`,
            type: 'annual_bonus',
            name: 'Annual bonus',
            expectedDate: periodDate,
            amountMinor: settings.bonusAnnualNetMinor,
            amount: this.toMajor(settings.bonusAnnualNetMinor),
            currency: 'CHF',
            sourceType: 'expected_employment',
            notes: null,
            editable: false,
          });
        }
      }
    }

    return rows;
  }

  private defaultPaymentName(type: string) {
    if (type === 'thirteenth_salary') return '13th salary';
    if (type === 'annual_bonus') return 'Annual bonus';
    if (type === 'manual_special_payment') return 'Manual special payment';
    return 'Expected payment';
  }

  private parseJsonNotes(value: unknown) {
    if (typeof value !== 'string') {
      return {} as Record<string, unknown>;
    }

    try {
      const parsed = JSON.parse(value);
      return typeof parsed === 'object' && parsed !== null
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }

  private async averageFixedExpenseByDayOfMonth(
    memberScope: MemberScope,
    memberId: string | null,
    window: Pick<PeriodWindow, 'startDate' | 'endDate'>,
    divisor: number,
  ) {
    const fixedCategories = [...fixedCommitmentCategories];
    const placeholders = fixedCategories.map(() => '?').join(', ');
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                cast(strftime('%d', t."bookingDate") AS integer) AS "dayOfMonth",
                coalesce(sum(CASE WHEN t."amountMinor" < 0 THEN -t."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transactions" t
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE t."bookingDate" >= ? AND t."bookingDate" <= ? AND t."amountMinor" < 0
                AND c."name" IN (${placeholders})
              GROUP BY "dayOfMonth"
            `,
            [window.startDate, window.endDate, ...fixedCategories],
          )
        : await this.dataSource.query(
            `
              SELECT
                cast(strftime('%d', t."bookingDate") AS integer) AS "dayOfMonth",
                coalesce(sum(CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE
                ts."ownerId" = ?
                AND t."bookingDate" >= ?
                AND t."bookingDate" <= ?
                AND ts."amountMinor" < 0
                AND c."name" IN (${placeholders})
              GROUP BY "dayOfMonth"
            `,
            [memberId, window.startDate, window.endDate, ...fixedCategories],
          );
    const profile = new Map<number, number>();

    rows.forEach((row: Record<string, unknown>) => {
      profile.set(
        Number(row.dayOfMonth),
        Math.round(Number(row.amountMinor ?? 0) / divisor),
      );
    });

    return profile;
  }

  private async averageFixedMonthlyExpenses(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
    divisor: number,
  ) {
    const rows = await this.getExpenseCategoryRows(memberScope, memberId, window);
    const fixedMinor = rows
      .filter((row) => fixedCommitmentCategories.has(row.categoryName))
      .reduce((sum, row) => sum + row.amountMinor, 0);

    return Math.round(fixedMinor / divisor);
  }

  private async mostCommonIncomeDay(
    memberScope: MemberScope,
    memberId: string | null,
    window: Pick<PeriodWindow, 'startDate' | 'endDate'>,
  ) {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT cast(strftime('%d', t."bookingDate") AS integer) AS "dayOfMonth", count(*) AS "count"
              FROM "transactions" t
              WHERE t."bookingDate" >= ? AND t."bookingDate" <= ? AND t."amountMinor" > 0
              GROUP BY "dayOfMonth"
              ORDER BY "count" DESC
              LIMIT 1
            `,
            [window.startDate, window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT cast(strftime('%d', t."bookingDate") AS integer) AS "dayOfMonth", count(*) AS "count"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              WHERE ts."ownerId" = ? AND t."bookingDate" >= ? AND t."bookingDate" <= ? AND ts."amountMinor" > 0
              GROUP BY "dayOfMonth"
              ORDER BY "count" DESC
              LIMIT 1
            `,
            [memberId, window.startDate, window.endDate],
          );

    return Number((rows[0] as Record<string, unknown> | undefined)?.dayOfMonth ?? 25);
  }

  private async averageExpenseCategories(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
    divisor: number,
  ) {
    const rows = await this.getExpenseCategoryRows(memberScope, memberId, window);

    return rows.slice(0, 8).map((row) => ({
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      categoryColor: row.categoryColor,
      categoryIcon: row.categoryIcon,
      averageMonthlyAmountMinor: Math.round(row.amountMinor / divisor),
      averageMonthlyAmount: this.toMajor(Math.round(row.amountMinor / divisor)),
      totalAmountMinor: row.amountMinor,
      totalAmount: this.toMajor(row.amountMinor),
    }));
  }

  private async latestBalance(
    memberScope: MemberScope,
    memberId: string | null,
    date: string,
  ) {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                coalesce(t."accountId", t."source") AS "accountKey",
                t."bookingDate" AS "bookingDate",
                coalesce(t."valueDate", t."bookingDate") AS "valueDate",
                t."balanceAfterMinor" AS "balanceAfterMinor"
              FROM "transactions" t
              WHERE t."bookingDate" <= ? AND t."balanceAfterMinor" IS NOT NULL
              ORDER BY
                t."bookingDate" ASC,
                coalesce(t."valueDate", t."bookingDate") ASC,
                t."balanceAfterMinor" ASC
            `,
            [date],
          )
        : await this.dataSource.query(
            `
              SELECT
                coalesce(t."accountId", t."source") AS "accountKey",
                t."bookingDate" AS "bookingDate",
                coalesce(t."valueDate", t."bookingDate") AS "valueDate",
                t."balanceAfterMinor" AS "balanceAfterMinor"
              FROM "transactions" t
              LEFT JOIN "accounts" a ON a."id" = t."accountId"
              WHERE t."bookingDate" <= ?
                AND t."balanceAfterMinor" IS NOT NULL
                AND (t."ownerId" = ? OR a."ownerId" = ?)
              ORDER BY
                t."bookingDate" ASC,
                coalesce(t."valueDate", t."bookingDate") ASC,
                t."balanceAfterMinor" ASC
            `,
            [date, memberId, memberId],
          );

    if (rows.length === 0) {
      return null;
    }

    const latestByAccount = new Map<string, BalanceCheckpoint>();

    rows.forEach((row: Record<string, unknown>) => {
      latestByAccount.set(String(row.accountKey), {
        accountKey: String(row.accountKey),
        bookingDate: String(row.bookingDate),
        valueDate: String(row.valueDate),
        balanceAfterMinor: Number(row.balanceAfterMinor ?? 0),
      });
    });

    return [...latestByAccount.values()].reduce(
      (sum, checkpoint) => sum + checkpoint.balanceAfterMinor,
      0,
    );
  }

  private async latestTransactionDate(
    memberScope: MemberScope,
    memberId: string | null,
  ) {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT max(t."bookingDate") AS "bookingDate"
              FROM "transactions" t
            `,
          )
        : await this.dataSource.query(
            `
              SELECT max(t."bookingDate") AS "bookingDate"
              FROM "transactions" t
              LEFT JOIN "accounts" a ON a."id" = t."accountId"
              LEFT JOIN "transaction_splits" ts ON ts."transactionId" = t."id"
              WHERE t."ownerId" = ? OR a."ownerId" = ? OR ts."ownerId" = ?
            `,
            [memberId, memberId, memberId],
          );
    const bookingDate = (rows[0] as Record<string, unknown> | undefined)
      ?.bookingDate;

    return typeof bookingDate === 'string' ? bookingDate : null;
  }

  private futureMonthPeriods(startPeriod: string, count: number) {
    const [year, month] = startPeriod.split('-').map(Number);
    const current = new Date(Date.UTC(year, month - 1, 1));
    const periods: string[] = [];

    current.setUTCMonth(current.getUTCMonth() + 1);

    for (let index = 0; index < count; index += 1) {
      periods.push(
        `${current.getUTCFullYear()}-${String(current.getUTCMonth() + 1).padStart(2, '0')}`,
      );
      current.setUTCMonth(current.getUTCMonth() + 1);
    }

    return periods;
  }

  private futureDateKeys(today: string, horizonMonths: number) {
    const start = new Date(`${today}T00:00:00Z`);
    const end = new Date(`${today}T00:00:00Z`);
    const dates: string[] = [];

    start.setUTCDate(start.getUTCDate() + 1);
    end.setUTCMonth(end.getUTCMonth() + horizonMonths);

    while (start <= end) {
      dates.push(this.dateKey(start));
      start.setUTCDate(start.getUTCDate() + 1);
    }

    return dates;
  }

  private futureDateKeysUntil(today: string, endDate: string) {
    const start = new Date(`${today}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    const dates: string[] = [];

    start.setUTCDate(start.getUTCDate() + 1);

    while (start <= end) {
      dates.push(this.dateKey(start));
      start.setUTCDate(start.getUTCDate() + 1);
    }

    return dates;
  }

  private monthSpan(startDate: string, endDate: string) {
    const [startYear, startMonth] = startDate.slice(0, 7).split('-').map(Number);
    const [endYear, endMonth] = endDate.slice(0, 7).split('-').map(Number);

    return Math.max(1, (endYear - startYear) * 12 + endMonth - startMonth);
  }

  private averageDailyExpenseForDate(monthlyAmountMinor: number, date: string) {
    const [year, month] = date.slice(0, 7).split('-').map(Number);
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();

    return Math.round(monthlyAmountMinor / days);
  }

  private clampedDayForDate(day: number, date: string) {
    return this.clampedDayForPeriod(day, date.slice(0, 7));
  }

  private clampedDayForPeriod(day: number, period: string) {
    const [year, month] = period.split('-').map(Number);
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();

    return Math.min(Math.max(1, day), days);
  }

  private expandMonthlyAccrualRows(
    rows: MonthlyAccrualSourceRow[],
    window: PeriodWindow,
  ): MonthlyAccrualRow[] {
    if (window.granularity === 'month') {
      return rows.map((row) => ({
        period: row.periodKey,
        amountMinor: row.amountMinor,
      }));
    }

    const amountByPeriod = new Map<string, number>();

    rows.forEach((row) => {
      const [year, month] = row.periodKey.split('-').map(Number);
      const daysInPeriodMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const dailyAmountMinor = row.amountMinor / daysInPeriodMonth;

      for (let day = 1; day <= daysInPeriodMonth; day += 1) {
        const date = this.dateKey(new Date(Date.UTC(year, month - 1, day)));

        if (date < window.startDate || date > window.endDate) {
          continue;
        }

        const period = this.periodKey(
          new Date(`${date}T00:00:00Z`),
          window.granularity,
        );
        amountByPeriod.set(
          period,
          (amountByPeriod.get(period) ?? 0) + dailyAmountMinor,
        );
      }
    });

    return [...amountByPeriod.entries()].map(([period, amountMinor]) => ({
      period,
      amountMinor: Math.round(amountMinor),
    }));
  }

  private async getBalanceByPeriod(
    memberScope: MemberScope,
    memberId: string | null,
    window: PeriodWindow,
  ) {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                coalesce(t."accountId", t."source") AS "accountKey",
                t."bookingDate" AS "bookingDate",
                coalesce(t."valueDate", t."bookingDate") AS "valueDate",
                t."balanceAfterMinor" AS "balanceAfterMinor"
              FROM "transactions" t
              WHERE t."bookingDate" <= ? AND t."balanceAfterMinor" IS NOT NULL
              ORDER BY
                t."bookingDate" ASC,
                coalesce(t."valueDate", t."bookingDate") ASC,
                t."balanceAfterMinor" ASC
            `,
            [window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                coalesce(t."accountId", t."source") AS "accountKey",
                t."bookingDate" AS "bookingDate",
                coalesce(t."valueDate", t."bookingDate") AS "valueDate",
                t."balanceAfterMinor" AS "balanceAfterMinor"
              FROM "transactions" t
              LEFT JOIN "accounts" a ON a."id" = t."accountId"
              WHERE
                t."bookingDate" <= ?
                AND t."balanceAfterMinor" IS NOT NULL
                AND (t."ownerId" = ? OR a."ownerId" = ?)
              ORDER BY
                t."bookingDate" ASC,
                coalesce(t."valueDate", t."bookingDate") ASC,
                t."balanceAfterMinor" ASC
            `,
            [window.endDate, memberId, memberId],
          );

    const checkpoints = rows.map((row: Record<string, unknown>) => ({
      accountKey: String(row.accountKey),
      bookingDate: String(row.bookingDate),
      valueDate: String(row.valueDate),
      balanceAfterMinor: Number(row.balanceAfterMinor ?? 0),
    }));

    const balanceByPeriod = new Map<string, number | null>();

    for (const period of window.periods) {
      const periodEnd = this.periodEndDate(period, window.granularity);
      const latestByAccount = new Map<string, BalanceCheckpoint>();

      for (const checkpoint of checkpoints) {
        if (checkpoint.bookingDate > periodEnd) {
          break;
        }

        latestByAccount.set(checkpoint.accountKey, checkpoint);
      }

      if (latestByAccount.size === 0) {
        balanceByPeriod.set(period, null);
        continue;
      }

      balanceByPeriod.set(
        period,
        [...latestByAccount.values()].reduce(
          (sum, checkpoint) => sum + checkpoint.balanceAfterMinor,
          0,
        ),
      );
    }

    return balanceByPeriod;
  }

  private async getExpenseCategoryRows(
    memberScope: MemberScope,
    memberId: string | null,
    window: Pick<PeriodWindow, 'startDate' | 'endDate'>,
  ): Promise<ExpenseCategoryRow[]> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                c."id" AS "categoryId",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                count(*) AS "count",
                coalesce(sum(CASE WHEN t."amountMinor" < 0 THEN -t."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transactions" t
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE t."bookingDate" >= ? AND t."bookingDate" <= ? AND t."amountMinor" < 0
              GROUP BY c."id", c."name", c."color", c."icon"
              ORDER BY "amountMinor" DESC
            `,
            [window.startDate, window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                c."id" AS "categoryId",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                count(*) AS "count",
                coalesce(sum(CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE
                ts."ownerId" = ?
                AND t."bookingDate" >= ?
                AND t."bookingDate" <= ?
                AND ts."amountMinor" < 0
              GROUP BY c."id", c."name", c."color", c."icon"
              ORDER BY "amountMinor" DESC
            `,
            [memberId, window.startDate, window.endDate],
          );

    return rows.map((row: Record<string, unknown>) => ({
      categoryId: (row.categoryId as string | null) ?? null,
      categoryName: String(row.categoryName ?? 'Uncategorized'),
      categoryColor: (row.categoryColor as string | null) ?? null,
      categoryIcon: (row.categoryIcon as string | null) ?? null,
      count: Number(row.count ?? 0),
      amountMinor: Number(row.amountMinor ?? 0),
    }));
  }

  private async getMonthlyExpenseCategoryRows(
    memberScope: MemberScope,
    memberId: string | null,
    window: Pick<PeriodWindow, 'startDate' | 'endDate'>,
  ): Promise<MonthlyExpenseCategoryRow[]> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                strftime('%Y-%m', t."bookingDate") AS "period",
                c."id" AS "categoryId",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                coalesce(sum(CASE WHEN t."amountMinor" < 0 THEN -t."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transactions" t
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE t."bookingDate" >= ? AND t."bookingDate" <= ? AND t."amountMinor" < 0
              GROUP BY "period", c."id", c."name", c."color", c."icon"
            `,
            [window.startDate, window.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                strftime('%Y-%m', t."bookingDate") AS "period",
                c."id" AS "categoryId",
                coalesce(c."name", 'Uncategorized') AS "categoryName",
                c."color" AS "categoryColor",
                c."icon" AS "categoryIcon",
                coalesce(sum(CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              LEFT JOIN "categories" c ON c."id" = t."categoryId"
              WHERE
                ts."ownerId" = ?
                AND t."bookingDate" >= ?
                AND t."bookingDate" <= ?
                AND ts."amountMinor" < 0
              GROUP BY "period", c."id", c."name", c."color", c."icon"
            `,
            [memberId, window.startDate, window.endDate],
          );

    return rows.map((row: Record<string, unknown>) => ({
      period: String(row.period),
      categoryId: (row.categoryId as string | null) ?? null,
      categoryName: String(row.categoryName ?? 'Uncategorized'),
      categoryColor: (row.categoryColor as string | null) ?? null,
      categoryIcon: (row.categoryIcon as string | null) ?? null,
      amountMinor: Number(row.amountMinor ?? 0),
    }));
  }

  private async sumExpenses(
    memberScope: MemberScope,
    memberId: string | null,
    periodRange: { startDate: string; endDate: string },
  ) {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT coalesce(sum(CASE WHEN "amountMinor" < 0 THEN -"amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transactions"
              WHERE "bookingDate" >= ? AND "bookingDate" <= ?
            `,
            [periodRange.startDate, periodRange.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT coalesce(sum(CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END), 0) AS "amountMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              WHERE ts."ownerId" = ? AND t."bookingDate" >= ? AND t."bookingDate" <= ?
            `,
            [memberId, periodRange.startDate, periodRange.endDate],
          );

    return Number((rows[0] as Record<string, unknown>).amountMinor ?? 0);
  }

  private currentSavingsStreak(months: Array<{ saved: boolean }>) {
    let streak = 0;

    for (let index = months.length - 1; index >= 0; index -= 1) {
      if (!months[index].saved) {
        break;
      }

      streak += 1;
    }

    return streak;
  }

  private parseMemberScope(value: string | undefined): MemberScope {
    if (value === undefined || value === 'household') {
      return 'household';
    }

    if (value === 'member') {
      return 'member';
    }

    throw new BadRequestException('memberScope must be household or member.');
  }

  private parseMemberId(memberScope: MemberScope, value: string | undefined) {
    if (memberScope === 'household') {
      return null;
    }

    if (!value) {
      throw new BadRequestException('memberId is required for member scope.');
    }

    return value;
  }

  private parseLimit(value: string | undefined, fallback: number, max = 50) {
    const parsed = Number(value ?? fallback);

    if (!Number.isInteger(parsed) || parsed < 1) {
      return fallback;
    }

    return Math.min(parsed, max);
  }

  private parseIncomeBasis(value: string | undefined): IncomeBasis {
    if (value === undefined || value === 'actual') {
      return 'actual';
    }

    if (value === 'actual_plus_expected') {
      return 'actual_plus_expected';
    }

    throw new BadRequestException(
      'incomeBasis must be actual or actual_plus_expected.',
    );
  }

  private async periodWindow(
    query: AnalyticsQuery,
    memberScope: MemberScope,
    memberId: string | null,
  ): Promise<PeriodWindow> {
    if (query.allTime === 'true') {
      const startDate =
        (await this.firstTransactionDate(memberScope, memberId)) ??
        this.dateKey(new Date());
      const endDate = this.parseDate(query.endDate, 'endDate');
      const granularity = this.parseGranularity(
        query.granularity,
        startDate,
        endDate,
      );

      return {
        periods: this.periodKeys(startDate, endDate, granularity),
        startDate,
        endDate,
        granularity,
      };
    }

    if (query.startDate || query.endDate) {
      const endDate = this.parseDate(query.endDate, 'endDate');
      const startDate = this.parseDate(query.startDate, 'startDate');
      const granularity = this.parseGranularity(
        query.granularity,
        startDate,
        endDate,
      );

      return {
        periods: this.periodKeys(startDate, endDate, granularity),
        startDate,
        endDate,
        granularity,
      };
    }

    const months = this.parseLimit(query.months, 12);
    const endPeriod = this.parsePeriod(query.endPeriod);
    const [endYear, endMonth] = endPeriod.split('-').map(Number);
    const startDate = this.dateKey(
      new Date(Date.UTC(endYear, endMonth - months, 1)),
    );
    const endDate = this.periodRange(endPeriod).endDate;

    return {
      periods: this.periodKeys(startDate, endDate, 'month'),
      startDate,
      endDate,
      granularity: 'month',
    };
  }

  private async firstTransactionDate(
    memberScope: MemberScope,
    memberId: string | null,
  ) {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT min(t."bookingDate") AS "startDate"
              FROM "transactions" t
            `,
          )
        : await this.dataSource.query(
            `
              SELECT min(t."bookingDate") AS "startDate"
              FROM "transactions" t
              INNER JOIN "transaction_splits" ts ON ts."transactionId" = t."id"
              WHERE ts."ownerId" = ?
            `,
            [memberId],
          );

    return ((rows[0] as Record<string, unknown> | undefined)?.startDate as
      | string
      | null
      | undefined) ?? null;
  }

  private parsePeriod(value: string | undefined) {
    const now = new Date();
    const period =
      value ??
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    if (!/^\d{4}-\d{2}$/.test(period)) {
      throw new BadRequestException('period must use YYYY-MM format.');
    }

    const month = Number(period.slice(5, 7));

    if (month < 1 || month > 12) {
      throw new BadRequestException('period month must be between 01 and 12.');
    }

    return period;
  }

  private periodRange(period: string) {
    const [year, month] = period.split('-').map(Number);
    const endDate = new Date(Date.UTC(year, month, 0));

    return {
      startDate: `${period}-01`,
      endDate: `${year}-${String(month).padStart(2, '0')}-${String(
        endDate.getUTCDate(),
      ).padStart(2, '0')}`,
    };
  }

  private parseDate(value: string | undefined, fieldName: string) {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(`${fieldName} must use YYYY-MM-DD format.`);
    }

    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${fieldName} must be a valid date.`);
    }

    return value;
  }

  private parseGranularity(
    value: string | undefined,
    startDate: string,
    endDate: string,
  ): Granularity {
    if (value === 'day' || value === 'week' || value === 'month') {
      return value;
    }

    if (value && value !== 'auto') {
      throw new BadRequestException('granularity must be auto, day, week or month.');
    }

    const days = this.daysBetween(startDate, endDate) + 1;

    if (days <= 183) return 'day';
    if (days <= 730) return 'week';
    return 'month';
  }

  private periodExpression(column: string, granularity: Granularity) {
    if (granularity === 'day') return column;
    if (granularity === 'week') return `strftime('%Y-W%W', ${column})`;
    return `strftime('%Y-%m', ${column})`;
  }

  private periodKeys(startDate: string, endDate: string, granularity: Granularity) {
    const keys: string[] = [];
    const current = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);

    if (granularity === 'week') {
      current.setUTCDate(current.getUTCDate() - ((current.getUTCDay() + 6) % 7));
    } else if (granularity === 'month') {
      current.setUTCDate(1);
    }

    while (current <= end) {
      keys.push(this.periodKey(current, granularity));

      if (granularity === 'day') {
        current.setUTCDate(current.getUTCDate() + 1);
      } else if (granularity === 'week') {
        current.setUTCDate(current.getUTCDate() + 7);
      } else {
        current.setUTCMonth(current.getUTCMonth() + 1);
      }
    }

    return [...new Set(keys)];
  }

  private periodKey(date: Date, granularity: Granularity) {
    if (granularity === 'day') return this.dateKey(date);
    if (granularity === 'week') {
      const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
      const days = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000);
      const week = Math.floor((days + startOfYear.getUTCDay()) / 7);
      return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
    }
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  private periodEndDate(period: string, granularity: Granularity) {
    if (granularity === 'day') return period;

    if (granularity === 'week') {
      const [yearPart, weekPart] = period.split('-W');
      const year = Number(yearPart);
      const week = Number(weekPart);
      const firstDay = new Date(Date.UTC(year, 0, 1));
      const weekStart = new Date(firstDay);
      weekStart.setUTCDate(firstDay.getUTCDate() + week * 7);
      weekStart.setUTCDate(
        weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7),
      );
      weekStart.setUTCDate(weekStart.getUTCDate() + 6);

      return this.dateKey(weekStart);
    }

    const [year, month] = period.split('-').map(Number);
    return this.dateKey(new Date(Date.UTC(year, month, 0)));
  }

  private dateKey(date: Date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  }

  private monthStartDate(date: string) {
    return `${date.slice(0, 7)}-01`;
  }

  private daysBetween(startDate: string, endDate: string) {
    return Math.max(
      0,
      Math.floor(
        (new Date(`${endDate}T00:00:00Z`).getTime() -
          new Date(`${startDate}T00:00:00Z`).getTime()) /
          86400000,
      ),
    );
  }

  private toMajor(amountMinor: number): number {
    return amountMinor / 100;
  }
}
