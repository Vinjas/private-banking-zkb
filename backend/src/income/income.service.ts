import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { IncomeAccrualEntry } from '../entities/income-accrual-entry.entity';
import { IncomeAccrualRule } from '../entities/income-accrual-rule.entity';
import { IncomeSource } from '../entities/income-source.entity';
import {
  optionalInteger,
  optionalString,
  parseMinorAmount,
  requiredString,
  toMajor,
} from '../wealth/money';

type ExpectedIncomeSetup = {
  ownerId: string | null;
  currency: string;
  startDate: string;
  monthlySalaryNetMinor: number;
  monthlySalaryPaymentDay: number;
  thirteenthSalaryNetMinor: number;
  thirteenthPaymentMonth: number;
  bonusAnnualBaseNetMinor: number;
  bonusPercentBps: number;
  bonusFixedNetMinor: number;
  bonusPaymentMonth: number;
};

const expectedSourceType = 'expected_employment';
const manualSpecialPaymentSourceType = 'manual_special_payments';
const thirteenthComponentType = 'thirteenth_salary';
const bonusComponentType = 'annual_bonus';
const manualSpecialPaymentComponentType = 'manual_special_payment';

@Injectable()
export class IncomeService {
  constructor(
    @InjectRepository(IncomeSource)
    private readonly sourceRepository: Repository<IncomeSource>,
    @InjectRepository(IncomeAccrualRule)
    private readonly ruleRepository: Repository<IncomeAccrualRule>,
    @InjectRepository(IncomeAccrualEntry)
    private readonly entryRepository: Repository<IncomeAccrualEntry>,
  ) {}

  async getExpectedSetup(ownerId: string | null) {
    const source = await this.findExpectedSource(ownerId);

    if (!source) {
      return null;
    }

    const rules = await this.ruleRepository.find({
      where: { sourceId: source.id, isActive: true },
      order: { componentType: 'ASC' },
    });
    const thirteenthRule = rules.find(
      (rule) => rule.componentType === thirteenthComponentType,
    );
    const bonusRule = rules.find((rule) => rule.componentType === bonusComponentType);
    const metadata = this.parseNotes(source.notes);
    const setup: ExpectedIncomeSetup = {
      ownerId: source.ownerId,
      currency: source.currency,
      startDate:
        thirteenthRule?.startDate ??
        bonusRule?.startDate ??
        this.startOfCurrentYear(),
      monthlySalaryNetMinor: Number(metadata.monthlySalaryNetMinor ?? 0),
      monthlySalaryPaymentDay: Number(metadata.monthlySalaryPaymentDay ?? 25),
      thirteenthSalaryNetMinor: thirteenthRule?.annualAmountMinor ?? 0,
      thirteenthPaymentMonth: thirteenthRule?.paymentMonth ?? 12,
      bonusAnnualBaseNetMinor: Number(metadata.bonusAnnualBaseNetMinor ?? 0),
      bonusPercentBps: Number(metadata.bonusPercentBps ?? 700),
      bonusFixedNetMinor: Number(metadata.bonusFixedNetMinor ?? 200000),
      bonusPaymentMonth: bonusRule?.paymentMonth ?? 3,
    };

    return this.toSetupResponse(setup);
  }

  async saveExpectedSetup(body: Record<string, unknown>) {
    const setup = this.parseSetup(body);
    let source = await this.findExpectedSource(setup.ownerId);

    if (!source) {
      source = this.sourceRepository.create({
        ownerId: setup.ownerId,
        name: 'Expected employment income',
        sourceType: expectedSourceType,
        currency: setup.currency,
        isActive: true,
        notes: null,
      });
    }

    source.currency = setup.currency;
    source.isActive = true;
    source.notes = JSON.stringify({
      monthlySalaryNetMinor: setup.monthlySalaryNetMinor,
      monthlySalaryPaymentDay: setup.monthlySalaryPaymentDay,
      bonusAnnualBaseNetMinor: setup.bonusAnnualBaseNetMinor,
      bonusPercentBps: setup.bonusPercentBps,
      bonusFixedNetMinor: setup.bonusFixedNetMinor,
    });

    const savedSource = await this.sourceRepository.save(source);
    await this.upsertRulesAndEntries(savedSource, setup);

    return this.getExpectedSetup(setup.ownerId);
  }

  async listSpecialPayments(ownerId: string | null) {
    const source = await this.findSpecialPaymentsSource(ownerId);

    if (!source) {
      return [];
    }

    const rules = await this.ruleRepository.find({
      where: {
        sourceId: source.id,
        componentType: manualSpecialPaymentComponentType,
        isActive: true,
      },
      order: { startDate: 'ASC', createdAt: 'ASC' },
    });

    return rules.map((rule) => this.toSpecialPaymentResponse(rule, source.ownerId));
  }

