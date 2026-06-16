import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { HouseholdMember } from '../entities/household-member.entity';
import { PensionCertificate } from '../entities/pension-certificate.entity';
import { PensionMovement } from '../entities/pension-movement.entity';
import { PensionPlan } from '../entities/pension-plan.entity';
import { PensionProjectionAssumption } from '../entities/pension-projection-assumption.entity';
import { PensionSnapshot } from '../entities/pension-snapshot.entity';
import {
  optionalInteger,
  optionalString,
  parseMinorAmount,
  toMajor,
} from '../wealth/money';

type MemberScope = 'household' | 'member';
type Granularity = 'day' | 'week' | 'month';
type PensionSetupInput = {
  ownerId: string | null;
  currency: string;
  certificateDate: string;
  statementDate: string;
  capitalStartDate: string;
  savingsCapitalStartMinor: number;
  savingsCapitalTotalMinor: number;
  savingsCapitalLobMinor: number | null;
  annualSavingsContributionMinor: number;
  annualInterestMinor: number | null;
  maximumPurchaseMinor: number | null;
  annualSalaryMinor: number | null;
  insuredSalaryMinor: number | null;
  employeeMonthlyContributionMinor: number | null;
  employerMonthlyContributionMinor: number | null;
  expectedAnnualInterestRateBps: number | null;
  retirementDate: string | null;
  degreeOccupationBps: number | null;
};
type ProjectionSource = {
  planId: string;
  ownerId: string | null;
  currency: string;
  statementDate: string;
  capitalStartDate: string;
  savingsCapitalStartMinor: number;
  savingsCapitalTotalMinor: number;
  annualSavingsContributionMinor: number;
  expectedAnnualInterestRateBps: number;
};
type ThirdPillarSetupInput = {
  ownerId: string | null;
  currency: string;
  statementDate: string;
  contributionStartDate: string;
  currentCapitalMinor: number;
  monthlyContributionMinor: number;
  contributionDay: number;
  annualContributionLimitMinor: number | null;
  expectedAnnualInterestRateBps: number | null;
};
type ThirdPillarContributionInput = {
  ownerId: string | null;
  currency: string;
  contributionDate: string;
  amountMinor: number;
  notes: string | null;
};
type ThirdPillarLumpSumContribution = {
  contributionDate: string;
  amountMinor: number;
};
type ThirdPillarProjectionSource = {
  planId: string;
  ownerId: string | null;
  currency: string;
  statementDate: string;
  contributionStartDate: string;
  currentCapitalMinor: number;
  monthlyContributionMinor: number;
  contributionDay: number;
  expectedAnnualInterestRateBps: number;
  lumpSumContributions: ThirdPillarLumpSumContribution[];
};

const secondPillarProvider = 'Second Pillar';
const secondPillarType = 'second_pillar';
const thirdPillarProvider = 'Third Pillar';
const thirdPillarType = 'third_pillar';

@Injectable()
export class PensionService {
  constructor(
    @InjectRepository(HouseholdMember)
    private readonly memberRepository: Repository<HouseholdMember>,
    @InjectRepository(PensionPlan)
    private readonly planRepository: Repository<PensionPlan>,
    @InjectRepository(PensionCertificate)
    private readonly certificateRepository: Repository<PensionCertificate>,
    @InjectRepository(PensionMovement)
    private readonly movementRepository: Repository<PensionMovement>,
    @InjectRepository(PensionProjectionAssumption)
    private readonly assumptionRepository: Repository<PensionProjectionAssumption>,
    @InjectRepository(PensionSnapshot)
    private readonly snapshotRepository: Repository<PensionSnapshot>,
  ) {}

