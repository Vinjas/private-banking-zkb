import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

type MemberScope = 'household' | 'member';

interface SummaryQuery {
  memberScope: string;
  memberId?: string;
  period?: string;
}

interface PeriodRange {
  period: string;
  startDate: string;
  endDate: string;
}

@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  async summary(query: SummaryQuery) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const period = this.parsePeriod(query.period);

    if (memberScope === 'member' && !query.memberId) {
      throw new BadRequestException('memberId is required for member scope.');
    }

    const memberId = memberScope === 'member' ? query.memberId! : null;

    const [
      cashflow,
      accruedIncomeMinor,
      assetsMinor,
      liabilitiesMinor,
      pensionMinor,
      currentCashBalanceMinor,
    ] = await Promise.all([
      this.getCashflow(memberScope, memberId, period),
      this.sumAccruedIncome(memberScope, memberId, period.period),
      this.sumAssets(memberScope, memberId, period.endDate),
      this.sumLiabilities(memberScope, memberId, period.endDate),
      this.sumPension(memberScope, memberId, period.endDate),
      this.currentCashBalance(memberScope, memberId, period.endDate),
    ]);

    const netWorthMinor = assetsMinor + pensionMinor - liabilitiesMinor;
    const economicIncomeMinor = cashflow.incomeMinor + accruedIncomeMinor;

    return {
      memberScope,
      memberId,
      period: period.period,
      startDate: period.startDate,
      endDate: period.endDate,
      cashflow: {
        incomeMinor: cashflow.incomeMinor,
        income: this.toMajor(cashflow.incomeMinor),
        expensesMinor: cashflow.expensesMinor,
        expenses: this.toMajor(cashflow.expensesMinor),
        netCashflowMinor: cashflow.netCashflowMinor,
        netCashflow: this.toMajor(cashflow.netCashflowMinor),
      },
      currentCashBalance: {
        amountMinor: currentCashBalanceMinor,
        amount: this.toMajor(currentCashBalanceMinor),
      },
      accruedIncome: {
        amountMinor: accruedIncomeMinor,
        amount: this.toMajor(accruedIncomeMinor),
      },
      economicIncome: {
        amountMinor: economicIncomeMinor,
        amount: this.toMajor(economicIncomeMinor),
      },
      netWorth: {
        assetsMinor,
        assets: this.toMajor(assetsMinor),
        liabilitiesMinor,
        liabilities: this.toMajor(liabilitiesMinor),
        pensionMinor,
        pension: this.toMajor(pensionMinor),
        totalMinor: netWorthMinor,
        total: this.toMajor(netWorthMinor),
      },
    };
  }

  private async getCashflow(
    memberScope: MemberScope,
    memberId: string | null,
    period: PeriodRange,
  ) {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                coalesce(sum(CASE WHEN "amountMinor" > 0 THEN "amountMinor" ELSE 0 END), 0) AS "incomeMinor",
                coalesce(sum(CASE WHEN "amountMinor" < 0 THEN -"amountMinor" ELSE 0 END), 0) AS "expensesMinor",
                coalesce(sum("amountMinor"), 0) AS "netCashflowMinor"
              FROM "transactions"
              WHERE "bookingDate" >= ? AND "bookingDate" <= ?
            `,
            [period.startDate, period.endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                coalesce(sum(CASE WHEN ts."amountMinor" > 0 THEN ts."amountMinor" ELSE 0 END), 0) AS "incomeMinor",
                coalesce(sum(CASE WHEN ts."amountMinor" < 0 THEN -ts."amountMinor" ELSE 0 END), 0) AS "expensesMinor",
                coalesce(sum(ts."amountMinor"), 0) AS "netCashflowMinor"
              FROM "transaction_splits" ts
              INNER JOIN "transactions" t ON t."id" = ts."transactionId"
              WHERE
                ts."ownerId" = ?
                AND t."bookingDate" >= ?
                AND t."bookingDate" <= ?
            `,
            [memberId, period.startDate, period.endDate],
          );

    const row = rows[0] as Record<string, unknown>;

    return {
      incomeMinor: Number(row.incomeMinor ?? 0),
      expensesMinor: Number(row.expensesMinor ?? 0),
      netCashflowMinor: Number(row.netCashflowMinor ?? 0),
    };
  }

  private async sumAccruedIncome(
    memberScope: MemberScope,
    memberId: string | null,
    period: string,
  ): Promise<number> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT coalesce(sum("accruedAmountMinor"), 0) AS "amountMinor"
              FROM "income_accrual_entries"
              WHERE "periodKey" = ?
            `,
            [period],
          )
        : await this.dataSource.query(
            `
              SELECT coalesce(sum(e."accruedAmountMinor"), 0) AS "amountMinor"
              FROM "income_accrual_entries" e
              INNER JOIN "income_sources" s ON s."id" = e."sourceId"
              WHERE e."periodKey" = ? AND s."ownerId" = ?
            `,
            [period, memberId],
          );

    return Number((rows[0] as Record<string, unknown>).amountMinor ?? 0);
  }

  private async currentCashBalance(
    memberScope: MemberScope,
    memberId: string | null,
    endDate: string,
  ): Promise<number> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT
                coalesce(t."accountId", t."source") AS "accountKey",
                t."balanceAfterMinor" AS "balanceAfterMinor"
              FROM "transactions" t
              WHERE t."bookingDate" <= ? AND t."balanceAfterMinor" IS NOT NULL
              ORDER BY
                t."bookingDate" ASC,
                coalesce(t."valueDate", t."bookingDate") ASC,
                t."balanceAfterMinor" ASC
            `,
            [endDate],
          )
        : await this.dataSource.query(
            `
              SELECT
                coalesce(t."accountId", t."source") AS "accountKey",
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
            [endDate, memberId, memberId],
          );

    const latestByAccount = new Map<string, number>();

    rows.forEach((row: Record<string, unknown>) => {
      latestByAccount.set(
        String(row.accountKey),
        Number(row.balanceAfterMinor ?? 0),
      );
    });

    return [...latestByAccount.values()].reduce((sum, amount) => sum + amount, 0);
  }

  private async sumAssets(
    memberScope: MemberScope,
    memberId: string | null,
    endDate: string,
  ): Promise<number> {
    return this.sumLatestValuations({
      ownerTable: 'assets',
      valuationTable: 'asset_valuations',
      ownerKey: 'assetId',
      memberScope,
      memberId,
      endDate,
    });
  }

  private async sumLiabilities(
    memberScope: MemberScope,
    memberId: string | null,
    endDate: string,
  ): Promise<number> {
    return this.sumLatestValuations({
      ownerTable: 'liabilities',
      valuationTable: 'liability_valuations',
      ownerKey: 'liabilityId',
      memberScope,
      memberId,
      endDate,
    });
  }

  private async sumPension(
    memberScope: MemberScope,
    memberId: string | null,
    endDate: string,
  ): Promise<number> {
    const rows =
      memberScope === 'household'
        ? await this.dataSource.query(
            `
              SELECT coalesce(sum(ps."valueMinor"), 0) AS "amountMinor"
              FROM "pension_snapshots" ps
              INNER JOIN (
                SELECT "provider", "pillarType", max("snapshotDate") AS "snapshotDate"
                FROM "pension_snapshots"
                WHERE "snapshotDate" <= ?
                GROUP BY "provider", "pillarType"
              ) latest
                ON latest."provider" = ps."provider"
                AND latest."pillarType" = ps."pillarType"
                AND latest."snapshotDate" = ps."snapshotDate"
            `,
            [endDate],
          )
        : await this.dataSource.query(
            `
              SELECT coalesce(sum(ps."valueMinor"), 0) AS "amountMinor"
              FROM "pension_snapshots" ps
              INNER JOIN (
                SELECT "provider", "pillarType", "ownerId", max("snapshotDate") AS "snapshotDate"
                FROM "pension_snapshots"
                WHERE "snapshotDate" <= ? AND "ownerId" = ?
                GROUP BY "provider", "pillarType", "ownerId"
              ) latest
                ON latest."provider" = ps."provider"
                AND latest."pillarType" = ps."pillarType"
                AND latest."ownerId" = ps."ownerId"
                AND latest."snapshotDate" = ps."snapshotDate"
            `,
            [endDate, memberId],
          );

    return Number((rows[0] as Record<string, unknown>).amountMinor ?? 0);
  }

  private async sumLatestValuations(options: {
    ownerTable: 'assets' | 'liabilities';
    valuationTable: 'asset_valuations' | 'liability_valuations';
    ownerKey: 'assetId' | 'liabilityId';
    memberScope: MemberScope;
    memberId: string | null;
    endDate: string;
  }): Promise<number> {
    const ownerFilter =
      options.memberScope === 'member' ? 'AND o."ownerId" = ?' : '';
    const params =
      options.memberScope === 'member'
        ? [options.endDate, options.memberId]
        : [options.endDate];

    const rows = await this.dataSource.query(
      `
        SELECT coalesce(sum(v."valueMinor"), 0) AS "amountMinor"
        FROM "${options.ownerTable}" o
        INNER JOIN "${options.valuationTable}" v
          ON v."${options.ownerKey}" = o."id"
        INNER JOIN (
          SELECT "${options.ownerKey}", max("valuationDate") AS "valuationDate"
          FROM "${options.valuationTable}"
          WHERE "valuationDate" <= ?
          GROUP BY "${options.ownerKey}"
        ) latest
          ON latest."${options.ownerKey}" = v."${options.ownerKey}"
          AND latest."valuationDate" = v."valuationDate"
        WHERE
          o."isActive" = 1
          AND o."includeInNetWorth" = 1
          ${options.ownerTable === 'assets' ? `AND o."assetType" <> 'third_pillar'` : ''}
          ${ownerFilter}
      `,
      params,
    );

    return Number((rows[0] as Record<string, unknown>).amountMinor ?? 0);
  }

  private parseMemberScope(value: string): MemberScope {
    if (value === 'household' || value === 'member') {
      return value;
    }

    throw new BadRequestException('memberScope must be household or member.');
  }

  private parsePeriod(value: string | undefined): PeriodRange {
    const now = new Date();
    const period =
      value ??
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    if (!/^\d{4}-\d{2}$/.test(period)) {
      throw new BadRequestException('period must use YYYY-MM format.');
    }

    const [year, month] = period.split('-').map(Number);

    if (month < 1 || month > 12) {
      throw new BadRequestException('period month must be between 01 and 12.');
    }

    const endDate = new Date(Date.UTC(year, month, 0));

    return {
      period,
      startDate: `${period}-01`,
      endDate: `${year}-${String(month).padStart(2, '0')}-${String(
        endDate.getUTCDate(),
      ).padStart(2, '0')}`,
    };
  }

  private toMajor(amountMinor: number): number {
    return amountMinor / 100;
  }
}