  async createSpecialPayment(body: Record<string, unknown>) {
    const payment = this.parseSpecialPayment(body);
    let source = await this.findSpecialPaymentsSource(payment.ownerId);

    if (!source) {
      source = this.sourceRepository.create({
        ownerId: payment.ownerId,
        name: 'Manual special payments',
        sourceType: manualSpecialPaymentSourceType,
        currency: payment.currency,
        isActive: true,
        notes: null,
      });
    }

    source.currency = payment.currency;
    source.isActive = true;
    const savedSource = await this.sourceRepository.save(source);
    const rule = this.ruleRepository.create({
      sourceId: savedSource.id,
      componentType: manualSpecialPaymentComponentType,
    });

    this.applySpecialPayment(rule, payment);
    const savedRule = await this.ruleRepository.save(rule);
    await this.regenerateManualSpecialPaymentEntry(savedSource, savedRule);

    return this.toSpecialPaymentResponse(savedRule, savedSource.ownerId);
  }

  async updateSpecialPayment(id: string, body: Record<string, unknown>) {
    const rule = await this.ruleRepository.findOne({
      where: {
        id,
        componentType: manualSpecialPaymentComponentType,
        isActive: true,
      },
    });

    if (!rule) {
      throw new BadRequestException('specialPaymentId was not found.');
    }

    const source = await this.sourceRepository.findOneBy({ id: rule.sourceId });

    if (!source) {
      throw new BadRequestException('specialPayment source was not found.');
    }

    const payment = this.parseSpecialPayment({
      ownerId: source.ownerId,
      currency: source.currency,
      name: rule.name,
      expectedDate: rule.startDate,
      amountMinor: rule.annualAmountMinor ?? 0,
      notes: rule.notes,
      ...body,
    });

    source.currency = payment.currency;
    await this.sourceRepository.save(source);
    this.applySpecialPayment(rule, payment);
    const savedRule = await this.ruleRepository.save(rule);
    await this.regenerateManualSpecialPaymentEntry(source, savedRule);

    return this.toSpecialPaymentResponse(savedRule, source.ownerId);
  }

  async deleteSpecialPayment(id: string) {
    const rule = await this.ruleRepository.findOne({
      where: {
        id,
        componentType: manualSpecialPaymentComponentType,
        isActive: true,
      },
    });

    if (!rule) {
      return { deleted: false };
    }

    rule.isActive = false;
    await this.ruleRepository.save(rule);
    await this.entryRepository.delete({ ruleId: id });

    return { deleted: true };
  }

  private async upsertRulesAndEntries(
    source: IncomeSource,
    setup: ExpectedIncomeSetup,
  ) {
    const thirteenthRule = await this.upsertRule(source, {
      name: '13th salary',
      componentType: thirteenthComponentType,
      annualAmountMinor: setup.thirteenthSalaryNetMinor,
      paymentMonth: setup.thirteenthPaymentMonth,
      formulaKey: 'monthly_salary_net_once_per_year',
      setup,
    });
    const bonusAmountMinor = Math.round(
      (setup.bonusAnnualBaseNetMinor * setup.bonusPercentBps) / 10000 +
        setup.bonusFixedNetMinor,
    );
    const bonusRule = await this.upsertRule(source, {
      name: 'Annual bonus',
      componentType: bonusComponentType,
      annualAmountMinor: bonusAmountMinor,
      paymentMonth: setup.bonusPaymentMonth,
      formulaKey: 'annual_base_percent_plus_fixed',
      setup,
    });

    await Promise.all([
      this.regenerateEntries(source, thirteenthRule, setup.startDate),
      this.regenerateEntries(source, bonusRule, setup.startDate),
    ]);
  }

  private async upsertRule(
    source: IncomeSource,
    params: {
      name: string;
      componentType: string;
      annualAmountMinor: number;
      paymentMonth: number;
      formulaKey: string;
      setup: ExpectedIncomeSetup;
    },
  ) {
    const existing = await this.ruleRepository.findOne({
      where: {
        sourceId: source.id,
        componentType: params.componentType,
      },
    });
    const rule =
      existing ??
      this.ruleRepository.create({
        sourceId: source.id,
        componentType: params.componentType,
      });

    rule.name = params.name;
    rule.amountBasis = 'annual_net';
    rule.grossAmountMinor = null;
    rule.netAmountMinor = null;
    rule.annualAmountMinor = params.annualAmountMinor;
    rule.formulaKey = params.formulaKey;
    rule.accrualMode = 'monthly_prorated';
    rule.paymentFrequency = 'yearly';
    rule.paymentMonth = params.paymentMonth;
    rule.paymentDay = 25;
    rule.startDate = params.setup.startDate;
    rule.endDate = null;
    rule.includeInCashflow = false;
    rule.includeInAccruedIncome = true;
    rule.includeInNetWorth = false;
    rule.confidenceBps = 8500;
    rule.currency = params.setup.currency;
    rule.isActive = true;
    rule.notes = null;

    return this.ruleRepository.save(rule);
  }