  async getSecondPillar(ownerId: string | null) {
    const resolvedOwnerId = await this.resolveOwnerId(ownerId);
    const plan = await this.findSecondPillarPlan(resolvedOwnerId);

    if (!plan) {
      return null;
    }

    const [certificate, assumption, startSnapshot, currentSnapshot] =
      await Promise.all([
        this.latestCertificate(plan.id),
        this.latestAssumption(plan.id),
        this.earliestSnapshot(plan.ownerId),
        this.latestSnapshot(plan.ownerId),
      ]);

    if (!certificate || !currentSnapshot) {
      return null;
    }

    const contributionNotes = this.parseNotes(certificate.notes);
    const employeeMonthlyContributionMinor = Number(
      contributionNotes.employeeMonthlyContributionMinor ?? 0,
    );
    const employerMonthlyContributionMinor = Number(
      contributionNotes.employerMonthlyContributionMinor ?? 0,
    );

    return {
      ownerId: plan.ownerId,
      currency: plan.currency,
      certificateDate: certificate.certificateDate,
      statementDate: certificate.statementDate,
      capitalStartDate: startSnapshot?.snapshotDate ?? certificate.statementDate,
      savingsCapitalStartMinor:
        startSnapshot?.valueMinor ?? certificate.savingsCapitalTotalMinor ?? 0,
      savingsCapitalStart: toMajor(
        startSnapshot?.valueMinor ?? certificate.savingsCapitalTotalMinor ?? 0,
      ),
      savingsCapitalTotalMinor: certificate.savingsCapitalTotalMinor ?? 0,
      savingsCapitalTotal: toMajor(certificate.savingsCapitalTotalMinor ?? 0),
      savingsCapitalLobMinor: certificate.savingsCapitalLobMinor,
      savingsCapitalLob: toMajor(certificate.savingsCapitalLobMinor),
      annualSavingsContributionMinor:
        certificate.annualSavingsContributionMinor ?? 0,
      annualSavingsContribution: toMajor(
        certificate.annualSavingsContributionMinor ?? 0,
      ),
      monthlySavingsContributionMinor: Math.round(
        (certificate.annualSavingsContributionMinor ?? 0) / 12,
      ),
      monthlySavingsContribution: toMajor(
        Math.round((certificate.annualSavingsContributionMinor ?? 0) / 12),
      ),
      annualInterestMinor: certificate.annualInterestMinor,
      annualInterest: toMajor(certificate.annualInterestMinor),
      maximumPurchaseMinor: certificate.maximumPurchaseMinor,
      maximumPurchase: toMajor(certificate.maximumPurchaseMinor),
      annualSalaryMinor: assumption?.annualSalaryMinor ?? null,
      annualSalary: toMajor(assumption?.annualSalaryMinor ?? null),
      insuredSalaryMinor: assumption?.insuredSalaryMinor ?? null,
      insuredSalary: toMajor(assumption?.insuredSalaryMinor ?? null),
      employeeMonthlyContributionMinor,
      employeeMonthlyContribution: toMajor(employeeMonthlyContributionMinor),
      employerMonthlyContributionMinor,
      employerMonthlyContribution: toMajor(employerMonthlyContributionMinor),
      totalMonthlyContributionMinor:
        employeeMonthlyContributionMinor + employerMonthlyContributionMinor,
      totalMonthlyContribution: toMajor(
        employeeMonthlyContributionMinor + employerMonthlyContributionMinor,
      ),
      expectedAnnualInterestRateBps:
        assumption?.expectedAnnualInterestRateBps ?? 0,
      expectedAnnualInterestRate:
        (assumption?.expectedAnnualInterestRateBps ?? 0) / 100,
      retirementDate: plan.retirementDate,
      degreeOccupationBps: plan.degreeOccupationBps,
    };
  }

  async saveSecondPillar(body: Record<string, unknown>) {
    const setup = await this.parseSetup(body);
    let plan = await this.findSecondPillarPlan(setup.ownerId);

    if (!plan) {
      plan = this.planRepository.create({
        ownerId: setup.ownerId,
        provider: secondPillarProvider,
        employer: null,
        personnelNumber: null,
        insuranceNumber: null,
        inceptionDate: null,
        currency: setup.currency,
        isActive: true,
        notes: 'Sanitized second pillar setup. Personal identifiers omitted.',
      });
    }

    plan.provider = secondPillarProvider;
    plan.employer = null;
    plan.personnelNumber = null;
    plan.insuranceNumber = null;
    plan.retirementDate = setup.retirementDate;
    plan.degreeOccupationBps = setup.degreeOccupationBps;
    plan.currency = setup.currency;
    plan.isActive = true;

    const savedPlan = await this.planRepository.save(plan);
    await this.deactivateOtherPlans(setup.ownerId, savedPlan.id);
    const certificate = await this.upsertCertificate(savedPlan, setup);
    await Promise.all([
      this.upsertAssumption(savedPlan, setup),
      this.upsertSnapshot(
        setup.ownerId,
        setup.capitalStartDate,
        setup.savingsCapitalStartMinor,
        setup.currency,
        'Second pillar capital at the start of the certificate year.',
      ),
      this.upsertSnapshot(
        setup.ownerId,
        setup.statementDate,
        setup.savingsCapitalTotalMinor,
        setup.currency,
        'Second pillar capital from latest sanitized certificate.',
      ),
      this.upsertMovement(
        savedPlan,
        certificate,
        setup.statementDate,
        'adjustment',
        setup.annualSavingsContributionMinor,
        'Annual savings contribution from sanitized certificate.',
      ),
    ]);

    return this.getSecondPillar(setup.ownerId);
  }

  async secondPillarProjection(query: Record<string, string | undefined>) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const startDate = this.parseDate(query.startDate, 'startDate');
    const endDate = this.parseDate(query.endDate, 'endDate');
    const granularity = this.parseGranularity(
      query.granularity,
      startDate,
      endDate,
    );
    const periods = this.periodKeys(startDate, endDate, granularity);
    const sources = await this.projectionSources(memberScope, memberId);
    const points = periods.map((period) => {
      const periodEnd = this.periodEndDate(period, granularity);
      const date = periodEnd > endDate ? endDate : periodEnd;
      const valueMinor = sources.reduce(
        (sum, source) => sum + this.projectSourceValue(source, date),
        0,
      );

      return {
        period,
        valueMinor,
        value: toMajor(valueMinor),
      };
    });
    const monthlyContributionMinor = sources.reduce(
      (sum, source) => sum + Math.round(source.annualSavingsContributionMinor / 12),
      0,
    );
    const startValueMinor = sources.reduce(
      (sum, source) => sum + this.projectSourceValue(source, startDate),
      0,
    );
    const currentValueMinor = sources.reduce(
      (sum, source) => sum + this.projectSourceValue(source, endDate),
      0,
    );