  private async regenerateEntries(
    source: IncomeSource,
    rule: IncomeAccrualRule,
    startDate: string,
  ) {
    await this.entryRepository.delete({ ruleId: rule.id });

    const annualAmountMinor = rule.annualAmountMinor ?? 0;
    const monthlyAmountMinor = Math.round(annualAmountMinor / 12);
    const months = this.monthKeys(startDate, 36);
    const entries = months.map((periodKey) =>
      this.entryRepository.create({
        sourceId: source.id,
        ruleId: rule.id,
        periodKey,
        periodStart: `${periodKey}-01`,
        cashAmountMinor: 0,
        accruedAmountMinor: monthlyAmountMinor,
        expectedPaymentAmountMinor:
          Number(periodKey.slice(5, 7)) === rule.paymentMonth
            ? annualAmountMinor
            : 0,
        confidenceBps: rule.confidenceBps,
        currency: rule.currency,
        notes: null,
      }),
    );

    await this.entryRepository.save(entries);
  }

  private async regenerateManualSpecialPaymentEntry(
    source: IncomeSource,
    rule: IncomeAccrualRule,
  ) {
    await this.entryRepository.delete({ ruleId: rule.id });

    const amountMinor = rule.annualAmountMinor ?? 0;
    const periodKey = rule.startDate.slice(0, 7);
    const entry = this.entryRepository.create({
      sourceId: source.id,
      ruleId: rule.id,
      periodKey,
      periodStart: `${periodKey}-01`,
      cashAmountMinor: 0,
      accruedAmountMinor: 0,
      expectedPaymentAmountMinor: amountMinor,
      confidenceBps: rule.confidenceBps,
      currency: rule.currency,
      notes: rule.notes,
    });

    await this.entryRepository.save(entry);
  }

  private parseSetup(body: Record<string, unknown>): ExpectedIncomeSetup {
    const ownerId = optionalString(body.ownerId, 'ownerId') ?? null;
    const currency = (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase();
    const startDate =
      optionalString(body.startDate, 'startDate') ?? this.startOfCurrentYear();
    const monthlySalaryNetMinor = parseMinorAmount(body, 'monthlySalaryNet');
    const thirteenthSalaryNetMinor =
      body.thirteenthSalaryNet !== undefined ||
      body.thirteenthSalaryNetMinor !== undefined
        ? parseMinorAmount(body, 'thirteenthSalaryNet')
        : monthlySalaryNetMinor;
    const bonusAnnualBaseNetMinor =
      body.bonusAnnualBaseNet !== undefined ||
      body.bonusAnnualBaseNetMinor !== undefined
        ? parseMinorAmount(body, 'bonusAnnualBaseNet')
        : monthlySalaryNetMinor * 12;
    const bonusFixedNetMinor =
      body.bonusFixedNet !== undefined || body.bonusFixedNetMinor !== undefined
        ? parseMinorAmount(body, 'bonusFixedNet')
        : 200000;
    const bonusPercentBps = this.parsePercentBps(body.bonusPercent);
    const thirteenthPaymentMonth =
      optionalInteger(body.thirteenthPaymentMonth, 'thirteenthPaymentMonth') ??
      12;
    const monthlySalaryPaymentDay =
      optionalInteger(body.monthlySalaryPaymentDay, 'monthlySalaryPaymentDay') ??
      25;
    const bonusPaymentMonth =
      optionalInteger(body.bonusPaymentMonth, 'bonusPaymentMonth') ?? 3;

    this.assertDate(startDate);
    this.assertDay(monthlySalaryPaymentDay, 'monthlySalaryPaymentDay');
    this.assertMonth(thirteenthPaymentMonth, 'thirteenthPaymentMonth');
    this.assertMonth(bonusPaymentMonth, 'bonusPaymentMonth');

    return {
      ownerId,
      currency,
      startDate,
      monthlySalaryNetMinor,
      monthlySalaryPaymentDay,
      thirteenthSalaryNetMinor,
      thirteenthPaymentMonth,
      bonusAnnualBaseNetMinor,
      bonusPercentBps,
      bonusFixedNetMinor,
      bonusPaymentMonth,
    };
  }

  private parseSpecialPayment(body: Record<string, unknown>) {
    const ownerId = optionalString(body.ownerId, 'ownerId') ?? null;
    const currency = (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase();
    const name = requiredString(body.name, 'name');
    const expectedDate = requiredString(body.expectedDate, 'expectedDate');
    const amountMinor = parseMinorAmount(body, 'amount');
    const notes = optionalString(body.notes, 'notes') ?? null;

    this.assertDate(expectedDate);

    if (amountMinor <= 0) {
      throw new BadRequestException('amount must be greater than zero.');
    }

    return {
      ownerId,
      currency,
      name,
      expectedDate,
      amountMinor,
      notes,
    };
  }

  private applySpecialPayment(
    rule: IncomeAccrualRule,
    payment: {
      currency: string;
      name: string;
      expectedDate: string;
      amountMinor: number;
      notes: string | null;
    },
  ) {
    const month = Number(payment.expectedDate.slice(5, 7));
    const day = Number(payment.expectedDate.slice(8, 10));

    rule.name = payment.name;
    rule.amountBasis = 'one_off_net';
    rule.grossAmountMinor = null;
    rule.netAmountMinor = payment.amountMinor;
    rule.annualAmountMinor = payment.amountMinor;
    rule.formulaKey = 'manual_special_payment';
    rule.accrualMode = 'none';
    rule.paymentFrequency = 'once';
    rule.paymentMonth = month;
    rule.paymentDay = day;
    rule.startDate = payment.expectedDate;
    rule.endDate = payment.expectedDate;
    rule.includeInCashflow = false;
    rule.includeInAccruedIncome = false;
    rule.includeInNetWorth = false;
    rule.confidenceBps = 10000;
    rule.currency = payment.currency;
    rule.isActive = true;
    rule.notes = payment.notes;
  }

  private parsePercentBps(value: unknown) {
    if (value === undefined) {
      return 700;
    }

    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new BadRequestException('bonusPercent must be a positive number.');
    }

    return Math.round(value * 100);
  }

  private async findExpectedSource(ownerId: string | null) {
    return this.sourceRepository.findOne({
      where: {
        ownerId: ownerId ?? IsNull(),
        sourceType: expectedSourceType,
        isActive: true,
      },
    });
  }

  private async findSpecialPaymentsSource(ownerId: string | null) {
    return this.sourceRepository.findOne({
      where: {
        ownerId: ownerId ?? IsNull(),
        sourceType: manualSpecialPaymentSourceType,
        isActive: true,
      },
    });
  }

  private monthKeys(startDate: string, count: number) {
    const [year, month] = startDate.slice(0, 7).split('-').map(Number);
    const current = new Date(Date.UTC(year, month - 1, 1));
    const keys: string[] = [];

    for (let index = 0; index < count; index += 1) {
      keys.push(
        `${current.getUTCFullYear()}-${String(current.getUTCMonth() + 1).padStart(2, '0')}`,
      );
      current.setUTCMonth(current.getUTCMonth() + 1);
    }

    return keys;
  }

  private assertDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException('startDate must use YYYY-MM-DD format.');
    }

    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('startDate must be a valid date.');
    }
  }

  private assertMonth(value: number, fieldName: string) {
    if (!Number.isInteger(value) || value < 1 || value > 12) {
      throw new BadRequestException(`${fieldName} must be between 1 and 12.`);
    }
  }

  private assertDay(value: number, fieldName: string) {
    if (!Number.isInteger(value) || value < 1 || value > 31) {
      throw new BadRequestException(`${fieldName} must be between 1 and 31.`);
    }
  }

  private parseNotes(notes: string | null) {
    if (!notes) {
      return {} as Record<string, unknown>;
    }

    try {
      const parsed = JSON.parse(notes);
      return typeof parsed === 'object' && parsed !== null
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }

  private startOfCurrentYear() {
    return `${new Date().getFullYear()}-01-01`;
  }

  private toSetupResponse(setup: ExpectedIncomeSetup) {
    const bonusAnnualNetMinor = Math.round(
      (setup.bonusAnnualBaseNetMinor * setup.bonusPercentBps) / 10000 +
        setup.bonusFixedNetMinor,
    );

    return {
      ...setup,
      monthlySalaryNet: toMajor(setup.monthlySalaryNetMinor),
      thirteenthSalaryNet: toMajor(setup.thirteenthSalaryNetMinor),
      bonusAnnualBaseNet: toMajor(setup.bonusAnnualBaseNetMinor),
      bonusPercent: setup.bonusPercentBps / 100,
      bonusFixedNet: toMajor(setup.bonusFixedNetMinor),
      bonusAnnualNetMinor,
      bonusAnnualNet: toMajor(bonusAnnualNetMinor),
    };
  }

  private toSpecialPaymentResponse(rule: IncomeAccrualRule, ownerId: string | null) {
    const amountMinor = rule.annualAmountMinor ?? rule.netAmountMinor ?? 0;

    return {
      id: rule.id,
      ownerId,
      name: rule.name,
      expectedDate: rule.startDate,
      amountMinor,
      amount: toMajor(amountMinor),
      currency: rule.currency,
      notes: rule.notes,
    };
  }
}