    return {
      startDate,
      endDate,
      granularity,
      startValueMinor,
      startValue: toMajor(startValueMinor),
      currentValueMinor,
      currentValue: toMajor(currentValueMinor),
      monthlyContributionMinor,
      monthlyContribution: toMajor(monthlyContributionMinor),
      points,
    };
  }

  async getThirdPillar(ownerId: string | null) {
    const resolvedOwnerId = await this.resolveOwnerId(ownerId);
    const plan = await this.findThirdPillarPlan(resolvedOwnerId);

    if (!plan) {
      return null;
    }

    const [snapshot, assumption] = await Promise.all([
      this.latestPillarSnapshot(plan.ownerId, thirdPillarProvider, thirdPillarType),
      this.latestAssumption(plan.id),
    ]);

    if (!snapshot) {
      return null;
    }

    const notes = this.parseNotes(assumption?.notes ?? null);
    const monthlyContributionMinor = Number(
      notes.monthlyContributionMinor ??
        Math.round((assumption?.annualSavingsContributionMinor ?? 0) / 12),
    );
    const contributionDay = Number(notes.contributionDay ?? 25);
    const annualContributionLimitMinor =
      typeof notes.annualContributionLimitMinor === 'number'
        ? notes.annualContributionLimitMinor
        : null;
    const contributionStartDate =
      assumption?.validFrom ?? plan.inceptionDate ?? snapshot.snapshotDate;

    return {
      ownerId: plan.ownerId,
      currency: plan.currency,
      statementDate: snapshot.snapshotDate,
      contributionStartDate,
      currentCapitalMinor: snapshot.valueMinor,
      currentCapital: toMajor(snapshot.valueMinor),
      monthlyContributionMinor,
      monthlyContribution: toMajor(monthlyContributionMinor),
      annualContributionMinor: monthlyContributionMinor * 12,
      annualContribution: toMajor(monthlyContributionMinor * 12),
      contributionDay,
      annualContributionLimitMinor,
      annualContributionLimit: toMajor(annualContributionLimitMinor),
      expectedAnnualInterestRateBps:
        assumption?.expectedAnnualInterestRateBps ?? 0,
      expectedAnnualInterestRate:
        (assumption?.expectedAnnualInterestRateBps ?? 0) / 100,
    };
  }

  async saveThirdPillar(body: Record<string, unknown>) {
    const setup = await this.parseThirdPillarSetup(body);
    let plan = await this.findThirdPillarPlan(setup.ownerId);

    if (!plan) {
      plan = this.planRepository.create({
        ownerId: setup.ownerId,
        provider: thirdPillarProvider,
        employer: null,
        personnelNumber: null,
        insuranceNumber: null,
        retirementDate: null,
        degreeOccupationBps: null,
        currency: setup.currency,
        isActive: true,
      });
    }

    plan.provider = thirdPillarProvider;
    plan.employer = null;
    plan.personnelNumber = null;
    plan.insuranceNumber = null;
    plan.inceptionDate = setup.contributionStartDate;
    plan.currency = setup.currency;
    plan.isActive = true;
    plan.notes = 'Editable third pillar setup. Personal identifiers omitted.';

    const savedPlan = await this.planRepository.save(plan);
    await this.deactivateOtherThirdPillarPlans(setup.ownerId, savedPlan.id);
    await Promise.all([
      this.upsertThirdPillarAssumption(savedPlan, setup),
      this.upsertPillarSnapshot(
        setup.ownerId,
        setup.statementDate,
        setup.currentCapitalMinor,
        setup.currency,
        thirdPillarProvider,
        thirdPillarType,
        'Third pillar capital from editable setup.',
      ),
      this.upsertMovement(
        savedPlan,
        null,
        setup.statementDate,
        'adjustment',
        setup.currentCapitalMinor,
        'Third pillar current capital from editable setup.',
      ),
    ]);

    return this.getThirdPillar(setup.ownerId);
  }

  async listThirdPillarContributions(ownerId: string | null) {
    const resolvedOwnerId = await this.resolveOwnerId(ownerId);
    const plan = await this.findThirdPillarPlan(resolvedOwnerId);

    if (!plan) {
      return [];
    }

    const movements = await this.movementRepository.find({
      where: {
        planId: plan.id,
        movementType: 'purchase',
      },
      order: {
        movementDate: 'DESC',
        createdAt: 'DESC',
      },
    });

    return movements.map((movement) =>
      this.thirdPillarContributionResponse(movement, plan.ownerId),
    );
  }

  async createThirdPillarContribution(body: Record<string, unknown>) {
    const input = await this.parseThirdPillarContribution(body);
    const plan = await this.requireThirdPillarPlan(input.ownerId);
    const movement = this.movementRepository.create({
      planId: plan.id,
      movementDate: input.contributionDate,
      movementType: 'purchase',
      amountMinor: input.amountMinor,
      currency: input.currency,
      sourceCertificateId: null,
      remarks: input.notes,
    });
    const savedMovement = await this.movementRepository.save(movement);

    return this.thirdPillarContributionResponse(savedMovement, plan.ownerId);
  }

  async deleteThirdPillarContribution(id: string) {
    const movement = await this.movementRepository.findOne({ where: { id } });

    if (!movement || movement.movementType !== 'purchase') {
      throw new BadRequestException('Third pillar contribution was not found.');
    }

    const plan = await this.planRepository.findOne({
      where: {
        id: movement.planId,
        provider: thirdPillarProvider,
        isActive: true,
      },
    });

    if (!plan) {
      throw new BadRequestException('Third pillar contribution was not found.');
    }

    await this.movementRepository.remove(movement);

    return {
      id,
      deleted: true,
    };
  }

  async thirdPillarProjection(query: Record<string, string | undefined>) {
    const memberScope = this.parseMemberScope(query.memberScope);
    const memberId = this.parseMemberId(memberScope, query.memberId);
    const startDate = this.parseDate(query.startDate, 'startDate');
    const endDate = this.parseDate(query.endDate, 'endDate');
    const granularity = this.parseGranularity(
      query.granularity,
      startDate,
      endDate,
    );
    const periods = this.periodKeys(startDate, endDate, granularity);
    const sources = await this.thirdPillarProjectionSources(memberScope, memberId);
    const points = periods.map((period) => {
      const periodEnd = this.periodEndDate(period, granularity);
      const date = periodEnd > endDate ? endDate : periodEnd;
      const valueMinor = sources.reduce(
        (sum, source) => sum + this.projectThirdPillarValue(source, date),
        0,
      );

      return {
        period,
        valueMinor,
        value: toMajor(valueMinor),
      };
    });
    const monthlyContributionMinor = sources.reduce(
      (sum, source) => sum + source.monthlyContributionMinor,
      0,
    );
    const startValueMinor = sources.reduce(
      (sum, source) => sum + this.projectThirdPillarValue(source, startDate),
      0,
    );
    const currentValueMinor = sources.reduce(
      (sum, source) => sum + this.projectThirdPillarValue(source, endDate),
      0,
    );

    return {
      startDate,
      endDate,
      granularity,
      startValueMinor,
      startValue: toMajor(startValueMinor),
      currentValueMinor,
      currentValue: toMajor(currentValueMinor),
      monthlyContributionMinor,
      monthlyContribution: toMajor(monthlyContributionMinor),
      points,
    };
  }

  private async parseSetup(
    body: Record<string, unknown>,
  ): Promise<PensionSetupInput> {
    const ownerId = await this.resolveOwnerId(
      optionalString(body.ownerId, 'ownerId') ?? null,
    );
    const currency = (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase();
    const certificateDate =
      optionalString(body.certificateDate, 'certificateDate') ??
      optionalString(body.statementDate, 'statementDate') ??
      this.dateKey(new Date());
    const statementDate =
      optionalString(body.statementDate, 'statementDate') ?? certificateDate;
    const capitalStartDate =
      optionalString(body.capitalStartDate, 'capitalStartDate') ??
      `${statementDate.slice(0, 4)}-01-01`;
    const expectedAnnualInterestRate =
      typeof body.expectedAnnualInterestRate === 'number'
        ? body.expectedAnnualInterestRate
        : null;
    const expectedAnnualInterestRateBps =
      optionalInteger(
        body.expectedAnnualInterestRateBps,
        'expectedAnnualInterestRateBps',
      ) ?? (expectedAnnualInterestRate === null
        ? null
        : Math.round(expectedAnnualInterestRate * 100));

    [
      ['certificateDate', certificateDate],
      ['statementDate', statementDate],
      ['capitalStartDate', capitalStartDate],
    ].forEach(([field, value]) => this.assertDate(value, field));

    return {
      ownerId,
      currency,
      certificateDate,
      statementDate,
      capitalStartDate,
      savingsCapitalStartMinor: parseMinorAmount(body, 'savingsCapitalStart'),
      savingsCapitalTotalMinor: parseMinorAmount(body, 'savingsCapitalTotal'),
      savingsCapitalLobMinor: this.optionalMinorAmount(
        body,
        'savingsCapitalLob',
      ),
      annualSavingsContributionMinor: parseMinorAmount(
        body,
        'annualSavingsContribution',
      ),
      annualInterestMinor: this.optionalMinorAmount(body, 'annualInterest'),
      maximumPurchaseMinor: this.optionalMinorAmount(body, 'maximumPurchase'),
      annualSalaryMinor: this.optionalMinorAmount(body, 'annualSalary'),
      insuredSalaryMinor: this.optionalMinorAmount(body, 'insuredSalary'),
      employeeMonthlyContributionMinor: this.optionalMinorAmount(
        body,
        'employeeMonthlyContribution',
      ),
      employerMonthlyContributionMinor: this.optionalMinorAmount(
        body,
        'employerMonthlyContribution',
      ),
      expectedAnnualInterestRateBps,
      retirementDate:
        optionalString(body.retirementDate, 'retirementDate') ?? null,
      degreeOccupationBps: optionalInteger(
        body.degreeOccupationBps,
        'degreeOccupationBps',
      ) ?? null,
    };
  }

  private async parseThirdPillarSetup(
    body: Record<string, unknown>,
  ): Promise<ThirdPillarSetupInput> {
    const ownerId = await this.resolveOwnerId(
      optionalString(body.ownerId, 'ownerId') ?? null,
    );
    const currency = (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase();
    const statementDate =
      optionalString(body.statementDate, 'statementDate') ?? this.dateKey(new Date());
    const contributionStartDate =
      optionalString(body.contributionStartDate, 'contributionStartDate') ??
      statementDate;
    const expectedAnnualInterestRate =
      typeof body.expectedAnnualInterestRate === 'number'
        ? body.expectedAnnualInterestRate
        : null;
    const expectedAnnualInterestRateBps =
      optionalInteger(
        body.expectedAnnualInterestRateBps,
        'expectedAnnualInterestRateBps',
      ) ?? (expectedAnnualInterestRate === null
        ? null
        : Math.round(expectedAnnualInterestRate * 100));
    const contributionDay =
      optionalInteger(body.contributionDay, 'contributionDay') ?? 25;

    [
      ['statementDate', statementDate],
      ['contributionStartDate', contributionStartDate],
    ].forEach(([field, value]) => this.assertDate(value, field));

    if (contributionDay < 1 || contributionDay > 31) {
      throw new BadRequestException('contributionDay must be between 1 and 31.');
    }

    return {
      ownerId,
      currency,
      statementDate,
      contributionStartDate,
      currentCapitalMinor: parseMinorAmount(body, 'currentCapital'),
      monthlyContributionMinor: parseMinorAmount(body, 'monthlyContribution'),
      contributionDay,
      expectedAnnualInterestRateBps,
      annualContributionLimitMinor: this.optionalMinorAmount(
        body,
        'annualContributionLimit',
      ),
    };
  }

  private async parseThirdPillarContribution(
    body: Record<string, unknown>,
  ): Promise<ThirdPillarContributionInput> {
    const ownerId = await this.resolveOwnerId(
      optionalString(body.ownerId, 'ownerId') ?? null,
    );
    const currency = (optionalString(body.currency, 'currency') ?? 'CHF').toUpperCase();
    const contributionDate =
      optionalString(body.contributionDate, 'contributionDate') ??
      optionalString(body.expectedDate, 'expectedDate') ??
      this.dateKey(new Date());
    const notes = optionalString(body.notes, 'notes') ?? null;
    const amountMinor = parseMinorAmount(body, 'amount');

    this.assertDate(contributionDate, 'contributionDate');

    if (amountMinor <= 0) {
      throw new BadRequestException('amount must be greater than zero.');
    }

    return {
      ownerId,
      currency,
      contributionDate,
      amountMinor,
      notes,
    };
  }

  private async upsertCertificate(
    plan: PensionPlan,
    setup: PensionSetupInput,
  ) {
    const existing = await this.certificateRepository.findOne({
      where: { planId: plan.id, statementDate: setup.statementDate },
    });
    const certificate =
      existing ?? this.certificateRepository.create({ planId: plan.id });

    certificate.certificateDate = setup.certificateDate;
    certificate.statementDate = setup.statementDate;
    certificate.savingsCapitalTotalMinor = setup.savingsCapitalTotalMinor;
    certificate.savingsCapitalLobMinor = setup.savingsCapitalLobMinor;
    certificate.annualSavingsContributionMinor =
      setup.annualSavingsContributionMinor;
    certificate.annualIncomingOutgoingMinor = 0;
    certificate.annualInterestMinor = setup.annualInterestMinor;
    certificate.maximumPurchaseMinor = setup.maximumPurchaseMinor;
    certificate.residentialWithdrawalPossible = false;
    certificate.existingPledge = false;
    certificate.rawText = null;
    certificate.notes = JSON.stringify({
      employeeMonthlyContributionMinor:
        setup.employeeMonthlyContributionMinor ?? 0,
      employerMonthlyContributionMinor:
        setup.employerMonthlyContributionMinor ?? 0,
    });

    return this.certificateRepository.save(certificate);
  }

  private async upsertAssumption(plan: PensionPlan, setup: PensionSetupInput) {
    const existing = await this.assumptionRepository.findOne({
      where: { planId: plan.id, validFrom: setup.statementDate },
    });
    const assumption =
      existing ?? this.assumptionRepository.create({ planId: plan.id });

    assumption.validFrom = setup.statementDate;
    assumption.annualSalaryMinor = setup.annualSalaryMinor;
    assumption.insuredSalaryMinor = setup.insuredSalaryMinor;
    assumption.employeeContributionRateBps = this.contributionRate(
      setup.employeeMonthlyContributionMinor,
      setup.annualSalaryMinor,
    );
    assumption.employerContributionRateBps = this.contributionRate(
      setup.employerMonthlyContributionMinor,
      setup.annualSalaryMinor,
    );
    assumption.annualSavingsContributionMinor =
      setup.annualSavingsContributionMinor;
    assumption.expectedAnnualInterestRateBps =
      setup.expectedAnnualInterestRateBps;
    assumption.notes = 'Sanitized editable second pillar assumptions.';

    return this.assumptionRepository.save(assumption);
  }

  private async upsertSnapshot(
    ownerId: string | null,
    snapshotDate: string,
    valueMinor: number,
    currency: string,
    notes: string,
  ) {
    return this.upsertPillarSnapshot(
      ownerId,
      snapshotDate,
      valueMinor,
      currency,
      secondPillarProvider,
      secondPillarType,
      notes,
    );
  }

  private async upsertPillarSnapshot(
    ownerId: string | null,
    snapshotDate: string,
    valueMinor: number,
    currency: string,
    provider: string,
    pillarType: string,
    notes: string,
  ) {
    const existing = await this.snapshotRepository.findOne({
      where: {
        provider,
        pillarType,
        ownerId: ownerId ?? IsNull(),
        snapshotDate,
      },
    });
    const snapshot =
      existing ??
      this.snapshotRepository.create({
        provider,
        pillarType,
        ownerId,
        snapshotDate,
      });

    snapshot.valueMinor = valueMinor;
    snapshot.currency = currency;
    snapshot.notes = notes;

    return this.snapshotRepository.save(snapshot);
  }

  private async upsertMovement(
    plan: PensionPlan,
    certificate: PensionCertificate | null,
    movementDate: string,
    movementType: 'adjustment',
    amountMinor: number,
    remarks: string,
  ) {
    const existing = await this.movementRepository.findOne({
      where: {
        planId: plan.id,
        movementDate,
        movementType,
        sourceCertificateId: certificate?.id ?? IsNull(),
      },
    });
    const movement =
      existing ??
      this.movementRepository.create({
        planId: plan.id,
        movementDate,
        movementType,
        sourceCertificateId: certificate?.id ?? null,
      });

    movement.amountMinor = amountMinor;
    movement.currency = plan.currency;
    movement.remarks = remarks;

    return this.movementRepository.save(movement);
  }

  private async upsertThirdPillarAssumption(
    plan: PensionPlan,
    setup: ThirdPillarSetupInput,
  ) {
    const existing = await this.assumptionRepository.findOne({
      where: { planId: plan.id, validFrom: setup.contributionStartDate },
    });
    const assumption =
      existing ?? this.assumptionRepository.create({ planId: plan.id });

    assumption.validFrom = setup.contributionStartDate;
    assumption.annualSalaryMinor = null;
    assumption.insuredSalaryMinor = null;
    assumption.employeeContributionRateBps = null;
    assumption.employerContributionRateBps = null;
    assumption.annualSavingsContributionMinor =
      setup.monthlyContributionMinor * 12;
    assumption.expectedAnnualInterestRateBps =
      setup.expectedAnnualInterestRateBps;
    assumption.notes = JSON.stringify({
      monthlyContributionMinor: setup.monthlyContributionMinor,
      contributionDay: setup.contributionDay,
      annualContributionLimitMinor: setup.annualContributionLimitMinor,
    });

    return this.assumptionRepository.save(assumption);
  }

  private async projectionSources(
    memberScope: MemberScope,
    memberId: string | null,
  ): Promise<ProjectionSource[]> {
    const plans =
      memberScope === 'member'
        ? await this.planRepository.find({
            where: {
              ownerId: memberId ?? '',
              provider: secondPillarProvider,
              isActive: true,
            },
          })
        : await this.planRepository.find({
            where: { provider: secondPillarProvider, isActive: true },
          });
    const sources: ProjectionSource[] = [];

    for (const plan of plans) {
      const [certificate, assumption, startSnapshot] = await Promise.all([
        this.latestCertificate(plan.id),
        this.latestAssumption(plan.id),
        this.earliestSnapshot(plan.ownerId),
      ]);

      if (!certificate || !certificate.savingsCapitalTotalMinor) {
        continue;
      }

      sources.push({
        planId: plan.id,
        ownerId: plan.ownerId,
        currency: plan.currency,
        statementDate: certificate.statementDate,
        capitalStartDate: startSnapshot?.snapshotDate ?? certificate.statementDate,
        savingsCapitalStartMinor:
          startSnapshot?.valueMinor ?? certificate.savingsCapitalTotalMinor,
        savingsCapitalTotalMinor: certificate.savingsCapitalTotalMinor,
        annualSavingsContributionMinor:
          assumption?.annualSavingsContributionMinor ??
          certificate.annualSavingsContributionMinor ??
          0,
        expectedAnnualInterestRateBps:
          assumption?.expectedAnnualInterestRateBps ?? 0,
      });
    }

    return sources;
  }

  private async thirdPillarProjectionSources(
    memberScope: MemberScope,
    memberId: string | null,
  ): Promise<ThirdPillarProjectionSource[]> {
    const plans =
      memberScope === 'member'
        ? await this.planRepository.find({
            where: {
              ownerId: memberId ?? '',
              provider: thirdPillarProvider,
              isActive: true,
            },
          })
        : await this.planRepository.find({
            where: { provider: thirdPillarProvider, isActive: true },
          });
    const sources: ThirdPillarProjectionSource[] = [];

    for (const plan of plans) {
      const [snapshot, assumption, movements] = await Promise.all([
        this.latestPillarSnapshot(plan.ownerId, thirdPillarProvider, thirdPillarType),
        this.latestAssumption(plan.id),
        this.movementRepository.find({
          where: {
            planId: plan.id,
            movementType: 'purchase',
          },
          order: {
            movementDate: 'ASC',
            createdAt: 'ASC',
          },
        }),
      ]);

      if (!snapshot) {
        continue;
      }

      const notes = this.parseNotes(assumption?.notes ?? null);
      const monthlyContributionMinor = Number(
        notes.monthlyContributionMinor ??
          Math.round((assumption?.annualSavingsContributionMinor ?? 0) / 12),
      );
      const contributionDay = Number(notes.contributionDay ?? 25);

      sources.push({
        planId: plan.id,
        ownerId: plan.ownerId,
        currency: plan.currency,
        statementDate: snapshot.snapshotDate,
        contributionStartDate:
          assumption?.validFrom ?? plan.inceptionDate ?? snapshot.snapshotDate,
        currentCapitalMinor: snapshot.valueMinor,
        monthlyContributionMinor,
        contributionDay,
        expectedAnnualInterestRateBps:
          assumption?.expectedAnnualInterestRateBps ?? 0,
        lumpSumContributions: movements
          .filter((movement) => movement.amountMinor > 0)
          .map((movement) => ({
            contributionDate: movement.movementDate,
            amountMinor: movement.amountMinor,
          })),
      });
    }

    return sources;
  }

  private projectSourceValue(source: ProjectionSource, date: string) {
    if (date <= source.statementDate) {
      const spanDays = Math.max(
        1,
        this.daysBetween(source.capitalStartDate, source.statementDate),
      );
      const elapsedDays = Math.max(
        0,
        Math.min(spanDays, this.daysBetween(source.capitalStartDate, date)),
      );

      return Math.round(
        source.savingsCapitalStartMinor +
          ((source.savingsCapitalTotalMinor - source.savingsCapitalStartMinor) *
            elapsedDays) /
            spanDays,
      );
    }

    const daysAfterStatement = this.daysBetween(source.statementDate, date);
    const dailySavings = source.annualSavingsContributionMinor / 365;
    const dailyInterest =
      (source.savingsCapitalTotalMinor *
        (source.expectedAnnualInterestRateBps / 10000)) /
      365;

    return Math.round(
      source.savingsCapitalTotalMinor +
        (dailySavings + dailyInterest) * daysAfterStatement,
    );
  }

  private projectThirdPillarValue(
    source: ThirdPillarProjectionSource,
    date: string,
  ) {
    if (date <= source.statementDate) {
      return source.currentCapitalMinor;
    }

    const annualRate = source.expectedAnnualInterestRateBps / 10000;
    const baseDays = this.daysBetween(source.statementDate, date);
    let value =
      source.currentCapitalMinor * Math.pow(1 + annualRate, baseDays / 365);

    for (const contributionDate of this.monthlyContributionDates(
      source.contributionStartDate,
      source.contributionDay,
      source.statementDate,
      date,
    )) {
      const daysAfterContribution = this.daysBetween(contributionDate, date);
      value +=
        source.monthlyContributionMinor *
        Math.pow(1 + annualRate, daysAfterContribution / 365);
    }

    for (const contribution of source.lumpSumContributions) {
      if (
        contribution.contributionDate <= source.statementDate ||
        contribution.contributionDate > date
      ) {
        continue;
      }

      const daysAfterContribution = this.daysBetween(
        contribution.contributionDate,
        date,
      );
      value +=
        contribution.amountMinor *
        Math.pow(1 + annualRate, daysAfterContribution / 365);
    }

    return Math.round(value);
  }

  private monthlyContributionDates(
    contributionStartDate: string,
    contributionDay: number,
    afterDate: string,
    endDate: string,
  ) {
    const dates: string[] = [];
    const start = contributionStartDate > afterDate ? contributionStartDate : afterDate;
    const current = new Date(`${start.slice(0, 7)}-01T00:00:00Z`);
    const end = new Date(`${endDate.slice(0, 7)}-01T00:00:00Z`);

    while (current <= end) {
      const period = `${current.getUTCFullYear()}-${String(
        current.getUTCMonth() + 1,
      ).padStart(2, '0')}`;
      const date = `${period}-${String(
        this.clampedDayForPeriod(contributionDay, period),
      ).padStart(2, '0')}`;

      if (
        date >= contributionStartDate &&
        date > afterDate &&
        date <= endDate
      ) {
        dates.push(date);
      }

      current.setUTCMonth(current.getUTCMonth() + 1);
    }

    return dates;
  }

  private async findSecondPillarPlan(ownerId: string | null) {
    return this.planRepository.findOne({
      where: {
        ownerId: ownerId ?? IsNull(),
        provider: secondPillarProvider,
        isActive: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  private async findThirdPillarPlan(ownerId: string | null) {
    return this.planRepository.findOne({
      where: {
        ownerId: ownerId ?? IsNull(),
        provider: thirdPillarProvider,
        isActive: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  private async requireThirdPillarPlan(ownerId: string | null) {
    const plan = await this.findThirdPillarPlan(ownerId);

    if (!plan) {
      throw new BadRequestException('Configure the third pillar before adding contributions.');
    }

    return plan;
  }

  private async resolveOwnerId(ownerId: string | null) {
    if (ownerId) {
      return ownerId;
    }

    const primary = await this.memberRepository.findOne({
      where: { role: 'primary', isActive: true },
      order: { createdAt: 'ASC' },
    });

    return primary?.id ?? null;
  }

  private async deactivateOtherPlans(ownerId: string | null, activePlanId: string) {
    const plans = await this.planRepository.find({
      where: {
        ownerId: ownerId ?? IsNull(),
        isActive: true,
      },
    });

    await Promise.all(
      plans
        .filter((plan) => plan.id !== activePlanId && plan.provider === secondPillarProvider)
        .map((plan) =>
          this.planRepository.save({
            ...plan,
            isActive: false,
          }),
        ),
    );
  }

  private async deactivateOtherThirdPillarPlans(
    ownerId: string | null,
    activePlanId: string,
  ) {
    const plans = await this.planRepository.find({
      where: {
        ownerId: ownerId ?? IsNull(),
        provider: thirdPillarProvider,
        isActive: true,
      },
    });

    await Promise.all(
      plans
        .filter((plan) => plan.id !== activePlanId)
        .map((plan) =>
          this.planRepository.save({
            ...plan,
            isActive: false,
          }),
        ),
    );
  }

  private async latestCertificate(planId: string) {
    return this.certificateRepository.findOne({
      where: { planId },
      order: { statementDate: 'DESC', createdAt: 'DESC' },
    });
  }

  private async latestAssumption(planId: string) {
    return this.assumptionRepository.findOne({
      where: { planId },
      order: { validFrom: 'DESC', createdAt: 'DESC' },
    });
  }

  private async earliestSnapshot(ownerId: string | null) {
    return this.snapshotRepository.findOne({
      where: {
        provider: secondPillarProvider,
        pillarType: secondPillarType,
        ownerId: ownerId ?? IsNull(),
      },
      order: { snapshotDate: 'ASC' },
    });
  }

  private async latestSnapshot(ownerId: string | null) {
    return this.snapshotRepository.findOne({
      where: {
        provider: secondPillarProvider,
        pillarType: secondPillarType,
        ownerId: ownerId ?? IsNull(),
      },
      order: { snapshotDate: 'DESC' },
    });
  }

  private async latestPillarSnapshot(
    ownerId: string | null,
    provider: string,
    pillarType: string,
  ) {
    return this.snapshotRepository.findOne({
      where: {
        provider,
        pillarType,
        ownerId: ownerId ?? IsNull(),
      },
      order: { snapshotDate: 'DESC' },
    });
  }

  private optionalMinorAmount(body: Record<string, unknown>, fieldPrefix: string) {
    if (
      (body[fieldPrefix] === undefined || body[fieldPrefix] === null) &&
      (body[`${fieldPrefix}Minor`] === undefined ||
        body[`${fieldPrefix}Minor`] === null)
    ) {
      return null;
    }

    return parseMinorAmount(body, fieldPrefix);
  }

  private contributionRate(
    monthlyContributionMinor: number | null,
    annualSalaryMinor: number | null,
  ) {
    if (!monthlyContributionMinor || !annualSalaryMinor) {
      return null;
    }

    return Math.round(((monthlyContributionMinor * 12) / annualSalaryMinor) * 10000);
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

  private thirdPillarContributionResponse(
    movement: PensionMovement,
    ownerId: string | null,
  ) {
    return {
      id: movement.id,
      ownerId,
      contributionDate: movement.movementDate,
      amountMinor: movement.amountMinor,
      amount: toMajor(movement.amountMinor),
      currency: movement.currency,
      notes: movement.remarks,
    };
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

  private parseDate(value: string | undefined, fieldName: string) {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(`${fieldName} must use YYYY-MM-DD format.`);
    }

    this.assertDate(value, fieldName);

    return value;
  }

  private assertDate(value: string, fieldName: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(`${fieldName} must use YYYY-MM-DD format.`);
    }

    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${fieldName} must be a valid date.`);
    }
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

  private clampedDayForPeriod(day: number, period: string) {
    const [year, month] = period.split('-').map(Number);
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();

    return Math.min(Math.max(1, day), days);
  }

  private dateKey(date: Date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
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
}
